# León

To rebuild, run

    npm run new -- "León, Guanajuato" --at="21.1225,-101.6828" --reach 6000 --most 44200 --extract .cache/mexico.osm.pbf

- **OpenStreetMap has few of its buildings:** about 1,100 within 6 km.
- **Overture leaves out many of Google's outlines.** Beside the cathedral it had 2 outlines where Google's own file has 31, so whole blocks of the center were empty. `builder/cities/mx-leon.mjs` reads Google Open Buildings v3 itself, and Microsoft's outlines only fill what is left.
- **Google's score is too strict here.** Most houses of León stay below the score for 80% precision, because they share walls. The satellite heights of 2023 decide instead: an outline where they see nothing standing is dropped.
- **Google's satellite heights cover the city** with the list `85_EPSG_32614_2023_06_30.json`, zone 14. They read a little low. Against INEGI's surface model of 2018, the middle of 10,000 houses of 5 to 9 m is 1.4 m lower, and of 1,500 buildings of 9 to 15 m it is 3.3 m lower.
- **False hills stay in a high city.** `townGround` takes them out only below 80 m above the sea, unless `ceiling` says otherwise. León lies at 1,800 m, and the Teatro del Bicentenario stood on a hill of 19 m until `ceiling: 1950`. INEGI's open terrain model shows flat ground all around it.
- **The center and the large halls keep their own walls.** `singled` in `builder/cities/mx-leon.mjs` marks 17,600 houses as `own`, and the builder draws those one by one. The first ones are nearest the cathedral, the Expiatorio and the arch, because the opening view looks over the Expiatorio, 900 m from the center. Joined, the narrow colonial blocks became single slabs as large as a street block. A joined block is as high as its middle house, so a factory hall 9 m high became 4.5 m beside a few sheds. That is why halls from 900 square meters are marked too, wherever they stand.
- **Roofs are flat, and many are brick red** from waterproofing paint, so `style.json` has no `tiles`. With them, half of the low houses got pitched clay roofs, which are rare in León.
- **It is green only after the rains.** The satellite picture is from October 20, 2026. By spring the same ground is dry and brown.
- **Rows of houses climb the hills in one outline.** Google draws a whole row on a slope as one house, up to 130 m long, with 16 m between its ends. One flat roof let the hill through, so `steps` in `builder/cities/mx-leon.mjs` cuts such an outline into steps. INEGI's surface model shows the same: those roofs climb with the street.
- **Four large halls had a slope inside.** GEDTM30 climbs up to 13 m through them, where INEGI's terrain climbs 2 to 7 m. `HALLS` gives each one a level floor.
- **Three creeks are narrower than the usual river.** The map calls them rivers without a width, so they were drawn 12 m wide, over the street beside them. The middle of the Arroyo de las Liebres is 5.5 m from the middle of its street, so `CREEKS` draws them 6 m wide.
- **Put the stadium in again after every build.** `npm run new` draws a plain bowl over the model of the Estadio León, and `npm run landmark` with the same model takes the bowl away.
- **The landmarks were models already.** They come from the author's own map, León 3D. `npm run landmark` made them lighter. Lettering on the walls was taken out first, because names don't belong on buildings here.
- **Recent landmarks stay simple.** Mexico's exception for works in public places names pictures, not 3D models. The theater, the stadium, the lion on the arch and the Templo Expiatorio are plain shapes for that reason. See `SOURCES.md`.
- **No published height was found for the Templo Expiatorio, the Arco de la Calzada or the stadium.** The last two were measured in INEGI's open surface model with 1.5 m squares. It flattens thin towers, so the temple's are estimated from photos.
