# Lessons from Rosario

To rebuild, download [the map of the whole country](https://download.geofabrik.de/south-america/argentina.html), then run

    npm run new -- "Rosario, Santa Fe, Argentina" --name "Rosario" --at="-32.9475,-60.6315" --reach 12000 --most 34000 --extract .cache/argentina.osm.pbf
    node site/scripts/art/rosario.mjs places/ar/rosario

- **Draw the landmarks and the grounds after every build,** because `npm run new` writes over them. The bridge is in `bridges/`, so the build draws it.
- **Google's satellite heights** cover the city with the same list as Córdoba, `95_EPSG_32720_2023_06_30.json`, zone 20. Nobody has compared them with known heights here yet.
- **The land cover needs two squares,** because the city lies across the line at 33° south.
- **The Palacio de los Leones is a relation on the map.** The way with its name isn't a building, so its shape goes on `r5623942`.
- **Football is a sensitive subject here, so every open ground gets the same.** `site/scripts/art/football-grounds.mjs` draws all seven in one plain gray way, without club colors or badges, and none is on the tour. To add detail to one, add it to all. Halls with a roof keep their own block.
- **The long building beside the pitch of Estadio Gabino Sosa** is drawn as a stand. The map only calls it a building.
- **The population is corrected by hand in `place.json`.** OpenStreetMap says 1,029,619 for the city. The [2022 census](https://www.argentina.gob.ar/pais/poblacion/centros) gives 1,348,725 for the wider area.
- **Look for homes with a person's name after every build.** One building is in `private` in `place.json`.
- **The longest freeze comes and goes, in Paris too.** On one Mac, three runs by turns with nothing changed gave 57 to 72 ms here and 64 to 85 ms in Paris. In slower spells it was 258 to 357 ms here and 78 to 345 ms in Paris. Leaving out hills, green ground or bridges didn't cure it. Measure Paris beside it, and at more than one moment.
