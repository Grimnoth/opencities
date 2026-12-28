# What we learned building Nottingham

- **The castle stands on a rock with cliffs on three sides,** 40 m over the street. A height every 10 m still turns that into a slope, so `site/scripts/art/nottingham-castle.mjs` draws the rock from the laser scan as a 3D model, with `crags.mjs` from Edinburgh, and lowers the map's ground under it.
- **Put the palace on the map before the rock.** A model that isn't `partly` removes every earlier model of the same building.
- **A rock model with a `road` is open, so people sink into it** down to the lowered ground. Without one it holds them, on its light version. That is made in one color and painted afterward, as in Bristol and the Valley of Rocks, because colors simplified one by one leave gaps. `crags.mjs` now returns what this needs, as `plain` and `coverAt`.
- **Some houses have their house number as their number of floors,** so a terrace had homes 40 floors tall. `cities/gb-nottingham.mjs` ignores more than six floors on a house. Two sheds of 30 m were probably 30 feet.
- **A tower on a podium is one outline on the map.** The usual reader gave the whole outline either the tower's height or the podium's. The Queen's Medical Centre, the Victoria Centre and Nottingham One came out wrong that way. `roofs` in the same file compares what is drawn with the scan, and adds a section wherever the scan stands 6 m higher.
- **A chimney is narrow,** so it disappears when small buildings are joined into blocks. `clay` with `keep` in the same file leaves chimneys alone.
- **Not known from any source:** the sizes of windows and sails, and the colors, which are read off photos. Buildings newer than the 2022 scan, such as those around Broad Marsh and the Waterside, have the map's floors or a typical height.
- Kingston Court and Bentinck Court fall in a hole in the scan, so they have the map's floors.

## Building it again

The scripts change the ground that the build makes, so delete the models first and run these in this order, each one once:

```sh
rm -r places/gb/nottingham/models places/gb/nottingham/near
node --max-old-space-size=10000 packages/opencities/bin/opencities.mjs new "Nottingham, England" --at "52.9510,-1.1580" --reach 5000 --most 44200 --extract .cache/Nottingham.osm.pbf
node site/scripts/art/nottingham-castle.mjs places/gb/nottingham
node site/scripts/art/nottingham-council-house.mjs places/gb/nottingham
node site/scripts/art/wollaton-hall.mjs places/gb/nottingham
node site/scripts/art/city-ground.mjs places/gb/nottingham
node site/scripts/art/greens-windmill.mjs places/gb/nottingham
```

The map file for `--extract` comes from https://slice.openstreetmap.us.
- **Two landmarks are simple shapes.** The Council House's architect, T. C. Howitt, [died in 1968](https://en.wikipedia.org/wiki/Thomas_Cecil_Howitt), so its design is protected until the end of 2038, and the stands of the City Ground are modern.
