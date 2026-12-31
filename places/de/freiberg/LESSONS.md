# What we learned building Freiberg

- **Saxony shares everything a map needs,** for the whole state: roofs, ground, treetops and aerial photos. Another town there needs only a box in `builder/sachsen.mjs` and a file in `builder/cities/`. One file covers 2 by 2 km, and the photos of this map were 7 GB to download.
  - **Its grid is UTM zone 33,** which is zone 32 moved 6 degrees to the east. So the code for Bavaria's files reads it 6 degrees farther west, and the result moves back.
  - **Every `LinearRing` has a name there.** Bavaria's reader looks for one without, and took a sliver of a wall for the floor of a house. `readSachsen` takes the names out first.
  - **The aerial photo is a little blue.** Red tiles came out gray until the reader warmed the colors it takes for roofs.
- **10,006 of the 10,597 buildings have a recorded height.**
- **A garden on terraces needs finer ground.** `finer` in the city's file gives a height every 2 m around the temple. Without it, steps and courts sink into the slope.
- **Benches can stand twice.** OpenStreetMap has the ones in the temple's gardens, and so does the model. `furniture` in the city's file leaves the map's own out.
- **Place models only after `npm run new` has finished completely.** It writes `scene.json` once more at the end, and a model placed before that is gone.
- **Recent buildings:** the temple and the two buildings beside it are plain shapes, because their architects may still hold rights. The cathedral is from the Middle Ages, so it is drawn in detail.
