# Squamish

- **The national scan covers half of the map.** It misses 1,755 buildings, mostly in Garibaldi Highlands. Their heights are estimated from the ones nearby. British Columbia's own scan (LidarBC) can't fill the gap: its list of tiles covers these streets, but the points inside stop at the same edges. That was checked in its surveys of 2016 to 2020 on December 28, 2026.
- **The map lies 0.9 m west and 0.4 m north of the scan.** `moved` in `builder/cities/ca-squamish.mjs` corrects it.
- **The builder lives in `builder/valley.mjs`,** which Fernie explains in its own `LESSONS.md`.
- **Shannon Falls is drawn as falling water.** Only parks had waterfalls, so `falls: true` in a city's file now asks for them. A fall needs a name and a height of 20 m or more on the map, which leaves out the smaller ones around town.
- **Ground in one large piece can freeze the page.** With a height every 15 m, its list of triangles was 16.9 MB, and handing that to the graphics chip took most of the longest freeze. With 20 m, and finer squares only at the ends of the bridges, it is 9.8 MB. The walls of the Stawamus Chief stay as steep, and only its ridges look a little softer. Its three summits are three clickable blocks.
- **After the ground changes, lay the roads and then the tracks again.** With the new ground alone, 39 points of the tracks lay more than 0.3 m under it. `npm run roads` and `npm run trains` put them back on top.
- **Roads were compared with the scan,** because steep ground beside a valley road can lift it. With the ground 20 m apart, 98% of 2,456 points under the streets are between 0.9 m below and 1.1 m above the scan. Six are off by more than 3 m.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Squamish, British Columbia" --at "49.715,-123.145" --reach 6000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
