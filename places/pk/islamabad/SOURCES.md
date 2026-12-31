# Sources for Islamabad

These parts of the map draw on open datasets in addition to OpenStreetMap and Terrain Tiles. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

## Checks on the infill

Checked 2026-12-28 UTC against the [Overture building release](https://stac.overturemaps.org/2026-12-16.0/buildings/building/collection.json) and [OpenStreetMap extract](https://download.geofabrik.de/asia/pakistan.html). The two fallback estimates come from the [earlier map](https://github.com/william-wei-zhu/opencities/blob/aab8a05b935a24e44c2bdda70429b3e28cb634fb/places/pk/islamabad/scene.json).

`pk-islamabad-houses.json` keys each candidate by the mean longitude and latitude of its original corners, rounded to six decimals. `omit` excludes conflicts. `separate` keeps the source outline where grouping can shift a wall over a road or another building. These decisions only apply to the extra footprints.

For a new release, check the final infill against road centre lines, pedestrian routes, water and the mapped buildings. Check both the polygon centroid and the mean of its vertices for water. Flag a duplicate if it covers more than half of a mapped building. Trace flagged blocks back to the source outlines and rerun after grouping.

Check the paths separately, since the road layer leaves some out. The December extract supplied 1,197 lines tagged as footway, path, pedestrian or steps in the test bounds. Skip areas, bridges, tunnels, private or prohibited ways and ways that prohibit walking. Test the length of each line inside the infill after projection. A useful regression case is footway 244846762 in the same [OpenStreetMap extract](https://download.geofabrik.de/asia/pakistan.html), checked 2026-12-28 UTC. Clearance in the map cannot establish public access on the ground.

## Data

- **Missing building footprints:** [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), joining OpenStreetMap with Microsoft Global ML Building Footprints (`ODbL-1.0`) and Google Open Buildings (`CC BY 4.0`, also offered under `ODbL-1.0`).
- **Estimated building heights (2023):** Google Research, [Open Buildings 2.5D Temporal Dataset](https://sites.research.google/gr/open-buildings/temporal/) (`CC BY 4.0`), manifest `39_EPSG_32643_2023_06_30.json` (UTM zone 43N). Heights fill in unrecorded OSM buildings and Overture footprints only.
- **Satellite greenery and farmland:** Contains modified Copernicus Sentinel data 2026 (`S2C_MSIL2A_20260926T054641_R048_T43SCT_20260926T085113`, 0.16% cloud cover, 2026-09-26); ESA WorldCover project 2021 (`ESA_WorldCover_10m_2021_v200_N33E072`), contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: https://esa-worldcover.org/en/data-access.
