# First backend task — durable reviewer access

Keep this work separate from the presentation. Extend the Node Workbench above the existing Python resolver. Keep the isolated Vercel preview synthetic. A deployment login controls entry to the rehearsal only.

## Entry gate and storage

No independent Legal Pilot project was identifiable in the connected Supabase inventory on 2026-12-12. Two generic project names and health states cannot establish ownership or isolation. Do not connect either. Verify a dedicated synthetic staging project by owner, organization, project ref, region, environment, permitted uses and separation from marketing before adding any keys, buckets, schema or policy. Keep a backend allowlist of the verified ref and fail closed on mismatch. Never use marketing storage, telemetry or production credentials.

1. Authenticate staff on the server. Validate issuer, audience, expiry, session status and MFA. Derive the actor from the session. Resolve active organization and matter membership plus restricted-source grants on every request. Never trust body roles, user metadata or a stale claim. Require recent step-up and current supervising-attorney assignment for approval. Staff can prepare copies only within their grants.
2. Store memberships, revocation time and access epoch in Postgres. Scope records by organization and matter with composite foreign keys. Enforce default-deny RLS and private storage policies in addition to the API. Keep immutable originals and versioned derivatives under distinct object IDs and hashes. Record parent, redaction review, custody and pinpoint. Test hidden text, metadata and thumbnails before treating any derivative as safe.
3. Authorize before retrieval, ranking, snippets, previews, cache hits, bytes or worker output. Saved links identify the object and version only. Proxy each read through a fresh server authorization decision. No reusable storage bearer links. Use private no-store responses, invalidate cached results and outstanding jobs on grant changes, and recheck before releasing bytes. Already copied bytes cannot be recalled.
4. In one transaction check current grants, expected draft revision and ordered exhibit IDs, versions and hashes, then persist reviewer, decision, timestamp and digest. Bind applicable authority snapshots and source restrictions. Serialize against edits and revocation. Reject stale versions with 409 and insufficient scope with 403 or a non-enumerating 404. Invalidate approval on edits, manifest change or loss of reviewer authority.
5. Append protected audit events for grant, revoke, session termination, read allow/deny, derivative preparation, approval/return, invalidation and preview allow/deny. Include UTC time, actor, session reference, organization, matter, object/version, policy version, reason, request ID and digest. No file text, tokens, prompts or signed URLs in logs.

## Required restart test — open

Seed two firms, multiple matters, restricted and ordinary evidence. Give reviewer A two independent sessions and reviewer B a valid independent assignment. Verify both A sessions and B can open the permitted source, derivative and approved preview. Save the URLs, warm search and snippets, and queue a read. Deny cross-firm and unassigned reads from the start.

Revoke A's membership in durable storage and invalidate A's sessions. Repeat both A sessions with old tokens, saved URLs, refreshed pages, fresh sign-in, search, snippets, object bytes, pending jobs and cached results. Repeat after restarting API and worker processes against the same database. Require denial without content or metadata leakage. B must still read their authorized matter before and after restart. If A was the approver, B must obtain a fresh valid approval for that packet. Verify the audit sequence, including denial reasons, and record revision and commands. No download route belongs in the rehearsal.

## Evidence and authority are different records

| Record | Fields and boundary |
| --- | --- |
| Evidence | Matter-scoped exhibit ID, version, hash, source span, page/row/time, derived-from, proposition, support/conflict and reviewer. Example EX-03 v1 page 2 links the draft to the original. Only EX-03-RED v1 can enter the preview. |
| Authority | Public citation, jurisdiction, court, official publisher URL, capture time and hash, pinpoint, version or amendment, effective-from and exclusive end, applicable event and date, treatment, counsel status, reviewer and review date. No approved authority is attached to this exercise. |

Reuse `legal_pilot.authority.resolve` and `CourtListenerDiscovery.search_public_citation` at `a377379b94d729c544d27f4576e52efd7e05d4b9`. Keep Python offline by default. No Firecrawl adapter was identified in that source branch. If separately enabled later, use the bounded public capture path for exact approved official URLs only. Reject arbitrary URLs, redirects outside the allowlist, free text, case names, dates from the matter, identifiers, exhibits and prompts. Use only normalized public citations for legal MCP/API discovery. Never forward browser tokens. Discovery results remain leads. Resolve the applicable event and interval locally against pinned official snapshots and send changes to counsel. No automatic substitution or live rule conclusions.

Keep each of these application tests open until the actual app blocks approval and release with the correct reason and a supported control passes. Historical or offline tests cannot close them.

- [ ] Absent, undocumented or unverified authority, including unsettled treatment
- [ ] Genuine authority with wrong version for the relevant event
- [ ] Missing pinpoint for a material fact or legal proposition
- [ ] Conflicting evidence without human resolution

## Separate private synthetic Docs handoff — design only

A private, assigned-reviewer-only Docs record could contain the following one proposal. Create nothing automatically.

| Field | Proposed value |
| --- | --- |
| Proposed draft | Morales synthetic rehearsal, Medical Specials revision 1. The fictional billing summary records an ER assessment. |
| Sources | EX-03 v1 p. 2 restricted reference, EX-03-RED v1 p. 2 separate sample, EX-01 v1 p. 3 and EX-02 v1 row 44 for context. Use permission-checked references only. |
| Assigned reviewer | Demo supervising attorney, with a demo paralegal as preparation owner |
| Next step | Inspect the page and separate sample in Workbench. Approve the exact version there or return it for correction. No decision from Docs grants access or approval. |

An agent may propose the record for human review. No mailbox monitoring, import, write, invite or send. The manual Docs Agent read and approved edit provide no evidence of live Mail-to-Docs intake. Keep intake and follow-up in their own workstream.

Before any real matter, require counsel review of sources and versions, two-tenant denial proof, vendor and privacy approval, recovery and legal-hold drills, incident ownership and explicit firm authorization. These remain future gates.
