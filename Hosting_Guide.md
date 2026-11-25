# Hosting — SeaGym v0.0.14

This version is packaged for Netlify only. Use `SeaGym_v0.0.14_Netlify.zip`, with the static deploy files at the archive root. GitHub upload and deployment are intentionally pending archive review and owner testing.

SeaGym stores history locally in the browser; Netlify is only the static host, not a workout database. Before moving to another origin, export JSON from the old origin and import it on the new one. Keep the prior deployed release available until the new build has passed the Android/Vivaldi check.
