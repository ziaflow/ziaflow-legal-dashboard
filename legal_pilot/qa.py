"""Bounded, evidence-backed Arizona legal information for synthetic questions."""
from dataclasses import dataclass
from datetime import date
import re
from typing import Callable

from .authority import Authority, Record, Status, check_quote, normalize, resolve
from .registry import load_authorities

CHAPTER = "https://www.azleg.gov/legtext/57leg/1r/laws/0024.htm"
DATES = "https://www.azleg.gov/general-effective-dates/"
CITATION = "A.R.S. § 14-3971"
AMENDMENT_DATE = date(2025, 9, 26)
PINS = ("(b)(2)(a)", "(b)(2)(b)")

_THRESHOLD = re.compile(
    r"(?:what (?:is|was) (?:the )?)?(?:(?P<region>arizona|az|nevada|nv|california|ca)(?:'s)? )?"
    r"(?:small[- ]estate )?personal[- ]property threshold"
    r"(?: (?:in|under) (?P<citation>(?:a\.?\s*r\.?\s*s\.?\s*)?§?\s*\d+[-–]\d+"
    r"(?:\.\d+)?(?:\s*\([a-z0-9]+\))*))?"
    r"(?: (?:on|as of) (?P<day>\d{4}-\d{2}-\d{2}))?", re.I,
)
_RULE = re.compile(
    r"what does (?:(?P<court>maricopa(?: county superior court)?) )?"
    r"(?:ariz\.? r\.? civ\.? p\.?|civil rule|rule) (?P<number>\d+\.\d+"
    r"(?:\([a-z0-9]+\))*) (?:say|require)(?: (?:on|as of) (?P<day>\d{4}-\d{2}-\d{2}))?",
    re.I,
)
_CLAUSE = re.compile(r"does not exceed (\$[1-9]\d{0,2}(?:,\d{3})*) as valued as of the date of (death|the affidavit)\.$")


class Evidence(Record):
    citation: str
    url: str
    snapshot_sha256: str
    quote: str


@dataclass(frozen=True)
class Lookup:
    citation: str
    jurisdiction: str
    as_of: date


class ResearchError(Exception):
    """Research could not complete within the configured read-only boundary."""


Research = Callable[[Lookup], tuple[Evidence, ...]]


class Reply(Record):
    status: str
    message: str
    as_of: date | None = None
    amendment_effective: date | None = None
    date_source: str | None = None
    evidence: tuple[Evidence, ...] = ()
    research: str = "local_only"


def answer(question: str, *, as_of: date | None = None,
           load: Callable[[], tuple[Authority, ...]] = load_authorities,
           research: Research | None = None) -> Reply:
    question = question.strip().removesuffix("?").strip()
    if len(question) > 500 or any(ord(char) < 32 for char in question):
        return Reply(status="abstain", message="Use a short, single general question without matter details.")
    threshold = _THRESHOLD.fullmatch(question)
    rule = _RULE.fullmatch(question)
    if not threshold and not rule:
        return Reply(status="abstain", message=(
            "I can answer supported general questions about Arizona statutes or Maricopa civil rules. "
            "Individual advice, strategy, deadlines, and real matters require an attorney."
        ))
    if rule and not rule["court"]:
        return Reply(status="clarify", message="Is this for Maricopa County Superior Court?")
    if threshold and threshold["region"] and threshold["region"].casefold() not in {"arizona", "az"}:
        return Reply(status="abstain", message="This corpus covers Arizona only.")
    citation, pin = CITATION, ""
    if threshold and threshold["citation"]:
        raw = threshold["citation"].strip().lstrip("§").strip()
        citation, pin = normalize(f"A.R.S. § {raw}" if raw[0].isdigit() else raw)
        if citation != CITATION or (pin and pin not in PINS):
            return Reply(status="abstain", message="That statute or subsection is outside the verified corpus.")
    match = threshold or rule
    try:
        explicit_date = date.fromisoformat(match["day"]) if match["day"] else None
    except ValueError:
        return Reply(status="clarify", message="What valid as-of date should I use (YYYY-MM-DD)?")
    if as_of and explicit_date and as_of != explicit_date:
        return Reply(status="clarify", message="The question and --as-of give different dates. Which should I use?")
    day = explicit_date or as_of
    if day is None:
        return Reply(status="clarify", message="What as-of date should I use (YYYY-MM-DD)?")
    if rule:
        return Reply(status="abstain", as_of=day, message=(
            f"Maricopa County Superior Court: Civil Rule {rule['number']} has no verified operative "
            "version in this corpus. Attorney verification of the rule and applicable local orders is pending."
        ))

    try:
        records = load()
    except (OSError, ValueError):
        return Reply(status="abstain", as_of=day, message="The local authority source could not be verified.")
    evidence = []
    amounts = []
    for locator, valuation in zip(PINS, ("death", "the affidavit"), strict=True):
        if pin and pin != locator:
            continue
        result = resolve(records, citation + locator, "AZ", day)
        if (result.status != "RESOLVED" or result.authority is None
                or result.authority.source.url != CHAPTER or len(result.passages) != 1):
            return Reply(status="abstain", as_of=day, message=(
                "The archived source has no unique verified version for that citation and date."
            ))
        clause = _CLAUSE.search(result.passages[0].text)
        if (not clause or clause[2] != valuation or clause[1] !=
                ("$75,000" if day < AMENDMENT_DATE else "$200,000")
                or check_quote(result, clause[0]) != Status.PASS):
            return Reply(status="abstain", as_of=day, message="The passage does not verify the threshold.")
        amounts.append(f"{clause[1]} as of the date of {valuation}")
        evidence.append(Evidence(citation=citation + "(B)" + locator[3:],
                                 url=result.authority.source.url, snapshot_sha256=result.authority.source.sha256,
                                 quote=clause[0]))

    research_status = "local_only"
    if research:
        try:
            found = research(Lookup(citation + pin, "AZ", day))
        except ResearchError:
            return Reply(status="abstain", as_of=day, message="The configured research source is unavailable.",
                         research="unavailable")
        if (len(found) != len(evidence)
                or {item.model_dump_json() for item in evidence} != {item.model_dump_json() for item in found}):
            return Reply(status="abstain", as_of=day, message="Research evidence and the verified archive did not agree.",
                         research="unconfirmed")
        research_status = "configured_mcp_corroborated"

    return Reply(status="answered", as_of=day, amendment_effective=AMENDMENT_DATE, date_source=DATES,
                 evidence=tuple(evidence), research=research_status,
                 message="The statute caps the value of personal property, after liens and encumbrances, at "
                         + " or ".join(amounts)
                         + ". Which valuation date applies depends on the personal representative provisions. "
                           "The threshold is one of several statutory conditions.")


def main():
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("question", help="One general question using fictional or public information")
    parser.add_argument("--as-of", type=date.fromisoformat, help="Date to verify (YYYY-MM-DD)")
    args = parser.parse_args()
    reply = answer(args.question, as_of=args.as_of)
    print(f"{reply.status.upper()} — {reply.message}")
    if reply.as_of:
        print(f"As of {reply.as_of} · Research: {reply.research}")
    if reply.amendment_effective:
        print(f"Chapter 24 amendment effective {reply.amendment_effective}: {reply.date_source}")
    for item in reply.evidence:
        print(f'{item.citation} — “{item.quote}”\n{item.url}')


if __name__ == "__main__":
    main()
