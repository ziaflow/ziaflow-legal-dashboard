"""Rebuild the bounded Chapter 24 fixture from the captured amendment markup."""
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path

from .authority import Authority, Passage, Snapshot, digest

DATA = Path(__file__).with_name("data")


class Amendment(HTMLParser):
    """Read chaptered paragraph text with the legislature's O and UP markup."""

    def __init__(self):
        super().__init__()
        self.paragraphs = []
        self.current = None
        self.spans = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "p":
            self.current = defaultdict(list) if attrs.get("class") == "P06-00" else None
            self.spans = []
        elif tag == "span" and self.current is not None:
            self.spans.append(attrs.get("class"))

    def handle_endtag(self, tag):
        if tag == "span" and self.spans:
            self.spans.pop()
        if tag == "p" and self.current is not None:
            self.paragraphs.append(tuple(" ".join("".join(self.current[v]).split()) for v in ("old", "new")))
            self.current = None

    def handle_data(self, data):
        if self.current is not None:
            if "UP" not in self.spans:
                self.current["old"].append(data)
            if "O" not in self.spans:
                self.current["new"].append(data)


def chapter_versions(source: Snapshot, payload: bytes) -> tuple[Authority, ...]:
    if digest(payload) != source.sha256:
        raise ValueError("Chapter 24 snapshot hash mismatch")
    parser = Amendment()
    parser.feed(payload.decode("windows-1252"))
    candidates = [texts for texts in parser.paragraphs if "$75,000" in texts[0]]
    if len(candidates) != 2 or any("$75,000" not in old or "$200,000" not in new for old, new in candidates):
        raise ValueError("Chapter 24 markup did not yield both threshold amendments")
    real_property = [
        texts for texts in parser.paragraphs
        if texts[0].startswith("(a) ") and "value of all real property" in texts[0]
    ]
    if (len(real_property) != 1 or "$100,000" not in real_property[0][0]
            or "$300,000" not in real_property[0][1]):
        raise ValueError("Chapter 24 markup did not yield the real-property amendment")
    records = []
    for index, (start, end) in enumerate((("2025-09-25", "2025-09-26"), ("2025-09-26", "2025-09-28"))):
        passages = tuple(Passage(locator=f"(b)(2)({letter})", text=texts[index])
                         for letter, texts in zip("ab", candidates, strict=True))
        passages += (Passage(locator="(e)(1)(a)", text=real_property[0][index]),)
        records.append(Authority(citation="A.R.S. § 14-3971", jurisdiction="AZ", source=source,
                                 start=start, end=end, passages=passages, verified=True))
    records.append(records[-1].model_copy(update={"citation": "2025 Laws, Chapter 24"}))
    return tuple(records)
