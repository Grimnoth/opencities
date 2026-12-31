# One shared map: from two cities to the whole Earth

**Status:** December 2026. Every place is prepared, and the first half of stage 1 works: Philadelphia and Camden can be cut into shared tiles and looked at on a test page. The live site doesn't use them yet. Each further step starts only when a maintainer says so. How cities join today is under "Connecting two places" in [BUILDING.md](../BUILDING.md).

## What happens now

The site looks and works the same as before.

- **Done:** every place is cut into tiles of the world grid (rule 1), and says how high above the sea its zero is. `npm run check` keeps new places that way. See "Keep every place ready for the shared map" in [BUILDING.md](../BUILDING.md).
- **Works on a test page:** Philadelphia and Camden as one map, described under "How the tiles work".
- **Later:** connecting regions, such as Philadelphia to New York. Nothing is built out or paid for until William decides.
- **The aim:** fly, walk or drag from one city to the next, such as Washington, DC to Baltimore, without switching maps.
- **Known gap:** Washington is drawn flat, though its ground has about 85 m of relief. It needs real ground heights before it can join a neighbor.

## Context

Each city is its own square map laid over the next. That works for pairs. Philadelphia to New York (135 km) would take about 25 overlapping maps, with every overlap stored twice, seams in the water, and no way to zoom out. The Earth would be impossible.

**Goal:** one map of the Earth. Zoom out to the globe, zoom in anywhere, and walk between any two places. Detailed cities sit on top of a light map that is everywhere.

## Six rules that keep it ready for the globe

Every stage follows these, starting with the first two cities.

1. **A tile knows where it is on Earth,** never how far it is from a city. It uses the standard web map grid, so every spot has one fixed tile. (The grid stops at 85 degrees north and south, which leaves out only the poles.)
2. **Everything is drawn relative to the camera.** One flat projection from Philadelphia already stretches New York by 1.2%, and our tree format overflows past 16 km. Close up the ground is treated as flat. Far out, the same tiles bend around the globe.
3. **Levels of detail, like steps on a ladder.** Full detail nearby, then simpler tiles, up to one picture of the Earth. Memory depends on what is in view, not on how much exists.
4. **Tiles may be missing.** The viewer then shows the simpler tile above. So any area can be filled in at any time, in any order, with no list of neighbors.
5. **Build only what changed.** Adding a building remakes the few tiles it touches, never the whole map.
6. **The repo holds what people make; storage holds what machines make.** `places/` stays the source for cities, landmarks, facts and certificates. Generated tiles live in separate file storage.

## How the tiles work

`npm run tiles -- us/philadelphia us/camden` cuts any list of places, and `/shared-map` shows them beside today's map on your own computer.

| Zoom | What a tile holds | Width at 40 degrees north |
| --- | --- | --- |
| 15 | Everything: ground, streets, water, buildings, bridges, trees and a photo as sharp as its source | About 0.9 km |
| 13 | The ground, the larger parks and roads, and only tall or very wide buildings | About 3.7 km |
| 11 | The ground and the tallest towers | About 15 km |

**The rules, for anyone who changes this:**

- **No list of cities, anywhere.** `root.json` lists only the zoom 11 tiles, and each simple tile names the ones inside it. A visitor looks up only where they are. When there are thousands of zoom 11 tiles, add zoom 9 to `SIMPLE` in `engine/world-format.mjs`.
- **Every spot comes from one place.** Where maps overlap, `shares` in `site/scripts/tiles.mjs` divides the ground between them. A building on two maps is matched by its OpenStreetMap id, so it is drawn once.
- **Neighboring tiles meet exactly.** They share corners, heights above the sea and the points where bridges are cut. Ground heights blend where two maps overlap.
- **Photos are never sharper or blurrier than their source,** and places next to each other are matched in brightness. Philadelphia's and Camden's differed by 12%.
- **A file is named after what is in it.** It can be kept forever, and an area whose places haven't changed isn't made again.
- **Nothing is lost quietly.** A place with something the tiles can't hold yet is refused, with the reason.
- **Memory has a fixed limit,** 700 MB on a computer and 220 MB on a phone by the viewer's own estimate, however many cities there are.

**What we measured, with both cities:**

| | Result |
| --- | --- |
| Tiles | 112, about 15 MB |
| Time to cut | 18 s, or 0.2 s when nothing changed |
| Buildings | All 31,350, each in exactly one full tile |
| Dragging along the same path | 25 ms a frame, the same as today's map |

**What can join, in December 2026:** `npm run tiles` says it for any place. Camden, Oakland, Seattle, Scottsdale, Mexico City, Singapore, Hanover, Warsaw and Astana have nothing the tiles can't hold. The others need one of these first:

- **3D landmarks** (`models`): Chicago, Washington, London, Paris, Tokyo, San Francisco, Vancouver, Rio, Mumbai, Düsseldorf and, since the Rocky Steps, Philadelphia. Its steps also cut the ground open (`pits`).
- **Towers and cables from a laser scan** (`tapers`, `beams`): New York, Boston, San Francisco, Tokyo, Sydney, Hong Kong, Vancouver and the Bay Bridge.
- **Waterfalls and the mountains around a park** (`falls`, `beyond`): the parks, Rio and Bariloche.
- **Tunnels:** the Bay Bridge.

**Not on the test page yet:** traffic, street lamps, weather, walking, driving, flying, tapping, search, credits and city names. They stay the same for visitors, and moving them over is the second half of stage 1. Positions count from where the view opens, so a trip of hundreds of kilometers also needs that point to move along (rule 2).

**Facts about streets** (`road-facts.json`) aren't in the tiles yet either. They list a place's streets in the same order as its map, and `site/scripts/tiles.mjs` goes through that same list before it cuts a street at a tile's edge. So it can look each one up there, and write what it finds beside the piece.

**Street furniture** (`furniture.json`) isn't in the tiles yet either. The file keeps the OpenStreetMap id of each piece, so two overlapping places can later agree on which pieces are the same.

**Street signs** (`signs.json`) aren't in the tiles yet either. The file keeps the OpenStreetMap node of each corner, so two overlapping places can later agree on which corners are the same.

## Will it hold 500 cities?

The tiles will. What has to change on the way is where files are kept, and the generated ones have moved already.

| | 29 places, now | 500 places, at the same average |
| --- | --- | --- |
| `places/` in the repo | 320 MB | About 5.5 GB, past GitHub's advice of 5 GB |
| Files made for the site | 537 MB | About 9 GB, in file storage |
| What a visitor loads | The nearby places, whole | Only the tiles around them |

- **Generated files are in storage** since December 26, 2026, as under "Storage and hosting".
- **Move large source files, such as photos and scans, out of Git** before `places/` reaches about 2 GB. Where to is still to be decided.
- **Make tiles only for changed places** when a pull request is merged. `npm run tiles` already skips the rest, but `site/scripts/prepare.mjs` still makes every place again each time.

## Where the map comes from

| Layer | Source | Where |
| --- | --- | --- |
| Detailed cities | `places/`, built and checked by people as today | Where someone built one |
| Light map: land, water, roads, plain buildings | OpenStreetMap downloads, then a whole-planet tile file | Everywhere |
| Terrain | The open terrain tiles we use now | Everywhere |
| Photos | National aerial photos where open, satellite pictures elsewhere | Everywhere, sharper in some countries |

Where a city exists, it replaces the light map inside its real border.

**To check before relying on them:** the license, size and update schedule of a planet tile file and of worldwide satellite pictures. Google, Apple and Bing are never used.

## Stages

### Stage 1. Philadelphia and Camden on shared tiles

- **Built:** cutting (`site/scripts/tiles.mjs`) and drawing (`engine/world.ts`), as under "How the tiles work".
- **Next, move over** what is measured from a city's center today: camera limits, tapping, collisions, traffic, lamps, shadows, small map, credits and search (`view.ts`, `build.ts`, `detail.ts`, `explore/`).
- **Kept:** building colors, page addresses, `?building=` links, and names that change at the real border. Other cities keep today's path until stage 4.

### Stage 2. Philadelphia to New York

- The light map first, for a band about 16 km wide, from New Jersey, Pennsylvania and New York downloads.
- New York joins with its landmarks unchanged.
- Then Trenton, Princeton and Newark in detail, one at a time, through the usual steps and checks.
- **Move tiles to file storage here,** before the band is added to anything.

### Stage 3. Regions join up

- The light map grows by state and country, using the same command.
- Tiles are remade automatically when a contribution is merged.
- Contributors can fill in any town, and it appears in place with no setup.

### Stage 4. The globe

- Move all remaining places to shared tiles, and retire the old path and the joining maps.
- Zoom out from any street to the whole Earth. The light map covers every country.
- Detailed areas keep growing where people build them. The whole Earth in full detail is not the goal.

## Storage and hosting

| What | Where |
| --- | --- |
| Code, and each city's source "recipe" in `places/` | GitHub, as today |
| The app | Vercel, as today |
| Generated map files | A public Cloudflare R2 bucket at `maps.opencities.dev`, under the same license as the map data. Since December 26, 2026 |

For now, the site also keeps its own copy of every map file, in case something goes wrong. Step 6 below ends that.

**How it works:** when `MAPS_URL` is set, `site/scripts/maps.mjs` sends each place's large files (squares, photos, trees, `street.json`, `furniture.json`, `signs.json`, `road-facts.json` and `scene.json`) to R2 as the site is built. They go in a folder named after what is in them, so only places that changed are sent. The place's `place.json` then says where they are, in `files`. The small files that the site's own pages read stay on the site. Forks and local copies need none of this.

**Only places that changed are made again.** `site/scripts/kept.mjs` keeps one saved result for each place on R2, under `kept/`, with a fingerprint of everything it was made from: the place's own files, the contributed buildings of the maps it touches, the shared code that makes places, and the versions of Node's engine and sharp.

- **The next version reuses it** when the fingerprint is the same. A change to that shared code makes every place again.
- **When in doubt, a place is made again,** as when a result is damaged or R2 doesn't answer. Without `MAPS_URL`, as on your computer, every place is always made.
- **Every version for the live site also makes three unchanged places again** and compares them. If one comes out differently, no saved result is used for that version.
- **`site/scripts/place.mjs` makes a place,** and may read only that place's folder and what it is handed. Anything else would be missing from the fingerprint, and the site could show an old map.
- **GitHub's checks of a pull request download and make only the places that it changes, and a few of each kind.** `site/scripts/lean.mjs` picks them. All places together are over 4 GB, and saved results fit only until the code that makes a place changes, so every check used to make every city again. The merge train still makes them all before it merges.
- **GitHub's checks of a pull request and of a merge train read the saved results too,** and never write any. They build with the same version of Node as Vercel, because another one makes another fingerprint. The full check before each release makes every place, so a change that breaks an untouched place still shows before it is live.
- **To make everything again,** set `FRESH=1` in Vercel for one version.

**Vercel builds the live site from a slim copy.** Downloading the project took more than half of a build in December 2026, and `scene.json`, the photos and `trees.bin` are 70% of it. GitHub keeps every file on `main`, so contributors notice nothing. While the repository variable `SLIM` is `on`, a job moves the branch `slim` after every push to `main`, beside the checks (or [after them](#publish-only-versions-that-passed)): the same version without those files, and with `slim.json`, which lists them by git's own code for what is in each.

- **`site/scripts/slim.mjs` makes it** from git's lists, without downloading a map.
- **A place that didn't change needs none of them.** R2 keeps its saved result and, under `sent/`, the address of its large files. `site/scripts/bring.mjs` gets the files of every other place from GitHub, where git checks each one.
- **To go back to `main`,** make it the production branch in Vercel again, take `"main": false` out of `site/vercel.json`, and set `SLIM` to `off`.
- **If `slim` stands still,** the live site does too. Look at the runs of "Slim copy" on GitHub, or of "Release" when that makes the copy, and start it again there. It also looks twice an hour.
- **`/api/version` names the version of `main`,** not the commit on `slim`.
- **Never push to `slim` by hand.** The next version replaces what is there.

### Publish only versions that passed

`slim` normally gets the newest `main` right after each push, before the [full check](reviewing.md#the-release-branch). On December 28 and 29, 2026, three versions were deployed like that and failed their checks. With the repository variables `SLIM`, `RELEASE` and `SLIM_RELEASE` all `on`, the job "Release" makes `slim` from [`release`](reviewing.md#the-release-branch) instead, and "Slim copy" rests. Nothing changes in Vercel. With any other value, everything works as before.

- **To switch it on,** set `SLIM_RELEASE` to `on`, then start "Release" on GitHub. Its last step names the version it copied, and a few minutes later `/api/version` does too.
- **The live site never goes back.** While `slim` has a newer version than `release`, as on the first day, it waits until `release` has caught up.
- **While `main` fails, nothing new goes live,** and what is live stays. After an hour an issue says that `release` is stuck. Fix or revert the change on `main`, or start the checks again if the machine failed.
- **To publish an urgent fix without waiting,** a maintainer uses the `publish-now` skill, in `.agents/skills/publish-now/SKILL.md`. It skips the wait once and turns it back on.
- **To go back to how it was,** set `SLIM_RELEASE` to `off` and start "Slim copy". The newest `main` then goes live, passed or not. Switching `RELEASE` off does the same.
- **`npm run finish` waits 8 minutes for the live site,** which is too short then. It says that the change isn't live yet, and posts and cleans up nothing. Run it again later.

### How it was set up

To do the same for a copy of your own:

1. Make a bucket, and give it a custom domain such as `maps.opencities.dev`.
2. Let any site read it. Add a response header rule that sets `Access-Control-Allow-Origin: *` for that domain, so cached copies have it too.
3. Add a cache rule that makes everything on that domain eligible for caching, and follows the files' own cache times.
4. Make an R2 key that can read and write that bucket only.
5. In Vercel, add `MAPS_URL` for production and previews. Add `R2_ENDPOINT`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` for production only.
6. Once it has worked for a while, add `MAPS_ONLY=1` for production and previews. The site then stops keeping its own copy, and old addresses lead to R2.

To go back, remove `MAPS_ONLY` and `MAPS_URL` and build the site again. `npm run maps` lists folders that no version has used for 30 days, and `npm run maps -- --delete` deletes them.

**Why R2:** downloads are free there, and they are what grows with visitors.

| What, read on December 25, 2026 | Figure |
| --- | --- |
| [GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) repo | Ideally under 1 GB, and under 5 GB strongly recommended. Files over 100 MiB are blocked |
| [Vercel](https://vercel.com/docs/plans/hobby) free plan, each month | 100 GB of data transfer and 1,000,000 CDN requests |
| [R2](https://developers.cloudflare.com/r2/pricing/) free amount, each month | 10 GB stored, 1 million writes and 10 million reads |
| R2 storage after that | $0.0185 per GB-month for subscriptions from January 1, 2027. Earlier ones pay $0.015 until March 15, 2027, then $0.0185 |
| R2 operations after that | $4.50 per million writes, $0.36 per million reads |
| R2 downloads | Free |
| [Google Cloud Storage](https://cloud.google.com/storage/pricing) downloads, for comparison | $0.12 per GiB to most of the world, for the first 10 TiB a month. [100 GB a month is free](https://docs.cloud.google.com/free/docs/free-cloud-features), in three US regions only |
| [Firebase Storage](https://firebase.google.com/pricing), for comparison | Needs the pay-as-you-go plan. The same free amounts, then Google Cloud Storage prices |

- **On December 26, 2026,** with 65 places, the files prepared for the site are 1.1 GB. About 1 GB of that is on R2, and the other 95 MB has to stay on the site.
- **The live site needs a custom domain on the bucket.** The `r2.dev` address is limited in speed and [meant only for development](https://developers.cloudflare.com/r2/buckets/public-buckets/).
- **Map files need a cache rule,** because only some file types are cached by default.

## Detailed buildings

**Add as much detail as you like. People see it up close, and a simple version from far away.** This works on today's map. The shared map's test page doesn't load detail up close yet, so its tiles hold each contributed building in full.

- **Two versions of each building,** as two steps on the ladder of detail (rule 3). The simple one is in the map square and is seen from far away. The detailed one is a file of its own that loads within about 600 meters, and leaves memory when people move away.
- **Nobody makes the simple version by hand.** `npm run landmark` makes it for a 3D model. For a building made of sections, the site makes it when it prepares the map, in `packages/opencities/src/engine/heavy.ts`. It tries a few ways, and keeps the one closest to the real shape.
- **The nearest buildings get their detail first.** Only so much detail is open at once, set by `ROOM` in `packages/opencities/src/engine/near.ts`. A street full of detailed buildings shows the closest ones in full.

| What | Limit |
| --- | --- |
| 3D model up close, on computers | 1,200 KB and 260,000 triangles for each file |
| 3D model up close, on phones | 600 KB and 130,000 triangles for each file. `npm run landmark` aims for 45,000 |
| Light version of a 3D model, in `models/` | 600 KB |
| Building made of sections, in `buildings/` | 2,000 sections and about 45,000 triangles. Above 5,000 it gets a simple version of about 4,000, or up to 5,000 for an open frame such as a Ferris wheel |
| All detail open at once, on computers | 650,000 triangles and 250 MB of graphics memory |
| All detail open at once, on phones | 140,000 triangles and 45 MB of graphics memory |
| Whole place, without the detail up close | 250 MB of graphics memory for shapes. A 10 MB download is the goal |

## Rough size

From today's places, as a guide only:

| Area | Size at Camden's detail (about 0.12 MB per square km) |
| --- | --- |
| Philadelphia to New York band, about 2,200 square km | About 0.3 GB, less for light tiles |
| All land on Earth, 149 million square km | About 18,000 GB |

The repo's `places/` folder is 0.32 GB now. So full detail everywhere is out of reach, the light map has to be much smaller, and storage will cost money at some point. In stage 2 we measure 10 km of light tiles and work out the real cost before building more.

## What each stage must pass

- **Looks:** no worse than the live site at the opening view, from above, at street level, at sunset and at night. An earlier test with tiled photos lost woods and sharpness. In daylight from above, the shared tiles keep both. Street level, sunset and night are still to be compared.
- **Speed:** opens in 2 s, freezes 0.2 s at most, 250 MB of shapes, 150 MB for the page, 2.5 MB to open. Memory stays level on a long flight.
- **Travel:** all crossings and bridge drives pass, starting where a visitor starts.
- **Tests:** tile edges match, every building is in one full-detail tile, colors match, and a missing tile shows the simpler one.
- **Globe rules:** the same code draws a test tile south of the equator, one across the date line, and one in the far north.
- **People:** a maintainer tries each stage locally, in an ordinary browser and on a phone, before it is published.

## When to stop and ask

- A limit can't be met, or a city looks worse.
- Something would cost money, such as file storage.
- The way contributors add places would have to change.
- A data source's license is unclear.
