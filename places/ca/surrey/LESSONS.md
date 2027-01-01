# Surrey

- **The map is centered on City Centre,** not on the middle of the city, which is 40 km across. It reaches over the Fraser River to downtown New Westminster, so all three great bridges are in it.
- **The scan is from 2024 and 2025 and covers all of the map.** The list also has tiles of 2016 that answer "not found". `since: 2024` in `builder/lidarbc.mjs` leaves them out.
- **Two towers were still rising when they were scanned.** Plaza One and Plaza Two at King George Hub have the scan's outlines and their published heights.
- **OpenStreetMap lacks about 650 buildings here,** among them seven towers of 75 to 144 m. Microsoft's outlines give the houses, but none of those towers. The corners of 129 larger buildings were read off the scan, into `builder/cities/ca-surrey-scanned.json`. Once one is mapped, the next build uses the map's outline instead.
- **Four of those seven towers still had cranes when they were scanned,** so they may be taller now. Their heights are of the highest floor that the scan saw.
- **Raised roads and heaps of gravel look like roofs too.** Of 151 shapes that stood in the scan with no outline, 21 were bridges and their ramps, heaps or stacks of goods, and were left out by eye.
- **Half of the laser's light goes through the edges of a glass tower.** The middle height of Central City's roof came out at 84 m, and the roof is at 101 m. `known` in `builder/leafy.mjs` puts such a section right.
- **Something moored in a river looks like a building in a scan.** One of 1,275 m² lay wholly in the Fraser River, so it was taken out.
- **A new bridge can be half built in a scan.** The Riverview Bridge had its ends and its cranes. Its road dipped to the river until its four lines got estimated heights, as `footbridges` in `builder/cities/ca-surrey.mjs`. Such a line has to meet the measured road at the same height: it first ended 6 m too high, and the road dropped by that much within 12 m.
- **The scan has a hole at Port Mann Bridge's north tower,** because the river gave no light back. The tower stands where the map has it, as high as the south one.
- **The map's zero is 5 m below the sea.** Heights in `bridges/` count from there, so they are 5 m more than the scan's.
- **Central City is three things in one outline:** a flat mall 8 m high, a raised hall and campus of 24 to 31 m, and the tower. The scan's middle height drew it all as a flat mall, so it has a section for each.
- **The usual way to measure a bridge needs the ground under it,** and over a river the scan has none. So Port Mann's road was drawn 5 m too low, and SkyTrain ran 40 m below the cables of its own bridge. `site/scripts/art/surrey-decks.mjs` reads both along the map's lines, into `builder/cities/ca-surrey-decks.json`. It takes the one gentle line that most of the scan agrees with, so the roof of a station doesn't count.
- **A flat row of cable ends doesn't fit a road that arches.** Around a single tower, cables follow the road as it is drawn, so Port Mann has a file in `bridges/` for each of its two towers.
- **The builder hangs those cables from the nearest corner of any raised road.** A straight road keeps few corners, so 28 of Riverview's 80 cables ended on the low railway bridge beside it, 40 m under their own road. More points in the road's line don't help, because the builder leaves out those on a straight line. `site/scripts/art/surrey-cables.mjs` hangs each cable from the piece of road beside it.
- **Give a measured height only to the railway it was measured on.** A freight track that passes near SkyTrain took its height at one point, and jumped up by 15 m and back.
- **The way up to a bridge isn't a bridge on the map,** so `roadSurvey` isn't asked about it, and the highway stood 6 m above the end of Port Mann. A line in `footbridges` that reaches onto the bridge covers it.
- **SkyBridge carries only tracks**, which cables can't follow yet, so theirs end up to 3 m below the track in the middle and 6 m above it at the ends.
- **SkyTrain's bridge got a row of posts in the river,** until `builder/trains.mjs` learned that tracks on a bridge in `bridges/` need none.
- **Trees hide roofs.** They were taken off 11,302 roofs. Another 3,767 are too deep under trees to see.

The landmarks are in `buildings/` and `bridges/`, so they stay when the map is built again:

```sh
npm run new -- "Surrey, British Columbia" --at "49.189,-122.848" --reach 4500
node site/scripts/art/surrey-cables.mjs
node site/scripts/art/surrey-rails.mjs places/ca/surrey
npm run dev
```

That command alone leaves out about 7,000 trees that only OpenStreetMap has, because the scan already gives a list. `bin/opencities.mjs` reads both only with a downloaded map (`--extract`). This map was made with `trees: true` set there by hand for one run, which reads the same trees without the download. `npm run trains` leaves `rails.json` alone here, so run its script instead.

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
