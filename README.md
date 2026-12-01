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
