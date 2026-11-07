# Android / Vivaldi owner test — SeaGym v0.0.14

Status: physical Android testing has not been performed by Codex. Use an exported JSON backup before replacing an existing build. Test on the same site origin where possible; browser storage is origin-specific.

- Confirm the app displays v0.0.14, opens the existing profile, and shows prior History/current workout.
- On Quick Start, verify exactly 20, 45 and 60 minutes are offered. Open Workout options & readiness, change several choices, and confirm the section remains open instead of starting a workout.
- Generate a workout. Confirm it opens directly in the player. Pause the session, then press Start on a timed exercise and verify the session resumes. Adjust target duration with −5s/+5s and check the actual duration remains measured by the timer.
- During rest, press −10s repeatedly, pause/resume and press +10s. Confirm the page does not jump to the top, ring and digits remain in sync, and rest audio plays once at zero.
- Add or replace an exercise without its equipment being recorded. Confirm the picker permits a manual choice with a suitability note and does not silently add that equipment to the saved inventory. Cancel a selection and verify the picker remains open.
- Verify plan insertion choices (Add here, Add after, At end), drag reorder, and editing completed work without replaying or losing its recorded sets.
- Check narrow-screen cards, buttons, focus, modal scrolling, bottom navigation and Android safe areas. Ensure controls do not overlap at 320–390 px widths.
- After first online load, enable airplane mode and reopen. Check PWA startup and a safe update while an unfinished workout exists.
- Export a backup and confirm it downloads. If testing on a new domain, import the backup and verify history and workout progress.

Record device model, Android version, Vivaldi version, deployment URL, actions, results and screenshots for any defect. These are physical checks; simulated QA is reported separately in QA_Report.md.
