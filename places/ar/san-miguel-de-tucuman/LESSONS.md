# San Miguel de Tucumán

To rebuild, run

    npm run new -- "San Miguel de Tucumán, Tucumán, Argentina" --at="-26.83046,-65.20387" --reach 6000

- **OpenStreetMap has few of its buildings:** about 3,200 within 6 km. Overture adds about 278,000 small outlines, half found by Google and half by Microsoft. In the center only about one in ten lies inside the bounds of a larger one, so they aren't doubles.
- **Google's satellite heights cover the city** with the list `95_EPSG_32720_2023_06_30.json`, zone 20. They also reach Yerba Buena, San Javier and Tafí del Valle. Nobody has compared them with known heights here yet.
- **`builder/cities/ar-san-miguel-de-tucuman.mjs` holds Yerba Buena too,** because the two maps will overlap and no two boxes may touch.
- **The mountains matter.** The Sierra de San Javier closes every view to the west, so the city's file sets `mountains`, and `clear` in the style keeps haze from hiding it.
- **San Francisco changed color.** Photos from before the restoration of 2024 show it ocher. It is now light blue, pink and cream.
- **Teatro San Martín and both football grounds have estimated shapes.** `node site/scripts/art/san-miguel-de-tucuman.mjs places/ar/san-miguel-de-tucuman` draws them, so run it after every build. OpenStreetMap says the theater is 3 m high and has 4 floors, and the panel still shows those 3 m. We found no published height for any of the three, so that number should be corrected on OpenStreetMap.
- **The city has two big football clubs, so treat them alike.** Estadio José Fierro and La Ciudadela have the same plain stands, without a club's colors or badges. The tour stops at neither: its fifth stop is the Teatro San Martín.
- **Satellites cut the high stand of La Ciudadela into houses of up to 27 m.** Heights in `scene.json` are in half meters, so 55 there is 27 m. They also read 25 to 33 m for a theater that photos show about 20 m tall, and almost nothing for the low stands of José Fierro.
- **A tower's height spills over its low neighbors.** Satellites see a tall building several meters from its outline. Beside the Casa de Gobierno, the one-floor Casa Padilla had 61 m, and the one tower next to it was four blocks of 54 to 63 m. A white building on the southwest corner of the square was two blocks. Someone who knows the city noticed, and photos of 2023 and 2026 confirmed it. The script corrects them: the towers have 40 and 37 m, estimated from their floors, and the house has 7 m. Expect the same beside other towers. The walls of a block without an id get a color by chance, and these two white towers came out brick red. A row in `parts` with id 0 keeps its own color.
- **No source we could open gives the height of the Casa de Gobierno or the cathedral.** Both are estimated from photos.
- **One clear day of Sentinel-2 made it green.** OpenStreetMap has only 54 single trees here, so gardens and groves were bare ground. The picture is from May 1, 2026, after the rains. In September the same ground is dry.
- **Look for homes with a person's name after every build.** One was on the map. It is in `private` in `place.json`.
- **The ground had false hills of 6 to 12 m under 19 wide roofs,** because the world's heights took halls and supermarkets for land. `leveled` in the city's file lays them on the slope around them. One level for each roof, as on flat land, would be wrong here: the plain rises up to 3 m every 100 m. Three of those roofs lie only on Yerba Buena's map. Smaller hills, under 6 m, remain under other roofs.
- **Satellites saw three huts in a swimming pool of 4,300 m².** `afloat` leaves them out.
- **Two huge "buildings" were open ground:** the pitch of La Ciudadela, and a field of 4,700 m² in the south. `bare` leaves them out. Taking an outline off the list also moves the guessed height of thousands of joined houses by up to a meter, because the guess depends on a house's place in the list.
- **Build this map and Yerba Buena's together** when the ground changes. Two leveled roofs lie where the viewer changes from one map to the other, and with only one map built there was a step of 6 m. `npm run neighbors` doesn't see it, because it compares the middle value of the whole overlap.
