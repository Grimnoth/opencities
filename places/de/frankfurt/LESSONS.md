# What we learned building Frankfurt

- **Hesse's survey works for a big city too.** `builder/frankfurt.mjs` reads the same downloads as `builder/hessen.mjs`, one square kilometer at a time, because 440 of them don't fit in memory together. 38,122 of the 39,000 buildings drawn have a recorded height.
  - **Frankfurt's own buildings come in one packet,** a zip that holds a zip for each district. Every other town has a zip of its own.
  - **Find the trees with several programs side by side.** Eight took under two minutes for 484 squares, and the result stays on disk.
- **One map from the Main to Friedrichsdorf holds 218,000 mapped buildings.** The smallest are joined into blocks. Roofs keep all their slopes only within 900 m of four sights, and `site/scripts/art/frankfurt-houses.mjs` gives far blocks simpler outlines. With 44,200 buildings and seven sights the shapes took 267 of 250 MB.
- **On a wide map the two sharper photos need a smaller width.** Made for the whole reach they show 2 m to a pixel, and the ground around a landmark looks like sand.
- **LoD2 has no tall towers of churches.** The cathedral's tower was 16 m high. The surface model reaches 93 m.
- **The Europaturm hung in the air,** because the map draws only its upper floors. It has its own simple file in `buildings/`.
- **Streets disappear under the aerial photo on hills,** as in Herborn. `roads` in `FRANKFURT_PHOTO` paints them into it.
- **A terrace needs its own land.** The map's heights lie 32 m apart. `site/scripts/art/frankfurt-temple-land.mjs` lowers them under the gardens and writes the floors people walk on. Run it after `npm run new`, and then put the models on the map again.
- **Recent buildings:** the temple, its annex, its colonnade and fountains, and the banking towers are plain shapes, because their architects may still hold rights.
