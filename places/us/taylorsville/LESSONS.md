# Taylorsville

- **The scan of 2013 counts from another zero than the terrain tiles,** about 17.5 m lower, as in Salt Lake City's map. The country beyond the edge stood that much too high, and so did 57 spots inside the map that the scan didn't see. `site/scripts/art/taylorsville-level.mjs` levels both. Run it right after `npm run measure`.
- **The county's scan of 2023 is shared as files of 1 km,** and counts 17.2 m higher than the map: compare the bare ground of streets that didn't change. One file showed the finished temple of 2024 with its terrace, planters, walls, ramp and every young tree, and another the whole shape of the old farmhouse, down to its three chimneys.
- **A dense suburb needs a small reach.** 55,310 buildings are mapped here within 4,500 m, and 44,200 can be drawn, so 11,110 of the smallest were joined into blocks. At 5,500 m there would have been about 75,000.
- **OpenStreetMap has 51 beds, all walls, lamps and benches of the temple's grounds,** and they agree with the aerial photo of 2024 to within a meter. Reading the outlines from it into a file of data keeps the scripts short.
- **An open ramp needs no finer ground.** `pits` in `place.json` cuts it out with straight walls, and each piece of its floor may slope. Four holes took 37 of the 96 corners.
- **An arena without a roof on the map is drawn as an open stadium.** The Maverik Center got a plain model with the steps and the flat dome that the scan has.
- **Paving over paving flickers when the two are cut into squares of different sizes.** Give both the same `cell`.
- **Houses newer than the scan came out 2.5 m tall.** `site/scripts/art/taylorsville-newer.mjs` gave 2,304 of them the usual height of their neighbors, which is an estimate. `npm run measure` brings the low ones back, so run it again after that.
- **Place a landmark's main model first and its grounds after it.** The other way around, the main model takes the grounds off the map.
