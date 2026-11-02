# Shared development

- Baseline: SeaGym0.0.13, build639b98bfbee041ff; preserve data schema4 and legacy IDs.
- Start from current main and use separate branches, for example codex/<task> and perplexity/<task>.
- Keep changes focused; submit a pull request describing the problem, resulting behavior, verification, and limits. Check the current head before updating to avoid overwriting the other contributor.
- Do not merge concurrent work or change shared requirements without the owner's instruction. Do not force-push main.
- Do not commit personal backups, real workout exports, browser storage, credentials, screenshots of personal profiles, or local fixture copies.
- Do not claim simulated DOM/time/audio tests are physical Android tests. Preserve regression coverage and explicitly report missing private fixtures.
- Do not combine or rename historical exercise IDs or silently discard fields. Import, recovery, timers and completed sets require explicit regression checks when affected.
- No deployment, new cloud dependencies, rebadging, or permission changes are implied by a code-review task.
- v0.0.14 UI changes are deferred. The owner requires CSS/presentation-only changes and optional existing theme-color, with all JS, data, behavior, settings, PWA and existing tests unchanged. Stop and report any conflict instead of expanding the scope.

## Authorized dataset exception (2026-11-02)

The owner explicitly requested uploading the available workout JSON for analysis to this private repository. The files listed in data/workouts/manifest.json are therefore authorized and retained in their original form. This exception does not authorize uploading unrelated or future personal records, changing repository visibility, or granting new access. Keep simulation results separate from performed workouts.
