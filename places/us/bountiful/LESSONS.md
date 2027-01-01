# Bountiful

- **The hill of the temple needs finer ground.** With a height every 20 m, its terraces, the garage court 6 m below them and the plaza 3 m above came out as one slope. `site/scripts/art/bountiful-ground.mjs` gives the block a height every 2.5 m from the laser scan (`hills.fine`) and cuts the round court and two curved ramps open with `pits`. Run it after `npm run measure` and before the models.
- **A parking deck on the map came out as a building** as tall as a house, because OpenStreetMap calls it `building=parking` with `layer=-1`. Its model stands in for it.
- **An aerial photo leans.** The temple's roof is 17 m up and stands about 5 m too far east in it. Walls and terraces come from the scan, and only what lies flat on the ground from the photo.
- **The grounds were laid out anew after the scan of 2013.** The photo of 2024 shows the new drive, beds and plaza. The levels are still those of the scan.
- **The mountains need `mountains: true`** in `builder/cities/us-bountiful.mjs`, and the style `"clear": 30000`, or they fade into the haze.
- **Walkers need `floors` on the terraces.** `site/scripts/art/bountiful-floors.mjs` writes them. Run it last.
- **The scan of 2013 counts its heights about 17 m lower than the terrain tiles,** and it doesn't reach the west edge and the high mountains. A cliff of 17 m ran along both. `site/scripts/art/bountiful-level.mjs` lowers what the scan doesn't reach to the scan's level, which Salt Lake City's map has too, so the two still meet. Run it right after `npm run measure`, then `npm run roads` and `npm run trains`. To find such a step in another map, compare the ground before and after `npm run measure`.
