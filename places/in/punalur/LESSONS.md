# What Punalur taught us

- **Two photos laid over each other come out in stripes.** `sharp` keeps four channels after `composite`, so reading its raw bytes as three gives a rainbow. Write a PNG first, and then `removeAlpha()`.
- **Clouds can be swapped out by hand.** One clear day per year is rare in these hills. The photo is of 24 November 2022, and four small clouds with their shadows come from 3 January 2023.
- **Added houses stood on streets and in the river.** 1,661 of Overture's outlines did, so the list in `cities/data/in-punalur-misplaced.json` leaves them out. Make it again if the map changes much.
- **World heights turn a dam into a hill.** The script cuts the valley below the wall and levels the lake's edge with `finerGround`, and only then puts the dam there. The same goes for the gap under the railway arches.
- **People walk on the light shape, and simplifying opens cracks in it.** Random walks along the dam and the weir slid into gaps and came out on the other side. Both now have a drawing of their own for it (`plain`), of a few overlapping pieces that stand upright for the lowest 4 to 5 m.
- **Rock is never `open`, bushes are.** The bushes beside Palaruvi Falls are a model of their own, or nobody could get to the pool.
- **Shadows on steep slopes hang in the air.** A tree's shadow lies on a flat sheet through its foot. The script leaves out about 1,400 trees whose shadow would hang more than 4 m high in the afternoon.
- **The trains cross the arches at the model's height.** The script lifts the line in `rails.json` and leaves `made` out, so `npm run trains` doesn't put it back. Run `site/scripts/art/punalur.mjs` after every build.

## Estimated

- Nearly all building heights.
- Thirteen Arch Bridge: its height of 16 m, because published ones go from 5 to 30 m. The ground heights and the train on a photo agree with 16 m. Also the width of the arches, about 5 m, and of the bridge, 6 m. OpenStreetMap doesn't say where on its 200 m line the arches start, so they stand where the ground is lowest.
- Suspension bridge: the number of links and hanging rods, the sag of the chains and the piers below the boards.
- Palaruvi Falls: the slope and width of the rock, and each boulder and bush.
- Thenmala Dam: the slope of its wall, and its top at 119 m above the sea, 3 m over the published full level of the lake.
- Ottackal Weir: all heights and the number of openings.
- Trees: where they stand and their heights are the canopy map's own estimates, from pictures of 2016.
