# What we learned building New Orleans

## Heights

- **A recorded height can be older than the scan and still wrong.** In New Orleans, 11,702 buildings on the map came with a height, and 17 low ones had the height of the tower that stands on them or next to them. The scan step took them for new towers. Their history on OpenStreetMap showed that the outlines were there years before the scan, so each was set to the scan's height in `buildings/`.
- **A flat city can still use a scan.** New Orleans has 5 m of relief, and `npm run measure` refuses flat places. A box with `hilly: true` in `builder/records.mjs` keeps its ground heights, and the scan then worked as usual.
- **One building can have two outlines.** The Superdome's base is a ring on OpenStreetMap, and its dome is a separate, unnamed outline in the hole. Give the dome the name and list the base under `also`, so both count as one stop on the tour.
- **Most houses beyond the French Quarter were missing until December 30, 2026.** The map draws 26,000 buildings and OpenStreetMap has 125,470 here, so Marigny, Tremé and Bywater stood nearly empty. `npm run houses` added 92,000 with heights from the 2022 laser scan. `ownHouses` in `place.json` keeps single houses within 3 km of the French Quarter, because joined blocks there hid the narrow lots. Farther out they are joined into blocks.
