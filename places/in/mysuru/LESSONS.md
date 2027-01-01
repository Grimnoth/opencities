# Building Mysuru

```sh
npm run new -- "Mysuru, Karnataka" --name Mysuru --at "12.30526, 76.65607" --reach 3000
node --experimental-strip-types site/scripts/art/mysuru-palace-complex.mjs
```

The center is on the palace grounds. The opening view looks across the fort from the southeast and includes the Jayamarthanda Gate, gardens, main palace, and the north and south gate areas. OpenStreetMap records the palace as a multipolygon with seven courtyards and maps its domes separately. The Mysuru builder raises the central tower to its published 44-meter height. The contributed shape keeps the mapped courtyard outlines and adds the east arcade, masonry trim, and red dome details using the photographs listed in `SOURCES.md`.

The complex script rebuilds its arched gates and the Prasanna Krishnaswamy Temple. The gopurams at Bhuvaneshwari, Lakshmiramana Swamy, and Shweta Varahaswamy use building sections on their mapped footprints. The base map supplies the remaining mapped buildings, precinct walls, paths, and gardens.
