# What we learned about Valencia

## Building it again

```sh
npm run new -- "Valencia, Spain" --at "39.4640,-0.3640" --reach 4500 --most 44200 --extract valencia.osm.pbf
node site/scripts/valencia-heights.mjs valencia.osm.pbf valencia.asc laz --write > heights.json
for n in cathedral llotja serrans quart nord; do node site/scripts/art/valencia-$n.mjs places/es/valencia; done
node site/scripts/art/valencia-trees.mjs
npm run roads -- places/es/valencia --extract valencia.osm.pbf
npm run trains -- places/es/valencia --extract valencia.osm.pbf
npm run furniture -- places/es/valencia
npm run signs -- places/es/valencia
npm run languages -- places/es/valencia
```

It takes about eight minutes. 4.5 km hold 42,566 buildings, just under the limit. 5 km would go over it. `new` drops `heights` from `place.json`, and the second command writes it again. "Heights" below says where its files come from.

## Heights

Before the second command, put the 102 [2023 CNIG tiles](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) in `laz/` and fetch the [Geofabrik Valencia extract](https://download.geofabrik.de/europe/spain/valencia.html) used for the scene and run this from the repository root. Omit `--write` for a dry run. The report lists each ID, old height and new height in meters.

```sh
curl -fL 'https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=721800,4366500,731800,4376500&WIDTH=4000&HEIGHT=4000&FORMAT=application/asc' -o valencia.asc
node site/scripts/valencia-heights.mjs valencia.osm.pbf valencia.asc laz --write > heights.json
```

The scene has building vertices in 102 one-kilometer tiles. The Valencia municipality filter returned 88 of these. Search for the other 14 by filename. In `PNOA_2023_VAL_X-Y_H30_NPC02.laz`, X and Y mark the northwest corner in kilometers in EPSG:25830. Ranges include both ends.

| X | Y |
| --- | --- |
| 721 | 4376–4377 |
| 722–728 | 4367–4377 |
| 729 | 4368–4377 |
| 730 | 4368, 4370–4377 |
| 731 | 4368, 4370–4372 |

- **The 2023 survey supplies 5,207 heights** and the 2009 grid supplies 873. Of 3,734 roofs with readings from both surveys and no mapped start date, including controls, 3,625 agreed within 2 m. The median absolute difference was 0.5 m.
- For the LAZ files we keep building and ground returns (classes 6 and 2) separately in 1 m cells. Subtract the median nearby ground level within 12 m of the walls from the median roof level at least 1 m inside. Require at least 12 roof cells, 70% coverage and 15 ground cells. Skip a spread over 3 m on the roof or 1.5 m on the ground between the 10th and 90th percentiles. With too little evidence, try the old grid.
- **The IGN grid gives building heights above ground** at 2.5 m spacing. This is the first survey, flown in 2009, so a building could have changed since. The grid used here has SHA-256 `f01a841fdfcf9bc17c045d5836888151e520c4a4c6441299a118bf87dc837334`. The extract for the height pass was dated December 29, 2026.
- **6,080 guesses now use the scan**, including 316 that were already right to the nearest half meter. The building must match the map outline exactly and have no height, floors or separate sections. The median limits the influence of chimneys. For the old grid at least eight cells must have readings, at least 85% of the interior must be covered, and the middle 80% of readings must span at most 3 m. Skip roofs over 3,000 square meters and surveys from the year of construction or earlier. Changes over 12 m require the two surveys to agree within 2 m.
- **Catastro works in small boxes.** Ask the [building parts service](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&version=2.0.0&request=GetFeature&typenames=bu:BuildingPart&srsName=EPSG:25830&bbox=726000,4374000,726500,4374500,EPSG:25830) for `numberOfFloorsAboveGround`. Split slow requests. Clip each part to the building, keep courtyard holes, and union parts with equal counts before comparing areas. The same part can have different IDs across requests.
- For the combined comparison, the Benimaclet queries and four 1 km squares starting at (725000, 4372000), (727000, 4375000), (723000, 4373000) and (724000, 4373000) in EPSG:25830 returned parts even beyond their edges. After review, 695 candidates had one count on at least 80% of the outline. Against 3.4 m per floor plus 0.6 m, the median absolute difference went from 3.5 to 1.3 m. We set aside 15 differences over 4 m and kept 12 where both surveys agreed within 2 m. Floor counts are only a cross-check.
- **One large correction in Benimaclet** is [Carrer de Daniel Balaciart 5](https://www.openstreetmap.org/way/1094067849). The old guess was 8.5 m. The 2009 scan gives 35 m, the 2023 scan gives 36 m and Catastro shows 12 floors on 93% of the building. Nearby w741084523 and w741084528 already have low bases and tall sections. A single floor count would miss that.
- The counts include survey buildings and buildings whose sections have floors among the guesses, so the summary overstates how many are still guesses.
- **The usual height for a size was wrong for halls and schools.** Most wide buildings with known floors are tall flats, so about 6,700 others stood 24 m tall. `typicalRoof` in `builder/cities/es-valencia.mjs` follows the nine closest buildings instead. With known floors hidden, the average miss fell from 2.5 to 1.5 floors for wide buildings.
- **Towers drawn in sections have only floors there,** which at 3.4 m each came out up to 10 m too low. `stretch` makes them end at a published height (`TOWERS`), or at the height the map gives for the whole building. It skips a height more than a quarter off its floors: the map gives Sorolla Palace (w1152960670) 75 m for 17 floors, so it keeps about 58 m.
- **The map's own heights are rarely sourced.** Ademuz 1 and 2 (90 m), Finca de Hierro (85 m), Torre Patraix and Torre Orriols (80 m) and Living València (72 m) follow it, without a published source. Wikipedia's list gives 90 m for the Ademuz towers too.
- **One survey outline can cover a whole hospital.** The site at 39.484, -0.390 came with the 16 floors of its tower and became a slab of 13,000 square meters, 55 m tall. `spain-floors.mjs` ignores more than 6 floors on an outline over 3,000 square meters.
- **The base of Sky Homes (r17297170) stood 75 m tall,** because the map leaves most of it out of its sections. The city's file adds that base. Blasco Ibáñez Garden (w391550332) had the reverse: only its base was drawn, so `gardenTower` adds the tower.
- **The stairs on w789942327 say 29 floors on a building of 18.** They are drawn as 19.

## What is drawn

- **OpenStreetMap lacks one building in eight,** mostly farm sheds, garden villages and halls at the port. The national survey has them, through Overture. They have no map id. About 840 huts under 60 square meters without a count of floors are left out.
- **The survey counts open tanks as houses.** Three at two sewage works and one block in a pool of the aquarium stood in water. `LEFT_OUT` in the city's file keeps them out.
- Nou Mestalla isn't finished, so it stays out. Look again after the summer of 2027.
- Many farmhouses in the fields carry the names of families. They are in `private`, except those with a public use or an entry in Wikidata.

## Trees in Benimaclet

The city lists 3,552 planting sites in neighborhood 141. Only a tree and a site that are each other's closest match within 3 m share a species. The script keeps existing shapes and gives 416 previously generic trees a shape, including 51 palms. It leaves every position and height alone. The inventory gives height ranges, so these would be poor evidence for moving a treetop or changing its height.

## Ground and water

- **The old bed of the Turia is a park about 5 m below the streets.** `hilly` keeps it. The City of Arts and Sciences stands at its end, near sea level.
- The river itself runs in the wide channel south of the city.

## Landmarks

- **Five landmarks were compared with one photo each on December 29, 2026:** the cathedral's Apostles' door, the front of the Llotja on the market square, the river side of the Torres de Serrans, the street front of the Estació del Nord, and L'Hemisfèric. `SOURCES.md` lists the photos. The Torres de Quart, the Micalet, the cathedral's main front and every other side are still estimated.
- **Sizes come from the photos too.** The plan's corners in a photo tell where the photographer stood, and from there each level can be worked out. Expect them to be within 1 or 2 m.
- **The Torres de Serrans stand about 29 m above the street in the photo.** OpenStreetMap's 33 m has no source, and probably counts from the bottom of the dry moat, which isn't drawn. The model is 29 m tall.
- **The station's end towers are much taller than its front.** The map gives 15 m for all of it. The photo shows about 14 m at the eaves and 22 m at the turrets.
- **The Llotja's map heights leave out the battlements,** and its hall is nearly as high as the consulate, about 19 m and not 17 m.
- **The cathedral's choir is lower than the map says.** The photo shows sky through the round gallery where a 21 m choir would stand, so it ends at 17.6 m and the walk around it at 13.2 m.
- **`bar` in `tools.mjs` draws its surfaces facing in,** so bars look black on pale stone. `valencia-kit.mjs` turns them out. Other places' scripts still have this.
- **The City of Arts and Sciences is plain on purpose,** because Spain has no clear exception for 3D models of recent buildings. The domes and the long gable give the size and place only. L'Hemisfèric also has the dark top and pale sides of its photo, which was taken at dusk, so its daylight colors are a guess. The Umbracle isn't drawn as a landmark.
- We found no official page with a height for Torres de Serrans or Torres de Quart. The Torres de Quart use the map's 34 m, and neither has a height fact. The city's pages and Visit Valencia say nothing about it.
- The map gives the Àgora 86 m. Its architect says 70 m, which is used.
- The tower of Santa Caterina came out brick red, because its sections have no color. The city's file gives them the usual stone.
- The Mercat Central is only its outline under a flat roof, and the churches without sections are plain blocks. Both are good next steps.
