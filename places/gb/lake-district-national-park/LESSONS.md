# What we learned building Lake District National Park

## By kind of place

- **The Lake District:** the first British national park. What it taught us:
  - **British national parks are class 5, not 2, on the map.** The builder turned the Lake District away, because its `protection_title` is `national_park`, with an underscore. It reads both spellings now.
  - **Pick the month as well as the day.** A clear day in May showed brown bracken on every fell. The same slopes were green on a clear day in July.
  - **The satellite photo hid the famous road.** Hardknott Pass is a few meters wide and a pixel is 10 m. `photo: 0.45` in the `lakeland` style lets the road and the paths show.
  - **Ruins are walls, not buildings.** The Roman fort has no building on the map, but volunteers drew every wall. `site/scripts/art/hardknott.mjs` turns those lines into low walls that follow the slope.
