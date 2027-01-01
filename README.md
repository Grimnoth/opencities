<p align="center"><img src="site/public/brand/logo-large.webp" width="180" alt="OpenCities logo: a tower of the Brooklyn Bridge against a clear sky"></p>

# OpenCities

**Build our cities in 3D, together.**

OpenCities is a **100% open-source** 3D map of real cities and national parks. All of the code and city data is here. You can add to it with the AI you already use, and use any city in your own project for free.

**See it live: [opencities.dev](https://opencities.dev)**. Pick an avatar and roam around any city, on foot, in a car that can jump, or on a magic carpet. Meet other people who are roaming the same city, and greet them with an emoji. Fly to a city's top landmarks to earn its badge and a stamp in your passport. The site speaks 19 languages.

![The OpenCities home page, with Midtown Manhattan in 3D](docs/home.jpg)

## Contribute to the map

Paste this into Claude Code, Codex, Antigravity, Grok Build or any coding agent:

```text
Help me contribute to OpenCities, an open-source 3D map of real cities.

Fork and clone https://github.com/william-wei-zhu/opencities, then read AGENTS.md and follow it.

Ask me which one I want to do, and suggest a few ideas for each:
1. Add a new place: major cities or national parks missing from the map.
2. Improve a place already on the map: buildings or attractions that need help.

Show me the result before you open a pull request.
```

Every new place follows [the same rules](AGENTS.md#the-rules-for-every-new-place): it has a real position on Earth, stays light and fast, lines up with its neighbors, and lists its best-known landmarks, up to five, which become a tour on the site. That is how all the cities can one day join into [one map of the Earth](docs/shared-map.md).

Six principles guide what goes in: [openness, working and breaking nothing, speed, staying true to the real place, simplicity and delight](CONTRIBUTING.md#our-six-principles). Our [vision and four priorities](docs/vision.md) say why we build it and what comes first.

Or click any building on [opencities.dev](https://opencities.dev) to get a prompt for that building.

You can add:

- **A city, town or national park** anywhere in the world, built from open map data with one command
- **An area**, such as a campus, park or downtown
- **A building**, with its real shape and height. Its history and facts come live from Exa, so you don't have to write them
- **A business**, with its website, address and hours
- **The look** of every city, such as water, trees, light and windows

## Use a city in your project

```html
<div id="city" style="height: 500px"></div>
<script type="module">
  import { mountCity } from "https://opencities.dev/opencities.js";
  mountCity("#city", { place: "us/chicago" });
</script>
```

Or build your own 3D world on a real city, with `npm install opencities three`:

```js
import { loadCity } from "opencities/three";

const city = await loadCity("us/chicago", { at: [41.8789, -87.6359], radius: 1000 });
scene.add(city.group); // your own three.js scene, in meters
```

The [package's page](packages/opencities/npm/README.md) shows the rest, including plain data for other tools. There are [examples](examples/README.md) to copy for [three.js](examples/three), [React](examples/react) and [CesiumJS](examples/cesium).

There is no key and no sign-up. If your site limits what it may load with a Content Security Policy, allow both `https://opencities.dev` and `https://maps.opencities.dev`, where the large map files are.

- **Every place and its id:** `https://opencities.dev/places/index.json`
- **Controls:** pass `onReady: (city) => {}` to get `zoom`, `turn`, `tilt`, `reset`, `goTo([lat, lon])`, `select(buildingId)`, `weather("snow")` and `time("night")`. Pass `onPick: (picked) => {}` to know what someone clicked. `mountCity` returns a function that removes the city.
- **Plain data:** `loadCityData` in the [package](packages/opencities/npm/README.md) reads it for you, in meters. The files themselves are `place.json`, `scene.json`, `facts.json` and `edits.json` in `https://opencities.dev/places/us/chicago/`. [AGENTS.md](AGENTS.md) explains the formats. Large files may answer with a redirect to `maps.opencities.dev`, so let your code follow it (`curl -L`). Keep starting from these addresses, because the folders on `maps.opencities.dev` get a new name whenever a place changes. `files` in a place's `place.json` always has the current one.

To let your agent build with our cities, paste this:

```text
Add the OpenCities MCP server to your own settings: https://opencities.dev/api/mcp
It is remote, streamable HTTP, needs no key and is read-only. Then call how_to_build.
```

Or add it yourself:

- **Claude Code:** `claude mcp add --transport http opencities https://opencities.dev/api/mcp`
- **Codex:** `codex mcp add opencities --url https://opencities.dev/api/mcp`

## Credit OpenCities

**If you show our city data to other people, you must credit OpenCities where they can see it.** The map from `opencities.js` already does this in its corner, so keep that credit readable. Anywhere else, such as your own app, a video or a picture, add this:

```md
Map: [OpenCities](https://opencities.dev), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)
```

Add the other sources in the place's `place.json` too. If you publish improved city data, share it under the same license. If you use only our code, keep its license text, and please say "Built with OpenCities". [ATTRIBUTION.md](ATTRIBUTION.md) covers each case.

## Run it yourself

You need Node 22 or later.

```sh
git clone https://github.com/william-wei-zhu/opencities
cd opencities
npm install
npm run dev                               # http://localhost:3517
npm run new -- "Hanover, New Hampshire"   # build a place
npm run check                             # check places before a pull request
npm test
npm run speed -- us/hanover               # print how fast a place loads, with the site running
```

Your copy keeps every map file itself, and needs no storage or keys. It works without other people in it. To let visitors see each other, run the small open-source server in [live/](live/README.md), which fits Cloudflare's free plan. Visitors can choose to stay private, and nobody can type a message.

## What is accurate, and what isn't yet

- Outlines, streets and water come from OpenStreetMap.
- Many heights in Boston, Chicago, Washington, San Francisco, Scottsdale and Seattle were measured by public laser scans. Most in New York are recorded on the map or by the city. The rest come from the map or are estimated.
- Window patterns and most wall colors are typical of each place, not a record of each building.
- What you read about a building is found live on the web by Exa, with links to its sources, so it may contain mistakes. A fact counts as checked only when a contributor added its source and date.

## Keep every place fast

Every city and park uses the same viewer, so these rules apply to all of them:

- **Show the first view first.** A map is cut into squares. The ones in view load first, the rest follow, and nothing off screen is drawn. This happens by itself for every place.
- **Aim for these numbers.** On a phone, a place should open in about 2 seconds, never freeze for longer than 0.2 seconds, also on someone's first visit, and take at most 250 MB of graphics memory and 150 MB of page memory. For a city or a building they are goals: nobody has to measure them, and anyone can make a place faster later. For a change to code that every place uses, they are limits. `npm run speed -- fr/paris` measures them, with `FIRST=1` in front for a first visit.
- **One of them always counts.** `npm run check` refuses a place that takes more than 250 MB of graphics memory, because a phone's browser can reload the page then.
- **Never trade looks for speed.** Pictures before and after a speed change must match.
- **Keep the whole place light.** The goal for its map, photos and trees is 10 MB together. `npm run check` measures it and tells you when a place is over, but never refuses it for that.
- **Add as much detail as you like.** People see it up close, and a simple version from far away. Add a landmark with `npm run landmark`, which makes a light shape for the map and a detailed one that waits until someone comes near.
- **Store each corner once.** Buildings, bridges and landmarks share the corners of their walls and roofs, which takes about a quarter less memory. `npm test` checks this.
- **Test the biggest places.** After changing the viewer, measure Paris and London and compare them with the version before.

[BUILDING.md](BUILDING.md#speed) explains how.

## Learn and improve

[BUILDING.md](BUILDING.md) has what we have learned about building 3D places, the current limits, and ideas worth trying.

## Contributors

[Everyone who has built OpenCities, and what they added](https://opencities.dev/contributors). The newest change comes first, beside a globe that shows the map grow. [Still open](https://opencities.dev/contribute?tab=open) shows the large cities that nobody has built yet. The page updates itself when a pull request is merged, and each pull request gets its own certificate to share.

## Sponsors

![Exa logo](https://exa.imgix.net/site/brand/exa-mark-email.png)

Sponsored by **Exa**, the search engine for AI. [Try Exa Search →](<https://exa.ai/?utm_source=github&utm_medium=readme&utm_campaign=oss_builder_grant&utm_content=oss_d8fbcdd75ce5eda7aa084fdfe76f09ee>)

## Licenses

The code is [MIT](LICENSE). The city data is mostly [ODbL](DATA-LICENSE.md): credit OpenStreetMap and OpenCities, and share improvements to the data under the same license. Keep the credit line that the viewer shows. [ATTRIBUTION.md](ATTRIBUTION.md) explains how to credit OpenCities. **Using it at a company?** [Read what you can do and what you must do](docs/companies.md).

Don't reuse the portraits of the core builders and reviewers in `site/public/brand/builders`. They belong to the people in them and aren't covered by this repository's licenses.
