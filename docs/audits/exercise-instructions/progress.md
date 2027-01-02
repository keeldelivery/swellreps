# English exercise instruction audit — in progress

Base commit: `31ba5beefe429acbd1863f72765a4bb750c7005e`.

Inventory reconstruction found 347 Master Library rows and 396 unique runtime IDs (396 runtime rows, no duplicate IDs). Runtime includes 49 IDs outside the Master Library. These are measured counts, not acceptance targets.

Assembly: exercises/index.js initializers, core/index.js retained/curated/deck additions and mutations, catalog.js initializeMasterCatalog(), then environment.js initializeEnvironmentMetadata() adds deck_jacks. Master metadata attaches to retained objects without replacing their names or counting flags. Disabled and legacy IDs remain in scope.

Counting must be derived from the retained runtime object and src/sessions/index.js: repetitions use total or reps_per_side; timed per-side records store both_sides_total_seconds. No application files or metadata are changed.

Primary-source research and editorial batches are in progress. No content is approved for integration merely because an ID is inventoried. Unresolved variants will be explicitly recorded rather than supplied with invented technique.
