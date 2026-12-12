"""Exercise the existing Python resolver and disabled adapter without a network request.

This is a component check. No registry or legal conclusion enters the rehearsal.
"""
from datetime import date
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

REV = "a377379b94d729c544d27f4576e52efd7e05d4b9"
MODULES = ("__init__", "authority", "registry", "build_fixture", "qa", "courtlistener")

with TemporaryDirectory() as tmp:
    package = Path(tmp, "legal_pilot")
    package.mkdir()
    for module in MODULES:
        filename = f"{module}.py"
        (package / filename).write_bytes(subprocess.check_output(
            ["git", "show", f"{REV}:legal_pilot/{filename}"]
        ))
    sys.path.insert(0, tmp)
    from legal_pilot.authority import Authority, Passage, Snapshot, resolve
    from legal_pilot.courtlistener import CourtListenerDiscovery, ResearchError

    record = Authority(
        citation="Synthetic authority", jurisdiction="TEST",
        start=date(2026, 1, 1), end=date(2027, 1, 1),
        source=Snapshot.capture("https://example.invalid/test", b"synthetic"),
        passages=(Passage(locator="p. 1", text="synthetic", page=1),),
    )
    day = date(2026, 6, 1)
    assert resolve((), record.citation, "TEST", day).status == "UNRESOLVED"
    assert resolve((record,), record.citation, "TEST", day).status == "UNVERIFIED"
    control = record.model_copy(update={"verified": True})
    assert resolve((control,), record.citation, "TEST", day).status == "RESOLVED"
    assert resolve((control,), record.citation, "TEST", control.end).status == "UNVERIFIED"
    with patch.object(CourtListenerDiscovery, "_post") as remote:
        try:
            CourtListenerDiscovery().search_public_citation("1 Ariz. 1")
        except ResearchError as error:
            assert "not configured" in str(error)
        else:
            raise AssertionError("CourtListener must be disabled")
        remote.assert_not_called()
    print("Offline only: absent, unverified, control, exclusive end and disabled adapter passed")
