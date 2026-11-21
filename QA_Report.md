# SeaGym 0.0.17 — local verification, 2026-11-21

Build `e4a427c2c246a368`. Netlify ZIP:241728bytes, SHA256 `e59fb651b56784a4479d7237927d115f2ed038f1d4370cd070ffef058ff09f42`. All36 ZIP files byte-match dist; generated build-info hashes verified. GitHub publication authorized after owner archive review; no Netlify deploy performed.

- `npm run build`: PASS.
- `npm test`:207/207 current regression groups PASS, including29 new0.0.17 groups. Production ES modules run with simulated DOM/time/storage; PWA uses simulated CacheStorage/clients. Not physical training evidence.
- `node tests/language-packs.test.mjs`:3/3 PASS in an isolated copied build. Adding a JSON-only locale registers automatically; missing text/instructions fall back; duplicate codes fail.
- Exercise source: every file under src/exercises is byte-identical to0.0.16;347 Master rows,406 unique runtime IDs. New catalog records:0.
- Schema4 roundtrips, old fixture imports, atomic rejection, logged-work preservation, clock discontinuity, opt-out and conditional progression gate covered. All bundled test fixtures remain unchanged. No original assets changed.
- Four superseded assertion sites updated: backup filename/appVersion to0.0.17; two expectations of collapsed logged sets now require visible logged sets; obsolete completion notice now requires its absence plus Finish availability. All assertions about actual values, identities, schema and persistence remain. Historical test:legacy retained separately and not claimed current PASS.
- Browser acceptance: NOT COMPLETED. CUA creation returned browser-session mismatch. Installed Vivaldi isolated headless test failed (SIGSEGV/timeout); no browser was downloaded. Older v16 screenshot evidence is retained under its original names and does not validate v17 layout.
- Physical Android/Vivaldi: NOT RUN. Screen-off audio, warning countdown, keyboard, narrow layout and real PWA update need owner checks. See Android_Checklist_RU.md.

No new network dependency or cloud analytics. Current build is a test candidate, not a claim of complete physical acceptance.

Detailed evidence: tests/results/QA_results.json, v17-native-results.json, language-pack-results.json, docs/evidence/v0.0.17-release-verification.json. Full application code delta: docs/evidence/v0.0.17-file-diff.json.
