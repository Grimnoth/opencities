# Lessons from La Plata

To rebuild, download [the map of the whole country](https://download.geofabrik.de/south-america/argentina.html), then run

    npm run new -- "La Plata, Buenos Aires, Argentina" --name "La Plata" --at="-34.9214,-57.9545" --reach 12000 --most 34000 --extract .cache/argentina.osm.pbf
    node site/scripts/art/la-plata.mjs places/ar/la-plata

- **Draw the landmarks and the grounds after every build,** because `npm run new` writes over them.
- **Google's satellite heights** come from the list `95_EPSG_32721_2023_06_30.json`, zone 21.
- **The satellite picture starts at 58.10° west.** Tile 21HVB ends there, so the box of the city does too.
- **The cathedral, the city hall and the Casa de Gobierno are many parts on the map.** Most of their heights there are round guesses, and the city hall has 8 m for two very tall floors. The drawings replace all of the parts.
- **The cathedral's height differs between pages:** 97 m, 112 m or 119 m. The university's record says that its towers rise 111.7 m above the square, so that one is used.
- **Football is a sensitive subject here, so every ground gets the same.** `site/scripts/art/football-grounds.mjs` draws all five in one plain gray way, without club colors or badges, and none is on the tour. To add detail to one, add it to all. The roof over the stands of the largest one is left out for the same reason.
- **The population is corrected by hand.** OpenStreetMap has 193,144, which is only the old center. The 2022 census counts 768,470 in the urban area. The script puts it back.
- **Look for names of people and leftovers of a map editor after every build,** in `facts.json` and `street.json`. Sixteen buildings are in `private` in `place.json`: eleven because the same editor's default text was left as their name, and two because their name was only a placeholder, such as a lot number.
