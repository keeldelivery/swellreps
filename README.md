# SeaGym 0.0.22

Offline maritime training PWA. Current tested build: **6b5ab6d2034766f7**.

- [Netlify ZIP](releases/0.0.22/SeaGym_v0.0.22_Netlify.zip)
- [Release notes](Release_Notes.md), [current publication status](CURRENT_RELEASE.json), [QA](QA_Report.md)
- [Requirements and decisions](docs/releases/v0.0.22-requirements-ru.md)
- [Android acceptance](Android_Checklist_RU.md) — physical testing pending
- [Server export setup](docs/development/Server_JSON_Export_RU.md)

322/322 current regression groups,24 new v22 groups;30 synthetic workouts,18 owner-history scenarios.417 existing exercise IDs,347 Master rows,schema4 preserved. These are software tests, not physiological validation.

Node22+: `npm run build`, `npm test`. No added dependencies; client remains offline. Netlify Drop deploys the static client only. Automatic-key server uploads require separately deployed Functions, administrative upload enablement and a private owner read token. This GitHub update does not deploy or activate Netlify.

Historical evidence and audits are retained. Local packaging notes/QA were frozen before this publication; CURRENT_RELEASE.json is the current publication status. Previous release ZIPs remain in Git history and local rollback storage.
