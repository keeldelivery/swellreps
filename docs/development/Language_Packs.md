# Offline language packs

Add `src/locales/xx.json`, then run the normal build. No JS registration list is required. Build validates and regenerates core/language-registry.js; UI lists available packs automatically. A deployed PWA needs a new build to discover a new file; it does not fetch translations from a server at runtime.

Required structure:

```json
{"code":"xx","nativeName":"Example","messages":{"History":"Translated History"},"exercises":{"SG-0060":{"setup":"Starting position","steps":["First movement"],"cues":["Technique cue"],"counting":"Counting rule"}}}
```

Codes: two/three lowercase letters, optional uppercase region (pt-BR). Missing messages/instructions fall back to original English. Current Russian dynamic-pattern compatibility remains. Exercise translations are keyed by stable IDs; never rename catalog IDs. Translation content is escaped before rendering. No new translated exercise content is delivered in0.0.17.
