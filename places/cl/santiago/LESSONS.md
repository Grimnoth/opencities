# Santiago

The center between Plaza de Armas and Sanhattan keeps both in reach. To rebuild from the local extract, run

    npm run new -- "Santiago, Chile" --at="-33.4285,-70.6290" --reach 3400 --extract .cache/Santiago.osm.pbf

Search by relation ID for La Moneda (`r394238`) and the cathedral (`r17172819`). The extract gives them English names. The cathedral and Gran Torre Costanera are in the scene's parts, so looking only at buildings misses both.

The steep ground under the sanctuary is Cerro San Cristóbal. Keep the hill when checking the terrain warning. The sanctuary and Castillo Hidalgo give the tour clickable stops on the two hills.

After a rebuild run `node site/scripts/art/santiago-rails.mjs .cache/Santiago.osm.pbf`. It builds the same railway data and adds the stations and pylons from OpenStreetMap ways [Oasis–Cumbre](https://www.openstreetmap.org/way/90045540), [Pío Nono](https://www.openstreetmap.org/way/1352261427) and [Bicentenario](https://www.openstreetmap.org/way/1290509258), checked in the extract on 2026-12-27. The last line ends at the last mapped support within the scene on the way to Huechuraba. The viewer takes these lines from `lifts.json`, which `npm run lifts` makes, and that file wins over the same lines in `rails.json`. The cabins illustrate motion only. Support heights, station shapes, colors, sag, spacing and speed are estimates. The animation does not indicate passenger service.
