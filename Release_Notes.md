# SeaGym 0.0.22

Corrected repeat-value carry-forward, personalized rest, Deck exercise handling and server-export feedback.

- Repetition edits carry to untouched future rows without changing completed records or the original engine prescription.
- Personal rest uses at least three independent comparable sessions. Rest pauses/work interruptions do not become recovery data. Learned rest survives global timing and rope warmup/addition policies.
- Duration filling avoids adding sets on top of an already increased working target. Unweighted hip hinge and wall push-up are no longer used to inflate Intermediate strength plans.
- Standard burpees no longer require a mat; new Deck/Calm prescriptions use repetitions. Existing timed records remain timed. Automatic selection avoids stacking burpee variants; identities remain separate.
- Burpee/rope muscle accounting includes upper body/core/calves. Fixed-step or welded-gear alternatives support the existing triceps-dip ID without an extra questionnaire.
- New local front/back human vector; aligned set badges; two rest disclosures (How to / Target muscles); redundant reset icon removed while Next side and internal timer transitions remain.
- Manual server export uses the existing automatically generated lineage identifier. No invitation or code field. Read access remains owner-only; no public shared secret in the client. Upload status/receipt persists locally; timeout is reported as an unconfirmed outcome, retry uses a new signal and identical unchanged bytes.

Schema4, all417 existing exercise IDs and the347-row Master Library are retained. Original workout files and prior release are unchanged. No new dependencies or network requirements for offline workouts.

The static Netlify ZIP does not deploy Functions. Server changes require a backend deployment with SEAGYM_BACKUP_UPLOAD_ENABLED=true and a separate SEAGYM_BACKUP_READ_TOKEN. No production deployment or GitHub publication was performed for this local release. See docs/development/Server_JSON_Export_RU.md.

Validation: see QA_Report.md and tests/results/QA_results.json. Physical Android and live Netlify are not verified by simulated tests.
