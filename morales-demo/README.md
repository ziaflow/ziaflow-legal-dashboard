# Morales review demo

A fictional clickable review workflow in the ZiaFlow Legal Dashboard repo. It uses the prior Workbench prototype's revision-bound approval and deny-by-default patterns, with a smaller inline preview instead of an export. It does not reuse the Q&A deployment or any legal matter data.

Run `node morales-demo/server.mjs`, then open http://127.0.0.1:4181. Use the simulated paralegal to prepare a copy. Switch to simulated attorney to open EX-03 page 2 and approve. Preview the packet, then simulate an edit to see it reblocked. Ask the Workbench is separate and authority search is not connected.

Run `node --test tests/morales-demo.test.js` for the HTTP walkthrough.

## Scope and hosting

No client data, genuine redaction or legal advice, external tools, downloads, sends, or filing. Role selection is intentionally simulated. The signed browser cookie is disposable and not durable reviewer identity, cross-session revocation, or protection against replay of an earlier cookie. Use only fictional fixtures. The demo has no fields accepting real records.

The Node handler is standalone. If hosted, package it into its own Vercel project and verify All Deployments protection before sharing. Use a dedicated secure server-side `MORALES_DEMO_SIGNING_KEY` (at least 32 characters); Vercel execution fails closed without it. Do not connect this demo project to a live database or reuse the Arizona Q&A project. Verify signed-out denial and repeat the walkthrough signed in before sharing.

## Present from dashboard Home

Run `npm start` at the repository root and visit `http://127.0.0.1:4180/`. Open Cases & Matters, then Morales. The simulated paralegal prepares the fixed synthetic copy. Switch to attorney to inspect the cited original, return to the draft, approve its displayed manifest, and open the internal preview. Editing the draft requires fresh approval. Reset to seed fixture starts the walkthrough again.

The offline exhibit adapter supplies fixture ID, revision, title and readable content. The packet manifest selects EX-01, EX-02 and EX-03-RED. The original has a separate role-checked page. A future read-only source provider would need to resolve the same ID, revision and pinpoint or report the source unavailable. Ask has no live authority provider. No external service is configured for the packet.
