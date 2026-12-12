# Morales review rehearsal

One fictional Phoenix-area plaintiff personal injury matter, one internal review of Medical Specials & Damages Summary. The only connected review path uses the original Figma exports. The other proposals and surrounding dashboard controls are illustrations. Never enter real data. No filing, sending, advice, downloads, analytics or live lookup.

## Reproduce the preview

Use a full clone, Node 22 (tested on 22.24.0), npm 11 and CPython 3.12.14 on Linux. From the repository root run

```sh
cd legal-rehearsal
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run build
git diff --exit-code -- preview/templates.mjs preview/assets.mjs
npm test
npm run test:routes
npx playwright install chromium
npm run test:browser
npm start
```

With system Chromium installed, skip the browser install and run `CHROMIUM_PATH=/usr/bin/chromium npm run test:browser`. Visit [the local matter](http://127.0.0.1:4181/). Local startup generates a temporary signing key. Native HTTP and locally emulated Vercel query routing exercise the same Node handler. Browser tests use native HTTP in fresh Chromium contexts at 1280, 390 and 320 CSS pixels with touch emulation on both phone widths. They also check loaded icons, overflow, unexpected requests and download attempts.

The optional offline check needs the existing resolver commit. Run `git fetch origin feat/arizona-legal-qa` if absent, then `python offline_check.py`. This loads six pinned modules in a temporary directory and exercises the resolver with a made-up record and the disabled CourtListener adapter. No authority from that branch enters this preview. See [the backend task and integration boundaries](REVIEW.md).

## Walk through the blocker

1. Reset demo. The simulated paralegal sees a blocked draft. The original citation returns 403 and approval is disabled.
2. Switch to Supervising Attorney and select Review cited draft. Click **EX-03, page 2** in the proposed wording. The read-only page identifies the reason for exclusion. Reload retains the page. Ask the Workbench opens a separate offline disclosure.
3. Return to redaction review, select Paralegal and prepare the redacted copy. The original remains restricted. Evidence & Exhibits shows the separate, prewritten EX-03-RED. A direct paralegal approval request still returns 403.
4. Return to the review as Supervising Attorney. Check the displayed draft and exhibits and simulate approval. Open the watermarked preview. Its exhibit list is EX-01 v1, EX-02 v1 and EX-03-RED v1 only.
5. Back in Human Review Queue, simulate a draft edit. Revisit the preview in this session for 409. The old approval action is stale. Reset returns to the blocked paralegal at revision 1.

The HMAC-signed, 30-minute cookie carries disposable state. The digest covers run, revision, draft text, original, preparation and full exhibit records. Identity, redaction and approval are simulated. A saved old cookie can replay state. Reset and edit only affect the current browser state. Nothing here establishes durable revocation, a complete export or a legal determination.

## Provenance and build boundary

Archive SHA-256 `03309959ddf17f5e013aad124517948b4de11c4cb5fb6b11c9615c2bfdf8efff`. The import commit `813a4d54e58fc45be1deb01ee7d92864ea97f36f` reproduces all six deployment source SHA-1s in the prior protected rehearsal `dpl_HE97NBUvWKMvU9ENuf1KQ51r93Uq`. Its deployment metadata supplied no Git SHA. Keep that deployment for comparison.

| Figma frame | Export | Connected behavior |
| --- | --- | --- |
| 5:6384 Matter Detail | src/matter.jsx | Blocker first, preserved original and separate sample, roles and draft citation |
| 5:8118 Evidence & Exhibits | src/evidence.jsx | Three originals in the custody log, restricted page link, separate derivative row |
| 5:6834 Human Review Queue | src/queue.jsx | Proposal list and detail columns with Medical Specials selected, revision and preview controls |

All three exports matched the frame node-ID sequences (402, 324, 383) and SVG reference sequences. The supplied synthetic source and artwork were approved for this public repository. The 66 local SVGs and five font files stay with the font license notices in assets/. No Figma requests at runtime. The desktop frame structure remains intact. On phones the rehearsal navigation replaces the static sidebar, and the same content stacks with the active draft first.

React and Tailwind render intermediate files into ignored dist/. make_connected.py binds the exported nodes and packages HTML, CSS, local assets and license notices. Commit regenerated preview modules alongside source changes. The Git deployment root is **legal-rehearsal/preview** only. Its six files run the Node function without a Python install. Never serve the repository root or dist/ as the pilot. The root dashboard contains unrelated tracking code.

Use the existing all-deployments-protected Morales project, preview target only, with its existing preview-only MORALES_DEMO_SIGNING_KEY. The handler fails closed on a missing or short hosted key or production environment. Verify the Git source SHA against the draft PR head, then check signed-out protection and repeat the walkthrough signed in. To fall back, use the prior protected deployment directly. No production alias, promotion, sharing link or merge is required.
