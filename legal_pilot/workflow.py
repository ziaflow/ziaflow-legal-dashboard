"""Offline synthetic workflow and attorney review report."""
from datetime import date
from io import BytesIO
from pathlib import Path
from typing import Annotated, Literal

from docx import Document
from docx.shared import Pt
from pydantic import Field, StringConstraints

from .authority import (
    Authority, Record, Resolution, Snapshot, Status, Window, check_quote, digest, resolve,
    supporting_passages,
)
from .registry import load_authorities, load_draft_rules
from .review import Approval, approved, artifact_bytes
from .rules import Headings, MARICOPA, Minimum, Rule, check_rules, measure_docx

NonEmpty = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class Claim(Record):
    citation: NonEmpty
    quote: NonEmpty


class Matter(Record):
    synthetic: Literal[True]
    jurisdiction: NonEmpty
    court: NonEmpty
    document_type: Literal["civil_motion", "civil_response"]
    as_of: date
    requested_relief: NonEmpty
    facts: NonEmpty
    claims: tuple[Claim, ...] = Field(min_length=1)


class Template(Window):
    template_id: str
    court: str
    jurisdiction: str
    document_type: str
    sections: tuple[str, ...] = Field(min_length=1)
    synthetic: Literal[True] = True
    approval: Approval | None = None


def select_template(templates: tuple[Template, ...], matter: Matter) -> tuple[Template | None, str]:
    scoped = [t for t in templates if (t.court, t.jurisdiction, t.document_type)
              == (matter.court, matter.jurisdiction, matter.document_type)]
    if not scoped:
        return None, "No template for this court, jurisdiction and document type"
    current = [t for t in scoped if t.includes(matter.as_of)]
    if len(current) != 1 or any(t.start is None for t in scoped):
        return None, "Template date is outside available versions or conflicting"
    template = current[0]
    if not approved(artifact_bytes(template), template.approval):
        return None, "Template lacks approval for the exact artifact"
    return template, "Synthetic template selected"


def generate_outline(matter: Matter, template: Template, resolutions: tuple[Resolution, ...]) -> bytes:
    doc = Document()
    for style in ("Normal", "Title", "Heading 1"):
        doc.styles[style].font.size = Pt(14)
    title = matter.document_type.replace("_", " ")
    doc.add_heading(f"Synthetic {title} outline", 0)
    doc.add_paragraph(f"{matter.court} | Moving Party / Responding Party")
    contents = {
        "Requested relief": (matter.requested_relief,),
        "Fictional facts": (matter.facts,),
        "Authority and issues for review": tuple(
            f'{claim.citation} — “{claim.quote}” | {supporting_passages(resolution, claim.quote)[0].locator} | '
            f'{resolution.authority.source.url}'
            for claim, resolution in zip(matter.claims, resolutions, strict=True)
        ) + ("Attorney to assess the effect of the cited text on the stated facts.",),
    }
    for heading in template.sections:
        doc.add_heading(heading, 1)
        for line in contents.get(heading, ()):
            doc.add_paragraph(line)
    for paragraph in doc.paragraphs:
        for run in paragraph.runs:
            run.font.size = Pt(14)
    stream = BytesIO()
    doc.save(stream)
    return stream.getvalue()


def run_workflow(matter: Matter, authorities: tuple[Authority, ...], templates: tuple[Template, ...],
                 rules: tuple[Rule, ...]) -> tuple[dict, bytes | None]:
    template, selection = select_template(templates, matter)
    resolutions = tuple(resolve(authorities, claim.citation, matter.jurisdiction, matter.as_of)
                        for claim in matter.claims)
    quote_checks = [check_quote(resolution, claim.quote) for claim, resolution in zip(
        matter.claims, resolutions, strict=True)]
    report = {
        "matter": matter.model_dump(mode="json"),
        "template": {"id": template.template_id if template else None, "detail": selection},
        "claim_evidence": [
            {"status": status, "resolution": resolution.model_dump(mode="json")}
            for status, resolution in zip(quote_checks, resolutions, strict=True)
        ],
        "attorney_review": {
            "status": Status.NEEDS_HUMAN,
            "items": ["Legal relevance and contextual support", "Rule and local order applicability",
                      "Rendered layout", "Signature and service adequacy"],
        },
    }
    if template is None or any(status != Status.PASS for status in quote_checks):
        report["status"] = "BLOCKED"
        return report, None
    draft = generate_outline(matter, template, resolutions)
    measurements = measure_docx(draft)
    citations = [resolve(authorities, text, matter.jurisdiction, matter.as_of)
                 for text in measurements.citations]
    report.update(
        status="ATTORNEY_REVIEW_REQUIRED",
        artifact_sha256=digest(draft),
        measurements=measurements.model_dump(mode="json"),
        citation_checks=[item.model_dump(mode="json") for item in citations],
        rules=[result.model_dump(mode="json") for result in check_rules(
            rules, matter.court, matter.jurisdiction, matter.document_type, matter.as_of, measurements)],
        synthetic_checks=[result.model_dump(mode="json") for result in check_rules(
            rules, matter.court, matter.jurisdiction, matter.document_type, matter.as_of, measurements,
            synthetic=True)],
    )
    return report, draft


def demo_fixtures() -> tuple[Matter, tuple[Template, ...], tuple[Rule, ...]]:
    day = date(2025, 9, 27)
    matter = Matter(
        synthetic=True, jurisdiction="AZ", court=MARICOPA, document_type="civil_motion", as_of=day,
        requested_relief="Request an order requiring the Responding Party to deliver disputed personal property.",
        facts="The Moving Party claims to be the successor. The Responding Party holds the property.",
        claims=(Claim(citation="A.R.S. § 14-3971(B)(2)(a)",
                      quote="does not exceed $200,000 as valued as of the date of death"),),
    )
    template = Template(template_id="synthetic-civil-motion-v1", court=MARICOPA, jurisdiction="AZ",
                        document_type="civil_motion", start=day,
                        sections=("Requested relief", "Fictional facts", "Authority and issues for review"))
    # Simulated approvals exist only in demo fixtures and confer no attorney verification.
    reviewer = "Synthetic reviewer fixture"
    template = template.model_copy(update={"approval": Approval(
        reviewer=reviewer, artifact_sha256=digest(artifact_bytes(template)))})
    source = Snapshot.capture("https://example.invalid/synthetic-rules",
                              b"Require the template headings in order and at least 13-point direct run size.")
    checks = (("demo-headings", Headings(required=template.sections)), ("demo-font", Minimum(kind="font", minimum=13)))
    rules = []
    for key, check in checks:
        rule = Rule(key=key, court=MARICOPA, jurisdiction="AZ", document_types=("civil_motion",),
                    citation="Synthetic specification", source_url=source.url, source=source,
                    source_verified=True, start=day, check=check, synthetic=True)
        rules.append(rule.model_copy(update={"approval": Approval(
            reviewer=reviewer, artifact_sha256=digest(artifact_bytes(rule)))}))
    return matter, (template,), tuple(rules)


def main():
    import argparse
    import json

    parser = argparse.ArgumentParser(description="Run the offline synthetic Arizona legal pilot")
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--matter", type=Path, help="Optional JSON matter matching the synthetic schema")
    args = parser.parse_args()
    matter, templates, rules = demo_fixtures()
    if args.matter:
        matter = Matter.model_validate_json(args.matter.read_bytes())
    report, draft = run_workflow(matter, load_authorities(), templates, load_draft_rules() + rules)
    args.out.mkdir(parents=True, exist_ok=False)
    (args.out / "review.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    if draft is not None:
        (args.out / "outline.docx").write_bytes(draft)


if __name__ == "__main__":
    main()
