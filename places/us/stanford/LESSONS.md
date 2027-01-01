# What we learned about Stanford

- **The Main Quad is one building on OpenStreetMap,** `r35820`, and its halls and the church are parts of it. Our models give each hall its own page through `houses`, with the hall's own map id.
- **People walk the arcades.** The outlines in `houses` cover only the rooms, so the arcades, gates and gardens stay open. If you change a wall in `site/scripts/art/stanford-quad.mjs`, change its room at the end of the file too.
- **After a rebuild or `npm run measure`,** run the scripts again: `stanford-hoover-tower.mjs`, `stanford-memorial-church.mjs` and `stanford-quad.mjs`. They read the ground under each model, and give the halls their names.
- **Stanford and Redwood City both draw the Palo Alto–Menlo Park Caltrain corridor.** The coarse ground runs up some walls there. After measuring a map and building its tracks, run `node --experimental-strip-types site/scripts/art/caltrain-ground.mjs stanford` (or `redwood-city`) to restore the local 1 m USGS 3DEP ground without raising the separately graded track bed.
- **The laser scan shows roofs better than photos do.** The Quad's low roofs all rise 1 m in 2 from eaves at 5.6 m, so overlapping hipped roofs give the right valleys. Both halves mirror each other, except the wings behind the front halls.
- **What is estimated:** the arches' width and the windows, from photos. The rounds of the mosaic and the carving are simplified.
- **The arcades' floor and the church's steps lie over the map's ground,** the floor by up to 1 m at the east end. `stanford-quad.mjs` also writes `floors` in `scene.json`, which hold people up. Without them shoes sink in, so run it after `npm run roads` too.
- **The eight planters in the court** are raised 18 inches, and their surrounds double as benches. `andyszy` gave the height. The outlines are from OpenStreetMap and match the aerial photo, while the width and color of the surrounds are estimates.
- **The map's paths cross the Main Quad's court as plain lines,** only to show the way over it. In `footpaths.json` they have the court's own stone paving. If pale strips cross the court after `npm run footpaths`, the tool painted them as concrete again.
