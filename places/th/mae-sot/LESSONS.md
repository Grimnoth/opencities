# Lessons from Mae Sot

- **The Chedi Wihan Samphutthe is a plain shape,** because it is modern. The maintainers [listed what is modern](https://github.com/william-wei-zhu/opencities/pull/104#issuecomment-8108201431) and asked for no modern statues, and for modern buildings as plain shapes. Please don't add that detail back.
- **Center the map between the sights, not on the town.** The bridge, the market and Wat Thai Watthanaram are 4 to 6 km west of the town center. A center between them, at the airport, holds both with a reach of 5 km.
- **A concrete road bridge can be a landmark.** Give its model `road` with `along`, a line of heights from bank to bank. The map's road then climbs with the model, and the map's own posts stay away. Read the ground's height at both ends from `hills` in `scene.json`, which counts in decimeters.
- **Look for blocks that are far too big.** OpenStreetMap had a truck yard, about 230 m long, as one building next to a temple. A file in `buildings/` with one low section makes it flat paving. The better fix is on OpenStreetMap.
- `site/scripts/art/mae-sot.mjs` draws the landmarks. Run it before `npm run new`.
