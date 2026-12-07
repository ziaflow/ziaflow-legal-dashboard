"""Create a clean Vercel project containing only the historical Q&A surface."""
import argparse
from pathlib import Path
from shutil import copyfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RESOLVER_FILES = (
    "__init__.py", "authority.py", "build_fixture.py", "qa.py", "qa_dashboard.py",
    "registry.py", "data/sources.json", "data/chapter24.html",
)


def package_demo(out: Path):
    out.mkdir(parents=True, exist_ok=False)
    files = {
        "vercel.json": HERE / "vercel.json",
        "api/qa.py": HERE / "api/qa.py",
        "public/qa.js": ROOT / "qa.js",
        "public/styles.css": ROOT / "styles.css",
        **{f"legal_pilot/{name}": ROOT / "legal_pilot" / name for name in RESOLVER_FILES},
    }
    for name, source in files.items():
        destination = out / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        copyfile(source, destination)

    page = (ROOT / "qa.html").read_text(encoding="utf-8")
    overview_link = '      <a class="nav-item nav-link" href="/">Practice overview</a>\n'
    if page.count(overview_link) != 1:
        raise ValueError("Standalone page needs an updated practice overview link removal")
    (out / "public/index.html").write_text(page.replace(overview_link, ""), encoding="utf-8")
    requirements = (ROOT / "legal_pilot/requirements.txt").read_text().splitlines()
    pydantic = next(line for line in requirements if line.startswith("pydantic=="))
    (out / "requirements.txt").write_text(pydantic + "\n")
    (out / ".python-version").write_text("3.12\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True, help="New directory for the standalone project")
    package_demo(parser.parse_args().out)
