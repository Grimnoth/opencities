# What Exeter taught us

- **A long wall over a hill needs the map's own ground.** `site/scripts/art/exeter-walls.mjs` reads how tall the city wall is from the laser scan, and then stands it on the ground heights in `scene.json`. With the scan's own ground, parts of the wall would float or sink, because the map's ground is smoother. Run it again after the ground changes.
- **Trees grow over the walls.** The scan reads their tops, so each spot takes a low value of the 13 spots around it, and no part is taller than 5.5 m.
- **The wall holds up the land behind it in many places.** By Bartholomew Street the city is up to 6 m higher than the ground outside. The map's ground is a grid of 16 m, so this drop looks gentler than it is.
- **Bridges over a road in a cutting need the scan.** Worked out from the ground alone, five of them dived toward the A30 as steeply as 96%. `bridges: englandDecks`, made for Birmingham, reads their real height, and no street on this map is steeper than 13%. Footbridges have stairs down to the ground, mostly at 50% or less.
- **The top of a crown isn't above the trunk.** Trees lean over streets, so 1,842 of them stood in a lane, two of them on the A30. `curb: true` in the city's `trees`, made here, moves a trunk to the edge of the road, and leaves out a tree that would have to move more than 4 m or has no room there.
- **Sandy Park is one plain block for each stand, on purpose.** The stands are recent, and the law's exception for buildings doesn't clearly cover 3D models. `exeter-sandy-park.mjs` writes them into `buildings/`. Please don't add seats, roofs, masts or signs. The east stand was rebuilt in 2022, after the scan, so its height is estimated.
- **Rougemont's gatehouse stands on a slope.** Inside the castle the ground is 2 to 4 m higher than outside, so heights in the drawing count from outside.
- **The colors of old houses are guesses.** The national list of old buildings says where one stands, but not what it is made of in a form that a script may read. `builder/cities/gb-exeter-listed.json` sorts them by where they are, and `builder/listed.mjs` paints them.
- **Stone looks paler up close than from far away.** So the colors in `exeter.mjs` are deeper than the real stone, and `far` lightens the simple shapes.
- **Still plain:** the warehouses on the Quay, St Davids station, St James Park, the medieval Exe Bridge and the university.

To build the place again, get an extract of the city, such as from [Slice OSM](https://slice.openstreetmap.us), and keep it as `.cache/Exeter.osm.pbf`:

```sh
npm run new -- "Exeter, England" --at "50.7170,-3.5130" --reach 4500 --most 44200 --extract .cache/Exeter.osm.pbf
```

It keeps the landmarks. To change a landmark, edit its script in `site/scripts/art/` and run it, such as `node site/scripts/art/exeter-churches.mjs places/gb/exeter stdavid`.
