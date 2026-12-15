# SeaGym 0.0.23

Offline maritime training PWA, native ES modules, dependency-free build.

`npm run build` creates dist; `npm test` runs current regression groups. Node22+. Runtime web assets are entirely local. Backend immutable file uploads use the already pinned @netlify/blobs dependency, separate from the offline frontend.

See Release_Notes.md, QA_Report.md and docs/development/Server_JSON_Export_RU.md. The Netlify Drop ZIP is static; a Functions deploy is separate. Legacy0.0.x test fixtures and historical evidence are retained.
