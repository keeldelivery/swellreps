# Batch 001 audit

Source SHA: 31ba5beefe429acbd1863f72765a4bb750c7005e. Date: 2026-11-05.

## Correction
Earlier progress messages mentioned 30 prepared instructions and 26 verified. Those were not committed and could not be reproduced, so they are withdrawn. Batch 001 contains 14 instructions only.

## Questions by ID
- SG-0045 Donkey Kick: ACE does all reps with one leg then the other; metadata is perSide=false (total). Confirm how the leg split is recorded.
- SG-0041 Bridge March: perSide=false; NOFFS 5-week library counts reps with each leg. Text follows metadata (total).
- deck_stairs: perSide=null while the technique says one up-and-down is one total rep. Ambiguous metadata.
- SG-0247 Jump Rope and deck_jump: perSide=null; check intended storage.
- SG-0174, SG-0257, deck_jump, SG-0114: no matching primary source read yet.
- Several Master Library technique strings (SG-0024, SG-0041, SG-0045, SG-0096) are placeholder text; the editorial replacements are in en.json.

## Not done
The remaining 378 IDs, JSON duplicate-key validation, and diff check across all files have not been run.
