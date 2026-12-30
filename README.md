# SwellReps 0.2.2

Offline workout PWA for seafarers. Native JavaScript modules, local durable storage, editable actual performance, JSON backups and a service worker. Schema4;427 exercise IDs, including all426 from0.2.1.

Use Node22.22.1. Run `npm ci`, `npm run build`, `npm test`; `npm run preview` serves `dist`. Real-browser checks use an installed Playwright/Chromium via PLAYWRIGHT_MODULE and PLAYWRIGHT_EXECUTABLE; `node tests/browser.mjs` checks the basic flow, `node tests/ui22-browser.mjs` checks the patch UI. `tests/browser-update22.mjs` accepts SWELLREPS_PREVIOUS_DIST for the released0.2.1 build.

[Changes](Release_Notes.md) · [Validation and limits](QA_Report.md) · [Russian overview](README_RU.md) · [Netlify configuration](netlify.toml).

The backend export remains opt-in. Do not put server secrets into the frontend. Netlify frontend/drop ZIP and function deployment are separate. Existing local data and old IDs remain intact; retain a pre-update backup when testing rollback.
