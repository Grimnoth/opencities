# What Seville taught us

- **Spain's laser scan gives the heights of any Spanish city.** `spainRoofs` in `builder/spain.mjs` reads the national grid of building heights, 2.5 m wide. OpenStreetMap had a height for few houses here, and with it 34,766 of the 35,852 drawn have one. The flights are from 2009 to 2015, so a building that the map dates from 2010 on keeps its own.
- **It also fills the gaps.** OpenStreetMap covers 54% of the built ground, and much less in the east, in Torreblanca and the industrial estates. The scan adds the buildings it lacks, with walls good to about 2 m. Houses that touch come as one.
- **The scan takes boats, cranes and bridges for buildings.** `ashore` leaves out what stands in the map's water or on a road's bridge.
- **The bare ground had a dam under every bridge,** 10 m over the Guadalquivir. `calm: true` levels the river, and `step: 16` keeps the quays.
- **The map has the Giralda twice,** in six bodies and as one block that hides them. `dressed` in `builder/cities/es-seville.mjs` drops the block.
- **A thousand tents.** The April Fair is on the map all year. The tents are left out, and the scan would bring them back if they went before it.
- **A bullring isn't a stadium.** The builder gave the Maestranza 26 m and a lawn. `seville.mjs` draws it 13 m high, with sand.
- **After `npm run new`,** run `node site/scripts/art/seville.mjs places/es/seville` and then `npm run roads -- places/es/seville`.
