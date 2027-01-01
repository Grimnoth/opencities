# Fernie

- **The national scan covers 78% of the map,** and nearly every building. It joins surveys of 2016, 2017 and 2023. The upper slopes are missing, so the world's heights fill them in.
- **The map lies 0.25 m east and 1.75 m north of the scan,** measured on the walls of 1,589 buildings. `moved` in `builder/cities/ca-fernie.mjs` corrects it.
- **Ground in one large piece can freeze the page.** With a height every 15 m, its list of triangles was 16.9 MB, and handing that to the graphics chip took most of the longest freeze. With 20 m, and finer squares only at the ends of the bridges, it is 9.8 MB. The ground moves 0.2 m typically. Only the ribs of bare rock high on Mount Fernie look a little smoother.
- **Bridges need finer ground at their ends.** With a height every 15 m, a road's end was typically 0.5 m off the ground, and with 20 m a few came out 2 m higher than that. A height every 2.5 m there brings it to 0.2 m. `BRIDGES` in `builder/cities/ca-fernie.mjs` lists the spots.
- **After the ground changes, lay the roads and then the tracks again.** The lighter ground alone left 18 points of the tracks more than 0.3 m under it, up to 0.9 m. `npm run roads` and `npm run trains` put them back on top, and a test now looks for it.
- **OpenStreetMap has only half the houses.** The rest come from Microsoft's outlines, where the scan sees something standing. Outlines smaller than 45 square meters are left out.
- **Trees lean over the houses,** and a spruce over a cabin first came out as a thin tower. `withoutCrowns` in `builder/valley.mjs` takes the uneven spots off a roof. Squamish and Whistler use it too.
- **Trees beyond the scan are typical ones,** planted where a satellite sees forest. Grass on a ski run is brighter in infrared than needles, so the runs stay open.
- **Mount Fernie's clickable shape is on its southeast slope,** not on the summit. A shape can't stand higher than 900 m above the map's lowest ground, and the summit is about 1,240 m above it.
- **Fernie Alpine Resort's Day Lodge has no shape of its own.** It keeps the roof that the builder made from the scan.
- **Some homes were on the map under the names of the people in them.** Their ids are under `private`.

The landmarks are in `buildings/`, so they stay when the map is built again:

```sh
npm run new -- "Fernie, British Columbia" --at "49.49,-115.07" --reach 6000
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees are estimated.
