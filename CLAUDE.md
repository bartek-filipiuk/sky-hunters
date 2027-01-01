## Mapa terenu (2027-01-01)

### Architecture
Static distribution in dist/ is the editable source. Load classic deferred scripts in index.html order.
The optional API in scripts/api.cjs uses PostgreSQL. Read docs/BETA.md before configuring it. Only serve dist/. Keep Polish UI strings and English code comments.

### Critical flows
- app.js boot → world.js globe → travel.js zoom → map.js openPlan → assets/terrain/<id>.json.
- Wheel and pinch use geographic anchors across the globe and world map. Globe camera counts and world map clusters share map.js cameraGroups. Keep the guided + route separate.
- map.js → panorama.js → prepared local views or optional public imagery. Keep the two sources distinct.
- play.js begin → optics.js render → model.js sceneScore → play.js results → storage.js IndexedDB transactions.
- scripts/terrain/sites.json → scripts/media.cjs → staged terrain in .work/. Match by ID.

- atlas.js → credited still or panorama crop → play.js startFinder → local practice only. Keep camera pins separate from landmark coordinates. See docs/MISJE.md.
- scripts/discover.py → live Commons rights checks → .work/places/preview → npm run pilot → atlas.js → map.js and world.js. Use --append to preserve the queue. Only approved, free sightseeing entries with commercialUse set to false belong in dist/places. See docs/WORLD-ATLAS.md.
- scripts/review.html → browser-local decisions → scripts/release_places.py → repeat rights checks on changed photos → dist/places. Keep the queue on the loopback pilot only.
- campaign.js → city guide, local XP, UTC streaks and badges.
- editor.html → editor.js → exported JSON → play.js → projectQuest in scenery.js. Keep imported content out of rankings.
- community.js → consent-gated Umami events on the production origin only. Keep URL parameters, player identifiers and photos out of analytics.
- community.js → same-origin /api/ → scripts/api.cjs → PostgreSQL. Use the shared model to recalculate scores.

#- Production runs the Dockerfile behind a TLS proxy, with the API and static files on the same origin. Check /healthz and docs/BETA.md before a release.

## Conventions and pitfalls
Use data-act dispatch in app.js and play.js. Preserve the last drawn pose at shutter time.
Keep the original legacyIds mapping stable. Use m.id for geography and m.key for saved progress. Never treat a local score as verified. Do not fetch tiles in bulk.

### Adding features
For missions start with docs/MISJE.md. Test point selection, globe transitions and album recovery.
For rendering changes verify both orientations, keyboard controls and the Canvas fallback.

### Verification
- npm test — syntax, references, 60 quests at 20 locations and 648,000 scoring samples.
- npm run test:full — also checks terrain, decodes all prepared panoramas and tests the offline photo importer.
- npm run audit:places — online source checks for the entire release, with private reports in .work/places/rights/.
- npm start -- --port 49173 — local preview at http://127.0.0.1:49173/.
- python3 scripts/browser-test.py 49173 — Chromium, isolated storage and simulated third-party outages.
- node scripts/api-test.cjs --load — isolated schema on a dedicated local test database.
