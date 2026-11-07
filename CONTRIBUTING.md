# Shared development — v0.0.15

- Current release0.0.15, build40c9a24f84aad100, schema4. Owner instructions for0.0.14/0.0.15 supersede the old CSS-only deferral. Continue existing modules.
- Work sequentially. Read current head and pin audit SHA. Use a separate review branch; no force-push or overwriting another contributor.
- Next Perplexity task: audit only, no automatic rewrite/fixes/deployment. Save findings as Markdown with exact lines/reproduction and tested/not-tested labels.
- Preserve IDs, schema4 history, old scopes, completed work, atomic import/recovery and offline/active-workout update protection.
- No cloud/CDN/telemetry/translation service. Node22/Python3/lxml are needed by existing tests; no npm package installation required.
- Do not commit new personal exports/browser storage/secrets. The v15 fixture is explicitly anonymized; older specifically authorized data/workouts remains.
- Node simulation, real desktop browser and physical Android are separate evidence. Never claim locked-screen audio guarantees from simulation.
- Codex owns architecture/integration/packaging. Findings are proposals until reviewed with the owner. An audit implies no deploy or permission change.
