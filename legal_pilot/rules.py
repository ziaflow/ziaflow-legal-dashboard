"""Deterministic checks for an exact court, document type and date."""
from collections import defaultdict
from datetime import date
from io import BytesIO
import re
from typing import Annotated, Literal

from docx import Document
from docx.oxml.ns import qn
from pydantic import Field
from pypdf import PdfReader

from .authority import Record, Snapshot, Status, Window, extract_citations
from .review import Approval, approved, artifact_bytes

MARICOPA = "Maricopa County Superior Court"
DIVISION_ONE = "Arizona Court of Appeals Division One"


class Measurements(Record):
    body_words: int
    table_words: int
    headings: tuple[str, ...]
    font_points: tuple[float, ...] | None = None
    margins_inches: tuple[float, ...] | None = None
    page_count: int | None = None
    numbered_pages: bool | None = None
    signature_marker: bool
    certificate_marker: bool
    citations: tuple[str, ...] = ()
    text_complete: bool = True


def measure_docx(content: bytes) -> Measurements:
    document = Document(BytesIO(content))
    body = document.element.body
    paragraphs = []
    table_paragraphs = []
    for p in body.iter(qn("w:p")):
        text = "".join(t.text or "" for t in p.iter(qn("w:t")))
        if any(parent.tag == qn("w:tc") for parent in p.iterancestors()):
            table_paragraphs.append(text)
        else:
            paragraphs.append(text)
    all_text = "\n".join(paragraphs + table_paragraphs)
    fonts = [run.font.size for p in document.paragraphs for run in p.runs if run.text.strip()]
    direct_text = sum(len(p.text) for p in document.paragraphs)
    font_points = (tuple(size.pt for size in fonts if size is not None)
                   if fonts and all(fonts) and direct_text == sum(map(len, paragraphs))
                   and not table_paragraphs else None)
    margins = [getattr(section, f"{side}_margin") for section in document.sections
               for side in ("top", "right", "bottom", "left")]
    unsupported = ("drawing", "pict", "del", "ins", "fldSimple", "instrText", "altChunk", "sym", "txbxContent")
    complete = not any(body.find(f".//{qn('w:' + name)}") is not None for name in unsupported)
    complete = complete and not any(
        part.partname.startswith(("/word/footnotes", "/word/endnotes")) for part in document.part.package.parts
    )
    if any(section.gutter and section.gutter.inches != 0 for section in document.sections):
        margins = []
    headings = tuple(p.text.strip() for p in document.paragraphs
                     if p.style.name.startswith("Heading ") and p.text.strip())
    return Measurements(
        body_words=sum(len(p.split()) for p in paragraphs),
        table_words=sum(len(p.split()) for p in table_paragraphs),
        headings=headings,
        font_points=font_points if complete else None,
        margins_inches=tuple(value.inches for value in margins if value is not None)
        if margins and all(value is not None for value in margins) else None,
        signature_marker=bool(re.search(r"^\s*/s/\s+\S", all_text, re.M | re.I)),
        certificate_marker=any(heading.casefold() == "certificate of service" for heading in headings),
        citations=extract_citations(all_text),
        text_complete=complete,
    )


def inspect_rendered_pdf(content: bytes) -> int:
    """Return physical page count for an independently supplied render."""
    return len(PdfReader(BytesIO(content)).pages)


class WordCount(Record):
    kind: Literal["word_count"] = "word_count"
    maximum: int = Field(ge=0)
    include_tables: bool


class PageCount(Record):
    kind: Literal["page_count"] = "page_count"
    maximum: int = Field(gt=0)


class Minimum(Record):
    kind: Literal["font", "margins"]
    minimum: float = Field(gt=0, allow_inf_nan=False)


class Headings(Record):
    kind: Literal["headings"] = "headings"
    required: tuple[str, ...] = Field(min_length=1)


class Presence(Record):
    kind: Literal["signature", "certificate", "numbering", "manual"]


Check = Annotated[WordCount | PageCount | Minimum | Headings | Presence, Field(discriminator="kind")]


class Rule(Window):
    key: str
    court: str
    jurisdiction: str
    document_types: tuple[str, ...]
    citation: str
    source_url: str
    source: Snapshot | None = None
    source_verified: bool = False
    check: Check
    approval: Approval | None = None
    synthetic: bool = False


class Result(Record):
    key: str
    status: Status
    detail: str


def evaluate(check: Check, document: Measurements) -> tuple[Status, str]:
    if isinstance(check, WordCount):
        if not document.text_complete:
            return Status.NEEDS_HUMAN, "Document contains unsupported text structures"
        count = document.body_words + (document.table_words if check.include_tables else 0)
        passed = count <= check.maximum
        detail = f"{count} words against {check.maximum} maximum"
    elif isinstance(check, PageCount):
        if document.page_count is None:
            return Status.NEEDS_HUMAN, "Validated render required for physical page count"
        passed = document.page_count <= check.maximum
        detail = f"{document.page_count} pages against {check.maximum} maximum"
    elif isinstance(check, Minimum):
        values = document.font_points if check.kind == "font" else document.margins_inches
        if not values:
            return Status.NEEDS_HUMAN, f"{check.kind} requires resolved formatting or render review"
        passed = min(values) >= check.minimum
        detail = f"{min(values):g} measured minimum against {check.minimum:g}"
    elif isinstance(check, Headings):
        headings = iter(value.casefold() for value in document.headings)
        passed = all(required.casefold() in headings for required in check.required)
        detail = "Required headings in document order"
    elif check.kind == "manual":
        return Status.NEEDS_HUMAN, "Attorney judgment required"
    elif check.kind == "numbering":
        if document.numbered_pages is None:
            return Status.NEEDS_HUMAN, "Page-number placement requires render review"
        passed = document.numbered_pages
        detail = "Rendered page-number presence"
    else:
        passed = document.signature_marker if check.kind == "signature" else document.certificate_marker
        detail = f"{check.kind.title()} marker presence"
    return (Status.PASS if passed else Status.FAIL), detail


def check_rules(rules: tuple[Rule, ...], court: str, jurisdiction: str, document_type: str,
                day: date, document: Measurements, *, synthetic: bool = False) -> tuple[Result, ...]:
    groups = defaultdict(list)
    for rule in rules:
        if rule.synthetic == synthetic:
            groups[rule.key].append(rule)

    results = []
    for key, versions in groups.items():
        scoped = [r for r in versions if r.court == court and r.jurisdiction == jurisdiction
                  and document_type in r.document_types]
        current = [r for r in scoped if r.includes(day)]
        if any(r.start is None for r in scoped) or len(current) > 1:
            outcome = Status.UNVERIFIED, "Missing effective date or conflicting versions"
        elif not current:
            outcome = Status.NOT_APPLICABLE, "No applicable version"
        else:
            rule = current[0]
            if (rule.source is None or rule.source.url != rule.source_url or not rule.source_verified
                    or not approved(artifact_bytes(rule), rule.approval)):
                outcome = Status.UNVERIFIED, "Source verification or approval for this version is missing"
            else:
                outcome = evaluate(rule.check, document)
        results.append(Result(key=key, status=outcome[0], detail=outcome[1]))
    return tuple(results)
