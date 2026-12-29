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
- **Four heights around the station were far too low.** The map had the South Gate Building at 92 m instead of 122, Grand Front's tower A at 166 instead of 179, its Owners Tower at 100 instead of 174, and One Dojima at 167 instead of 195. Look up tall buildings by name after a build.
- **This place is close to the 10 MB limit.** The landmarks around the station were 0.3 MB over it at first. `osaka-umeda-far.mjs` draws a light shape from only their big faces, about 3 KB each, and `plain` in `addLandmark` takes it.
- **Photos show crowns over the edges of the walls.** Trees planted there grew out of the stones, so `osaka-ground.mjs` takes away those within 3 m of a wall or a moat, about 970 of them.
- **The map raised only half of Gokuraku-bashi,** the bridge north of the castle, and it ran into the moat. `osaka-ground.mjs` gives it both ends. Its slope is a straight line between them, which is a guess.
- **Station buildings are solid blocks, so trains vanish inside them.** At Kyobashi the tracks go in on one side and come out on the other. Osaka Station's model is only its roof, so trains show there. Before that, about 1 in 14 points of the tracks lay inside a building, mostly stations and shops under the railway.
- **Homes named after a family are hidden.** The words for a residence, 邸 and 家住宅, find them in `facts.json`. Three are listed under `private` in `place.json`.

## Dotonbori after dark

`lights.json` is made by `BY=your-github-username node --experimental-strip-types site/scripts/art/osaka-lights.mjs`. It lights the street and the canal, and puts the map's names on upper floors in two neighborhoods, Dotonbori itself and Namba and Sennichimae. They are `VERTICALS` in the script. We found no openly licensed photo of such signs in Amerikamura, so no names hang there.

- **The panels on the canal are advertisements, so only their size and light are drawn.** The running man and the crab are left out too, because they belong to companies.
- **The canal and the street need different rules.** Between 135.5004 and 135.5012 the canal has a big panel on most of its taller buildings, and further along only small signs. The street has a big sign over most ground floors with a mapped business, and blades above it. A building without a mapped business has no sign on the street.
- **The map puts few of these businesses on a floor.** Add `level` and `addr:floor` on OpenStreetMap, and the name appears the next time the script runs. Delete `dotonbori.json` and `dotonbori-floors.json` from `.cache/` first.
