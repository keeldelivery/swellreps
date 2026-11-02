# Private fixture requirements

These existing fixture paths are intentionally not committed:

- tests/fixtures/SeaGym_0.0.10.5_backup_2026-10-29.json
- tests/fixtures/SeaGym_0.0.10.6_backup_2026-10-30.json
- tests/legacy/onboard-2026-10-25.original.json
- tests/legacy/onboard-2026-10-29.original.json
- tests/legacy/onboard-2026-10-30.original.json

The owner retains the original files locally in the versioned project. To run the entire unchanged historical regression set locally, place authorized copies at these ignored paths. Never upload them just to make CI green.

The native-module, PWA, v12/v13 and standalone suites do not require these personal exports. The engine suite also uses synthetic history. Some other suites, including web-flows, read real-history fixtures and will not complete without them. A missing fixture is a test prerequisite failure, not a reason to silently skip, fabricate, or weaken a test.
