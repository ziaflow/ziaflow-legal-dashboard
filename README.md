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
