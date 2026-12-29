# Valdivia

To rebuild, run

    npm run new -- "Valdivia, Chile" --at="-39.8142,-73.2459" --reach 6000
    node site/scripts/art/valdivia.mjs .cache/valdivia

and put the first three models back with `npm run landmark` if their shapes changed.

- **Google's satellite heights work here.** OpenStreetMap had a height for only 27 buildings within 4 km, and floors for about 1,030. [Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/) fills in the rest, read by `builder/openbuildings.mjs`. At 3.45 m a floor, buildings of one to three floors typically read 0.6 m too high and taller ones 1.9 m. The average error was 2.3 m and 6.1 m. It can't see spires: the cathedral's 50 m tower reads 29 m.
- **South of the equator, give that reader a zone such as `"18 +south"`,** because those files count meters from the south.
- **Look at photos before you doubt a height.** The satellite heights read 48 m for Hotel Dreams, and the map says 75.5 m. The photos explain most of it: white ribs stand far above the roof, and the satellite can't see them.
- **The river is tidal, so it should lie level at about sea level.** The world's terrain tiles put it up to 9 m too high beside the city and made it slope. GEDTM30 has it within 2 m of the sea. `builder/cities/cl-valdivia.mjs` evens out what is left and calls the river 1.5 m, which is the map's zero.
- **The Costanera's wall is a `finer` strip.** Its height, about 2 m over the water, is estimated from photos. The market stands on a `basins` floor of its own.
- **The bridges and the riverfront are models.** Run `node site/scripts/art/valdivia.mjs .cache/valdivia places/cl/valdivia`, then `npm run new` as above, so the roads and the ground follow the bridges.
- **The steamer Collico is no longer at the Costanera.** Older photos show it beside the bridge. In June 2025 it lay at a jetty in Calle Arica, in poor condition ([Diario de Valdivia](https://www.diariodevaldivia.cl/noticia/reportajes/2025/06/preocupa-situacion-actual-del-vapor-collico)), so it isn't drawn.
- **Overture had 52,392 more houses** around the city, mostly in the neighborhoods to the south and east.
- **Three in five mapped trees say their species.** OpenStreetMap has 24,175 trees here, and 14,509 name one, many of them Chilean. The catalog of plants has the common ones now. Look at a new shape before you choose it: `layered` fits what the books say of a coihue, but it is drawn bright yellow-green, and a coihue is dark, so it is `oval`. A canelo is `oval` too, because `cone` has needles.
- **The river market, Torreón Los Canelos and the submarine aren't ordinary buildings on the map.** Each is a small 3D model with its OpenStreetMap id.
- **The cathedral's roof burned in January 2020.** It is drawn as in photos from before. Check whether the repaired roof looks the same.
- **Chile's exception for buildings in public places is narrow.** Article 71 F of Law 17,336 names photos and films of architecture, and drawings of monuments and statues ([Wikimedia Commons' summary](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Chile), read on December 27, 2026). So the cathedral of 1998 is a few plain sections, not a detailed model. La Serpentina and Edificio Emilio Pugín on the campus are plain for the same reason.
- **The Plaza de la República is paved, but the map draws a park as lawn.** The last part of `site/scripts/art/valdivia.mjs` lays paving over it that follows the ground, around the four lawns on OpenStreetMap. Run the script again after a rebuild that changes the ground.
- **Not every photo of General Lagos says which house it shows.** The yellow mansion with the double stairs is worth adding once someone knows its address. No source we could open gives the size of Torreón del Barro.
- **One clear day of Sentinel-2 turned the wetlands green.** Hardly anyone has mapped the meadows and reeds around the rivers, so they were bare beige ground. December 3, 2026 had no clouds at all over tile 18GXA, which holds the whole map. Tile 18HXB cuts it off in the south.
- **Don't trust the satellite heights on the Isla Teja campus.** Tall trees stand beside the buildings, and most of the readings are far too high: 36 m for Edificio Emilio Pugín, which is about 17.5 m judging by photos, and 22 m for the three floors of Edificio Nahmías. The campus buildings without a file in `buildings/` still have those heights, such as Edificio Federico Saelzer with 26 m. Correct them once someone finds their floors or a photo.
- **The Kunstmann brewery isn't on Isla Teja.** It is across the Río Cruces, in Torobayo, and inside the map. No open photo of the museum building was found, so only the giant barrel in front of it is drawn. Run `node site/scripts/art/valdivia-kunstmann.mjs .cache/kunstmann places/cl/valdivia` after a rebuild.
