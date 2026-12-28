# Lessons from Wrocław

- **The map's name service spells the folder wrong.** `npm run new -- "Wrocław, Lower Silesian Voivodeship"` made `places/pl/wroc-aw`, because ł has no plain letter under it the way ó or ą have. Rename the folder to `wroclaw` and change `id` in `place.json` before anything else.
- **GUGiK's servers answer only some networks.** From a cloud computer in the US, `opendata.geoportal.gov.pl` and `mapy.geoportal.gov.pl` never answered. The same addresses opened at once from a home connection in Poland. The builder keeps every download in `.cache/` under the first 32 letters of the SHA-256 of its address, so the county's building file and the ground tiles can be fetched on another computer, saved under those names and copied into `.cache/`. The build then runs without the network.
- **Wrocław is one county, 0264,** and a reach of 6000 m stays inside it, so no neighboring county is needed.
- **The ground is flat, 17 m from low to high,** and comes from GUGiK as in Kraków, so the islands and banks of the Oder sit at their real heights.
- **OpenStreetMap had the Town Hall's tower at 40 m.** It is 66 m. The building parts volunteers draw can be far off for towers, so check a tower against a page that states its height.
