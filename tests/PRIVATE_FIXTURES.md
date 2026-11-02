# Historical fixtures — authorized private analysis

The owner explicitly authorized upload of the available workout JSON on2026-11-02. This repository was verified private. The five historical fixture paths previously omitted are now present at their original paths:

- tests/fixtures/SeaGym_0.0.10.5_backup_2026-10-29.json
- tests/fixtures/SeaGym_0.0.10.6_backup_2026-10-30.json
- tests/legacy/onboard-2026-10-25.original.json
- tests/legacy/onboard-2026-10-29.original.json
- tests/legacy/onboard-2026-10-30.original.json

Their bytes are unchanged. The29/30October original files duplicate the corresponding backup snapshots; they remain in both paths because unchanged legacy tests refer to both names. See data/workouts/manifest.json for hashes and overlap guidance. Additional31October/2November exports and a separately labelled simulation are also available.

The existing npm test prerequisites still apply: Node22+ and Python3 with lxml. Uploading fixtures is not a new claim of a complete test run or physical Android verification. Do not expose these personal records or add future exports automatically. The previous baseline branch intentionally remains without these fixtures.
