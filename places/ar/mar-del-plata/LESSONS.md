# Lessons from Mar del Plata

To rebuild, download [the map of the whole country](https://download.geofabrik.de/south-america/argentina.html), then run

    npm run new -- "Mar del Plata, Buenos Aires, Argentina" --name "Mar del Plata" --at="-38.005,-57.585" --reach 12500 --most 34000 --extract .cache/argentina.osm.pbf
    node site/scripts/art/mar-del-plata.mjs places/ar/mar-del-plata

- **Draw the landmarks and the grounds after every build,** because `npm run new` writes over them.
- **Two of the satellite's own squares meet over the airport.** Tile 21HVT ends at 37.94° south, and the city goes on for 5 km. `day` in `greenery` therefore names the same day in 21HVT and 21HVU. With only one, everything to the north had no lawns or trees.
- **Google's satellite heights** come from the list `95_EPSG_32721_2023_06_30.json`, zone 21.
- **The map draws parts of four landmarks a second time:** the cathedral's bell tower and its whole block, the foot of the Torre Tanque and the dome of the hotel. The script takes those out, or they stand as gray blocks through the drawings.
- **The Torre Tanque's height is often given as 40.75 m.** That is how high its sidewalk lies above the sea. Its tip is at 88.40 m, so the tower is 47.65 m tall.
- **The lighthouse stands beside a place of memory,** the Espacio para la Memoria in a former secret detention center. The map names it as it is. Don't rename it, and don't make anything playful of it.
- **Football is a sensitive subject here, so every ground gets the same.** `site/scripts/art/football-grounds.mjs` draws all five in one plain gray way, without club colors or badges, and none is on the tour. To add detail to one, add it to all. Two of them are a whole property with houses, so only the main pitch gets a wall. The roofs of the largest one are left out for the same reason.
- **The population is corrected by hand.** OpenStreetMap has 593,337. The 2022 census counts 667,082. The script puts it back.
- **Look for names of people and jokes after every build,** in `facts.json` and `street.json`. Somebody put a list of their own customers on the map as supermarkets, with first names and rude nicknames. Those are in `private` in `place.json`.
