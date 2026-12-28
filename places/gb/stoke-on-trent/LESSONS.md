# Lessons from Stoke-on-Trent

- **Build it with** `npm run new -- "Stoke-on-Trent" --at "53.0, -2.17" --reach 7200 --most 30000 --extract .cache/Staffordshire.osm.pbf`. The reach takes in all six towns, Newcastle-under-Lyme and Barlaston.
- **OpenStreetMap lacks more than half of the houses here.** It has about 42,000 buildings, and Microsoft's outlines in Overture add about 52,000. `builder/cities/gb-stoke-on-trent.mjs` adds them, measures every roof with the laser scan, and leaves out a house where the scan saw nothing stand.
- **A bottle kiln shows clearly in a laser scan with a point every meter.** `site/scripts/art/stoke-kilns.mjs` measures each one: how wide it is at every meter of its height. What it measured is kept in `stoke-kilns.json` beside it, so shaping them again needs no download.
- **Outlines of kilns on the map can be a few meters off.** The script moves each one to the middle of its neck in the scan. Two outlines can then land on the same kiln, so it draws only one of two that are less than 3.8 m apart. Real twin kilns stand about 4 m apart.
- **Build the place again after adding a model for a small building.** Small buildings are joined into blocks without a map id, so a new model can't take its own plain block away. On a rebuild, the builder leaves the outlines of all models out of the blocks.
- **Many addresses here belong to homes.** Buildings that have an address, but no name or business, are listed under `private` in `place.json`, and so are named cottages and farms. The buildings stay, without their addresses.
