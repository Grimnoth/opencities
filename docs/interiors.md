# Build the inside of a building

People can go inside a few public buildings. Walk up to one from any side, press **Go inside**, and the hall opens as a scene of its own. It loads only then, so it never slows down a city. `places/it/rome/interiors/r3374342.json`, the Pantheon, is the example.

This is new, so **open an issue before you start**, and say which building and what your sources are.

## Which buildings

**Only public places can have an inside,** whether you add one or change one.

- **Public places only:** museums, stations, libraries, halls, places of worship that welcome visitors, and the public tour areas of famous buildings.
- **Never** a home, a hotel room, a staff or service area, or anything that shows security: guard posts, cameras, safes, secure rooms or escape routes. Leave these out even if a plan shows them.
- **Never** a police station, prison, embassy or military building, even one with a public part.
- **Nothing political:** no flags, national emblems, party symbols, slogans or portraits of leaders, and no country's name, also when the real room has them.
- **No one else's art, names or ads:** leave a statue, painting, window or mural that may still be protected as a plain shape or out. No logos, brands or people's names.
- One room, on one floor. Stairs and upper floors don't work yet.
- If you aren't sure the public may see it, leave it out.

`npm run check` refuses an inside:

- without `public`: the page that says anyone may visit, such as the building's opening hours or visitor page
- of a building listed under `"private"` in `place.json`
- of a building that the map calls a police station, prison, embassy or military building
- of a building that the map calls a home, such as a house or apartments. A house that is now a museum needs that fixed on OpenStreetMap first

## Where to find what you need

| What | Good places to look |
| --- | --- |
| Sizes and layout | The building's own website and visitor plans, the city's or nation's heritage records, the architect, museum and library publications |
| Old or famous buildings in the United States | The [Historic American Buildings Survey](https://www.loc.gov/collections/historic-american-buildings-landscapes-and-engineering-records/) at the Library of Congress has measured drawings and photos. Check the rights statement of each item |
| Looks, colors and patterns | Your own photos, where photography is allowed, or openly licensed ones, such as on Wikimedia Commons |
| The door | The entrance on [OpenStreetMap](https://www.openstreetmap.org) |

The [rules on sources](../AGENTS.md#rules-on-sources) apply here too. Never copy or trace Google Maps or Street View, Apple or Bing maps, virtual tours, or a plan or photo whose license doesn't allow it. A published measurement can be cited. Where you can't find a number, estimate it and say so in `notes`, or leave that part out.

## The two files

Both go in `places/<country>/<place>/interiors/`, named after the building's map id.

**`<map id>.glb`** is the room: at most 2 MB, without compression. Use meters, with up as +Y, east as +X and north as -Z, the floor at height 0 and the middle of the room at 0, 0. Plain colors only: pictures aren't shown yet, so `npm run check` refuses them. It also refuses links to outside files, compression, and more than 60,000 triangles. `site/scripts/art/pantheon-inside.mjs` draws one in code with the tools in `tools.mjs`.

**`<map id>.json`** says where people can go. Spots inside are meters `[east, north]` of the middle.

| Field | Meaning |
| --- | --- |
| `id`, `name`, `by` | The building's map id, its name and your GitHub username |
| `door`, `reach` | The entrance as `[latitude, longitude]`, and how near it someone can go in, 1 to 60 meters. Within 25 meters of any wall works too |
| `start` | `{ "at": [east, north], "facing": 180 }`, where people arrive. `facing` is a compass direction. It must be on the floor |
| `outline` | The corners of the floor people can walk on |
| `columns` | Optional `[east, north, radius]` of round things to walk around |
| `ceiling` | `wall` is the walls' height. For a round dome, add `dome`, its radius, and `niche`, the height outside it |
| `model` | The `.glb` file's name |
| `light` | Optional. The room's own light, as below |
| `public` | `{ "source": "https://...", "checked": "2026-12-26" }`, the page that says anyone may visit |
| `sources`, `license`, `checked`, `notes` | Where it comes from, an open license, the date you looked, and what you estimated |

**Light.** `light` has `day` and, if the room looks different then, `night`. The room follows the city's time of day. Without a `light`, it is lit evenly. Without a `night`, the beams go out and the rest dims. Each of the two has:

- `sky`, `floor` and `fill`: the soft light's color from above and from below, and its strength from 0 to 5
- `background`: what shows through openings
- `lamps`: optional, each `{ "at": [east, north, up], "color": "#fff0d8", "strength": 0.4 }`
- `spots`: optional beams, such as the sun through a window, each with `from`, `to`, `color`, `strength` and `angle` in degrees

At most 4 lamps and spots together for each.

Credit your sources in `SOURCES.md` in the place's folder.

## Check it

A reviewer goes through "The inside of a building" in [docs/reviewing.md](reviewing.md), so go through it yourself first.

`npm run check -- places/it/rome` checks the files. Then walk in on the running site, on a computer and a phone: go around every wall and column, try all three views, and go back out.
