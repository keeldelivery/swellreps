# SeaGym0.0.20 — deployment

For static Netlify upload, unpack SeaGym_v0.0.20_Netlify.zip and upload its contents (index.html at root). This installs the offline PWA, not server Functions.

For optional server exports, deploy the full source via Git/CLI with publish directory dist and functions netlify/functions. Follow docs/development/Server_JSON_Export_RU.md and configure the two distinct secret tokens there. Do not put secrets in Git or client code.

Local validation: Node22, npm run build, npm test. No frontend dependency installation is needed. Runtime works offline after initial cache preparation. Keep an exported JSON and v19 ZIP before updating. See Android_Checklist_RU.md and QA_Report.md.
