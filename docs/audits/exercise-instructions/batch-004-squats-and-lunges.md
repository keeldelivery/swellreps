# Exercise instructions — batch 004

Date: 2026-11-05  
Branch: `content/exercise-instructions-en`  
Previous commit: `9b3f640bd7652a9ff260d6cf2e0276a5a7f5e516`

## Added instruction text

Added English instruction entries for 10 lower-body exercises:

- `SG-0011` Dumbbell Front Squat
- `SG-0012` Dumbbell Sumo Squat
- `SG-0013` Barbell Back Squat
- `SG-0014` Barbell Front Squat
- `SG-0015` Split Squat
- `SG-0016` Supported Split Squat
- `SG-0017` Split Squat Isometric Hold
- `SG-0018` Reverse Lunge
- `SG-0019` Supported Reverse Lunge
- `SG-0020` Forward Lunge

## Source status

All 10 newly added entries are marked `needs_review`. The existing source URLs are general exercise indexes or downloads listed in the Master Library; the exact relevant sections have not yet been read for these specific variations.

`SG-0016` and `SG-0019` are explicitly identified as SeaGym adaptations because they add light support on a fixed structure.

## Counting

- `SG-0015`, `SG-0016`, `SG-0018`, `SG-0019`, and `SG-0020` are written as per-side exercises.
- `SG-0017` is written as a timed hold performed for the prescribed time on each side.
- `SG-0011` through `SG-0014` are written as total repetitions.

## Updated counts

- Expected: 396
- Instructions recorded: 34
- Verified with text: 14
- Needs review with text: 20
- Needs review without text: 4
- Missing: 358

## Manifest status

The manifest remains explicitly incomplete. Its `expectedIds` field still contains the `SG-0001 through SG-0347` placeholder because the full `master-data.js` and `index.js` files have not yet been obtained without truncation.

## Scope

No changes were made to `main`, app source files, IDs, names, metadata, `perSide`, `countScope`, dosage, history, storage, timers, PWA files, or tests. No merge, deployment, version change, or app integration was performed.
