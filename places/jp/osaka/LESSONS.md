# Lessons from Osaka

- **The moats need finer ground than the rest of the map.** The usual grid has a height every 32 m, so a moat 20 m deep was a soft dip. `site/scripts/art/osaka-ground.mjs` puts a height every 2 m around Osaka Castle, from the government's bare ground. Each moat keeps its own water level, from about 3 to 9 m above the sea. The survey has holes where the water is, so the level is that of the lowest banks.
- **The stone walls are in the open data.** PLATEAU lists them under "other construction", not under buildings: every face of every wall, with its slope. `osaka-walls.mjs` draws them as one model. The ground behind each wall stays low for a few meters, so it can't stick out through the stones, and the model covers that strip.
- **After `npm run new`, run these in this order:** `osaka-ground.mjs`, `osaka.mjs FOLDER`, `npm run road-facts`, `npm run trains`, then `npm run check`. A rebuild takes the fine ground away, and the models, streets and tracks stand on it.
- **The south of the inner moat is dry.** The map's water covers only the wet part, so the dry part is ground here too.
- **The map had the castle at 27.8 m.** The prefecture gives 52.7 m, 13.3 m of it stone base. The golden fish on the roof stand above that.
- **A pagoda's measured height leaves out its spire.** Shitenno-ji's is 38 m tall, about 12 m of it spire, as its builder says.
- **Mappers drew nearly every house.** With 237,000 small houses and room for 44,200 buildings, `joins: true` turns the small ones into blocks.
- **The aerial photo's seams are just past the edges.** Kyoto's way of coloring the ground, from one clear satellite day, works here too, because both cities are in the same picture.
- **Signs are left out.** The big signs of Dotonbori and those on Tsutenkaku are trademarks and artworks. Tsutenkaku has plain dark panels where they hang.
- **Three landmarks north of the river are plain shapes for now:** Umeda Sky Building, Grand Front Osaka and Osaka Station.
- **Photos show crowns over the edges of the walls.** Trees planted there grew out of the stones, so `osaka-ground.mjs` takes away those within 3 m of a wall or a moat, about 970 of them.
- **The map raised only half of Gokuraku-bashi,** the bridge north of the castle, and it ran into the moat. `osaka-ground.mjs` gives it both ends. Its slope is a straight line between them, which is a guess.
- **Station buildings are solid blocks, so trains vanish inside them.** At Osaka Station and Kyobashi the tracks go in on one side and come out on the other. About 1 in 14 points of the tracks lie inside a building, mostly stations and shops under the railway.
- **Homes named after a family are hidden.** The words for a residence, 邸 and 家住宅, find them in `facts.json`. Three are listed under `private` in `place.json`.
