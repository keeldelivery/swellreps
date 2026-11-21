# SeaGym / SwellReps 0.0.16

Current audit candidate, incrementally based on 0.0.15.1. Offline, local-first Netlify PWA; no runtime dependencies or cloud backend.

## Run and verify

Use Node 22+. The repository has no npm dependencies; dependency/browser downloads are unnecessary.

```sh
npm run build
npm test
npm run preview
```

Tests use Node and the existing Python 3/lxml DOM adapter. `tests/v16-native.test.mjs` runs the real production ES modules with simulated DOM/time/storage. The historical `npm run test:legacy` suite is retained separately because some assertions describe superseded product UX. `tests/v16-history-audit.cjs` optionally reads backups from `SEAGYM_AUDIT_ASSETS` (default `../assets`); it does not alter them. No private backup is bundled into production assets.

## Source map

- `src/core`: profile, daily readiness, localization and optional body-metric validation.
- `src/engine`: eligibility, dose, duration, progression and history-balanced composition.
- `src/exercises`: original library, 347-row Master Library, instructions, side/environment policies and conditioning extensions.
- `src/sessions`: timers, actual sets, replacements, resumable workouts and one-action finish.
- `src/storage`: schemaVersion 4, backup validation/import and atomic recovery.
- `src/ui`: screens, controls and body measurements; `src/styles`: presentation.
- `tests`: runnable regressions; `docs/evidence/v0.0.16`: release evidence.

See [Release notes](Release_Notes.md), [QA report](QA_Report.md), [Android checklist](Android_Test_Checklist.md) and [v16 implementation/audit guide](docs/audits/v0.0.16-implementation-audit.md).

## Deploy on Netlify

Upload `releases/0.0.16/SeaGym_v0.0.16_Netlify.zip`, or build and publish `dist`. The ZIP has `index.html` at its root and contains production files only. Keep the same site address to retain browser storage; export JSON before moving to a different site or device. Do not upload the entire source directory as a drag-and-drop deploy.

Old deploy copies are removed from the current GitHub tree, while prior commits, audit material, fixtures and user-supplied assets remain. Local releases through 0.0.15.1 are preserved outside this directory.

## Audit limits

Automated tests and plan simulations are not physical Android tests or proof of physiological recovery. Locked-screen audio, vibration and keyboard/touch interaction on the user's Vivaldi device need the Android checklist. Current EN/RU UI does not translate English exercise instructions.
