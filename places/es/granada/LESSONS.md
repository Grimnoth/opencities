# What Granada taught us

- **OpenStreetMap draws every tower of the Alhambra, with a height of 10 or 12 m that stands for "unknown".** The palaces have no height at all, so they came out as white blocks of flats. Each one has a simple shape of its own now, on its mapped outline.
- **A published height can be measured from the foot of a cliff.** The 45 m of the Torre de Comares only fit from the foot of its north wall, 6.6 m below the average ground around it. Compare the ground under a tower's corners before using such a number.
- **The cathedral's bell tower is a building of its own** on the map (`w438126631`), not a part of the cathedral. Check for that before you draw one.
- **"One floor" in a church is one tall nave.** Nineteen churches came out 4 to 7 m high. `trueFloors` with `null` in `builder/cities/es-granada.mjs` gives them the usual height for their size. The same will be needed in other Spanish cities.
- **Check that nothing floats.** The lantern of the Cartuja hung 5.5 m over a low roof, because the tall chancel it stands on had no shape. For every section with a `base`, look for another one that reaches up to it.
- **Link the page that holds the number,** not a site's home page. Open it again before the pull request and search for the number.
- **Still to do:** the Ronda Sur climbs almost 8 m within about 20 m on one bridge (the 33rd and 34th entries in `decks`), the Sierra Nevada behind the city has no snow and little of its real height in the view, the bell towers of the other churches are missing, and the towers along the eastern wall of the Alhambra are plain.
