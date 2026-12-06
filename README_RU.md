# SeaGym 0.0.21

Offline modular PWA. Build `81e07986f01e4578`. Start with Release_Notes.md and QA_Report.md.

- Build: `npm run build` (Node22+, dependency-free static builder).
- Tests: `npm test` —298/298 current groups. Historical superseded UI assertions remain under `npm run test:legacy`, not counted as current release acceptance.
- Preview: `npm run preview`.
- Netlify: upload the **contents of dist** or deploy the supplied Netlify ZIP (index.html at archive root). Source_QA ZIP is for review, not drag-and-drop hosting.

Published source snapshot0.0.21. Production Netlify deployment remains separate. Static Drop does not deploy optional Netlify Functions. See Server_JSON_Export_RU.md before activating server export. Export a JSON backup before replacing an existing deployment; keep the prior0.0.20 backup for rollback.

417 exercise IDs;347 original Master rows unchanged;schema4. Android field checklist: Android_Checklist_RU.md. English/Russian available offline; remaining mixed labels are documented in QA. Current evidence has v0.0.21 prefix; older docs and evidence are historical, not current verification.

Русские изменения: Release_Notes.md. Результаты и ограничения: QA_Report.md.
