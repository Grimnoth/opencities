# The npm package

[`opencities`](https://www.npmjs.com/package/opencities) lets people build on our cities without copying this repository. Its page, with every way to use it, is [packages/opencities/npm/README.md](../packages/opencities/npm/README.md). This page is for whoever changes or publishes it.

## What is in it

| Import | What it gives | Source in `packages/opencities/npm` |
| --- | --- | --- |
| `opencities/three` | `loadCity`: a city, or a square of it, as an object for someone's own three.js scene | `three.ts`, `three-types.ts` |
| `opencities` | `loadCityData`: the same city as plain data in meters, without three.js | `data.ts`, `source.ts` |
| `opencities` | `mountCity`: the finished map from the site. `listPlaces`: every place | `index.ts`, `viewer.ts` |

- **The city data isn't inside.** It loads from opencities.dev, so a new place works at once, without a new version.
- **`loadCity` uses the three.js of the project it is in,** and must never change its settings. `mountCity` brings its own copy, because the engine turns off three.js's color management.
- **The tools that build places aren't inside.** They need this repository.

## Rules for changing it

- **What `types.ts` and `three-types.ts` say is a promise.** Until 1.0, a change that breaks someone's code needs a new minor version, such as 0.3.0. A fix needs a new patch version, such as 0.2.1.
- **A change to the format of `scene.json`, `trees.bin`, `edits.json`, `facts.json` or `files` in `place.json` reaches versions that people installed long ago.** Add to a format, and don't change what is there.
- **Every way to get a city also gives its credit.** The data's license requires it.
- **Run the tests:** `node --test packages/opencities/tests/npm-package.test.mjs`. For anything people can see, open the pages in [examples](../examples) too.

## Publish a version

Only William can publish, because npm asks for his sign-in. Never put a token in this repository.

1. Raise `version` in `packages/opencities/package.json`, and merge it to `main`. The package's page links to the examples there.
2. Run `npm ci`, then `npm run build -w opencities`. It checks the types and makes `packages/opencities/dist`.
3. Run `npm pack --dry-run ./packages/opencities/dist` to see what ships.
4. Run `npm publish ./packages/opencities/dist --access public`.

Publish `dist`, never the folder above it. That one is marked private so npm refuses it. A version number can't be used twice, so a mistake needs a new one.
