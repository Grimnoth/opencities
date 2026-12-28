# What we learned building Phuket

## Ground, photos and trees

- **A steep shore can end in the air.** The world's heights blur a headland, so the ground at the water's edge was 10 to 15 m up in Phuket, and a pale strip showed under the green. `fromSea: true` in the city's file in `builder/cities/` lets `meetSea` bring the ground down to the water, and `settle` there counts heights from the sea. Look along the coast from low down, because it doesn't show from above. The zero of Recife, Rio de Janeiro and Singapore is also 5 m below the sea, so they may gain from it.

## By kind of place

- **An island with its sights far apart** can be one wide map. Phuket's best-known sights are 6 to 15 km from its old town, so its map is centered between them with `--at` and `--reach 10000`. Two things follow. `npm run new` saves the border of the town alone, and `npm run check` refuses it because the map's middle is outside. With no neighbor to join, leave `border.json` out. And a country's whole map file is slow to read several times, so cut out the area first. Keep twice the reach on every side, or far shores and hills go missing.
- **The map names private homes.** Some carry the name of the family, and others only their house number. They are listed under `private` in `place.json`, so their names and addresses stay out after a rebuild too.

## Landmarks

- **Phuket's landmarks are modern, so they are simple on purpose.** The Big Buddha was begun in [2002](https://www.amarintv.com/news/social/229956), so only its plain round base is drawn. The chedi of Wat Chalong ([2001](https://www.phuket101.net/wat-chalong/)) and the lighthouse on Promthep Cape ([1996](https://www.lib.kmutt.ac.th/king-ramaix-chapter20/)) are plain forms without carvings or patterns. Their makers' rights may still run, and Thailand's exceptions don't mention 3D models. Please don't add the details back.
