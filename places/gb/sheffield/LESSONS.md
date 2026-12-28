# What we learned from Sheffield

**Build it again** with BBBike's extract of Sheffield, in this order, because the landmark scripts change `scene.json` and the last one needs its ground:

1. `NODE_OPTIONS=--max-old-space-size=11000 npm run new -- "Sheffield, England" --at "53.388,-1.462" --reach 5000 --most 44200 --extract .cache/Sheffield.osm.pbf`. It takes about 5 minutes.
2. Each of these from `site/scripts/art/`, with `places/gb/sheffield`, one after another: `sheffield-town-hall.mjs`, `sheffield-cathedrals.mjs`, `sheffield-lyceum.mjs` and `sheffield-plain.mjs`. Change a landmark there, not in its JSON.
3. Put the council's line in `sources` in `place.json` back, which `npm run new` drops.

**The center of the map** is 1 km northeast of the Town Hall, so that it holds Hillsborough, Meadowhall, the hospital and Bramall Lane, at a reach of 5 km.

**Towers.** The laser scan of March 2021 read nearly every tower well, and it was better than the heights on OpenStreetMap: the car park on Arundel Gate is 26 m there and not 34 m, and New Era Square's lower wing isn't as tall as its tower. A height on the map counts for the whole outline, so a tower on a wide base came out as one big block. Those are in `buildings/`, with a section for each part. The builder prints the heights that are far from the scan, and it is worth opening each one.

**Newer than the scan:** the student tower on Broad Lane, `w1450397823`. Its height is published, but its shape is estimated.

**Stone.** The west of the city is gritstone and the rest is brick, and the map rarely says which. The council's conservation areas do the sorting: in 12 of them an estimated share of the old houses is stone. Houses within about 60 m of each other get the same material, so a row doesn't alternate. It is in `builder/cities/gb-sheffield.mjs`.

**Eight landmarks are plain sections on purpose:** Bramall Lane, Hillsborough, the Winter Garden, the car park on Charles Street, the Crucible, the Arts Tower, Park Hill and the City Hall. Their designs may still be protected, and the law's exception for buildings doesn't mention 3D models. `sheffield-plain.mjs` gives them the footprint, heights and roof lines of the real ones. Please don't add trusses, ribs, panels, columns, names or crests.

**The two football grounds** aren't buildings on the map, but their stands are. So each stand has its own file in `buildings/`, and the tour finds each ground by a `shape` in `place.json`. The laser took the edges of Hillsborough's roofs for trees, and the script takes those away.

**Heights in `buildings/` count from the average ground** under a building's lowest sections, which on a hillside isn't the height of its door. `sheffield-plain.mjs` measures all parts of a landmark from one level and works out the rest, so the stands of one ground line up.

**Park Hill** follows a hillside with a level roof, so it has 4 floors at one end and 13 at the other. The roof is 98.7 m above the sea everywhere, and the ground covers what is below.

**Ideas for later:** the glass pavilions of the Botanical Gardens, the station, Meadowhall's dome, the Wicker Arches, the Royal Hallamshire Hospital and the Cholera Monument are still the builder's own shapes. The trams could run along Commercial Street and through Park Square.
