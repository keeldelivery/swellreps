# Workout JSON for analysis

The owner explicitly authorized uploading available workout JSON on2026-11-02. The repository was verified PRIVATE before upload. No visibility or collaborator permissions were changed. These are private records; do not redistribute them or make the repository public without the owner's instruction.

See manifest.json for all source files, SHA256, schema/app versions, history counts and byte-identical duplicates. There are5 unique original backups across7 fixture/data paths. Older fixture paths are retained for the unchanged historical tests. The31October and2November exports are here; older canonical files live under tests/fixtures and tests/legacy.

Backups overlap: do not count their history entries as independent sessions. Use session IDs and original records when comparing snapshots. The user intentionally started fresh in0.0.11 rather than importing older sessions; preserve that context when evaluating progression. Do not automatically merge or import these backups into a live profile. Original fields, IDs, timestamps, repetitions, loads and recorded times are unchanged.

The separate data/simulations JSON is a predicted/test result, NOT an actually performed workout. Runtime code does not load these datasets; static deployment still uses only dist. The application remains version0.0.13.
