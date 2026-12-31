# Whistler

- **The national scan covers only 12% of the map,** but that is the valley floor with most of the town. It misses 932 buildings and all of the ski slopes. British Columbia's own scan (LidarBC) can't fill the gap: its list of tiles covers these streets, but the points inside stop at the same edges. That was checked in its survey of 2016 on December 28, 2026.
- **The scan is from 2016,** so newer buildings have estimated heights. OpenStreetMap numbers its outlines in order, which tells the newer ones apart.
- **The builder lives in `builder/valley.mjs`,** which Fernie explains in its own `LESSONS.md`.
- **Trees taller than any roof hid the hotels at first.** On a large roof only what stands over 48 m is taken off, so Fairmont Chateau Whistler keeps its steep roofs and tower.
- **Roundhouse Lodge stands above the scan.** Its footprint is real and its heights are estimated. Without a shape of its own it sank into the slope.
- **Whistler Mountain's clickable shape is on the slope above the village,** not on the summit. A shape can't stand higher than 900 m above the map's lowest ground, and the summit is about 1,610 m above it.
- **Ground in one large piece can freeze the page.** With a height every 18 m, its list of triangles was 16 MB, and 9 of 15 first visits froze for over 200 ms. With 24 m it is 9.7 MB, and there is room for finer squares where the streets and bridges need them. The mountains hardly change, because the world's heights that they come from are no finer than that.
- **Roads were compared with the scan.** With finer squares under the streets that were off by more than 1.5 m, 98% of 2,235 points are between 1.2 m below and 1.6 m above it. With the old ground they were between 1.4 m below and 1.8 m above.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Whistler, British Columbia" --at "50.10,-122.95" --reach 7000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
