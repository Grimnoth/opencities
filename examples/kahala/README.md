# Honolulu out to Kahala

![The Kahala Hotel and Resort from the sea](picture.jpg)

Honolulu's own map ends just before Kahala, and a wider one would take longer to open. This second map holds the shore east of Diamond Head, with the Kahala Hotel and Resort, its lagoon and its beach, the houses of Kahala and part of the Waialae golf course.

`"part": "us/honolulu"` in `map/place.json` makes it belong to the city, as [San Francisco's west end](../ocean-beach) does. The address and the name on the screen stay Honolulu's, its buildings have pages, and a search or a link such as `/honolulu?building=w1222687928` leads to them.

Add a building or a landmark here the way you would in `places/`, in `map/buildings/` and `map/models/`.

## Build it again

```sh
node examples/kahala/build.mjs .cache/Oahu.osm.pbf
node --experimental-strip-types site/scripts/art/kahala-hotel.mjs examples/kahala/map
```

- Use a map file of the whole island. "For a big city, download the map first" in [AGENTS.md](../../AGENTS.md) says where to get one. A file cut close around the map breaks the shoreline, and everything then lies under water.
- `node examples/kahala/treetops.mjs` makes `data/treetops.png` again.
- The hotel's script draws the hotel, pool and beach furniture, and plants the garden's trees. Run it after every build. [LESSONS.md](LESSONS.md) says how it was measured.
- Afterwards run `npm run neighbors -- us/honolulu`, and walk across the border.
