# Exercise-instructions session notes — 2026-11-05

Purpose: preserve verified research findings and audit status before further batches. This file is editorial documentation only; it does not change exercise metadata, IDs, app logic, or existing source files.

## Baseline

- Source SHA: `31ba5beefe429acbd1863f72765a4bb750c7005e`
- Working branch: `content/exercise-instructions-en`
- Existing draft PR: #2
- Branch HEAD at the time of these notes: `8396a6646e45404330cf6ddf844a36b533fbceb5`
- Reconstructed catalog totals: 347 Master Library entries and 396 unique runtime IDs, including 49 IDs outside the Master Library.

## Current editorial coverage

- Expected: 396
- Instructions currently recorded in `content/exercise-instructions/en.json`: 14
- Verified with instruction text: 13
- Needs review with instruction text: 1 (`SG-0045`)
- Needs review without instruction text: 4
- Missing instruction text: 378

These counts describe the new editorial files, not the quality of the existing in-app instruction strings.

## Manifest correction required

The current `manifest.json` contains a placeholder string, `"SG-0001 through SG-0347 (347 Master Library IDs)"`, rather than 347 individual IDs. It must be replaced with the complete, explicit list of all 396 runtime IDs before coverage validation can be considered complete.

The manifest must also list every missing ID explicitly rather than using only a numeric missing count.

## Source findings

### `SG-0174` — Knee Plank

- Previous status: needs review, no source.
- New finding: NHS guidance describes a knee plank with forearms and knees on the floor, lifting the chest and pelvis, and holding without allowing the lower back to sag.
- Source: NHS / St George's University Hospitals NHS Foundation Trust, “Plank — Level One: Knee plank”: https://www.stgeorges.nhs.uk/wp-content/uploads/2023/02/PHY_PNE.pdf
- Pending action: add the instruction text and change the source status from `needs_review` to `verified` in `sources.json`; update the manifest only after the file is saved.

### Bird-dog family

- NHS guidance distinguishes arm-only, leg-only, and opposite arm-and-leg bird-dog variations.
- Relevant IDs to check individually: `SG-0181`, `SG-0182`, and `SG-0183`.
- Source: NHS / Worcestershire Acute Hospitals NHS Trust, “Core Stability 2”, exercises 2–4: https://www.worcsacute.nhs.uk/documents/documents/patient-information-leaflets-a-z/3056-core-stability-2-physiotherapy/
- Pending action: verify each runtime ID against its actual movement before assigning a source or writing instructions.

## SeaGym adaptations identified

The following entries explicitly identify their source basis as a SeaGym adaptation or synthesis. Their technique must be labelled as a SeaGym adaptation in `sources.json`; it must not be attributed to ACE, Navy, Royal Navy, or another organization merely because a general library URL is present.

- `SG-0002` — Supported Squat
- `SG-0003` — Box / Bench Squat
- `SG-0016` — Supported Split Squat
- `SG-0019` — Supported Reverse Lunge
- `SG-0025` — Supported Step-Up
- `SG-0045` — Donkey Kick

For `SG-0045`, the existing Source URL points to the ACE exercise-library index rather than a specific ACE donkey-kick page. It cannot by itself verify the exercise.

## Counting and metadata questions

- `SG-0041` Bridge March: NOFFS describes alternating knee lifts and counts repetitions for each leg, while the app records `total`. The prepared instruction follows the app’s `total` convention; do not silently double the recorded volume.
- `SG-0045` Donkey Kick: ACE describes completing repetitions for one leg before switching to the other, while the app records `total`. The split between legs needs an explicit editorial decision.
- `deck_stairs`, `SG-0247`, and `deck_jump` have `perSide: null`; confirm how the engine stores this before finalizing side-switching wording.
- `SG-0024`, `SG-0041`, `SG-0045`, and `SG-0096` have template-like legacy descriptions in the catalog. The new instruction text is in `en.json`; catalog metadata remains unchanged.

## Still unresolved

- `SG-0257` Open Book: located sources describe related but different 90/90 thoracic-rotation variations; no exact match confirmed yet.
- `deck_jump`: no suitable primary source found yet for the low-jump variation.
- `SG-0114`: no suitable source found yet for the neutral-grip pull-up variation.
- Half Jack and 90/90 Hip Switch remain unprocessed priority items.
- Full JSON validation, duplicate-key detection, ID-set comparison, and a final diff review have not yet been run.

## Scope reminder

No changes have been made to `main`, app source files, exercise IDs, names, metadata, `perSide`, `countScope`, dosage, history, storage, timers, PWA files, or tests. No merge, deployment, version change, or app integration has been performed.
