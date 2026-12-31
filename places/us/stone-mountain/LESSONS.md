# Lessons from Stone Mountain

- **Center and reach:** Centering at `[33.806, -84.155]` with `reach: 4000` covers both Stone Mountain Village and Stone Mountain Park (including the granite dome, Summit Skyride, Memorial Hall, Covered Bridge, and Confederate Hall) without overlapping `places/us/atlanta`.
- **Laser scan (2018):** `npm run measure` measured 11,099 of 12,152 buildings from `GA_Statewide_B3_2018` (`hills` spans `235.4 m` to `512.8 m`, capturing Stone Mountain's summit). Because the granite dome is only ~2% of the map area, `place.json` `relief` reports `81 m` (the 2nd–98th percentile spread).
- **Overhanging pines:** Around Memorial Hall (`w102755444`), 22 m pine trees beside the west edge appear in `plant` points right next to the 7.5–12 m roof; check `plant` vs `roof` points before using edge maxima.
- **Historical houses vs private homes:** `Johnson House` (`w103489911`) is the 1836 Andrew Johnson House (the oldest standing structure in Stone Mountain, now a public cafe/community space) and `Wells Brown House` (`w305431099`) is the Stone Mountain Historical Society museum.
