# What Idaho Falls taught us

- **A low dam disappears in the map's ground.** Heights lie 32 m apart, so the river ran downhill as one ramp, and the falls that the city is named after were gone. `site/scripts/art/idaho-falls-river.mjs` puts the calm water above the dam at its measured level and cuts the squares below it into pieces of 4 m (`hills.fine`), from the public laser scan. Run it first, and everything that stands on the ground after it: the falls, the temple, its grounds and then `idaho-falls-floors.mjs`.
- **A laser scan has no answer over most water.** Where it has one below a dam, that is rock. That is how `idaho-falls-falls.mjs` finds the basalt shelf.
- **A waterfall without a building needs its OpenStreetMap id.** `npm run landmark -- ... --building w476830955 --open` puts the model on the map, and its name goes into `facts.json`.
- **Smooth white stone in floodlight:** `neon` with a color about 0.6 times as bright as the stone. By day it is drawn brighter, so it looks right. The light shape for far away needs `flood` instead, which `idaho-falls-far.mjs` sets.
