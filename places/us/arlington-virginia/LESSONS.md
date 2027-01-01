# Arlington

- **The middle of the map is not where people look.** The center is near Ballston, but the Pentagon, the cemetery and the carillon lie 3 to 4 km to the east. `--near "38.8765,-77.066"` and `--mid "38.880,-77.072"` put both sharper photos there.
- **A downloaded map saves the wait.** `new` and `measure` both take `--extract` with BBBike's WashingtonDC file, which covers this map whole. It does not reach all of Tysons or Alexandria.
- **The scan took parking decks for ground and missed some towers.** Three towers of 60 m at Skyline stood at 21 m, and garages of one or two floors at 25 m. Compare every large building's height with the scan's highest points against the ground around it. The true heights are in `builder/cities/us-arlington-virginia.mjs`.
- **A house of 21 floors is a typing mistake.** Four small houses had 21 floors for what the scan shows as two.
- **Houses in Falls Church carry their owners' names.** The map names many old homes after a row of families, and the last one may still live there. Those that no register or museum names are under `private`.
- **Old drawings are not the house of today.** The drawings of 1940 give Arlington House a rail on the roofs of its wings. A photo of May 2024 shows none, so the model has none.
- **Its portico is a building of its own on the map.** The model replaces `w1500304896` too. Without that, a block of brick stands between the columns.
- **The aerial photo is from autumn.** The survey flew here between October 11 and November 13, 2023, with a low sun, so shade was deep blue and turned the ground teal. `openShade` in `builder/virginia.mjs` gives only that shade a plain color, also for Tysons and Alexandria.
