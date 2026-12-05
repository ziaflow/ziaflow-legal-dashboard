import json

from .authority import Snapshot
from .build_fixture import DATA, chapter_versions
from .rules import Rule


def load_authorities():
    sources = json.loads((DATA / "sources.json").read_text())
    chapter = Snapshot.model_validate(sources["chapter24"])
    return chapter_versions(chapter, (DATA / "chapter24.html").read_bytes())


def load_draft_rules() -> tuple[Rule, ...]:
    return tuple(Rule.model_validate(row) for row in json.loads((DATA / "draft_rules.json").read_text()))
