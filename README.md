# SeaGym / SwellReps 0.1.0

Offline-first maritime fitness PWA with equipment/zone/sea-state selection, recorded-work progression and temporary return dosing after breaks. English, Ukrainian and Russian; canonical SI storage with US display units.

Local release candidate; not a production deployment. Run `npm run build`, `npm test`, and `npm run preview`. Netlify publishes `dist` and deploys `netlify/functions` from the same source. A static ZIP cannot update Functions.

Read Release_Notes.md and QA_Report.md. Storage/backend migration and rollback: docs/development/V1_Data_and_Backend_RU.md. Preserve a v23 JSON backup before upgrading. Physical Android acceptance is separate from automated checks.
