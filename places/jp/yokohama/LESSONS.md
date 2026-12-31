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
- **Look at a landmark after dark, from far away too.** The far shape of a tower keeps no lit windows of its own, so the Landmark Tower stood black among lit neighbors. About a third of its strips are `lamp` now, in the same color as the `glass` ones, so nothing changes by day. Thin bars of `neon` are lost from far away: the wheel's rims had to be 0.8 m thick.
- **A terrace needs finer ground.** `plateauGround` averages about 66 m, so the level ground of a school or a temple cut into a hill became a slope that came up through its roof, up to 3.4 m. `finer` reads PLATEAU's own corners, about 5 m apart, at 24 spots (`TERRACES` in `jp-yokohama.mjs`). Roofs with ground through them went from 39 to 18.
- **Finer ground doesn't help a building that steps down a slope.** Some buildings climb a hillside of 10 to 28 m, and the map draws each as one flat block. With the real slope under it the worst one went from 11.3 to 13.7 m, so those spots keep the coarse ground.
- **A lighthouse can be a building of its own.** The old lamp room of the Marine Tower, from 80 to 88 m, stayed inside the model until `replaces` named it too.
