# SeaGym 0.1.5 · d0f6c25c2f3478a3

Release checks. Run npm run build and npm test. See tests/results/QA_results.json for the complete suite. Additional checks use node tests/flow15.mjs for 48 pool combinations, before/after append and a delayed server receipt. The private import check uses node tests/replay15-local.mjs PATH_TO_BACKUP. No private backup is included.

Playwright could not launch Vivaldi in the restricted environment. Mobile layout, actual sound and wake lock, physical wet-screen input and offline installation remain unverified. No production requests or deployments were needed.
