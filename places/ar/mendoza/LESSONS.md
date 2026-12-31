# Lessons from Mendoza

To rebuild, download [the map of the whole country](https://download.geofabrik.de/south-america/argentina.html), then run

    npm run new -- "Mendoza, Argentina" --name "Mendoza" --at="-32.8895,-68.8446" --reach 12000 --most 34000 --extract .cache/argentina.osm.pbf
    node site/scripts/art/mendoza.mjs places/ar/mendoza

- **Draw the landmarks and the grounds after every build,** because `npm run new` writes over them. The monument, the gates and the ruins aren't in the finished map without that script.
- **Google's satellite heights** come from another list than those of Córdoba and Rosario: `97_EPSG_32719_2023_06_30.json`, zone 19.
- **The land cover needs two squares,** because the city lies across the line at 33° south.
- **OpenStreetMap has few houses here.** Only 4,288 buildings are drawn one by one. The other 383,257 come from Overture and are joined into blocks.
- **The Edificio Gómez is on the map twice:** the whole building, and its corner tower inside it. The script takes the second one off.
- **Its height differs between pages:** 34 m plus an antenna of 20 m, or 60 m plus a spire up to 80 m. The map has 34 m for its 12 floors, so the first is used.
- **Football is a sensitive subject here, so every open ground gets the same.** `site/scripts/art/football-grounds.mjs` draws all nine in one plain gray way, without club colors or badges, and none is on the tour. To add detail to one, add it to all. Halls with a roof keep their own block.
- **The population is corrected by hand in `place.json`.** OpenStreetMap has the 937,154 of 2010. The 2022 census counts 1,056,893 in the urban area, as City Population lists it. We didn't find the census office's own table.
- **Look for homes with a person's name after every build,** in `facts.json` and `street.json`. Seven buildings are in `private` in `place.json`, one of them for a joke.
- **Wide roofs left false hills of up to 17 m,** at the airport and six big halls or rows of halls. `leveled` in the city's file lowers them to the slope around, because one level height would cut into this land.
- **Bridges sank up to 1.5 m into uneven slopes.** The builder sets their ends on the exact ground, but a square of 50 m is drawn as two triangles, which can stand higher. `evened` in the city's file moves a few corners so those squares are nearly flat. `finer` was worse on this open hillside: its small squares left cliffs of up to 3.6 m beside the ordinary ones. After a new build, look for others.
- **Two swimming pools and a pond came as houses** from the satellite outlines. `afloat` leaves them out.
