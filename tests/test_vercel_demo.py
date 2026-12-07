from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from hosting.vercel.package_demo import package_demo


class HostedDemoTests(unittest.TestCase):
    def test_clean_project_routes_and_historical_endpoint(self):
        with TemporaryDirectory() as temp:
            project = Path(temp) / "demo"
            package_demo(project)
            subprocess.run([sys.executable, "-E", "-c", SMOKE], cwd=project, check=True)


# Run with the package as the working directory so imports cannot fall back
# to the checkout's full dashboard or CourtListener modules.
SMOKE = r"""
from io import BytesIO
import json
from pathlib import Path
import re
from wsgiref.validate import validator
from wsgiref.util import setup_testing_defaults

from api.qa import app

root = Path.cwd()
routes = json.loads((root / "vercel.json").read_text())["routes"]

def route(path):
    return next(rule for rule in routes if re.fullmatch(rule["src"], path))

assert {file.name for file in (root / "public").iterdir()} == {"index.html", "qa.js", "styles.css"}
assert route("/")["dest"] == route("/qa")["dest"] == "/public/index.html"
assert route("/qa.js")["dest"] == "/public/qa.js"
assert route("/styles.css")["dest"] == "/public/styles.css"
assert route("/api/qa")["dest"] == "/api/qa.py"
for forbidden in ("/app.js", "/data.js", "/server.js", "/api/qa.py", "/public/index.html",
                  "/legal_pilot/data/chapter24.html", "/.env", "/api/cases"):
    assert route(forbidden)["status"] == 404, forbidden
assert not (root / "legal_pilot/courtlistener.py").exists()
assert "Practice overview" not in (root / "public/index.html").read_text()

def request(body, **override):
    env = {}
    setup_testing_defaults(env)
    env.update(REQUEST_METHOD="POST", CONTENT_TYPE="application/json; charset=UTF-8",
               CONTENT_LENGTH=str(len(body)), HTTP_ORIGIN="https://demo.example",
               HTTP_HOST="demo.example", HTTP_SEC_FETCH_SITE="same-origin",
               QUERY_STRING="", **{"wsgi.input": BytesIO(body)})
    env.update(override)
    response = []
    result = validator(app)(env, lambda status, headers, exc_info=None: response.extend((status, dict(headers))))
    try:
        payload = json.loads(b"".join(result))
    finally:
        result.close()
    assert response[1]["Cache-Control"] == "no-store"
    return int(response[0].split()[0]), payload

for question, day, amount, pin in (
    ("What was the personal-property threshold?", "2025-09-25", "$75,000", "(B)(2)(a)"),
    ("What was the real-property affidavit threshold?", "2025-09-26", "$300,000", "(E)(1)(a)"),
):
    status, payload = request(json.dumps({"question": question, "as_of": day}).encode())
    assert status == 200 and payload["status"] == "answered" and payload["research"] == "local_only", payload
    assert payload["as_of"] == day and amount in payload["message"], payload
    assert payload["evidence"][0]["citation"] == "A.R.S. § 14-3971" + pin
    assert payload["evidence"][0]["url"] == "https://www.azleg.gov/legtext/57leg/1r/laws/0024.htm"

for body, outcome in (
    (b'{"question":"What was the property threshold?"}', "clarify"),
    (b'{"question":"What was the real property threshold on 2025-09-28?"}', "abstain"),
    (b'{"question":"Do I qualify for a real property affidavit?"}', "abstain"),
    (b'{"question":"What does Maricopa Civil Rule 7.1 require on 2025-09-27?"}', "abstain"),
    (b'invalid json', "clarify"),
):
    status, payload = request(body)
    assert status == 200 and payload["status"] == outcome and not payload["evidence"], payload

assert request(b"{}", REQUEST_METHOD="GET")[0] == 405
assert request(b"{}", HTTP_ORIGIN="https://other.example")[0] == 403
assert request(b"{}", HTTP_SEC_FETCH_SITE="cross-site")[0] == 403
assert request(b"{}", CONTENT_TYPE="text/plain")[0] == 415
assert request(b"x" * 4097)[0] == 413
assert request(b"{}", CONTENT_LENGTH="3")[0] == 400

(root / "legal_pilot/data/chapter24.html").unlink()
status, payload = request(b'{"question":"What was the real property threshold on 2025-09-26?"}')
assert status == 200 and payload["status"] == "abstain" and not payload["evidence"]
"""
