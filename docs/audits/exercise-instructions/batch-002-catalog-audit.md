# Catalog audit — batch 002

Date: 2026-11-05  
Branch: `content/exercise-instructions-en`  
Previous editorial commit: `0aef516957c9dfee341a080d396c668647e06e92`

## Purpose

This note records source-code findings needed to build the complete 396-ID manifest. It does not alter exercise metadata, IDs, app logic, or existing source files.

## Catalog construction confirmed

`src/exercises/catalog.js` imports `MASTER_LIBRARY` from `master-data.js` and the base `EXERCISES` array from `index.js`. For every Master Library row it finds an existing exercise by `Exercise ID`; if none exists, it creates one using that ID.

Therefore, every `SG-xxxx` Exercise ID in Master Library is a runtime ID, including entries whose Generator Status is `Secondary`, `Conditional`, or otherwise not marked `Core`.

The catalog also adds two independent apparatus IDs when absent:

- `bike_easy`
- `elliptical_easy`

## Base runtime IDs confirmed from index.js

The beginning of `src/exercises/index.js` defines these base exercise IDs:

`ex_row`, `ex_db_bench`, `ex_machine_chest`, `ex_goblet_squat`, `ex_bench_row`, `ex_shoulder_press`, `ex_rdl`, `ex_incline_pushup`, `ex_curl`, `ex_cable_curl`, `ex_hammer_curl`, `ex_cable_fly`, `ex_superman`, `ex_bicycle_crunch`, `ex_plank`, `ex_dead_bug`, `ex_bird_dog`, `ex_glute_bridge`, `ex_side_plank`, `ex_cardio_bike`, `ex_treadmill_walk`, `ex_bw_squat`, `ex_breathing`, `ex_stretch_general`, `ex_catcow`.

This readable portion contains 25 IDs. The earlier manifest assumption of 24 base IDs must be rechecked during full extraction; no count should be finalized until the complete file has been parsed.

## Rough-sea IDs confirmed

`index.js` defines eight rough-sea exercise IDs:

`r_floor_push`, `r_deadbug`, `r_bridge`, `r_plank`, `r_crunch`, `r_catcow`, `r_lowrow`, `r_wallpush`.

## Additional IDs observed

The readable portion of `index.js` also confirms these additional runtime IDs:

- `v9_barbell_rdl`
- `local_preacher_db`
- `deck_walk`
- `deck_hinge`
- `deck_calf`
- `deck_jog`
- `deck_run`
- `deck_jump`
- `deck_burpee`
- `deck_pushup`
- `deck_stairs`
- `deck_core`
- `cabin_march`
- `deck_jacks`

These IDs were already present in the current manifest. Their exact definitions and any further special IDs must be confirmed from the complete, untruncated `index.js` before the manifest is declared complete.

## Master-selection overlap

`MASTER_SELECTION` explicitly references 33 `SG-xxxx` IDs. These are not additional IDs beyond the Master Library; they select or override existing Master Library entries.

## Extraction blocker

`master-data.js` is approximately 292 KB and `index.js` is approximately 81 KB. The GitHub file-content response truncates both files, so a complete ID extraction cannot yet be performed reliably from the available reads.

Next required step: obtain the full files by another read method or in chunks, extract every quoted exercise ID, deduplicate them, and compare the result with the current manifest.

## Current editorial coverage unchanged

- Expected: 396
- Current instructions: 14
- Verified with text: 13
- Needs review with text: 1
- Needs review without text: 4
- Missing: 378

No new exercise instruction was added in this batch.
