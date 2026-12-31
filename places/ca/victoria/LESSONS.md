# Victoria

- **A tower can stand on the ground of the pit it was built in.** LidarBC's bare ground has holes under large buildings. The national mosaic fills them, but here it is from 2019, when the site of Hudson House was dug out about 17 m deep. Published at 76.7 m, the tower came out 89 m tall. `filled` in `builder/lidarbc.mjs` now draws the ground straight across such a hole when something stands there today. It changed 14 buildings.
- **A tower on a wide base has two heights.** The scan's middle height is the base's, so towers were drawn at the height of their podium, or from their floors all the way across it. `trusted` lets the scan decide wherever it sees a roof about as high as the map says.
- **Trees over a house look like spires.** The first build had 281 buildings with one. Leaves are uneven, so `withoutTrees` leaves out the rough ones, but never on a church or a building with a name. A stricter filter took the spire off St. Andrew's Cathedral, so look there after changing it.
- **Measure how far the map lies from the scan, for each scan.** On the walls of 5,601 buildings, OpenStreetMap lies 1 m west and 0.25 m north of LidarBC, and 0.75 m west and 0.25 m north of the mosaic.
- **The scan is from November 2023.** What was built later keeps the map's word: 825 Fort Street, finished in February 2026, is drawn at the map's 41.4 m where the scan sees almost nothing. Look for others when a newer survey comes out.
- **The map's height was wrong for two well-known towers.** It gives Sussex Place 63 m and the Marriott 55 m, and the scan sees nothing above 57.4 and 48 m.
- **The statue on the Parliament dome is at 42.6 m in the scan,** 6 m higher than on the map. The [Skyscraper Center](https://www.skyscrapercenter.com/city/victoria) says 50.3 m, which the scan doesn't support.
- **Sngequ House's page said 11.1 m,** the height of its lower floors, beside a tower of 37 m. That number was taken out of `facts.json` by hand. Check it after building the place again.
- **Some big flat roofs are bare ground in the scan,** so false hills stood where stores should be. Since December 31, 2026 the builder takes them out. A few are still partly there, as at `w169025299` and `w448588319`. The scan's ground also holds the roofs of two low decks beside a slope, 812 Wharf Street and a parking deck, so their heights are set by hand in `buildings/`.
- **The map leaves its footpaths out for now.** `npm run new` writes 5,732 of them, but on December 31, 2026 the viewer finished their graphics program at the first picture that showed one, which froze a slowed phone for 185 to 335 ms on a first visit, against about 75 ms without them. Add `footpaths.json` once a visit with it stays under 200 ms.

The five landmarks, the five corrected towers and the two low decks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Victoria, British Columbia" --at "48.432,-123.36" --reach 4500 --most 44200
npm run tree-shapes -- places/ca/victoria
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of most trees are estimated.
