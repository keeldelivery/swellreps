# swellreps

SeaGym v0.0.13 — baseline for shared development and review. Application naming and behavior are unchanged. Baseline build: `639b98bfbee041ff`.

## Run

Node 22+ and Python 3 with lxml are required for the retained DOM tests.

```sh
npm ci
npm run build
npm run preview
npm run build:standalone
```

The built web application is in `dist/`. The self-contained offline file is `SeaGym_v0.0.13.html`. No runtime cloud dependencies are required.

## Test

```sh
npm run build
node tests/v12-tests.cjs
node tests/v13-tests.cjs
node tests/native-modules.test.mjs
node tests/pwa.test.mjs
npm run test:standalone
```

`npm test` runs the complete legacy regression set. Several historical tests require private local workout fixtures, which are deliberately NOT uploaded. See [tests/PRIVATE_FIXTURES.md](tests/PRIVATE_FIXTURES.md). Their absence must be reported; do not fabricate data or weaken tests to hide it.

The local baseline QA recorded 289/289 groups before publication, including tests with private fixtures. That is historical evidence, not a claim that GitHub Actions or physical Android tests have run. Physical Android and browser rendering are not certified; see QA_Report.md.

## Shared work

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changes. Keep baseline v0.0.13 intact, use separate branches and pull requests, and explain tests and data compatibility. Changes are merged by the owner. Repository access for Perplexity must be configured by the owner in that service; this upload does not grant it access automatically.

The v0.0.14 premium redesign is planned only. No premium styles are applied to this baseline. See [docs/NEXT_VERSION.md](docs/NEXT_VERSION.md).

See README_RU.md, Release_Notes.md, Hosting_Guide.md, and Android_Test_Checklist.md for operation and limits.
