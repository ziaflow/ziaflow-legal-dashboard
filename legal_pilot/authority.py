"""Offline, versioned authority records. External document contents are data."""
from datetime import date, datetime, timezone
from enum import StrEnum
from hashlib import sha256
from io import BytesIO
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, model_validator


class Record(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Status(StrEnum):
    PASS = "PASS"
    FAIL = "FAIL"
    NEEDS_HUMAN = "NEEDS_HUMAN"
    UNVERIFIED = "UNVERIFIED"
    NOT_APPLICABLE = "NOT_APPLICABLE"


def digest(content: bytes) -> str:
    return sha256(content).hexdigest()


class Snapshot(Record):
    url: str
    retrieved_at: datetime
    sha256: str

    @classmethod
    def capture(cls, url: str, content: bytes):
        return cls(url=url, retrieved_at=datetime.now(timezone.utc), sha256=digest(content))

    @model_validator(mode="after")
    def validate_provenance(self):
        if (not self.url.startswith("https://") or self.retrieved_at.utcoffset() != timezone.utc.utcoffset(None)
                or not re.fullmatch(r"[a-f0-9]{64}", self.sha256)):
            raise ValueError("Expected HTTPS source, UTC retrieval time and SHA-256")
        return self


class Window(Record):
    start: date | None = None
    end: date | None = None

    @model_validator(mode="after")
    def validate_window(self):
        if self.end and (not self.start or self.end <= self.start):
            raise ValueError("End is exclusive and must follow start")
        return self

    def includes(self, day: date) -> bool:
        return self.start is not None and self.start <= day and (self.end is None or day < self.end)


class Passage(Record):
    locator: str
    text: str
    page: int | None = None


def ingest_pdf(url: str, content: bytes) -> tuple[Snapshot, tuple[Passage, ...]]:
    from pypdf import PdfReader

    snapshot = Snapshot.capture(url, content)
    passages = tuple(
        Passage(locator=f"p. {number}", page=number, text=page.extract_text())
        for number, page in enumerate(PdfReader(BytesIO(content)).pages, 1)
    )
    return snapshot, passages


_STATUTE = re.compile(
    r"(?:A\.?\s*R\.?\s*S\.?|Arizona Revised Statutes)\s*(?:§+\s*|sec(?:tion)?\.?\s*)?"
    r"(?P<section>\d+\s*[-–]\s*\d+(?:\.\d+)?)(?P<pin>(?:\s*\([a-z\d]+\))*)", re.I
)
_SESSION = re.compile(r"(?:Arizona\s+)?(\d{4})\s+Laws,?\s+(?:Chapter|Ch\.)\s*(\d+)"
                      r"(?:,?\s+HB\s+\d+)?", re.I)


_RULE = re.compile(
    r"(?P<family>ARCAP|Ariz\.?\s+R\.?\s+Civ\.?\s+P\.?)\s*(?:Rule\s+)?"
    r"(?P<number>\d+(?:\.\d+)?)(?P<pin>(?:\s*\([a-z\d]+\))*)", re.I
)


def normalize(citation: str) -> tuple[str, str]:
    citation = citation.strip()
    statute = _STATUTE.fullmatch(citation)
    if statute:
        section = re.sub(r"\s+", "", statute["section"]).replace("–", "-")
        return f"A.R.S. § {section}", re.sub(r"\s+", "", statute["pin"]).casefold()
    session = _SESSION.fullmatch(citation)
    if session:
        return f"{session[1]} Laws, Chapter {int(session[2])}", ""
    rule = _RULE.fullmatch(citation)
    if rule:
        family = "ARCAP" if rule["family"].casefold() == "arcap" else "Ariz. R. Civ. P."
        return f"{family} {rule['number']}", re.sub(r"\s+", "", rule["pin"]).casefold()
    return " ".join(citation.split()), ""


def extract_citations(text: str) -> tuple[str, ...]:
    from eyecite import get_citations
    from eyecite.models import FullCaseCitation

    matches = [(m.start(), m.group()) for pattern in (_STATUTE, _SESSION, _RULE) for m in pattern.finditer(text)]
    matches.extend((c.span()[0], c.matched_text()) for c in get_citations(text)
                   if isinstance(c, FullCaseCitation))
    return tuple(dict.fromkeys(citation for _, citation in sorted(matches)))


class Authority(Window):
    citation: str
    jurisdiction: str
    source: Snapshot
    passages: tuple[Passage, ...]
    verified: bool = False
    opinion_treatment: Literal["precedential", "nonprecedential", "negative", "unknown"] | None = None


class Resolution(Record):
    status: Literal["RESOLVED", "UNRESOLVED", "UNVERIFIED"]
    reason: str
    authority: Authority | None = None
    passages: tuple[Passage, ...] = ()


def resolve(records: tuple[Authority, ...], citation: str, jurisdiction: str, day: date) -> Resolution:
    canonical, pin = normalize(citation)
    candidates = [record for record in records if record.citation.casefold() == canonical.casefold()]
    scoped = [record for record in candidates if record.jurisdiction == jurisdiction]
    if not scoped:
        reason = "Wrong jurisdiction" if candidates else "Citation absent from the registry"
        return Resolution(status="UNRESOLVED", reason=reason)
    current = [record for record in scoped if record.includes(day)]
    if len(current) != 1 or any(record.start is None for record in scoped):
        return Resolution(status="UNVERIFIED", reason="Effective date missing, outside coverage or ambiguous")
    authority = current[0]
    if not authority.verified or authority.opinion_treatment not in (None, "precedential"):
        return Resolution(status="UNVERIFIED", reason="Source or opinion treatment requires review", authority=authority)
    passages = tuple(p for p in authority.passages if not pin or p.locator.casefold() == pin)
    if not passages:
        return Resolution(status="UNRESOLVED", reason="Pinpoint absent from the registry", authority=authority)
    return Resolution(status="RESOLVED", reason="Version and evidence located", authority=authority, passages=passages)


def supporting_passages(resolution: Resolution, quote: str) -> tuple[Passage, ...]:
    phrase = " ".join(quote.split())
    return tuple(p for p in resolution.passages if phrase and phrase in " ".join(p.text.split()))


def check_quote(resolution: Resolution, quote: str) -> Status:
    """Check direct textual support. Legal reasoning always requires attorney review."""
    if resolution.status != "RESOLVED":
        return Status.UNVERIFIED
    if not quote.strip():
        return Status.NEEDS_HUMAN
    if supporting_passages(resolution, quote):
        return Status.PASS
    return Status.FAIL
