# SwellReps 0.2.1

Offline-first maritime fitness PWA. Release publication authorized by the owner on 2026-12-29. The deployment result is tracked separately.

Run `npm run build`, `npm test`, and `npm run preview`. The build itself needs only Node 22+. Netlify Functions require the locked dependencies; deploy frontend and Functions together. A static ZIP does not update Functions.

Read [release notes](Release_Notes.md), [test evidence](QA_Report.md), and [data/rollback notes](docs/development/V1_Data_and_Backend_RU.md). Export a full JSON before upgrading. Schema4 and all previous exercise IDs are retained. Physical Android acceptance remains separate from Chromium automation.

Browser checks: `node tests/browser.mjs`, `node tests/browser21.mjs`, `node tests/browser-update21.mjs` with installed Playwright. Set PLAYWRIGHT_MODULE for an external module path; SWELLREPS_PREVIOUS_DIST selects the released 0.2.0 dist for the last scenario. Every browser check uses an isolated profile and temporary local files.
