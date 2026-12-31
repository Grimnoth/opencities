# Kelowna

- **The scan is from 2024 and 2025 and covers 98% of the map.** The rest is lake. Older tiles in the list come in another form, so `since: 2024` in `builder/lidarbc.mjs` leaves them out.
- **The floating bridge needed no shape of its own.** The scan sees its road climb 20 m above the lake for boats in the west, then run flat on its pontoons, and the map's road follows it.
- **A tower under construction was already drawn at full height.** The map gives UBC Okanagan's downtown tower its planned 149 m, but it was still under construction in December 2026. `unfinished` in `builder/leafy.mjs` leaves it out until it is built.
- **A large flat roof can be in the scan as bare ground.** Prospera Place, One Water Street and at least 15 more stood on mounds as high as their own roofs. `withoutRoofs` in `builder/lidarbc.mjs` compares the scan with the older national ground, and takes out raised patches that have walls. To look for this in another town, compare the ground inside each large outline with the ground around it.
- **The scan's bare ground has deep holes at single spots.** One was 20 m deep, and a building stands on the lowest ground under it, so it sank by that much. `LEVEL` in `builder/cities/ca-kelowna.mjs` fills six of them, and the building pit of the UBC Okanagan tower. Look for them in the scan itself, every 4 m, and not in `hills`: with other spacing between the heights, a hole that was missed before can be hit. Real ramps, ponds and basins look similar, but are wider.
- **Ground in one large piece can freeze the page.** With heights 14 m apart it was 13.5 MB, and handing it to the graphics chip took up to 258 ms. With 20 m, and `finer` spots at the bridges and where a street or a house would be off the scan, it is 9.7 MB. At 10.1 MB, 2 of 30 first visits still froze for up to 249 ms. Cut only the squares that a street or a building touches: finer ground beside them costs as much and nobody sees it. A single finer square ends in a small step across the road, which shows as a pale patch, so look for places where the map's road is steeper than the scan's and cut the squares around them too. Run `npm run roads` after the ground changes.
- **The map's zero came from the deepest hole,** 12 m below the lake. A new build puts it close to the lake instead, so the heights in the `shape` of each landmark must then come down by as much.
- **Okanagan Lake turned nearly black at the map's edge,** because a deep lake is dark from space. `blueLakes: true` in `builder/cities/ca-kelowna.mjs` paints it in the map's water color in the photo beyond the edge.
- **OpenStreetMap lacks about 1,480 buildings here,** most of them houses. Microsoft's outlines give them. The corners of 73 larger ones that Microsoft lacks too, up to a tower of 54 m, were read off the scan, into `builder/cities/ca-kelowna-scanned.json`. Once one is mapped, the next build uses the map's outline instead.
- **The satellite photo service often answers 503.** Pieces that did arrive are kept, so run the same command again.
- **The mission's log buildings stand under tall trees,** so their roofs are simple. Its clickable shape covers the whole site.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Kelowna, British Columbia" --at "49.887,-119.495" --reach 5000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
