# What we learned building Rouen

## Size

- **Count the outlines before you choose the reach.** The land register cuts Rouen's old town into small pieces, so OpenStreetMap has about 73,500 building outlines within 3 km of the cathedral, 108,000 within 4 km and 150,000 within 6 km. `--reach 3000 --most 44200` keeps the old town, both banks of the Seine and the hill of Bonsecours, and stays under 10 MB.
- **The Seine needs what the Garonne needed.** Seagoing ships moor at Rouen's quays, and the hills rise 150 m beside the river. `builder/cities/fr-rouen.mjs` copies Bordeaux: IGN's bare ground with a height every 16 m, and wide water leveled.

## Heights

- **Check the raw returns as well as the grid.** IGN's surface model shows a platform at 101 m around the cathedral's spire. The worksite is temporary. Its grid also stops at 68 m on Saint-Romain. In the point cloud, returns including class 1 follow the slate cap up to 79.95 m and the spire to 146.72 m. For the tips we used the cathedral's published heights of 82 and 151 m. Heights around the edges of the Butter Tower vary too, so its crown follows the published 75 m.
- **Measure each roof separately.** The aisle roofs rise from about 17 to 20 m and the axial chapel's ridge reaches nearly 27 m, where the map's building parts gave just 14 m. A section across the point cloud separates the pinnacles, roof and gutter. On a surface grid, count only the cells that no higher part covers and that lie 1 m in from the edge, or the wall of the nave is measured with the aisle.
- **Ask from where a published height is counted.** The map gave the Archives tower 104 m, and the regional culture office gives 90 m, and 104 m above the Seine. In the scan its roof is 81 m above the ground beside it, which is 89.6 m above the sea, and its plant room reaches 84 m. The file gives the measured height and says so in its notes.
- **A tower can stand beside its outline.** The scan has the Archives tower a few meters southeast of its outline on the map. Its footprint is the box around every cell more than 60 m above the ground, turned along their longest direction.
- **The basilica of Bonsecours and the church of St Joan of Arc had no published height.** The map drew them 13 m and 8 m tall. The scan gives 47.6 m for the spire and 29 m for the crest of the church's roof.
- **The Gros-Horloge lantern almost disappears from the surface grid.** The 50 cm grid stops at 36.8 m. The original points, including those outside the building class, show the open lantern, its cap at 42.1 m and the vane up to 43.5 m. The same scan separates the pavilion roof at 20.1 m from the ornaments up to 22.7 m.

## Shapes

- **Check all three silhouettes.** The cathedral's first iron lattice lost its thin gilded tip in the distant view. Extending the central shaft all the way to the tip keeps the 151 m silhouette in the light model too.
- **A recent church stays plain.** The church of St Joan of Arc was finished in 1979, and its architect died in 1991, so its design is protected in France until the end of 2061 (see "A building can be protected by its architect's copyright" in `BUILDING.md`). It has a pale base up to the eaves at 7.5 m and seven plain slate slopes above, which follow the scan: a low slope from the west, a crest, and a fall toward the east. The Archives tower is two plain blocks for the same reason.

- **Measure the ridges around the courtyard.** At the Aître Saint-Maclou, the highest returns in the middle are trees. Following each range separately gives ridges of about 10 m on three sides and 12 m on the south side. OpenStreetMap puts the south entrance in an adjacent building. Follow the footways below both buildings and put the two short turns into the courtyard first in the model’s gates. The first matching gate decides whether a visitor can turn.

## Tour

- **A sight can be a point on the map.** OpenStreetMap holds the Aître Saint-Maclou as a node, and the galleries around its courtyard are a building without a name. The tour uses that building's id with the node's Wikidata number, so `npm run languages` finds its names, and `npm run ready` puts the name in `facts.json`.
- **Measure from the forecourt at Rive-Droite.** The site spans the railway cutting. A ground sample at the middle of its footprint can put the entrance well above the square. Use the doors to set the reference level and measure the roof and the deck behind them from that level.
- **The yellow cranes have different reaches.** The two portals are nearly 40 m apart along the quay. The tops of the jibs and the rotation axes are offset from the footprint centres. Read them separately in the point cloud and leave the passage through each portal open.
- **Read the two arms of the Seine separately.** The axis turns sharply at the upstream end of Pont Corneille's first deck. A straight line between banks missed the island road by tens of metres. On Pont Mathilde the island section bends gradually, with a steel span at either end.
- **Check the quay below the road.** At the north end of Pont Boieldieu the smoothed ground raises the lower road. Allowing 0.6 m there restored clearance at all 98 crossings in the road builder. Rerun the roads command after changing a bridge profile.
