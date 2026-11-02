# SeaGym 0.0.13

Incremental modular offline PWA. Native ES modules, dependency-free build, schemaVersion 4 and preserved storage keys.

Node 22+, Python 3 + lxml. npm ci && npm run build; npm test; npm run build:standalone; npm run test:standalone.

Cloudflare/Netlify ZIPs contain dist with index.html at root. Source_QA ZIP includes source, runnable regression tests and evidence. The standalone HTML uses the same application modules bundled inline. Export a backup before changing origin; import it on the new origin. See README_RU.md, Release_Notes.md, QA_Report.md, Hosting_Guide.md and Android_Test_Checklist.md. Browser/physical Android evidence is distinct from simulated DOM/time/storage checks.
