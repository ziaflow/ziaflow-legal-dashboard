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
