# Morales review demo

A fictional clickable review workflow in the ZiaFlow Legal Dashboard repo. It uses the prior Workbench prototype's revision-bound approval and deny-by-default patterns, with a smaller inline preview instead of an export. It does not reuse the Q&A deployment or any legal matter data.

Run `node morales-demo/server.mjs`, then open http://127.0.0.1:4181. Use the simulated paralegal to prepare a copy. Switch to simulated attorney to open EX-03 page 2 and approve. Preview the packet, then simulate an edit to see it reblocked. Ask the Workbench is separate and authority search is not connected.

Run `node --test tests/morales-demo.test.js` for the HTTP walkthrough.

## Scope and hosting

No client data, genuine redaction or legal advice, external tools, downloads, sends, or filing. Role selection is intentionally simulated. The signed browser cookie is disposable and not durable reviewer identity, cross-session revocation, or protection against replay of an earlier cookie. Use only fictional fixtures. The demo has no fields accepting real records.

The Node handler is standalone. If hosted, package it into its own Vercel project and verify All Deployments protection before sharing. Use a dedicated secure server-side `MORALES_DEMO_SIGNING_KEY` (at least 32 characters); Vercel execution fails closed without it. Do not connect this demo project to a live database or reuse the Arizona Q&A project. Verify signed-out denial and repeat the walkthrough signed in before sharing.
