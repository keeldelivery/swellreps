# SwellReps 0.2.3

Offline workout PWA for seafarers. Native JavaScript modules, durable local storage, editable actual performance, portable JSON and service-worker updates. Schema4; all427 IDs from0.2.2 retained.

Node22: `npm ci`, `npm run build`, `npm test`; `npm run preview` serves `dist`. Current browser acceptance: `node tests/browser23.mjs`, using installed Playwright/Chromium through PLAYWRIGHT_MODULE and PLAYWRIGHT_EXECUTABLE. `tests/browser-update23.mjs` accepts SWELLREPS_PREVIOUS_DIST for0.2.2.

[Changes](Release_Notes.md) · [Checks and limits](QA_Report.md) · [Russian overview](README_RU.md) · [Server export](docs/development/Server_JSON_Export_RU.md).

GitHub publication was authorized by the owner on2026-12-30. Hosting verification is separate. Server upload credential configuration was deferred by the owner: server uploads are unavailable; local JSON export remains available. The frontend/drop ZIP contains static files; backend functions deploy from source/CI.
