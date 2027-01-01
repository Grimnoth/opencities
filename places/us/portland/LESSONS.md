# Modeling the Willamette bridges

Use the original [Metro point cloud](https://www.fisheries.noaa.gov/inport/item/71982) for the arch and towers. The bridge deck class alone misses most of the steelwork. Look at the unclassified returns in a narrow strip along each rib and check the profile from the side. Poles can rise well above the crown.

Portland's terrain grid keeps older heights in open water. At Fremont the grid is about 2 m higher than the water returns from the 2019 flight. Anchor the steel to the survey's absolute elevations. Keep the two road profiles separate, since the upper deck hides the lower one from above. After a road rebuild run the Fremont generator again and check both connections.

At Tilikum, fitting the centerline between both surveyed deck edges corrected a roughly 2.5 degree rotation. Use both edges because returns spread out near the overlooks. On a crossing with tracks, compare the rail layer with the measured roadway as a separate step. The train line, rails, wires and posts all need to agree on height.

Check movable bridges from the side and above. On Steel the high points span the opening in thin lines with a visible sag. The dense transverse bars and machinery roof sit much lower. Photos with the span raised and lowered confirm that the truss travels with the roof. Keep the lower path level as the upper west approach slopes down. On Hawthorne, measure between the trusses separately from the deck edges. Traffic also passes outside both trusses.

Compare roof footprints in plan before placing operator rooms. Burnside and Morrison both have roofs near 31.8 m upstream. On Burnside the balconies face the opening. On Morrison the covered walks face the approaches. Thin lines of returns crossing the traffic lanes belong to signal supports. At Broadway the two rooms sit diagonally across the opening from one another. Follow the upper chord all the way across the closed leaves to capture the dip over the joint.

Extend the survey past both ends of the landmark. The old west limits at Marquam and Ross Island missed the western bearings by about 21 and 28 m. Recheck the generic road supports after moving these limits. At Tilikum, count each cable once as it crosses a tower. Fit the two visible slopes separately because the grades on the river and land sides differ.

# Union Station

Use the tower as the origin. Its map position is 108 m east and 991 m north of Portland’s center. The long axis runs southeast at about 140° true. Slice the point cloud along individual ridges to distinguish the high shed across the tracks from the two low roofs along them. Keep the pole height separate from the roof height.

An outline enclosing both canopies would make a solid obstacle across the platforms. Give the station only its enclosed rooms as building outlines and check the canopy edges against all three mapped intercity route lines after a rail update. Keep the original building ID so the same tour stop still opens the station.

# Union Station Annex and forecourt

Use the station axes for the annex, then shift the centerline toward the tracks. The round southeast end sits beside the tip of a mapped siding. Check the ends of the track segments as well as the long sides, including tracks with no passenger route. The phone mesh can move an eave by a few centimeters. Check the decoded phone and distant models after simplification.

Use the mapped circular flower bed to register the forecourt with the plan. Split long triangles across the changing map grade before drawing curbs or paving joints. Keep the drive and garden paths outside the annex’s solid outline. Set `terrainFit` on the annex model so the distant drawing keeps the paving at those heights instead of lowering it into the terrain.

# Powell’s City of Books

Keep the four map IDs. The shop covers the whole block, but the first tour stop belongs to the low roof at 10th and Burnside. Compare absolute roof elevations first and subtract the map ground separately for each footprint. Burnside climbs toward 11th, so applying a shared ground height changes the roof steps.

Check the door from both directions in Walk. A solid building section for the steps can block the path under the canopy. Open geometry draws the treads and handrails. Three floor strips carry the walker up to the landing from the low side and along the incline from the high side. The strips have rounded ends, so check the approaches a little off center as well.

After rebuilding Portland’s scene, run `node site/scripts/art/portland-powells.mjs places/us/portland` from the repository root. If either entrance outline moves, refit its local coordinates first. The script checks both rings before writing.

# West Hills canopy

Run `node site/scripts/art/portland-west-hills.mjs` after the Pittock grounds on the matching Portland map. The adjacent survey stores 48 refitted positions near Pittock, 14,900 height and shape changes at existing centres and 7,868 additional positions. It keeps the 55 grounds records intact. The script preserves trees appended outside the survey area. If the original records change or new centres overlap the area, rematch the survey before rebuilding. Keep the order because the viewer varies each crown by its record number.

In the [survey](../../../site/scripts/art/portland-west-hills.json), each move is a zero-based index, x, y and packed height. Each resize is an index and packed height. Additions omit the index. Coordinates are half metres east and north of the city centre. The last value is the crown code times 1,000 plus height in decimetres.

Subtract interpolated local ground from the laser returns before comparing the two sides of a ravine. An isolated high return can be a branch. Check the shoulders of the crown, a later photo and nearby records before adding a centre. We compared 1 m and 2 m grids where they overlap and subtracted the outer grid’s median 0.85 m excess. Tall, locally prominent peaks favoured cones. Broad shoulders favoured spreading crowns. Check park and trail boundaries again after rounding.

From town, look past Pittock to the saddle above Balch Creek. Check the same hill from the other side for roofs and grass openings. Near Leif Erikson Drive the lower broad crowns should leave gaps below the taller conifers. Keep the east lawn and the approach to the overlook open.

## Survey sources

Checked December 28–29, 2026. This survey covers Pittock Acres and wooded slopes to the west and north in the Portland map. Heights, centres and the mix of broad and pointed forms are estimates. The tree records describe visible crowns, without identifying individual species.

- The Oregon Lidar Consortium’s [2019 Portland Metro survey](https://www.fisheries.noaa.gov/inport/item/71982), via [USGS 3DEP](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/OR_OLCMetro_2019/ept.json), supplies public-domain ground and high returns. Subtract the local ground surface from the tops. Compare the surrounding canopy on overlapping 1 m and 2 m grids. Favour existing tree positions. Look for separate high points under continuous cover where the map is sparse.
- The [Oregon Statewide Imagery Program](https://www.oregon.gov/eis/geo/Pages/statewide-data-initiatives.aspx) makes its imagery available for public use. The [2024 service](https://imagery.oregonexplorer.info/arcgis/rest/services/OSIP_2024/OSIP_2024_WM/ImageServer) credits the Oregon Imagery Framework Implementation Team and Surdex. We used the summer image to exclude openings, roofs and areas where cover had changed. No imagery is included.
- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Bound new centres to [Forest Park](https://www.openstreetmap.org/relation/1760140), [Pittock Acres](https://www.openstreetmap.org/way/130708133), [Pittock Bird Sanctuary](https://www.openstreetmap.org/way/130712882), [Collins](https://www.openstreetmap.org/way/130712883), [Uhtoff](https://www.openstreetmap.org/way/450106121) and [Kehoe](https://www.openstreetmap.org/way/1115106621). Mapped woods also guide changes at existing centres. Screen out buildings, developed land, roads, water and clearings.
- At Pittock check the [lot](https://www.openstreetmap.org/way/5510644), [drive](https://www.openstreetmap.org/way/114741008), [service road](https://www.openstreetmap.org/way/125433417), [trail](https://www.openstreetmap.org/way/149061058), [crossing](https://www.openstreetmap.org/way/149061059) and [lower trail](https://www.openstreetmap.org/way/741577920). Farther north use the [Leif Erikson Drive](https://www.portland.gov/parks/leif-erikson-south) centreline for clearance, ways [997778172](https://www.openstreetmap.org/way/997778172), [997778173](https://www.openstreetmap.org/way/997778173), [105407029](https://www.openstreetmap.org/way/105407029) and [115685915](https://www.openstreetmap.org/way/115685915).
- Portland Parks & Recreation’s [Forest Park assessment, PDF pages 13–15](https://www.portland.gov/sites/default/files/2020-09/forest-park-dfc-2011.pdf#page=13) describes mixed stands by canopy cover. Those figures do not count stems. [EncMstr’s Wildwood trail photo](https://commons.wikimedia.org/wiki/File:Forest_park_wildwood_trail_in_early_summer_P2860.jpeg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), helped check layering and path clearance.

# Pittock Mansion

Fit each pair of wing planes before estimating the diagonal ridge. Isolate the returns projecting above those planes to find the dormers and stacks. Use the radius at several heights for the conical roofs. Trees near the service end also produce high returns, so check for a cap and a shaft in photographs.

The carriage porch has a room over it. Keep its drive outside the solid house outline and include the supporting piers separately. Check the landing and stair toe against the triangles of the hill, since the ground height used to place a model can differ from the visible surface.

Run `node site/scripts/art/portland-pittock-mansion.mjs places/us/portland modeselektr` from the repository root. An optional last argument writes the GLB for inspection. If the map center or ground changes, refit the local origin and datum first.

Pass a separate plain GLB to the landmark builder. The measured hips, cones, chimneys and porch carry the silhouette across the valley. A generic reduction preserved thousands of triangles of trim that were invisible from there. Check the six pick outlines and their heights again because the builder derives their tops from the light mesh.

The view when arriving from town can put one turret behind the other. The bearing of 234° for this stop looks across the lawn at both towers, a little off the 244.7° centerline to show the carriage wing.

## Pittock grounds

Run `node site/scripts/art/portland-pittock-grounds.mjs` from the repository root after the mansion, with Python 3, NumPy and Shapely 2.1 available. The adjacent survey JSON keeps the fitted elevations and local path lines. Retain the original 282.8 m house anchor. Refit the samples before using a different city center, grid or house datum.

Cut the paving against every terrain triangle it crosses. A wide strip with only its outside edges sampled can disappear in the middle of a bend. Test the walking line through the porch opening and both ways across the fan steps. The rounded end of a high floor strip can project across the final risers. Continue each curved strip down to the toe to remove that drop.

Check the whole veranda rim against the walking floor, including the bends around both turrets. At 9.65 m east and 10 m north of the house origin the floor should be at 284.19 m. A 2 m strip reaches 1.8 m to each side in `pavedOn`. Keep that reach clear of the first riser. Walk both curved flights up and down, including the outer corners of the fan.

Inspect the small file from the lawn bench and at the viewing rail. Reducing a mass of flower heads and the slender steel furniture together can remove the bench legs. Thin the flowers first and retain the painted frame faces. Moving only misplaced trees within their existing slots also keeps the rest of the city's variations stable.

# Pioneer Courthouse Square

Fit the ground to the two actual platform lips in rails.json. The street height alone leaves a drop beside the trains. The renderer and the walking map round their vertices differently. A sliver of exposed terrain on Morrison dropped the walker over a metre in a single step. Tucking the edge 24 mm underneath the platform closed the gap. Check both directions and a little to each side of the route.

Use the same triangles to set out paving and carry a person. The south landing has a different slope and radius from both banks of steps. Let each bank lose steps as it narrows. Keep the small distant click target over the entrance so the open floor leaves the café and courthouse easy to select. Rebuild with `node site/scripts/art/portland-pioneer-square.mjs places/us/portland` after regenerating Portland and check the platform coordinates before accepting a new rail map.

Check the lectern and entrance separately. Some LiDAR cells at the fountain contain both the lower walk and the upper coping. A median across both can put a step in midair. Follow the stair from the west and the dry walk from the east. Keep the transverse brick courses, grate and rail feet on the drawing surface so they do not change the walking grade.

A correct plan area alone missed a gap at the foot of the lectern. Split the long side of a floor triangle where another triangle ends against it before rounding to latitude and longitude. After including the rim, each plan edge should occur twice. Keep the two different elevations along a real drop. Sample the joints themselves as well as the regular grid.

Inspect repeated patterns on the small model at walking height. Simplifying the individual chess squares bent their rows on the angled boards. A generated grid on one flat surface kept all eight rows straight and needed fewer triangles.

Keep the full survey rim for the floor. The ground cut can skip points along a straight street if the new line stays inside that rim after rounding to map millimetres. Check the narrow strip against the actual MAX platforms. The floor search takes the first matching piece in each 8 m cell. Keep its fallback first and try pieces covering more of each cell before thin slivers. Compare heights on the joints before accepting a new order.

### Convention Center approaches

See [the sources and rebuild command](../../../site/scripts/art/portland-occ-plaza.mjs). The plaza has to agree with both the model and the walk. In `scene.floors` a width of 2 metres also picks up 0.8 m on each side and rounded ends. Test sideways as well as along a strip, especially at the turn toward the MLK doors. Keep the six garden IDs single-sourced. When another Portland project lands, start from its newest scene, regenerate the plaza and compare the other floor and model records. Preserve the compact lines in the Square's pit data.

## Paths and lawns on the west bank

At the Morrison ramps, grass ends at the parking area. Keep the concrete promenade visible through the park. Across the three OpenStreetMap park outlines, clip the ground to [Portland Parks](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Environment/MapServer/35) properties 156 and 916. Use the City's [vegetation survey](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Environment/MapServer/31) to separate cultivated herbaceous areas from adjacent woodland. Grass under trees and growing-season colors are estimates. Keep the [Willamette](https://www.openstreetmap.org/relation/215160), buildings, road edges, fountains, gardens and parking clear.

Give [sidewalk polygons](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/77) and mapped pedestrian areas priority over vegetation. Fill connections from [existing park trails](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Environment/MapServer/27) and at-grade OpenStreetMap paths. Use recorded widths where present. Estimate missing widths from the trail class or about 2.44 m. The neutral path finish does not distinguish every surface. Split faces at terrain edges and diagonals. Check the seams on foot and look for flicker as Hover returns through 310 m. These thin surfaces leave the walking floor and the bridge paths in place.

City of Portland, Oregon, open layers checked December 31, 2026 under [section VI of the City's terms](https://www.portlandmaps.com/bps/arpa/tos.pdf#page=3). [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), December 27 local extract, reviewed December 31, 2026. Park outlines and names come from [the north park](https://www.openstreetmap.org/way/27401099), [the Bowl](https://www.openstreetmap.org/relation/2130034) and [South Waterfront Park](https://www.openstreetmap.org/way/130666914).

## Downtown streets and parking

Follow the [City pavement survey](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer) at the curb. The street graph has coarser lines. Give covered streets one sidewalk, with a walking surface cut to the terrain. Keep the lower pavement under the bridges. Check the center and both edges again after packing for phones and distant views. The waterfront paths and lawns take precedence at the Bowl and beside Naito.

At [Alder and 13th](https://www.openstreetmap.org/way/31804681), the right turn pocket ends at the junction. Connect the two through positions at the same graph width. At Main and Broadway this shows the closed plaza in the [City interim plan](https://www.portland.gov/transportation/pbot-projects/ccim/documents/sw-main-street-project-interim-striping-plan/download). Westbound traffic turns south. Leave the bicycle connection past the estimated gate. Follow the [PBOT stripes](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer) along the joined route. Relative to the street line, the estimated centers on Alder are 1.58 m left and 1.08 m right at 13th. Shift both gradually to the left where the bike markings move inward near the east end. Main has one queue about 1.53 m left. Check the entire pickup and the longer map box through the turn. The gate has no schedule.

Use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) for street facts, rail axes, parking outlines and mapped ground. Use the [City inventory](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer) for markings, corners and parking fixtures. [City data terms](https://www.portlandmaps.com/bps/arpa/tos.pdf#page=3) apply. Paint spacing, fixture shapes, parking use and finish colors are approximate. Follow the [PBOT striping manual](https://www.portland.gov/transportation/engineering/documents/pbot-traffic-design-manual-permanent-traffic-control/download) for typical dimensions. Parking lines and meters do not indicate current permissions.

Keep mapped surface lots and paths separate from estimates of surrounding cover. [Vegetation](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Environment/MapServer/31) and [landscaped areas](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/142) inform the planting. [Portland summer 2025](https://www.portlandmaps.com/arcgis/rest/services/Public/Aerial_Photos_Summer_2025/MapServer) and [winter 2024](https://www.portlandmaps.com/arcgis/rest/services/Public/Aerial_Photos_Winter_2024/MapServer) views were references for disputed street markings. The [transit map](https://www.portlandmaps.com/arcgis/rest/services/Public/Transit/MapServer) credits TriMet and Portland for the corridor reference. Keep existing rail data. Textures are generated.

When reproducing the district, split the surface at each terrain triangle, then divide it into 192 m tiles. Fit the walking supports to the grade as well as the mesh. Under SW 6th and Naito, start on each level and cross the ends of the lower road on both sides. Keep the terrain under the ramp close to its landing. Beside the seawall, allow for the extra 0.8 m the engine adds on each side of a walking support. Leave the real lower route clear. At the other end of the scale, check the actual compressed phone mesh and keep the finer geometry if reducing triangle count would bury the markings.

Read the OpenStreetMap street extract on December 30, 2026. Checked the City layers, plan and manual on December 30–31, 2026. PBOT counts two lanes on Alder. The arrows and OpenStreetMap suggest an additional right-turn pocket. Treat its length and the heights at adjoining streets as estimates. The approach surfaces here stop at street level. Check both levels on Broadway near US 26, since fitting the terrain to a road above can hide the freeway below.

The City survey used [the Downtown boundary](https://www.portlandmaps.com/arcgis/rest/services/Public/Boundaries/MapServer/1) and PBOT layers for [pavement](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/139), [curbs](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/136), [sidewalks](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/145), [corners](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/144), [ramps](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/130), [islands](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/143), [lines](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/195), [symbols](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/192), [painted areas](https://www.portlandmaps.com/arcgis/rest/services/Public/PBOT_Assets/MapServer/197). The open-data counterparts are in the map credits, including [sidewalks](https://www.portlandmaps.com/od/rest/services/COP_OpenData_Transportation/MapServer/77). Match by geometry because the two services can give the same feature different record numbers. [Landscaping metadata](https://www.portlandmaps.com/metadata/index.cfm?LayerID=52789&action=DisplayLayer) describes incomplete coverage.

The parking dividers at the [Morrison lot](https://www.openstreetmap.org/way/144639310), [south lot](https://www.openstreetmap.org/way/72133538) and [one-way drive](https://www.openstreetmap.org/way/391849376) are illustrative. Use the OpenStreetMap outlines and service ways to fit whole spaces along straight sections. Leave entrances, circulation, paths, islands and supports clear. On the narrow one-way drive use parallel spaces. Cut the paving and dividers together before tiling so the paint follows the ground.

For scale, see [Portland Zoning Code, Table 266-4](https://www.portland.gov/sites/default/files/code/266-parking_2.pdf#page=13), November 1, 2026. Read the table and the OpenStreetMap extract on December 31, 2026. These estimates use 2.70 × 5.00 m spaces with a 6.24 m aisle and 2.55 × 7.00 m parallel spaces with a 3.74 m aisle. The layout does not establish real capacity, restrictions or accessibility.
