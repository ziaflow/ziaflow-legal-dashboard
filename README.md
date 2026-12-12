# ZiaFlow Legal Pilot

Synthetic frontend preview only. Never enter client data. Nothing is filed, sent, signed or uploaded. All counts and audit rows are examples. The approval flow is a simulation for internal preview only.

## Run

Use Node 22 or 24. Run `npm start` and open http://127.0.0.1:4180/. The server exposes only the pilot and explicitly selected simulation endpoints. Do not serve the repository as static files.

Run the browser checks locally.

```sh
npm ci
npx playwright install chromium
npm test
```

Set `CHROMIUM_PATH` to use an existing Chromium installation. Set `ROUTER_TEST=1` to exercise the API adapter locally. The default suite checks the demo navigation, search, phone layout and simulated review. Optional `CLICK_ALL=1` visits all 16 routes and clicks their visible prototype links. The original 246-action inventory describes the full design before demo filtering.

## Scope

- The connected Welcome frame opens at `/`. See [the source inventory](pilot/routes.json) for all 16 linked screens, 246 prototype actions, duplicates, missing destinations and authored dimensions. Application URL paths are implementation choices.
- [Screen data](pilot/screens.json) stores Figma node geometry, text runs, paints and shared vector paths. The renderer builds selectable text, links and controls. The sole image fill is the Welcome courthouse. Reference screenshots are excluded.
- At 760 CSS pixels and below, the app offers a mobile reading and navigation adaptation. The source mobile frame is empty. Desktop preserves the authored 1280-pixel layout and may scroll horizontally at intermediate widths.
- Home, navigation and search expose Cases & Matters, Evidence & Exhibits, Human Review Queue, Research & Authorities and Client Intake. Other screens remain available by direct URL. Individual matters are accessible through search and case records.
- Use Cases & Matters to choose a synthetic matter. Morales opens the authored detail. The remaining five records use summary cards and have no linked exhibits. Use the slash key to search for screens or matters. Filters cover the supplied rows only.
- Select Review blocker or the Medical Specials proposal to prepare the sample copy, inspect page 2 as the simulated attorney, approve, view the watermarked packet and edit to invalidate approval. The original queue opens on Liability Chronology as designed. The dialog shows current simulation state. The surrounding authored metrics remain static.
- [The separate rehearsal](legal-rehearsal/README.md) stays intact. Its signed, expiring demo cookie and version checks power the review flow. Role switching simulates access. It provides no real authentication, storage, legal workflow or audit service.
- Unsupported modules and external actions are unavailable. Task checks are in memory. Saved policy controls use session storage for display and cannot change review safeguards. Integration, filing, calendar sync, messaging, AI, intake changes and permanent record edits are disconnected.

## Deployment

Use an authenticated, protected Vercel preview only. Use the root configuration with the API allowlist and the minimal public directory. Configure a dedicated sensitive preview-only `MORALES_DEMO_SIGNING_KEY` of at least 32 characters for the review simulation. Production requests fail closed. Keep the existing rehearsal project and its configuration separate.

## Local synthetic intake

The optional loopback server adds a fictional follow-up to DEMO-01 in **Client Intake**. It uses Node 24's built-in SQLite and a disposable local reviewer account. The standard server and Vercel adapter leave this feature off. There is no hosted Supabase connection, inbox, upload, outbound delivery, conflict clearance or approval action for this draft.

Run with Node 24 and the existing dependencies. Choose a throwaway password of at least 16 characters. Do not reuse an account password.

```bash
read -rs -p 'Disposable fixture password > ' PILOT_LOCAL_PASSWORD
PILOT_LOCAL_PASSWORD="$PILOT_LOCAL_PASSWORD" npm run start:intake
unset PILOT_LOCAL_PASSWORD
```

1. Open http://127.0.0.1:4181/intake and sign in as the local reviewer. Choose **Open message** and inspect the two fictional attachments.
2. Select **Prepare for attorney review**. This saves one pending item with a prewritten summary and unsent follow-up. Preparing it again returns the same record.
3. In **Human Review Queue**, choose **Review follow-up** or the **DEMO-01** proposal. Each summary point opens its message or attachment excerpt. The separate role selector controls only the existing simulation.
4. Close the dialog and sign out. Open http://127.0.0.1:4181/queue in a fresh browser profile and sign back in. The item identifier, source text and draft should match. Sessions expire after 30 minutes or when the server stops. The fictional records remain in the ignored `.local-intake/reviewer.sqlite` file.

Run `npm run test:intake` with the same Chromium setup as above. The focused test uses a temporary database, signs out, restarts the server, and checks a fresh browser context. It also checks access denial for another local account and isolation from the Vercel adapter. This tests local persistence only. Hosted acceptance requires a verified, dedicated Legal Pilot Supabase project with reviewer-scoped records, private attachments and a fresh authenticated session on the protected preview.

## Hosted synthetic intake

On the intake branch the Vercel function uses the verified Zia Legal project only. Set PILOT_PUBLISHABLE_KEY to its publishable key. The browser uses same-origin endpoints with a secure HttpOnly session cookie. Requests to the database and private Storage run as the signed-in user. No service key is needed. The local server and its SQLite fixture remain separate.

The migration in db/migrations was applied to the dedicated synthetic database. Provision the private pilot-demo-01 bucket with report.txt and discharge.txt from the two synthetic excerpts before use. Provision confirmed test accounts in Supabase Auth without invitations. Assign only the authorized UUID in pilot_private.grants for DEMO-01. Neither a role picker nor user metadata creates access.

From Client Intake sign in, open the message and prepare it for review. The stored summary and follow-up are prewritten. The queue accepts one unsent row per matter. Signing out invalidates the session. Sign back in from Human Review Queue to reopen the saved draft and its three citations. The separate Medical Specials simulation remains preview-only. No external delivery or real intake is supported.
