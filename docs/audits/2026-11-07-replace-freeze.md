# Replace Exercise freeze — diagnosis, 2026-11-07

Status: reproduced; release source and Netlify ZIP unchanged. User is training and collecting remaining feedback before the corrective release.

## Root cause

`src/sessions/index.js:1805` calls `problems.missingEquipment.map(equipmentName)` in `libraryCandidates()`. `equipmentName` is exported by UI but missing from the sessions module import at line 5. Native production ES modules throw `ReferenceError: equipmentName is not defined`. Any catalog candidate with equipment absent from the saved inventory triggers this; it is not dependent on selecting that exercise. Add uses the same candidate function and is affected too.

`openReplacement()` sets `state.replacementDialog` before rendering. Rendering fails before assigning app.innerHTML, leaving the previous visible screen with its existing handlers. Subsequent renders keep retrying the still-open replacement dialog and throwing. Exit confirmation runs, but the following render also fails. This explains the apparent whole-screen freeze. The confirmation action itself is not the root cause. Replacement dialog is transient, not part of the stored snapshot. No deletion of stored history was observed or inferred from this exception.

## Reproduction evidence

Loaded the EXISTING `dist` production native ES module graph into Node with the repository simulated DOM/storage harness (no build, download, browser, or physical Android). Initialized app via compiled main; created a cabin/calm/normal 20-minute synthetic workout with default saved inventory.

- Click Replace: exception at compiled sessions-index.58889f8f163284fe.js:1805.
- Dialog state true; visible replacement library absent.
- Click exit and accept simulated confirmation: same exception during render; route changes to checkin internally, visible screen remains unchanged.

## Isolated proof of correction

Copied existing dist to a temporary directory, added `equipmentName` to the sessions import from UI, and loaded this temporary native module graph. Deleted temporary directory afterwards.

- Replace opens the library.
- Close clears replacement dialog.
- Add opens the shared library.
- Exit returns to Check-in.

This is a verified minimal correction candidate, NOT an applied release fix. Full replacement commit/data retention/rest tests remain required for the release.

## Why previous tests missed it

Legacy DOM harness loads `.qa/runtime.html` as one flattened script: `equipmentName` exists globally there, masking missing native module imports. Existing native module tests initialize production modules but do not exercise Replace/Add. Add production-module regression coverage for both with incomplete equipment inventory, cancel, selection/commit, logged-set retention, rest, exit and reload. Keep flattened legacy tests but do not use them as evidence that native imports are complete.

## Release work

Add the missing import, expand native regression coverage, and consider clearing transient dialog state on save-and-leave so an abandoned dialog cannot obstruct route navigation. Avoid a blanket catch that conceals programming errors or silently drops workout work. No change to engine, catalog, persistence schema, user inventory, exercise IDs, or workout results is necessary for this root cause.

All investigation was local with installed Node/Python tools; no dependencies or browser downloads, no deployment, no archive rebuild, no user workout data edits. This note is the only persistent project change from the investigation.
