# London, Ontario

- **Its address is `/london-ontario`,** because `/london` is taken.
- **The laser scan is from May 2017.** Both the national mosaic and Ontario's own model hold that survey here. Ontario's survey of 2025 ends just outside the city. About 3% of the buildings stood on bare ground in 2017, and are drawn from their floors or at a usual height.
- **OpenStreetMap lies 0.2 m east and 0.7 m south of the scan,** measured on the walls of 5,256 buildings.
- **Too many floors on the map make false towers.** Sixteen buildings had two to five times as many floors on the map as the scan shows. The builder takes a building that is far taller on the map for one newer than the scan, so one of 14 m was drawn 79 m high. `recounted` in `builder/cities/ca-london-ontario.mjs` lists them. To find such cases, compare every drawn height with the scan, and look for a finished flat roof under a tall block.
- **Ontario's model at half a meter is worth a look for landmarks.** Its image service gives a clip in degrees with pixels that are as wide as they are high, so ask for a picture whose width and height fit the clip. A square picture of a clip that isn't square comes back with more ground than you asked for.
- **Turn a scan to the walls before measuring.** University College stands about 10° one way and the downtown blocks about 21° the other way, and a table along the walls shows every ridge.
- **The arena must be a model.** The map calls Canada Life Place a stadium, so the builder left it open with grass inside, and nobody could click it.
- **The courthouse isn't on the tour,** because it stands 162 m from the arena, and arriving at one could check off both. It has a model all the same.
- **Tower tops are read from the scan for about 40 towers.** The builder had given several flat ones a sloped roof.
- **Three new towers have no height that we may use.** Lists give One Richmond Row, Riverwalk and Clarence Square heights that were measured in Google Earth, so theirs are estimated from their floors.
- **The arena changed its name.** Wikidata still had Budweiser Gardens and John Labatt Centre in five languages, so those say Canada Life Place now.
- **Look again at these:** Centro North, 101 m, was still being built and is left out. Revo's middle tower and 400 Lyle Street were half built in the scan, so they take the height of the finished tower beside them. Which of the two SOHOSQ blocks has the tower of 23 floors is a guess.
- **Two bridges sit 3 to 4 m too low,** near 43.0202, -81.3047 and 42.9806, -81.2563.
- **The railway's banks have jagged green edges** near 42.978, -81.256. They come from the viewer that every city shares.

The landmarks are in `buildings/` and `models/`, so they stay when the map is built again:

```sh
npm run new -- "London, Ontario" --name "London Ontario" --at="42.991,-81.258" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/london-ontario
npm run dev
```

Then set `name` in `place.json` back to "London". The map is a December 2026 snapshot. Colors and windows are estimated.

To draw the six models again:

```sh
node site/scripts/art/london-ontario.mjs .cache
npm run landmark -- places/ca/london-ontario .cache/cathedral.glb --building w119805905 --at "42.98739,-81.25024" --name "St. Peter's Cathedral Basilica" --by gdilla --source "https://www.openstreetmap.org/way/119805905" --license ODbL-1.0
npm run landmark -- places/ca/london-ontario .cache/university-college.glb --building w118764092 --at "43.0087,-81.27321" --name "University College" --by gdilla --source "https://www.openstreetmap.org/way/118764092" --license ODbL-1.0
npm run landmark -- places/ca/london-ontario .cache/courthouse.glb --building w983800131 --at "42.98195,-81.2546" --name "Middlesex County Courthouse" --by gdilla --source "https://www.openstreetmap.org/way/983800131" --license ODbL-1.0
npm run landmark -- places/ca/london-ontario .cache/banting-house.glb --building w140996993 --at "42.99,-81.23177" --name "Banting House" --by gdilla --source "https://www.openstreetmap.org/way/140996993" --license ODbL-1.0
npm run landmark -- places/ca/london-ontario .cache/canada-life-place.glb --building w63013167 --at "42.98228,-81.25242" --name "Canada Life Place" --by gdilla --source "https://www.openstreetmap.org/way/63013167" --license ODbL-1.0
npm run landmark -- places/ca/london-ontario .cache/eldon-house.glb --building w237319429 --at "42.98486,-81.25544" --name "Eldon House" --by gdilla --source "https://www.openstreetmap.org/way/237319429" --license ODbL-1.0
```
