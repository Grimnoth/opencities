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
