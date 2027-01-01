# What we learned about Fresno

## Building it again

- **The valley floor slopes only 21 m,** which counts as flat, and `npm run measure` needs hills. `hilly` in `builder/cities/us-fresno.mjs` keeps them.
- **A statewide extract is too large for the builder.** The northern California `.osm.pbf` was cropped to Fresno before `npm run new`, because the extract reader keeps every node in memory.
- **The map had 28,829 buildings and drew 26,000.** The rest are left out under the usual cap. That is under a fifth, so they are not joined into blocks.
- **The 2021 San Joaquin scan marks only ground and everything else.** Measure uses the highest points inside each outline. Trees can lift a small roof.

## The skyline

- **The Pacific Southwest Building is unnamed on the map.** OpenStreetMap way `w61570720` has Wikidata and no name. The named part `w1058228578` is not drawn, and one of its corners sits about 23 m outside the building outline, so that part cannot be used whole. Wikipedia gives the roof as 67.36 m and the antenna as 96 m. The scan drew 23.5 m.
- **The Helm Building** is 124 feet on SkyscraperPage, from Sanborn Maps. The scan drew 6 m.
- **The Tower Theatre's 80-foot tower** is missing from the scan, which drew the building at 7.5 m. OpenStreetMap has no separate tower part.
- **The Coyle courthouse** is 226 feet in the court brochure. OpenStreetMap says 86.5 m. The scan drew 65.5 m.
- **The Old Fresno Water Tower** is 109 feet. The scan drew 31 m.
- **City Hall and the Santa Fe Depot** stand about 200 m apart, so the tour uses Selland Arena as the fifth stop. Saroyan Theatre and the Convention Center are about 150 m apart, so only one of those can sit on the same tour.

## Newer than the scan

- **The Monarch at Chinatown** was built in 2022, so the 2021 scan saw open ground and the map drew 2.5 m. Transform Fresno lists it as complete and four stories. It is drawn at an estimated 14.2 m.
- **The Courtyard at 808 M Street** opened in November 2026, after the scan. The map already draws it at 18 m. It is there, so it is not listed as unfinished.
