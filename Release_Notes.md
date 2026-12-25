# SeaGym 0.1.5 · GitHub release · 25 December 2026

Deployment is tracked separately on Netlify. Backups retain schema 4.

- Pool Mode starts with 60 seconds of preparation. The clock is at the top. Pause to skip an interval or end early. Review completed intervals by exercise, adjust seconds and optionally record difficulty and pain.
- Pool timing distinguishes preparation, work, rest between sets and rest between exercises. A timer records elapsed time. Completed work still requires review.
- Finishing a workout clears temporary check-in choices. Language, profile and equipment remain saved. English stays first and a supported browser preference follows when applicable.
- The upload acknowledgement tracks the workout IDs included in the submitted snapshot. A later completed workout makes the next copy ready to send.
- The plan accounts for adjacent bodyweight movements. Adding a movement after the previous exercise ended without rest no longer adds a fictional rest interval. Manual estimates use matching time windows. Legacy ambiguous intervals stay unclassified.
- Warm-ups and cooldowns are separated from working progression. A single large increase in repetitions is checked against prior comparable work. Bridge reps and holds use separate movements. Squat reach instructions explain total reps and limited headroom.

Before deployment, test the installed PWA update, screen lock, background audio and wet-screen controls on Android. Use the source tree for Functions deployments. The static ZIP contains only the web client.
