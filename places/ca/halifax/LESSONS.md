# Halifax

- **Nearly every height is measured, by laser from the air.** The national mosaic uses a survey of about 2018 here: Nova Centre is finished, The Roy has its crane and nothing stands yet at Richmond Yards. No page that gives its exact year was found. OpenStreetMap lies 0.05 m west and 0.66 m north of the scan, measured on 32,381 walls, and Halifax and Dartmouth differ by up to 2 m.
- **Wires look like rows of tall trees.** About half of the trees over 23 m stood in lines along the transmission lines. `WIRES` in `builder/cities/ca-halifax.mjs` holds those lines from OpenStreetMap, and `canGrow` leaves out what stands tall under them. It also leaves out the container terminals, the shipyard and the dockyard, where the tall spots are cranes and ships.
- **A mast can look like a tree.** The one on Georges Island stood as a tree 14 m tall until `canGrow` left it out.
- **A bridge raises the halls under it.** Three dockyard halls under the Macdonald Bridge came out up to 56 m tall. `withoutSpans` takes both bridges out of the scan before it reads roofs.
- **Cranes stood over many sites in the survey.** The Camille, Gorsebrook Park and Pavilion took the height of a crane's arm, so their files in `buildings/` hold the roof beside it. A plain drawing of the scan, with the map's outlines over it, shows this at once.
- **A base can take its tower's height.** This happened to the Maritime Centre and the Westin, whose outlines on the map hold both.
- **The map lacks heights for the newest towers,** and draws only their bases. Eleven have a published height. The City's reports are on cdn.halifax.ca, and a search engine finds them. They also give the tower's place for Richmond Yards A, Parkland at the Common, The Elevation, Cunard Residences and The Trinity. For The Kevel, The Angus and West22 the tower's place on its base is estimated.
- **Other buildings newer than the survey** have their floors from the map, or else a low estimate. Dawson Tower and Richmond Yards C and E are examples: the first has no height, and the other two aren't on the map yet.
- **Published heights can differ from the scan.** Wikipedia's list has 106 m for The Vüze, 87.1 m for The Alexander, 78 m for the Maritime Centre and 75 m for Queen Square. The scan has flat roofs at 94, 71, 82 and 58 m above the ground around them, and the map keeps those. The City's report on The Alexander has 21 storeys, which fits 71 m.
- **The Citadel's ground comes from one script.** The bare ground of the scan leaves out the ramparts, because they stand on vaults and count as buildings. `halifax-ground.mjs` reads them from the scan's top layer and replaces the finer ground that `npm run new` makes, both here and on Georges Island.
- **Look for plain blocks inside a model.** The Town Clock is a relation on the map, `r13640380`, and its block stood through the model until `replaces` named it. A hut on the Citadel's rampart was drawn 10 m tall, because its height counts from the bare ground under the rampart.
- **The Citadel was compared with one photo from the air.** The parade is bare gravel and not a lawn with paths, and a road runs around the whole hill. The Cavalier has a pale roof, pavilions at both ends of its veranda and a back of small gables. The North Magazine is brown, and three small buildings were missing. The scan then gave their sizes. `halifax-paths.mjs` paints the parade and the roads, because the builder draws no service roads.
- **A narrow yard hides from the scan.** Beside the North Magazine the wall's foot was read on the magazine's roof, so the wall was left out. `yard` in `halifax-kit.mjs` gives its foot. `HUTS` there levels the ground under small buildings on the ramparts, which came out as mounds.
- **Three other places were compared with a photo:** St. Mary's front and tower, one end of Province House, and Georges Island with its lighthouse, each with a single photo. The comparison gave St. Mary's its big windows under the gables, stepped buttresses, tall belfry opening and thicker spire, and Province House its small end pediments, niches and arched ground floor. SOURCES.md names the photos.
- **Still estimated, without a photo:** the size and number of the Citadel's openings, its bridge, the yards on its masts and all sides that face away from the photo, the Prince of Wales Tower's openings and stairs, the Town Clock, St. Paul's, City Hall, the sides and back of St. Mary's, and the far end of Province House. Outlines, walls and roofs are measured everywhere.
- **One photo can give heights.** St. Mary's photo looks steeply upward. The horizon, the gable's tip and the spire's tip, whose heights are known, fix the camera, and then every ledge can be read to about half a meter. The laser scan of the spire agreed.
- **Finer ground beside ordinary ground looks like facets on a bare hill.** `npm run new` cuts only the squares that miss the real ground by 0.35 m, so on the slope below the Citadel fine and rough squares lay side by side. `halifax-ground.mjs` now asks for every square of the hill and the island with `rough: 0`. The heights are the scan's own, and nothing is smoothed. It adds 0.13 MB.
- **Ground in one large piece can freeze the page.** With a height every 16 m and the finer squares of the forts, the ground's list of triangles was 12.3 MB, and handing it to the graphics chip froze the page for about 0.3 s behind the opening screen. In five first visits each, a list of 11.4 MB froze it too, and lists of 10.3 MB and less didn't. With 20 m it is about 8 MB, the forts keep their finer ground, and the longest freeze fell from about 324 to 86 ms. The list takes 24 bytes for each square of the ground and 1,536 for each square that is cut finer.
- **Coarser ground loses a narrow cutting.** The railway runs in a deep cutting through the South End. With a height every 20 m, ordinary squares stretched from rim to rim, and the tracks rode up to 12 m too high. `CUTTING` in `halifax-ground.mjs` gives it finer squares, 493 of them, which leaves the ground's list at 8.6 MB.
- **A walkway that ends in the middle of a bridge gets no measured height.** The map cuts both paths of the Macdonald Bridge there, 54 m above the water, and one hung 6 m under the road. `roadSurvey` in `builder/cities/ca-halifax.mjs` gives their heights.
- **When the ground's zero moves, a bridge's towers stay.** Their heights count from the water, so run `npm run bridges` afterward. Both bridges stood 1 m too low until then.
- **Seven buildings had the day of a bulk edit as their year on OpenStreetMap,** October 27, 2023. Those years are left out. Look again after a rebuild.
- **The seabed is not the map's zero.** The scan has the harbor 1 m below the sea, so everything on land counted from there. `settle` in `builder/cities/ca-halifax.mjs` puts it at 0.

To build the map again, in this order:

```sh
npm run new -- "Halifax, Nova Scotia" --name Halifax --at "44.650,-63.585" --reach 5000 --most 44200
node site/scripts/art/halifax-ground.mjs places/ca/halifax
node site/scripts/art/halifax-citadel.mjs places/ca/halifax
node site/scripts/art/halifax-landmarks.mjs places/ca/halifax
npm run roads -- places/ca/halifax
node site/scripts/art/halifax-paths.mjs places/ca/halifax
npm run fences -- places/ca/halifax
npm run trains -- places/ca/halifax
```

The map is a December 2026 snapshot.
