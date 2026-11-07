# Localization contract for exercise instructions

This pack contains English only. Content schema version 1 is separate from the application's workout storage schema version 4. No content file is a workout backup.

`locales/en.json` is the complete source locale. Every exercise is keyed by its existing, immutable runtime ID. `name`, `setup`, `steps`, `cues`, `breathing`, and `counting` are independent translation fields. `labels` supplies the five display labels. Source citations, measurement metadata, review notes, and publication status live in `manifest.json` and `research/sources.json`; they must not be shown as exercise steps or translated into user-facing instructions.

For a future locale, copy the structure into its own file (for example `locales/de.json`) and change `locale` accordingly. Do not add an empty or machine-filled placeholder locale now. Translate full sentences; do not assemble grammar from fragments or interpolate equipment names into a generic movement template. Array order is meaningful. Do not translate IDs, JSON field names, or source identifiers. Exercise names may be translated for display later; this English pack preserves the current app names exactly.

Future integration should resolve a requested locale locally and fall back to the English field if it is missing. No online translation service, language CDN, or font download is needed. Any new locale should have complete parity with the manifest IDs and pass its own language review before it is declared available.

## Meaning that a translation must preserve

- **Total reps:** add the individual left and right actions together; this does not mean one left-plus-right pair equals one rep.
- **Reps on each side:** complete the displayed count separately for each side. Do not halve it.
- **Time on each side:** the displayed time applies to each side. Do not confuse this with a single shared interval.
- **Total time across both sides:** share the interval; do not double it automatically.
- A step-up rep includes going up and returning down. A Bridge March rep is one knee lift and return. A full eight-count Army push-up sequence contains two push-ups.
- Opposite arm/leg is a diagonal pair; same-side arm/leg is not interchangeable.
- A palm-facing cue describes the hand orientation. Do not replace it with an ambiguous word such as "normal grip."
- "Knee plank" uses forearm-and-knee support here. "High plank" uses hands and toes.
- "Kipping" and "butterfly," chest-height and overhead kettlebell swings, floor and bench hip thrusts, and push and split jerks are distinct variants. Preserve the explicit draft choice and editorial review flag.

Some legacy and master entries describe the same movement with different target scopes. Keep the counting field specific to the ID. Do not alias or merge their stored results just because their display names match.

`technique.en.json` is a compatibility export joining complete setup/step/cue/counting sentences. A future adapter can map it to the existing technique field while using the separate breathing field. This export is NOT automatically installed. No changes to targets, sets, timing, equipment, generation rules, or past logged values are authorized by a language-content import.
