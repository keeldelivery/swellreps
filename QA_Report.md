# SeaGym 0.0.22 — QA

Build `6b5ab6d2034766f7`. Current regressions **322/322 PASS**, including24 new v22 groups. Prior suites retained; v21 package-version assertion now reads package.json instead of hard-coded21. No behavior assertion removed to pass a regression.

30 sequential synthetic generated workouts and18 scenarios on a clone of the owner's20-record export pass. Native production modules, simulated DOM/time/storage/network, plus real Request/Response/crypto with mocked Blobs. These are software checks, not physiological validation.

347 Master Library rows and417 runtime IDs retained; schema4 unchanged. Original20 workout records and source21 baseline297 files verified unchanged. No new runtime dependencies/downloads.

SVG anatomy preview rasterized and visually inspected. **Real browser/mobile geometry, physical Android, screen-off sounds, live Netlify/server deployment NOT RUN**. No installed browser executable was available; no heavy browser download attempted. Android checklist is included.

Static ZIP only deploys frontend. Server upload requires the updated Functions backend and administrative opt-in; no claim it is active. GitHub/production not published by this task.

See tests/results/QA_results.json, Source_Protection_Verification.json and docs/evidence/v0.0.22-release-verification.json.
