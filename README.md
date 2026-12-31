# SwellReps 0.2.4

Offline workout PWA for seafarers. Native ES modules, durable local storage and portable schema4 JSON. All427 previous exercise IDs retained.

Node22: `npm ci`, `npm run build`, `npm test`; `npm run preview` serves dist. Browser acceptance: `node tests/browser24.mjs`, reusing installed Playwright/Chromium via PLAYWRIGHT_MODULE / PLAYWRIGHT_EXECUTABLE. Update acceptance uses the actual0.2.3 build through SWELLREPS_PREVIOUS_DIST.

Exercise cards have local dynamic muscle SVGs; existing primary-group placement is retained. Workout/rest actions, pool feedback and continuous bike/treadmill accounting follow the owner requirements. GitHub publication authorized by owner; see RELEASE_STATUS.json and QA_Report.md.

Publish through GitHub→Netlify CI. No new Netlify/dropZIP is produced from0.2.4. Source Recovery includes backend functions; historical packages stay unchanged. Server uploads require explicit user action but no user code when the server upload opt-in is enabled; read/delete remain private. No secrets are embedded in the app.
