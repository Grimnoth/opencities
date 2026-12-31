# Lessons from Bromsgrove

## Build it again

```sh
npm run new -- "Bromsgrove, England" --at "52.3320,-2.0590" --reach 4000 --extract .cache/Bromsgrove.osm.pbf
```

1. The extract comes from [Slice OSM](https://slice.openstreetmap.us). The build takes about two minutes, and keeps the models.
2. To change a landmark, edit `site/scripts/art/bromsgrove.mjs` and run it with `places/gb/bromsgrove`, never the files in `models/`. Add `stjohn`, `tardebigge` or `windmill` to make only one.
3. A rebuild keeps the photos of the ground. Delete `far.webp`, `mid.webp` and `near.webp` first to get new ones.

## What we learned

- **The laser scan is older than the town center.** It still shows the Dolphin Centre and the fire station and library on Windsor Street, which are gone. Check the map's buildings in a changing center against the council's news. The ones that are down are in `unfinished` in `place.json`, so a rebuild leaves them out.
- **A windmill's sails look like leaves to a laser.** The scan put three tall trees through Danzey Green Windmill. `builder/cities/gb-bromsgrove.mjs` leaves out every tree within 13 m of it.
- **Warehouse roofs burn out in the satellite photo.** With the curve that Lincoln and Bath use, the roofs and car parks around the town center turned white. A range of 1000 to 5500 with a gamma of 1.7 keeps the fields as green.
- **Bromsgrove's brick is a dull red.** The first colors came out orange in the evening sun, so the walls in `style.json` are browner than they look in a list of colors.

- **A chapel from 1931 can still be in copyright.** Giles Gilbert Scott, who designed Bromsgrove School Chapel, died in 1960, and a design is protected for 70 years after its maker's death. The [UK's exception for buildings](https://www.legislation.gov.uk/ukpga/1988/48/section/62) names drawings, photos and film, not 3D models. So the chapel is a few plain blocks measured in the laser scan, not a detailed model. This is our careful reading, not legal advice.

## Estimated

The colors and windows of the three landmarks, from openly licensed photos. The sails, tail pole and ladder of the windmill, which the scan shows only roughly. Artrix, Nailers Yard and Bromsgrove School Chapel are plain shapes on purpose, because their designs may be protected. The chapel's colors and the sizes of its windows and buttresses, because we found no open photo of it. The heights of 419 buildings that the scan misses.
