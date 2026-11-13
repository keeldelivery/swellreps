# SeaGym 0.0.16 — QA report

2026-11-13 · build `5a0d5748a349fe38` · incremental baseline 0.0.15.1 (`caddc632b0429de7`).

## Executed checks

| Evidence | Result | Environment |
|---|---|---|
| Unchanged 0.0.15.1 baseline suite | 154/154 groups | Node, simulated DOM/time/storage |
| Current regression suite | **178/178 groups** | Includes 24 new checks against actual production ES modules |
| Existing backup imports | **10/10** | Read-only real JSON inputs; originals unchanged |
| Generated plans from backups | **90 simulations** | 3 zones × 3 goals per backup; no performed-work claim |
| Reproducible build, module graph, offline service-worker tests | PASS | Dependency-free Node; simulated network/cache |
| Desktop browser UI | PASS, cosmetic notes below | Requested 320/390 px, observed CSS widths320/391; synthetic profile |
| Physical Android/Vivaldi | **NOT RUN** | Screen-off signals/vibration, physical touch and keyboard remain pending |

Browser checks included Generate→Player, time edit and zero-stop, delayed Log retaining5 seconds, rest controls, Replace during transition rest, subsequent Add, Under-Knee Clap search, one-action saved History, reload persistence, EN/RU and optional weight graph. No console errors were observed. No horizontal page overflow was found at the tested widths. Screenshots are in `tests/results/v16-*.jpg` locally; viewport evidence is recorded separately from simulated tests.

The existing tests were retained and their current expectations were adapted for approved changes: 406 IDs, immediate Finish/save, dedicated plan view, removal of insertion pluses/pending actual-time editor and one rest display per view. Historical superseded tests remain under `test:legacy`. No failing suite is omitted from the current runner's total.

## Data/source checks

- schemaVersion 4 retained. All396 former runtime IDs and347 Master rows remain; ten clearly defined conditioning variants bring the runtime catalog to406 unique IDs.
- Original exercise source, Master data, English instruction catalog and side-policy source files have unchanged checksums. Added runtime roles/capabilities do not rewrite old IDs/results.
- Backup import validates optional body measurements before mutation. Finish failure retains its session/history for retry. Actual work is not fabricated by a completed timer, replacement or Finish.
- Netlify ZIP contains32 production files with root `index.html`, byte-identical to `dist`, no source/fixtures/backups. SHA256: `5d34353e43778a51f6708f2ee85693df5255dac02fbc798cf3f4093ae15fa7de` (233516 bytes).
- Old local0.0.15.1 ZIP checksum remains unchanged. GitHub update preserves commit history and existing audit/data material.

## Known limits and follow-up findings

- P3: after replacing an upcoming exercise while transition rest is open, the heading can say “Rest between sets”. The interval and next exercise are preserved; its label should retain the original transition meaning in a later UI correction.
- P3: the static target summary above the editable timer refreshes at the next render, such as Start. The edited countdown target and logged prescription are correct. A future UI cleanup can remove/update that redundant summary without reintroducing scroll jumps.
- Screen-off Android cues remain unverified; do not infer them from desktop or simulated audio.
- New progression/recovery composition and related-variant transfer are heuristics requiring longitudinal training audit, not physiological measurements. Exact equivalence is intentionally narrow.
- “Table pose leg swings” and exact lateral heel-touch choreography remain undefined; no silent mapping to another exercise was introduced.
- New backups preserve unanswered feedback as null. Older app versions may reject those newer optional values despite schema4; rollback should use a pre-update backup in a separate test origin, not assume an old binary can read every new field.

See `docs/evidence/v0.0.16/` for machine-readable reports and `Android_Test_Checklist.md` for pending real-device acceptance. This release is an audit candidate, not a claim that all environments have passed.
