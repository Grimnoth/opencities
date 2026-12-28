# What we learned building Banff

- **Canada's laser scan doesn't cover it.** Of this map, the national elevation model (HRDEM) has only the southeast corner, by the summit of Mount Rundle. So the ground comes from Terrain Tiles, and building heights are estimates, except where the map gives floors or a height.
- **The photo is from late August.** Snow lies on these peaks for much of the year. The Sentinel-2 pictures of August 23, 2024 are clear and almost free of it.
- **Trees stop at about 2,300 m.** Parks Canada's report on the area gives that height. It is `ca/banff` in `TREELINE` in `builder/sections.mjs`, with the source beside it.
- **The gondola has two terminals on the map.** The landmark is the upper one, `w24823892`, on Sulphur Mountain.
- **The hotel must be in the opening view.** Looking from farther back, over the town, the camera passes above the Banff Springs Hotel and leaves it out. The view is therefore centered on the hotel, with Cascade Mountain behind it.
- **The hotel's shape is an estimate above its outline.** Its outline is from OpenStreetMap, and the wings, roofs and colors are from three openly licensed photos. Its height is from Wikipedia, which gives no source for it. A better source would be welcome.
- **To improve next:** the Banff Park Museum is a plain block with a flat roof, and the gondola terminal has only its outline. The gondola's cables and cabins are missing.
