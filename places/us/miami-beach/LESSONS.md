# Lessons from Miami Beach

- Miami Beach (`us/miami-beach`, `hilly: true` in `packages/opencities/src/builder/cities/us-miami-beach.mjs`) is measured from the 2024 USGS 3DEP `FL_MiamiDade_1_D23` QL1 laser scan (`6,848 / 7,044` buildings = `97.2%`, `291` newly split into podium-and-tower sections, `36/37` overpasses cleared, `3,343` trees including `539` palms).
- `FL_MiamiDade_1_D23` does not classify roofs or vegetation, so roofs come from the highest returns inside each outline without needing `LOFTY` class-18 recovery (high-rises reach `195.5 m` cleanly).
- `photoSpots.near` is centered on South Beach (`[25.78455, -80.132]`) with regenerated `near.webp` and `near-small.webp` so Ocean Drive, Colony Hotel, The Wolfsonian-FIU, and New World Center render sharply instead of falling outside the default bay-centered `near` tile.
- Four pre-1990 architectural landmarks (`w447042031` Fontainebleau Miami Beach `58.2 m`, `w435587753` Colony Hotel `14.4 m`, `w483322279` The Bass `14.8 m`, and `w449002308` The Wolfsonian-FIU `33.8 m`) are crafted in pure sections, while 8 small-footprint canopy spikes (`w192455680`, `w588999178`, `w601014478`, `w601984957`, `w646882869`, `w646883625`, `w647393962`, and `w647394045`) are overridden as section-only estimates with no `facts`.
- Conservative privacy cleanup removed `1,101` residential/low-rise island and Mid-Beach addresses plus one biographical label from `about.json` and `facts.json` into `private[]`.

## Lincoln Road

- `BY=your-github-username node --experimental-strip-types site/scripts/art/miami-beach-lincoln-road.mjs` makes the black and white paving. Run it again after `npm run new`. It reads the planters from `green` and the crossing streets from `roads` in `scene.json`, and leaves room for both.
- The stripes run across the mall, from Lenox Avenue to Washington Avenue. The block west of Lenox has stone waves instead, so it has no stripes.
- `site/scripts/art/paving.mjs` holds what any street with paving of its own needs: a line to follow, the ground under it, and strips that hold people up.
