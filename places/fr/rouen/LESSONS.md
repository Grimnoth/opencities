# What we learned building Rouen

## Size

- **Count the outlines before you choose the reach.** The land register cuts Rouen's old town into small pieces, so OpenStreetMap has about 73,500 building outlines within 3 km of the cathedral, 108,000 within 4 km and 150,000 within 6 km. `--reach 3000 --most 44200` keeps the old town, both banks of the Seine and the hill of Bonsecours, and stays under 10 MB.
- **The Seine needs what the Garonne needed.** Seagoing ships moor at Rouen's quays, and the hills rise 150 m beside the river. `builder/cities/fr-rouen.mjs` copies Bordeaux: IGN's bare ground with a height every 16 m, and wide water leveled.

## Heights

- **Check the chimney above the ridge.** At the Halle aux Toiles the class 1 points form a rectangular stack on the south slope up to 25.46 m, 1.86 m above the ridge previously used for the height.
- **Check the raw returns as well as the grid.** IGN's surface model shows a platform at 101 m around the cathedral's spire. The worksite is temporary. Its grid also stops at 68 m on Saint-Romain. In the point cloud, returns including class 1 follow the slate cap up to 79.95 m and the spire to 146.72 m. For the tips we used the cathedral's published heights of 82 and 151 m. Heights around the edges of the Butter Tower vary too, so its crown follows the published 75 m.
- **Measure each roof separately.** The aisle roofs rise from about 17 to 20 m and the axial chapel's ridge reaches nearly 27 m, where the map's building parts gave just 14 m. A section across the point cloud separates the pinnacles, roof and gutter. On a surface grid, count only the cells that no higher part covers and that lie 1 m in from the edge, or the wall of the nave is measured with the aisle.
- **Ask from where a published height is counted.** The map gave the Archives tower 104 m, and the regional culture office gives 90 m, and 104 m above the Seine. In the scan its roof is 81 m above the ground beside it, which is 89.6 m above the sea, and its plant room reaches 84 m. The file gives the measured height and says so in its notes.
- **A tower can stand beside its outline.** The scan has the Archives tower a few meters southeast of its outline on the map. Its footprint is the box around every cell more than 60 m above the ground, turned along their longest direction.
- **The basilica of Bonsecours and the church of St Joan of Arc had no published height.** The map drew them 13 m and 8 m tall. The scan gives 47.6 m for the spire and 29 m for the crest of the church's roof.
- **The Gros-Horloge lantern almost disappears from the surface grid.** The 50 cm grid stops at 36.8 m. The original points, including those outside the building class, show the open lantern, its cap at 42.1 m and the vane up to 43.5 m. The same scan separates the pavilion roof at 20.1 m from the ornaments up to 22.7 m.
- **Separate the two groups of roof lights at the Théâtre des Arts.** The twelve small squares facing Place des Arts rise just above a 26 m roof. The taller group sits on the stage tower at 31.7 m. Follow each roof across the scan before assigning the height to the block below it. The roof behind the tower drops to about 10 m between the wings.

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

## Old town and port

- **Check the outline as well as the name.** The Rouen museum name on way 1110002039 belongs to a cycle shelter. The large civic building facing square Verdrel is way 64181527. Its two covered courts are visible both in the surface grid and on the aerial photo. Two small buildings named after Hangar 107 are cycle shelters as well.
- **Read the donjon across the centre.** The 30 m height from the map misses most of the conical roof. Profiles in two directions put the eaves near 26–27 m and the roof tip at 40.7 m. The projecting timber gallery is wider than the stone cylinder.
- **Keep opposite street fronts distinct.** Rue du Gros-Horloge changes direction beside the pavilion. Fit each frontage to its own two corners and check the view from both sides of the arch. The houses option keeps the separate outlines available for picking after the first export.

- **Check the railways against the decks.** Rive-Droite has four platforms below the road and car park. Cut only the open stretches, otherwise the street or station entrance sinks. Keep the track elevation low into the tunnels. At Eauplet and Jeanne d’Arc use the model’s own deck samples and lateral offsets for the train paths. Stop the automatic ballast where the model takes over.
- **Anchor floating landings out in the water.** A point on a gangway samples the sloping bank. Check that the model origin reads the same height as the river before laying out the deck and boats.
- **Check both views of the moorings.** The aerial photo shows faint outlines through the water even where no boat has been built. Follow each group of hulls around the bend opposite Île Lacroix. Give the distant model the same hulls and cabin roofs so that a row stays visible when its railings and lights unload.
- **Check a cross section through both lanes on each level.** At Quai de la Bourse the road above the wall is nearly six metres higher than the road alongside the railway. Sample the centre of each carriageway across its lanes, then refine the terrain along the step. Check the sides where the cars run as well as the centre lines. Keep the walls clear of bridge approaches and ramps.
- **Compare the two IGN layers over Martainville.** The ground scan follows the railway through the junction at the end of Quai de Paris. Use the surface scan for the street there. The short tunnel otherwise disappears in the automatic railway build and the ballast climbs onto the upper quay.
- **Sample both levels after packing the triangles.** At Quai du Havre a 2.28 m grid left ridges in the outer lanes of the D 6015. Widening the cutting alone lowered the lanes above it. A 1.6 m grid and a transition midway between the two road axes kept both levels clear at 2 m on either side of each centre line.
- **Pave what the map says is paved.** `paved: true` in `builder/cities/fr-rouen.mjs` paves the walking streets and squares whose `surface` on OpenStreetMap is stone, and keeps cars off them: 71 pieces of street and 15 squares of small setts, such as the Rue du Gros-Horloge and the Place de la Cathédrale, and 41 pieces of street and 22 squares of slabs. Photos on Wikimedia Commons show the setts of the Rue du Gros-Horloge: small and gray, in rows across the street. The Place de la Cathédrale is a relation on the map, and the small patches inside it, such as lawns, stay unpaved. The map gives the Rue du Gros-Horloge no width, so the paving is fitted to the walls of its houses. The promenades along the Seine are asphalt on the map and stay as they were. Run `npm run roads` first and `npm run street` after it. The raised roads, their ramps and posts came out the same as without paving, and so did `rouen-rails.mjs`.

## Seine Innopolis

- **Measure from the two stair pavilions.** The inventory gives 147 m for the mill. The mapped west wall and the IGN roof edges agree on about 131 m. Fit the forty bays between the pavilions to that span. The entrance wing shifts the centre of the combined footprint east, so use the midpoint of the mill ridge to place the model.

## Hôtel-Dieu

- **Look behind the clock for the lantern.** Its axis is about 11 m behind the façade. The surface grid misses the cupola, so the two chimneys on the north wing appear highest. Including class 1 in the point cloud brings back the columns and cupola at 26.15 m above the site.
- **Fit the western car park to the drawn ground.** The site drops nearly six metres from the north wall to the railings by the square. Cut even the narrow white stripes along the terrain triangles. Otherwise parts of a row disappear below the asphalt. Use `terrainFit` for the whole model and extend the masonry below the ground on the downhill side.

## Rouen neighbourhoods

- **Compare both spires in the point cloud.** A one-metre sampling interval missed the tips at Saint-Paul by several metres. The raw returns reach almost exactly the same height on both sides. At Saint-André the highest returns belong to the stair turret above the roof terrace.
- **Look on both sides of a narrow outline.** At Porte Guillaume-Lion the survey places the ridge about 3 m closer to the quay than the mapped centre. Move the passage with the model so that the walkable strip stays under the arch.
- **Check the raw returns on the port buildings.** The surface grid misses the Marégraphe roof, which appears in the unclassified points. At the sugar silo the bare ground grid follows the cone. Compare levels on the apron around the drum before placing the model. The port script lowers only the high samples under and beside that roof and leaves the fine quay grids intact.
- **Compare the raw points with a cross section.** Tree crowns over the clock house reach 20 m in the grid. The glass roof reaches just over 10 m. At Saint-Julien, the same grid misses the west cross, which has returns at 14.97 m.
- **Fit the base of Fontaine Sainte-Marie at street level.** The reservoir lawn sits about 4.5 m higher than the entrance steps. Using the middle of the footprint as the datum buries the lower flight.
- **Check the tree layer in the cour d’honneur.** The four rows are already in `trees.bin`. The Hôtel-Dieu script supplies low planting and the walks around them.
