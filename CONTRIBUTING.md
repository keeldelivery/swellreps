# Shared development — 0.0.16

- Current audit candidate0.0.16, build5a0d5748a349fe38, schema4. Continue existing modules; this release is not a rewrite or the old UI-only scope.
- Work sequentially. Read/pin the published commit SHA and use a separate audit branch. No force-push or overwriting another contributor.
- Perplexity: independent audit/analytics only. Do not automatically fix, rewrite, deploy or change access. Report exact reproductions and what was actually read/run; use NOT RUN when necessary. Use bounded line ranges for large files.
- Preserve all IDs, schema4 history, old scope semantics, completed work, atomic import/recovery and active-workout update protection. New unanswered feedback is null, not an invented positive response.
- Do not use chat clarifications as hidden training data. No external-activity diary, cloud backend, CDN, telemetry or remote translation service.
- Node22/Python3/lxml are used by the existing suite; no npm dependency/browser download is required. `npm run build` then `npm test`. Current evidence:178/178 groups,10 read-only backup imports and90 simulated plans.
- New personal exports/browser storage/secrets must not be committed. Preserve previously specifically authorized assets and anonymized fixtures.
- Node simulation, real desktop browser and physical Android are distinct. No screen-off audio guarantees from simulated tests. Read QA_Report.md for remaining cosmetic findings and on-device limits.
- Codex owns architecture/integration/packaging. Audit findings are proposals until reviewed with the owner.
