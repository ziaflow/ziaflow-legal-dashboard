# ZiaFlow Legal — Litigation workbench

The default page is a fictional litigation workbench. Intake accepts pasted inquiries and batches of plain-text records. Draft claims link to passages and pinpoint citations. Changes are limited to the current tab session; do not use real client records. The original practice overview is available at `/practice.html`.

Release verification is independent of marking a claim checked. After all claims are checked, download the internal signing packet. The responsible attorney (Eleanor Vance in this fixture) signs the exact file bytes externally with an Ed25519 private key, then uploads the raw detached signature. The server verifies it against the trusted PEM public key in `ELEANOR_VANCE_RELEASE_PUBLIC_KEY`; without this key the release route is locked. Never upload a private key. Editing a claim resets its review and invalidates the prior signature. This sample has no authenticated shared storage, audit ledger, or live filing connection.

## Legacy practice overview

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
