# What we learned about Phoenix

## Building it again

```sh
npm run new -- "Phoenix, Arizona" --at "33.452,-112.068" --reach 5100 --most 44200 --extract .cache/Phoenix.osm.pbf
NODE_OPTIONS="--max-old-space-size=7000" npm run measure -- places/us/phoenix --extract .cache/Phoenix.osm.pbf
node --experimental-strip-types site/scripts/art/phoenix-landmarks.mjs places/us/phoenix
npm run roads -- places/us/phoenix --extract .cache/Phoenix.osm.pbf
npm run trains -- places/us/phoenix --extract .cache/Phoenix.osm.pbf
npm run tree-shapes -- places/us/phoenix --extract .cache/Phoenix.osm.pbf
```

- **`npm run measure` needs more memory than Node gives by itself.** It read the whole scan and then stopped with "heap out of memory". The scan is kept, so the second try takes two minutes.
- **The map has 49,559 buildings in this square.** Drawing the 44,200 largest left houses out, so `joins` turns the 5,359 smallest into blocks.
- A rebuild brings back wrong heights in `facts.json`. See the last point under Heights.
- The map service was busy, so `signs.json` was cut from the first, wider version of December 28, 2026. `npm run signs` reads it again.

## Heights

- **98.7% of the buildings are measured** by the scan of 2020, `AZ_MaricopaPinal_1_2020`. It marks only ground and everything else, so `wooded` keeps palms from counting as roofs.
- **It agrees with the published towers and doesn't stop at a height.** Chase Tower reads 148.0 m at its highest wide step (published 147.2), and U.S. Bank Center 124.3 m (124.1).
- **`npm run measure` stops at the main roof.** More than 50 towers have sections read from the scan, one for each step, so their crowns are there. Check the list of tall buildings against the map for one that was missed: the Westward Ho ended at 39.5 m, and is 63.4 m tall under its mast.
- **The scan saw building cranes.** Over Adeline, X Phoenix, Joy on 4th and Fusion on First they reach 25 to 45 m above the roof.
- **Fourteen buildings are newer than the scan, or were half built.** They are drawn as plain blocks at their published heights, or at an estimate from their floors. Where a base and a tower are told apart, the public aerial photo of 2023 shows roughly where the tower stands, and the notes say what is estimated. Wikipedia's list gives Ray Phoenix 89 m without a source, so its 83 m is worked out from 26 floors. The list has no source for Sol Modern, Saiya and X Phoenix either, so none of them shows a checked height. The north side of X Phoenix is left out.
- **Check the ground along a wide building's edges, not only at its middle.** It falls by up to 7.6 m along the east side of Chase Field, so walls that ended at the street hung in the air there. The model's walls now go 8.5 m down into the ground.
- **Read the footnotes of a list of tall buildings.** Wikipedia's takes eight of its heights from Google Earth, which we can't use. PALMtower and Adeline have the Skyscraper Center's instead, and Joy on 4th the map's 90 m. Skye on 6th, Moontower, Derby and AVE Phoenix Sky are estimated from their floors, so none of these four shows a checked height.
- **The Maeve's published heights disagree:** 113.6 m on Wikipedia and on the map, 129.2 m at the Skyscraper Center. The lower one is drawn, and the panel doesn't call it checked.
- **The map gives several towers the height of their lobby.** Renaissance Square was 7.4 m and 100 West Washington 8.4 m. Such numbers were taken out of `facts.json`, for 22 buildings. City Hall's 128.8 m went too: the scan reads 102 m.
- Six large, low buildings are newer than the scan, which saw empty lots. They have typical heights, not measured ones.
- The Renaissance hotel is on the map twice. `w209130146` is the tower, and `w37057927` draws only the base.

## Where it ends before Scottsdale

- **The two maps don't overlap, on purpose.** The first version reached 6000 m from 33.455, -112.060 and overlapped by 1.5 km. The ground matched within 0.1 m, but `npm run neighbors` failed, because the bridges were 4.1 m apart.
- **Scottsdale's map has that bridge too high.** The points both maps share are nearly all on the ramp East Sky Harbor Boulevard South (`w30169926`). The scan of 2020 marks its deck as a bridge at 342.5 m above the sea, and this map drew it at 342.4 m. Scottsdale's map has 346.5 m.
- So this map now ends about 120 m west of Scottsdale's. **Sky Harbor's terminals and its control tower are left out.** Once Scottsdale's roads are read again, the map can reach farther east.

## Landmarks

- **Three landmarks were compared with one photo each:** the old Capitol from the northeast, St. Mary's Basilica from the south, and the Orpheum Theatre's northeast corner. The photos changed the colors, the rows of windows, the Capitol's parapet and portico, the Basilica's gable, belfries, green domes and terrace, and the Orpheum's marquee and band of ornament. Their sides and backs are still estimated, and so are the Orpheum's windows farther along both streets.
- **No photo was found for Chase Field, the Rosson House, the Luhrs Tower, or the old City Hall and Courthouse.** Their colors and small details are typical.
- **Read the scan again with the photo beside it.** The highest points of the Basilica are thin crosses, 1.9 m tall, which had been drawn as part of the lanterns and the gable. The scan also had the balcony, the buttresses and the Orpheum's marquee.
- Chase Field is drawn with its roof closed, as a plain shape, because it is newer than 1990. The ballpark gives 255 feet (77.7 m) for the roof without saying from where, the map 73.7 m, and the scan 68 m above the street, which is drawn.
- Palms are drawn only where the map names the species. Most street trees are round, although many are palms in reality.

## Water

- **Canals show only in the aerial photo.** The map has them as lines without a width, and only a few as areas, so most aren't drawn as water. The Salt River's bed is drawn where the map calls it water, although it is often dry.
