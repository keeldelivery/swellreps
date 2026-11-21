# SeaGym 0.0.16 — 2026-11-13

Incremental release from 0.0.15.1. Native ES modules and the offline Netlify PWA are retained. This release is ready for independent audit; physical Android acceptance remains pending.

## Workout planning

- Select the available movement roles using recent actual work across zones, then order the selected movements to separate repeated lower-body work when alternatives exist. Arms can receive a real slot rather than sitting beyond a fixed template's cutoff.
- Keep the existing decaying recovery estimate, with shoulder/arm contributions from supporting core work. Its coefficients are heuristics, not measurements of physiological recovery. No occupational activity diary or hidden chat-derived fitness data.
- Working-level progression uses confirmed results across zones, including performed portions of replaced exercises. Two repeated prior levels can resist a single lower observation. A long break alone does not cause a deload.
- Exact-equivalence whitelist is limited to the original/canonical bodyweight squat, bridge and forearm plank. A new related variant may receive a conservative starting estimate with provenance when pattern, posture, difficulty and load equipment match; identities and historical results are never merged. Mats do not count as different load equipment. Knee/support/incline push-ups cannot become an anchor for an unsupported harder push-up.
- Mobility has bounded dosing, separate from automatic strength rep increases. Approximate Target mode no longer removes work based on elapsed-time trend alone; Strict limit remains distinct.
- Intermediate core selection ranks suitable working difficulty instead of automatically taking the easiest option. Knee Plank remains in the manual library and in appropriate easier contexts. Similar planks are not used to fill the plan twice.
- Warm-up roles include quiet conditioning and suitable saved cardio equipment, including treadmill. Recent use affects ranking; Bike and Cabin March have no mandatory first-place slot. Longer Cabin/Bridge sessions can combine two short movements. Floor conditioning receives shorter warm-up dosing and a relevance penalty before supporting strength work.
- Ten clearly defined conditioning variants added (406 unique runtime IDs total; all 396 previous IDs and all 347 Master Library rows retained). Includes Under-Knee Clap and English/Russian search aliases. Existing Mountain Climber, Step Jack, no-jump Burpee and machine IDs are reused rather than duplicated.
- Glute Bridge supports explicit additional TOTAL kg (0 = bodyweight) and dynamic timed movement. Reps/timed mode can be selected before logging; the generator can use timed movement for conditioning. An isometric hold remains a separate exercise. Existing recorded modes are not converted.

## Player and usability

- Finish workout immediately saves one History entry. The result is already saved before optional feedback; no second Save is required. Unanswered difficulty/pain remain unknown. Failed persistence retains the workout for retry; unlogged timer work is never invented.
- Primary action after the first timed side is Next side. Recorded actual time can still be edited, while the separate pending Edit completed time block is removed.
- ±5-second buttons retain wide touch areas with reduced height. The single editable countdown is preserved.
- Remove duplicate plan presentation, duplicate Technique button, insertion plus lines, technical replacement notices and disabled edit controls on completed plan rows. Replacement before logging counts one planned exercise, not an extra failed exercise.
- Remove the rest sound switch from Rest (sound setting remains in Profile), and equipment editing from daily readiness (Profile retains it).
- English/Russian interface retained; exercise instructions remain English. No cloud or network-dependent assets added.

## Body measurements

Optional height, dated weight records with edit/delete, a local weight graph, BMI reference and an opt-in weekly in-app reminder with Later. Measurements are an optional `profile.bodyMetrics` extension of schemaVersion 4 and roundtrip in backups. Strict validation rejects malformed measurements before import changes state. BMI never affects generation or progression.

BMI is an adult screening reference, not a diagnosis or body-composition measurement. Formula verified against [CDC](https://www.cdc.gov/bmi/about/). Warm-up principles reviewed against [NHS](https://www.nhs.uk/Livewell/fitness/Pages/how-to-warm-up.aspx). New choreography is original text; the [user-supplied movement examples](https://goodlooker.ru/kardio-bez-bega-i-pryzhkov.html) were used for movement comparison, not copied.

## Boundaries and rollback

- No universal equivalence between push-up widths, barbells/dumbbells or different machines. Related-movement transfer is an uncertain starting estimate; actual results take precedence.
- No claim of accurate background audio on physical Android. Screen-off preparation, last-three-second cues and final signal require separate real-device testing.
- “Leg swings in table pose” and the exact lateral heel-touch variation remain unmerged pending an unambiguous definition. Existing Donkey Kick/other variants stay available; no silent alias to a different movement.
- Suitable spare mooring ropes are not assumed available underway; that equipment decision remains on the roadmap.
- Production deliverable is the Netlify ZIP only. No new standalone HTML or Cloudflare build. Previous local releases and Git history remain available for rollback.

Rollback note: older app validators may reject new unanswered-feedback nulls; use a pre-update backup for rollback in a separate browser storage context. Existing old backups remain readable by0.0.16.
