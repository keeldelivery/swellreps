# SeaGym / SwellReps 0.0.17 — audit release

Incremental update of 0.0.16. Offline Netlify PWA; no runtime dependencies or cloud backend. Authorized for publication to GitHub main on2026-11-21. Netlify deployment is separate; physical Android acceptance remains pending.

## Run

Node 22+ and the existing Python 3/lxml test adapter are used. No package or browser download is necessary.

```sh
npm run build
npm test
npm run preview
```

`dist/` is the complete deploy directory. For manual Netlify upload, use the supplied Netlify ZIP with index.html at its root. Keep the existing site address to retain browser storage; export JSON before updating.

Current evidence: QA_Report.md, tests/results/QA_results.json and docs/audits/v0.0.17-implementation-audit.md. Older v16 screenshots are historical evidence, not screenshots of v17. Physical Android and v17 real-browser acceptance remain unverified.

## Architecture

Existing core/engine/exercises/sessions/storage/ui modules remain. New pure modules: engine/performance.js, core/watchkeeping.js and sessions/performance-observation.js. Optional profile settings retain ordinary Log Set workflow. See docs/development/v0.0.17-architecture.md and docs/development/Language_Packs.md.

SchemaVersion4 and all406 exercise IDs are retained; original exercise source files are byte-identical to 0.0.16. Do not rewrite workout originals using chat corrections. Existing private fixtures support regression tests but never enter dist.
