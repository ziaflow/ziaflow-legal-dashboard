from hmac import compare_digest

from .authority import Record, digest


class Approval(Record):
    reviewer: str
    artifact_sha256: str


def artifact_bytes(record: Record) -> bytes:
    return record.model_dump_json(exclude={"approval"}).encode("utf-8")


def approved(artifact: bytes, approval: Approval | None) -> bool:
    return bool(approval and approval.reviewer.strip()
                and compare_digest(digest(artifact), approval.artifact_sha256))
