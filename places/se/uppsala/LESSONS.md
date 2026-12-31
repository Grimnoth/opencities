# What Uppsala taught us

- **The plain was bare until `greenery` was on.** OpenStreetMap's farmland isn't drawn, so the fields around Gamla Uppsala looked like sand. `greenery` in `builder/cities/se-uppsala.mjs` reads them from a satellite. Its usual plots are 45 by 22 m, which made a checkerboard, so they are 350 by 200 m here. That size is typical, not measured.
- **The Royal Mounds needed finer ground.** Heights 32 m apart flattened them. `site/scripts/art/uppsala-mounds.mjs` lays heights 4 m apart around them, from the same laser scan. The mounds have no building on the map, so their landmark has a `shape`. Their pages disagree about how high they are, so no height is given.
- **Run the scripts in this order after `npm run new`:** `uppsala-mounds.mjs`, `uppsala.mjs` and then `uppsala-trees.mjs`. The last one starts from the builder's own `trees.bin`, so never run it twice on the same file.
- **Architects, for copyright:**
  - The cathedral has the form that Helgo Zettervall (died 1907) gave it in 1885–1893. Its facades were simplified in 1935–1953, and Åke Porne (died 2007) led a restoration in 1972–1976 that kept the form. The model shows that form with ordinary windows and buttresses.
  - The castle is by Franciscus Pahr (died 1580) and Carl Hårleman (died 1753). The cupola of Gustavianum is by Olaus Rudbeck (died 1702).
  - Carolina Rediviva is by Carl Fredrik Sundvall (died 1831) and Axel Anderberg (died 1937), but Peter Celsing (died 1974) and Jöran Curman (died 1972) drew later parts. So it is three plain volumes.
- **The cupola of Gustavianum is brown,** because its copper is new. Older photos show it green.
- **Gustavianum isn't on the tour,** though it has a model. It stands 108 m from the cathedral, so arriving at one checked off both.
- **OpenStreetMap has no border for the city,** so there is none on the map.
