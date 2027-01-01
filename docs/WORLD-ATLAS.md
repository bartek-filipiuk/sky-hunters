# World Atlas roadmap

Visitors can discover places without starting a round. A pin identifies the subject of the photo. A camera position needs separate evidence. A place may have a panorama, a quest, both or neither.

**Current milestone** · The static catalogue contains 350 free sightseeing places across 60 countries. The first 200 covered 30 countries. The third release adds five places per country in 30 more countries across six continents. Each has a Polish visual clue, a credited photo, a thumbnail and a report link. The next target is 550 places across 100 countries, prioritising the Caribbean, Central Asia, Africa and the Balkans.

## Milestones

| Stage | Places | Photos | Regular missions | Exit criterion |
| --- | ---: | ---: | ---: | --- |
| Baseline | 30 practice frames | 30 frames | 60 | Existing albums, scores and camera positions remain usable |
| Local pilot | 300 candidates | 300–500 | 60 | Reproducible import and a working globe, map and Atlas |
| First release | Up to 100 approved | At least one per place | 60 | Every item checked, rollback rehearsed |
| Geographic expansion | 200 | 200 | 60 | 30 countries represented on the globe, map and Atlas |
| Third release | 350 | 350 | 60 | 60 countries, report links and free sightseeing policy |
| Global MVP | 2,000 | 3,000 | 100 | Regional coverage reviewed, viewport delivery and load tests pass |
| Larger catalogue | 10,000 | 15,000 | 300 | Incremental imports, review capacity and delivery costs measured |
| Long term | 50,000+ | 100,000+ | 1,000+ | Expand only while quality and operating costs stay acceptable |

These figures are planning targets. Count published places separately from candidates. Move from countries to continents, prioritising underrepresented regions before increasing density.

## P0 — local pilot

- [x] Keep sightseeing independent of timed practice, daily rotation, albums and rankings. Preserve existing IDs.
- [x] Discover candidates by country and category through Wikidata. Save QIDs, subject coordinates and file references. Throttle requests, retry transient failures and cache successes.
- [x] Read attribution and licence metadata from Wikimedia Commons. Download bounded JPEG previews. Strip metadata, resize to WebP and generate thumbnails.
- [x] Filter by geography, image size, aspect ratio, source host, credit and licence. Deduplicate QIDs and source fingerprints. Rotate categories and countries.
- [x] Generate short Polish descriptions with distance and bearing. Include a measurement only for a supported unit and a single value at the best available rank.
- [x] Support editorial exclusions and featured subjects. Show credits, source links, a map action, search and sightseeing filters. Append 36 cards at a time. Load full photos on demand.
- [x] Stage 30 places each for Iceland, Japan, Poland, New Zealand, Brazil, Canada, South Africa, Italy, Australia and Chile.
- [x] Test mobile and desktop layouts in Chromium, globe groups, map pins, deep links, malformed data, offline fallback, repeated imports and cursor and pinch controls.

## P0 — before publishing

- [x] Compare the first 100 selections with their photos and Commons descriptions. Check the mapped subjects, revise names and categories and write a distinct visual clue for each picture.
- [ ] Check geographic precision against an independent source, especially for borders and islands. Independently verify measurements before quoting them.
- [ ] Flag near duplicates by location and visual similarity, including existing game assets. Replace poor images and hold sensitive sites.
- [x] Recheck each selected source fingerprint, creator, declared restrictions and licence against live Commons metadata at export. Include the file title, source link, author, licence link and conversion notice.
- [x] Screen live Commons metadata and structured rights statements before downloading or reusing a cached image. Archive the revision, fingerprint, credit and decision for each check. Hold ambiguous sources regardless of score.
- [ ] Review additional rights and individual terms before commercial distribution. Commons metadata can be inaccurate and the structured statements can derive from the same description.
- [x] Export approved rows and their exact image pairs, generate credits, link the contact page and allow explicit withdrawal.
- [x] Support a read-only audit of all released photos.
- [ ] Schedule monitoring for broken links and upstream attribution changes.
- [ ] Publish a versioned snapshot with a previous version ready for rollback. Verify the default build cannot serve drafts. Test on a physical phone, slow connection and failed image requests.
- [ ] Measure how often visitors open another place, move to the map and start a round. Compare with the baseline before expanding.

## P1 — quality, coverage and operations

- [x] Build a local review queue with thumbnails, source links, reasons, approval, rejection, corrections and withdrawal. Reject stale exports.
- [ ] Schedule rechecks of the approved files and their terms.
- [ ] Rank photo appeal, technical quality, tourism interest, regional novelty, completeness, quest potential and panorama availability. Try weights of 30, 15, 15, 15, 10, 10 and 5 respectively. Calibrate proposed thresholds of 85 for featured, 70 for standard and 50 for manual review on reviewed samples. Keep rights checks independent.
- [ ] Add region quotas, multilingual aliases, second photos and missing categories such as beaches, deserts, monuments, bridges, skylines, viewpoints, rock formations and temples. Evaluate source-grounded copy generation with factual checks.
- [ ] Evaluate partial Wikidata dumps for larger exports. Pilot OpenStreetMap for missing viewpoints and track its attribution separately. Check Panoramax coverage and terms before connecting verified 360° routes.
- [ ] Move approved images to S3-compatible storage such as R2 with cacheable URLs. Add a PostgreSQL spatial index, viewport queries, clusters and paged search before exceeding the 1,000-row client limit.
- [ ] Run a realistic test with 1,000 concurrent players. Record p95 latency, errors, database connections, cache hit rate, memory and bandwidth. Set budgets from the measured baseline.
- [ ] Schedule discovery as a separate Coolify job. Add a single-run lock, daily quotas, source change checks, retry limits, alerts, incremental updates and an import history. Preserve the last good release on failure.

## P2 — travel, quests and distribution

- [ ] Publish stable country and place pages with original editorial value, share previews, a sitemap and links to the globe. Keep thin or unreviewed pages out of search.
- [ ] Curate themed collections, regional itineraries, a random destination and daily photo challenges. Measure repeat visits and conversions with opt-in analytics.
- [ ] Suggest quests for strong photos. Have an editor verify the camera, bearing, skyline, target, time window, zoom and scoring on different screen ratios before activation.
- [x] Reserve imported places for free sightseeing. The site operator excludes any place with third-party imagery from advertising, sponsorships, affiliate placement and paid content. This product policy does not change the original photo licence. The importer sets `commercialUse` to false. Release and runtime validation require this exact value. Keep future commercial collections separate and use only first-party material.
- [x] Offer an email draft for each photo and place. Include the public place link and source, without player data. Hold uncertain rights before import regardless of reporting options.

## Reproduce the local pilot

Use Node and Python 3 with Pillow from the [project setup](../README.md). Activate the virtual environment before running the importer. Run one import at a time.

```sh
npm run discover
npm run pilot -- --port 49186
```

Open [the Atlas](http://127.0.0.1:49186/#atlas) or [Gullfoss](http://127.0.0.1:49186/#atlas=Q38519). For a smaller trial, `npm run discover -- --country PL --limit 10` replaces the local preview with one country. Run the default command again to restore all ten. The limit is per country. An incomplete run leaves the previous index in place. The ten-country pilot remains the default. To explore selected countries from the expansion, pass one or more country codes and a smaller sample size.

```sh
npm run discover -- --country US KE IN MX ID PE MA CN NO AR TZ PH TR CO TH MG ES VN ET KZ --limit 5
```

To extend an existing queue, use `npm run discover -- --append --country GH SN --limit 5`. The limit counts new places per country. The importer skips existing subjects and photos in the queue and release. It writes the preview index only after every requested country has enough candidates. Without `--append`, the command builds a new local candidate list. Selection depends on source availability and the cache. The reviewed public catalogue is preserved across discovery runs. The preview supports up to 1,000 records. Large countries use a narrower category query to limit source processing.

- Ranking uses sitelink count, Commons quality categories and image width within each place type. For up to three subjects without an eligible primary photo per country, the importer tries up to 15 files from the Commons category linked by Wikidata. Check every selected image visually. A category may include unrelated views.
- `scripts/places-review.json` lists featured and excluded QIDs. A preferred file in `photos` goes through the same checks as a Wikidata suggestion. A manual source check in `sources` requires a matching file fingerprint, Commons page revision, creator, attribution and licence. Keep the evidence URL with the review. Any author site must be a reviewed domain.
- `.work/places/cache/` stores Wikidata results and measurements. Move `PL.json` and `PL-facts.json` aside to refresh Poland. The importer ignores legacy `*-commons.json` files.
- Each search checks live Commons metadata, declaration of origin, warning categories and structured [licence](https://www.wikidata.org/wiki/Property:P275) and [copyright status](https://www.wikidata.org/wiki/Property:P6216) statements. Accept CC0 or CC BY / BY-SA 2.0, 2.5, 3.0 and 4.0 with a matching URL. Hold unsupported, conflicting or incomplete records before fetching images. Only inspect the supplied metadata. Never follow arbitrary source URLs automatically.
- `.work/places/rights/` stores dated JSON reports for searches, release checks and audits. Inspect `passed: false` and `reason` before reviewing a replacement. Preserve this private directory with editorial backups. Run `npm run audit:places` to compare the complete local release against Commons. A mismatch exits nonzero and leaves the catalogue unchanged.
- `.work/places/*-batch.json` contains selections and rejection counts. Coarse geographic windows can miss offshore territories or admit disputed locations.
- `.work/places/preview/` holds the generated index and WebP pairs keyed by the Commons source fingerprint. The local pilot binds to loopback. Standard builds serve only `dist/`, which holds the reviewed release.
- `npm run test:full` runs offline checks. Run `python3 scripts/browser-test.py 49185` against `npm start -- --port 49185` to verify the default game with a simulated catalogue.

## Review and prepare a release

1. Run the pilot, then open [the local review queue](http://127.0.0.1:49186/review.html). The private queue compares the preview to the current release in `dist/places`. Use the same origin and one browser tab. Decisions stay in local storage.
2. Check the location, file, attribution and rights using the linked sources. Correct the name, category and Polish caption. Approve only after checking the photo. Rejection, correction requests and withdrawals require a reason. Only an explicit withdrawal removes a live entry.
3. Download the decisions using **Pobierz decyzje**. Store the file outside Git. Run `npm run release:places -- /path/to/atlas-review.json` with that local export. Stale source or release records require a fresh review. Refresh the panel after each export has been applied.
4. The command prepares local files only. It checks changed items against Commons, decodes images and replaces the index after validation. Private notes stay outside the release. Review the diff, run both test suites above, check `/#atlas` on the standard server and verify that `/review.html` returns 404.
5. Version the complete `dist/places/` directory together. After a deployment check `/healthz`, the public catalogue, credits and a photo deep link. To roll back, select the previous successful application version in Coolify. There is no database migration in this release.

## Pilot measurements

A snapshot of 2,313 source rows yielded 849 eligible candidates before the final selection. The preview has 300 distinct QIDs, coordinates and photo fingerprints across ten categories. Of 300 Polish captions, 214 include an additional measurement. The 300 full images use 72.44 MB, the 300 thumbnails 5.84 MB and the index 155,554 bytes.

In one local Chromium run, the first visible photo decoded after 510 ms at 390 px and 499 ms at 1,280 px. At that point the browser had requested 11 and 24 catalogue thumbnails respectively and zero full catalogue photos. These observations describe local emulation only. Production performance and editorial accuracy still need verification.

Source references for maintainers include [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access), [MediaWiki image information](https://www.mediawiki.org/wiki/API:Imageinfo) and [Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia).
