# Lessons from Yokohama

- **PLATEAU has detailed shapes around the harbor.** About 20 km² have real roofs, so the Landmark Tower and the Red Brick Warehouses come from there. Its walls are partly cut into triangles, so `yokohama.mjs` joins the pieces of a wall before it places windows. Outside that area a building is only an outline and a height.
- **PLATEAU has the bridges too,** in files of their own (`brid`). The highest corners of the Bay Bridge gave the exact places of its two towers, 460 m apart as published.
- **Its height is the middle of the roof.** That is far too low for a building with a tower, a pagoda or a Ferris wheel: 13.6 m for Sankeien's pagoda, which is about 24 m tall, and 31.8 m for the Customs building, whose tower reaches 51 m. The map's own parts are better there.
- **The Yokohama Media Tower really is 253 m tall.** The offices end at 105 m, and the rest is its antenna mast. The map has both as parts.
- **`joins` and fewer single buildings.** With 44,200 single buildings the map was 10.1 MB, over the limit. With 34,000, more of the small houses are joined into blocks.
- **After `npm run new`, run `node site/scripts/art/yokohama.mjs`,** because a rebuild takes the models away. The bridge in `bridges/` is drawn by the build itself.
- **Simple for now:** the Tsurumi Tsubasa Bridge crosses the map's eastern edge, so it is only a raised road. Osanbashi Pier and Mitsuzawa Stadium keep the map's own shapes.
- **A stadium drawn as a ring lost its hole.** The map has the stands of Yokohama Stadium as one part around the field, and the builder filled it with a blue roof. `yokohama.mjs` draws an open bowl from the same outlines.
- **Look for loose pieces beside a landmark.** The iron galleries of Red Brick Warehouse 2 are two buildings of their own on the map, so they stood there as white blocks. The model replaces them.
