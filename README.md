# ZiaFlow Legal — Practice overview (demo)

Fictional, read-only-ish legal practice dashboard. All records are synthetic. No live accounts, filings, messages, or client data are connected. Persistence for newly created fictional matters uses this browser's `localStorage`.

## Run locally

Requires Node.js 20+.

```sh
cd "C:\Users\jerem\ziaflow superhuman platform\legal-dashboard"
npm start
```

Open http://127.0.0.1:4180.

## Notes
- Counts on the overview are derived from the fictional records in `data.js`.
- "New matter" saves to `localStorage` under `ziaflow-legal-new-matters-v1`.
- Template `.docx` files are copied from the repository's `Docs/Legal Demo Templates`.
- Superhuman Docs is intentionally not connected.

## Arizona legal pilot

Run the offline Python 3.12 prototype from the repository root.

```sh
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r legal_pilot/requirements.txt
python -m unittest discover -s tests -v
python -m legal_pilot.workflow --out demo-output
```

Choose a new output directory for each run. The CLI emits an evidence-linked
`outline.docx` and an attorney `review.json`. Pass `--matter path/to/matter.json`
to try another fictional matter using the `matter` object in the review report
as the schema example. Wrong-court, unsupported or unapproved templates and
unresolved or unsupported claims yield a blocked review report.

### Historical evidence

[2025 Arizona Laws, Chapter 24 (HB 2116)](https://www.azleg.gov/legtext/57leg/1r/laws/0024.htm)
shows both A.R.S. § 14-3971(B)(2) personal-property alternatives changing from
$75,000 to $200,000. The Legislature lists September 26, 2025 as the [general
effective date](https://www.azleg.gov/general-effective-dates/) for that regular
session. The chapter contains a single amendatory section and no emergency,
delayed-effective-date or special applicability clause. See [Ariz. Const.
art. IV, pt. 1, § 1(3)](https://www.azleg.gov/const/4/1.p1.htm) for the general
rule and emergency exception. The tests cover September 25, 26 and 27. Registry
coverage for this fixture is deliberately bounded to those dates because prior
and subsequent statutory history was outside this check. The two subsections
have different appointment and valuation conditions. An attorney must assess
case-specific applicability, related statutory conditions and any transitional
question before relying on either version.

The [source manifest](legal_pilot/data/sources.json) records retrieval
timestamps, source URLs and raw response hashes. The archived Chapter 24
response is checked before its before/after passages are reconstructed from
legislative markup. The indexes and court guides are discovery references.
The PDF importer accepts supplied source bytes and returns text and physical
page locators. Source text enters a deterministic parser with no execution path.

### Verification boundaries

- The real Maricopa and Division One [draft rule records](legal_pilot/data/draft_rules.json)
  have no effective dates or attorney approvals. Reconcile Civil Rules 5.2 and
  7.1, including the reported font conflict and motion exceptions, applicable
  Maricopa local rules and orders including the reference to 2017-072, and
  ARCAP 4, 13 and 14 including exclusions and brief-specific requirements.
  The consolidated Civil Rule 7.1 link from the handoff did not return usable
  rule text here. The [Arizona rules amendment index](https://www.azcourts.gov/rules/recent-amendments)
  and [Maricopa rules directory](https://superiorcourt.maricopa.gov/llrc/arizona-court-rules-and-orders/)
  are starting points. Obtain exact operative snapshots and attorney approval
  before enabling checks. Confirm the published status and subsequent treatment
  of any opinions before relying on them.
- The synthetic template and test rules have simulated approvals. The artifact
  hash comparison invalidates an approval when its bytes change. Authenticated
  reviewer identity, authorization and persisted review events are integration
  work. Check results are measurements and review findings. An exact quotation
  check verifies text support and leaves legal reasoning to the attorney.
- DOCX checks report body and table words, direct font metadata when
  extractable, section margins, heading order, signature and certificate
  markers, and supported citations. Counting is whitespace-based and requires
  reconciliation with the applicable counting method. Page count can be
  measured on a supplied rendered PDF. Page-number placement, unresolved
  inherited formatting and actual rendered geometry remain manual review.
- This slice uses immutable local records and an original synthetic template.
  Shared Supabase persistence, migrations and tenant policies, LangGraph,
  Sentry and Superhuman Docs review integration are deferred. No shared
  database schema was found in the dashboard or platform branches inspected.

### Dependencies and baseline

Direct package versions are pinned in [requirements.txt](legal_pilot/requirements.txt).

| Dependency | License | Use |
| --- | --- | --- |
| Pydantic | MIT | Validate matters, snapshots and rule records |
| python-docx | MIT | Generate and inspect DOCX |
| pypdf | BSD-3-Clause | Extract PDF page evidence and count physical pages |
| Eyecite | BSD-2-Clause | Extract full case citations alongside the Arizona adapter |

Dashboard baseline `main` at `77aeabc` collected zero tests via `npm test`.
Platform `main` at `fef5046` had no Node test manifest.
Platform feature branch `eedb317` passed its six unit tests and references this
dashboard as a submodule. The agents checkout at `01fcdc4` contained separate
runtime tooling. The legal dashboard owns this standalone slice.

## Arizona legal Q&A CLI

After installing the pilot dependencies above, run one general question.

```sh
python -m legal_pilot.qa "What was Arizona's personal property threshold on 2025-09-27?"
python -m legal_pilot.qa "What was the personal property threshold?" --as-of 2025-09-25
python -m legal_pilot.qa "What does Maricopa Civil Rule 7.1 require?" --as-of 2025-09-27
python -m unittest discover -s tests -v
```

The first two commands report $200,000 and $75,000, respectively, with
A.R.S. § 14-3971(B)(2)(a)–(b) evidence from Chapter 24. The corpus covers
September 25–27, 2025 for this question. Specify a date in ISO format or use
`--as-of`. The third command abstains because the rule registry is still
unverified. The CLI uses a fixed question grammar and verifies each answer
against the matching passage through the local authority resolver. It asks
for dates or court details where applicable and abstains for unsupported
questions, real matters, advice, strategy, and deadline calculations.

For the real-property affidavit threshold, ask
`python -m legal_pilot.qa "What was Arizona's real-property affidavit valuation threshold on 2025-09-27?"`
or paste that question into the dashboard. The verified archive covers the
same September 25–27 window. The threshold in A.R.S. § 14-3971(E)(1)(a)
changed from $100,000 to $300,000 on September 26, 2025. This subsection
values Arizona real property as of the date of death, after liens and
encumbrances. A general question about the property threshold without a
property type or pinpoint prompts clarification. Eligibility questions
remain outside the pilot.

### Optional read-only research boundary

The CLI works offline. No live legal MCP endpoint is configured. The
handoff identifies a community Arizona statutes MCP and CourtListener as
research candidates. Neither is authorized for this implementation.
A deployment can supply a `ReadOnlyMCP` instance to `qa.answer` only after
approving an exact endpoint and its read-only `lookup_authority` tool.
The adapter implements the JSON-response subset of MCP Streamable HTTP
(2025-06-18). The tool receives a canonical citation, jurisdiction and ISO
as-of date. It must return an evidence list in
`structuredContent.evidence` with citation, URL, snapshot SHA-256 and
exact quote for each matching passage. The adapter ignores free-form
tool content. A failed request or disagreement causes that configured
run to abstain. The adapter corroborates existing verified passages
and cannot add new authority. Tests use a synthetic loopback MCP server.
Live research, authentication, and independently verified court rule
coverage remain integration work.

### Local dashboard and synthetic QA packet

From the Q&A branch, activate the Python environment above and run
`QA_PYTHON=python npm start`. Open `http://127.0.0.1:4180/qa`, or follow
**Arizona Q&A** from the practice overview. The Node server stays on
loopback, sends questions to the offline Python resolver, and keeps no
question history. Use synthetic inputs. No live MCP is configured.

| Synthetic check | Steps and expected result |
| --- | --- |
| Keyboard and citations | Tab to the September 27 **Personal-property threshold** example and press Enter. Tab from Question through the date to **Ask** and press Enter. The result reports $200,000 with two Chapter 24 links. Select the September 26 **Real-property affidavit threshold** example. The first answer clears, and submitting returns $300,000 with the subsection (E)(1)(a) citation. |
| Historical parity | Change the date to September 25, 2025 and submit again. The result reports $75,000. September 26 reports $200,000. Compare to the CLI with `--as-of`. |
| Clarification | Reload, enter the sample question without a date and submit. The result asks for an as-of date and shows no citations. |
| Unsupported and unverified | Ask “Calculate my case deadline” or “What does Maricopa Civil Rule 7.1 require on 2025-09-27?” The result abstains and shows no citations or previous answer. |
| Local outage | Run `PORT=4181 QA_PYTHON=/nonexistent/ziaflow-python npm start` and submit the sample at `http://127.0.0.1:4181/qa`. The result shows “Authority unavailable” and no citations. Stop the fixture server afterward. |

Run `QA_PYTHON=python npm test` from the activated environment to repeat the
localhost endpoint checks, including CLI parity, abstention, and outage.
Run the Python suite above to check the authority resolver independently.

### Optional CourtListener opinion discovery

`legal_pilot.courtlistener.CourtListenerDiscovery()` is disabled by default.
An approved backend may construct it with `enabled=True` and inject an
existing API token through its server-side secret manager. No dashboard,
CLI, or authority-resolver path instantiates this client. The only public
operation, `search_public_citation`, accepts a standalone Arizona or Pacific
reporter citation. Use it only for explicitly approved public case citations.
No question text, case names, docket numbers, or matter data are sent.

The adapter uses the fixed hosted MCP URL and the documented `Token`
authentication scheme, with a direct TLS connection and no redirect follow.
It calls only `search` with `type: o` and Arizona state appellate and tax
court filters, requests at most five results, and verifies the returned
court, citation, and opinion path. It returns discovery links and metadata
for primary-source follow-up. Verify the opinion, publication status, and
subsequent treatment independently before relying on a lead. Opinion-text
fetch, RECAP, dockets, wiki, pagination, and write tools are outside this
slice. The CourtListener token itself grants broader account access, so
the adapter's allowlist limits requests made by this code only.

Sources: [Free Law Project M2M guide](https://wiki.free.law/c/courtlistener/help/api/mcp/machine-to-machine-m2m-access-with-api-tokens),
[hosted MCP documentation](https://github.com/freelawproject/courtlistener-mcp/blob/b2fd5f58b0d56a07e80fac8d4d053f55aed3c4ab/MCP_README.md),
and [search schema](https://github.com/freelawproject/courtlistener-mcp/blob/b2fd5f58b0d56a07e80fac8d4d053f55aed3c4ab/docs/mcp_tools/search.md).

Run the local smoke tests with
`python -m unittest discover -s tests -p test_courtlistener.py -v`.
The loopback fixture exercises the documented initialize/notification/call
sequence, JSON and SSE responses, text-content result shape, fail-closed
configuration, and redirect, size, timeout and opinion-only guards.
The hosted endpoint has not been tested. A future authenticated smoke test
requires separate approval, an already provisioned server-side token, and
one approved public Arizona reporter citation. Confirm the returned lead
against the issuing court and save only pass/fail and non-sensitive metadata.

### Separate protected Vercel preview

The hosting package contains the historical Q&A page, its two static assets,
and one Python 3.12 Function for `POST /api/qa`. It reuses the offline
resolver and archived Chapter 24 data. Its route allowlist exposes only
`/`, `/qa`, `/qa.js`, `/styles.css`, and `/api/qa`. The archive is bundled
for the Function only. The localhost Node server remains a separate entry
point. The package contains no CourtListener adapter, demo matter records,
or live provider configuration.

For the release operator:

1. Prepare a **separate** Vercel project. Before uploading the package, enable
   **Vercel Authentication** with **All Deployments** protection, limit access
   to intended reviewers, and confirm no protection exceptions or bypass links
   apply. This package relies on project-level Deployment Protection for all
   routes. Stop if the project cannot enforce it. See
   [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection).
2. From the tested checkout, package into a new directory outside the repo.

   ```sh
   python3.12 hosting/vercel/package_demo.py --out /tmp/ziaflow-qa-preview
   ```

3. In that directory, link the already protected project with
   `vercel link --project <protected-qa-project>`. Confirm the linked project
   and its protection settings, then run `vercel deploy` for a Preview.
   Upload only the staged directory. Production promotion is outside this
   handoff. No legal provider credentials are needed.
4. On the returned Preview URL, verify in a signed-out browser that the
   HTML and both assets require authentication. Confirm an unauthenticated
   JSON POST to `/api/qa` cannot return a Q&A reply. After authentication,
   run both dated examples and check their official citations, then submit
   an ambiguous question and verify citations clear. Confirm `/app.js`,
   `/data.js`, and `/legal_pilot/data/chapter24.html` return 404 when signed in.
   Share only the protected URL after those checks pass.

Run `python -m unittest discover -s tests -p test_vercel_demo.py -v` to
rebuild the allowlisted project and validate the WSGI endpoint locally.
Project-level authentication and Preview routing require the operator's
protected Preview smoke check.
