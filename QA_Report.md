# SeaGym 0.0.15 QA — 2026-11-07

Release `40c9a24f84aad100`. Current release suites **139/139 passed**. Runnable locally: Node22+, `npm run build`, `npm test`; no npm install, downloads or network dependency required.

## Automated evidence

- v12-tests.cjs: 31/31 — Node VM, simulated DOM/time/storage; not browser or physical Android
- v13-tests.cjs: 23/23 — Node VM / simulated DOM, clocks and storage; not Android or browser rendering
- v13-1-tests.cjs: 17/17 — Node VM simulated DOM/time/storage; not physical Android or real browser
- v14-tests.cjs: 4/4 — Node VM simulated DOM/time/storage; not a rendering browser or physical Android
- v15-native.test.mjs: 23/23 — Actual production native ES module graph; simulated DOM, storage, clock and audio. Not physical Android.
- web-flows.cjs: 12/12 — Node VM / lxml simulated DOM and clocks; not physical Android
- native-modules.test.mjs: 7/7 — Actual compiled production native ES module graph and PWA client imported by Node, simulated DOM/registration/storage; not a browser
- pwa.test.mjs: 22/22 — Service worker production code in Node VM with real Request/Response, simulated CacheStorage and clients; not a browser

The new v15 suite imports the ACTUAL compiled native ES module graph, not the flattened legacy adapter. It covers Replace/Add with missing inventory, cancel and exit, replacement preserving original logged work, typed and running/paused/per-side target adjustments, preparation, countdown zero-stop, reset then timed logging/rest, actual-time corrections, current-set disclosure, daily reset preserving active workouts, explicit progression from12 to13, incomplete-work restraint, legacy count scope, language persistence, all396 instruction entries, per-set original prescription retention, six-history real export import, and atomic rollback on storage failure.

Existing current suites remain; intentionally updated assertions cover new progression, per-side March, authored structured instructions and version15 export. Source-audit comparison now exempts ONLY intentionally changed instruction/count fields; original identities, equipment and other protected legacy fields remain compared. Original0.0.14 tests remain untouched in its rollback folder. Historical `test:legacy` contains superseded product expectations and is retained, not represented as all-green current coverage.

Source audit:347 master rows,396 unique runtime IDs; original CSV byte-identical; schema4; native local imports resolve; deterministic build; no runtime CDN or private test histories embedded in dist. Hash diff: Source_Protection_Verification.json. All static archive files are compared byte-for-byte after packaging.

## Real browser smoke (separate evidence)

Used the existing Codex in-app browser against127.0.0.1 with synthetic test data only. No browser/package download. Confirmed Russian onboarding, profile language switching/reload persistence, Generate, Replace open/cancel and usable controls afterwards, typed8:00, +5 target8:05 while remaining changes only5, timed log followed by rest, live +10 rest adjustment, three rest controls in one row, preserved Porthole, finish/review/save, and safe PWA update after saving. Checked320/360/390 CSS target widths for horizontal overflow; none observed. Captured inline views of active timer and rest panel. UI smoke uses desktop browser rendering, NOT Android hardware.

Browser smoke is not counted into139 simulated regression groups. Recheck final touch-target polish and release hash in tests/results/browser-smoke-v15.json. Full browser offline/network interception automation is not claimed; service-worker policy and precache coverage are covered by automated tests.

## Not tested physically

Android/Vivaldi installation, content://, hardware screen lock/background alarm timing, physical exercise technique and real Netlify deployment. Android_Test_Checklist.md is pending. Browser alarms cannot be guaranteed while the OS suspends audio.

## Content evidence limits

English pack contains396 entries,55 sources,74 editorial flags.300 entries adapt a movement family; not396 exact externally demonstrated variants. Existing research artifacts under content/exercises describe the original v14 authoring stage. App now overlays v15 per-side wording; historical units remain. Unsecured-foot Nordic presents only a do-not-perform warning. Static-stretch rep presets and ambiguous composite variants remain explicit catalog follow-up items rather than guessed historical conversions.

All work/build/tests performed locally. Previous0.0.14 Netlify archive hash unchanged. No GitHub upload or hosting deployment.


GitHub review copy: the new private fixture is replaced with a labelled anonymized six-session derivative; see tests/PRIVATE_FIXTURES.md. Source/build inputs are identical to the local release; only the new fixture path/descriptions differ. Repository tests rerun separately.
