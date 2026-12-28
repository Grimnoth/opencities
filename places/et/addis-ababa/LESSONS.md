# Addis Ababa

- **OpenStreetMap has about 21,000 buildings here, and Overture 345,000 more.** Without Overture's outlines, whole neighborhoods stood empty. The low ones are joined into blocks, and those of about three floors or more keep their own shape.
- **Google's satellite heights work here.** [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) read too low in Lagos, so we compared it with 207 buildings that have a height on the map or enough floors for one. Those of about 14 m read 15 m, those of 25 m read 25 m, and those of 35 m read 37 m. `builder/openbuildings.mjs` reads it for any place it covers. Compare it with known heights first.
- **It stops at 100 m, and lies about 5 m west of the map's outlines.** So the tallest towers have a file in `buildings/`. Their outlines on the map are the whole lot, and the satellite shows which part of it the tower stands on.
- **It also finds domes.** Neither cathedral has a published height, and the satellite shows where each dome stands.
- **WorldCover is cut at 9 degrees north, right through the city.** `cover` in `greenery` can be a list for this.
- **Look for slips in recorded heights.** The map had Sterling, with 7 floors, at 300 m, and the African Union's tower at 177.7 m instead of 117.7 m.
- **Landmarks are simple shapes on purpose.** Wikimedia Commons lists no freedom of panorama for Ethiopia.
