# Exercise instructions — batch 003

Date: 2026-11-05  
Branch: `content/exercise-instructions-en`  
Previous commit: `08899afa836fde88a31b1d6be57265d4d2f7a6be`

## Added instruction text

Added English instruction entries for 10 squat-family exercises:

- `SG-0001` Bodyweight Squat
- `SG-0002` Supported Squat
- `SG-0003` Box / Bench Squat
- `SG-0004` Wall Sit
- `SG-0005` Tempo Squat
- `SG-0006` Pause Squat
- `SG-0007` Wide-Stance / Sumo Squat
- `SG-0008` Squat to Calf Raise
- `SG-0009` Mini-Band Squat
- `SG-0010` Goblet Squat

## Source status

- `SG-0001` is marked verified against the ACE Bodyweight Squat page.
- `SG-0002`, `SG-0005`, `SG-0006`, and `SG-0009` are marked needs_review. Their source URLs describe either a related movement family or a source whose exact section has not yet been read.
- `SG-0003`, `SG-0004`, `SG-0007`, `SG-0008`, and `SG-0010` are marked needs_review because no exact primary-source page has been read yet.
- No exercise is attributed to ACE, Navy, Royal Navy, or another organization where the Master Library identifies it as a SeaGym adaptation.

## Updated counts

- Expected: 396
- Instructions recorded: 24
- Verified with text: 14
- Needs review with text: 10
- Needs review without text: 4
- Missing: 368

## Manifest status

The manifest remains explicitly incomplete. Its `expectedIds` field still contains the `SG-0001 through SG-0347` placeholder because the full `master-data.js` and `index.js` files have not yet been obtained without truncation.

The manifest now records 24 processed IDs, the updated unresolved reasons, and 368 missing instructions.

## Scope

No changes were made to `main`, app source files, IDs, names, metadata, `perSide`, `countScope`, dosage, history, storage, timers, PWA files, or tests. No merge, deployment, version change, or app integration was performed.
