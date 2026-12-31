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
