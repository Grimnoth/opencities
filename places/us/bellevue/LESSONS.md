# Bellevue

- **The middle of the map is not the middle of town.** Downtown and the temple are 5.5 km apart, so `--at "47.5985, -122.1690"` puts both well inside a reach of 5000. The sharpest photo is around the temple, and `--mid "47.6135,-122.2025"` puts the second sharpest downtown, where the map opens.
- **A saved state map saves an hour.** The free map service was busy all day. `new`, `roads` and `trains` all take `--extract`.
- **Tall trees are firs.** OpenStreetMap names almost no species here, so every tree the scan found was drawn round. Trees of 17 m and more are nearly all Douglas firs and red cedars, so they are set to `cone` in `trees.bin`. `npm run measure` and `npm run new` bring the round ones back.
- **Downtown Park and the Botanical Garden are not buildings.** They have a `shape` in `place.json`, so a click opens their pages.
- **The canopy belongs to the grounds, not to the temple.** The temple model is solid, so nobody could walk to the doors under a canopy that was part of it.
- **The map's own grass lies up to 24 cm over the bare land here.** Thin lawns and walks of a model vanish under it, so the temple grounds start 15 cm higher than the land.
