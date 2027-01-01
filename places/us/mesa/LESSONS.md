# Mesa

- **The temple stands on a terrace 1.2 m high, and its north pool lies in a court 0.5 m deep.** The map's usual ground has a height every 32 m and turned both into soft slopes. `site/scripts/art/mesa-ground.mjs` puts a height every 2 m there. Beside a wall it takes the lower side, so the ground never leans up in front of the stones.
- **After `npm run new` or `npm run measure`, run in this order:** `mesa-ground.mjs`, the temple, its two garden models, then `mesa-floors.mjs`.
- **The scan and the aerial photo lie about 1 m apart, east to west.** The models follow the aerial photo and OpenStreetMap, so walks and pools meet the streets.
- **The gardens are two models,** because one would lose small things such as fence bars and flowers when it is simplified.
- **The map's center lies south of downtown on purpose.** Farther north, the Loop 202 freeway would be on this map and on Scottsdale's, with its bridges about 2.4 m apart. Now it is on one map only, and `npm run neighbors` passes.
- **Mesa slopes only 21 m,** which counts as flat, and `npm run measure` needs hills. `hilly` in `builder/cities/us-mesa.mjs` keeps them.
