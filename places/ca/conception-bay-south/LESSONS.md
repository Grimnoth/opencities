# Lessons from Conception Bay South

- **How to build it again.** Run `npm run new` with the numbers in `place.json`. `builder/cities/ca-st-john-s.mjs` covers this map too, and reads the heights itself. It keeps them in `.cache`, together with those of the maps beside it.
- **About one in five of the buildings isn't on OpenStreetMap.** They come from Microsoft's outlines, through Overture, and only where the laser scan has something standing. [St. John's](../st-john-s/LESSONS.md) says how they were moved onto their roofs.
- **Its frame is set by its neighbors.** Two maps join when their `reach` overlaps. The map is drawn 5% wider than that, so at first this one and St. John's looked joined and were 24 m apart. `npm run neighbors` has to name the pair.
