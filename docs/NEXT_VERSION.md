# Deferred v0.0.14

The owner has requested saving the premium redesign specification for future work, not implementation yet. The local full record is planning/SeaGym_v0.0.14_Premium_UI/Requirements_RU.md in SeaApps.

Scope when authorized: extract only the CSS override marked “SeaGym Premium UI Override — v1” from the provided reference; use it as a visual/CSS reference, never replace the application with its HTML/JS. Background#080C11, surface#111823, accent#3ECFB2; preserve Porthole Timer and offline local fallbacks.

Protected: engine, exercise catalog/IDs, storage/schema/history/import/export, sessions/sets/timers/audio/rest/completion, Add/Replace/order/navigation, all JS handlers/calculations, PWA/manifest/worker/cache/install, settings and vessel/equipment profiles. Preserve HTML structure, IDs, attributes and controls. Expected diff: CSS and optional existing theme-color only. Existing tests must run without edits.

Before implementation: make a baseline snapshot and checksum inventory. Verify narrow320–390px screens, safe areas,44px touch targets, modal scrolling, focus and contrast. Capture actual screenshots of home, player, rest, Add/Replace, equipment and history. Do not introduce network fonts/assets. If a required change needs protected files/structure or build logic, stop and report the conflict. Build fingerprints can alter generated JS even for CSS-only changes: discuss the artifact boundary instead of claiming byte-identical generated bundles. Version-label changes in JS and standalone-generator meta changes are outside the authorized presentation-only diff.

Reference attachments were temporarily readable but later unavailable locally; a text copy of the override is retained locally, not a byte-verified copy of the original HTML. Ask the owner for the original reference when implementing; do not reconstruct the application from that attachment. Original full specification is not implemented by this repository upload.
