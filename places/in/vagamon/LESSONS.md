# What Vagamon taught us

- **Land cover tells woods from meadows and tea.** ESA WorldCover 2021 shows forest as one class and grass and tea as another. Trees stand only in the first, with a few shade trees in the second, so the hills stay as open as they are.
- **Infrared finds a pine wood.** In Sentinel-2's infrared band the pines are much darker than the trees around them. Inside OpenStreetMap's outline of the Pine Forest, that also shows the glades.
- **Most houses are missing from OpenStreetMap.** Overture's outlines fill them in. Their heights are estimates.
- **A satellite photo is too coarse for the town.** `photo: 0.55` in `style.json` keeps the colors of the hills and lets the roads show.
- **A landmark's `shape` can't be higher than 900 m above the map's zero.** The valley in the west lies so low that Kurishumala's top is above that. A small 3D model with the peak's map id makes it clickable instead.
- **OpenStreetMap has no population for Vagamon,** so `npm run new` stops. The three lines about it in `place.json` are from the 2011 census and count the whole village, hills included. Building again needs `--approved` and then those lines put back.

## Estimated

Where each tree stands and how tall it is, the look of the Arundhathi Vasishta Temple, which stays a plain block because we found no open photo of it, the heights of nearly all buildings, the height of the cross on Kurishumala, about 4 m going by the figures beside it in photos, the size of its rock, and the way the cross faces.
