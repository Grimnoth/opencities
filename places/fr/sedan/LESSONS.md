# What we learned building Sedan

- **The castle is a 3D model, not sections.** Its terraces reach up to 35 m past the two buildings that OpenStreetMap has, and sections must stay within 15 m.
- **The scan's bare ground leaves the castle out and keeps its bastions.** So the bastions are ground, and everything that stands on them is in the model. The survey filled the gap under the castle with false slopes, which come out beside it. The western bastion is therefore part of the model too.
- **A wall must hide the slope behind it.** Even the finest ground needs 2 m to climb, so an upright rampart shows as a row of teeth. `rampart` in `site/scripts/art/sedan.mjs` stands a wall in front of every such edge.
- **Lay roofs as planes.** Mark the corners of each roof face, and the script lays a flat plane through what the scan saw inside it. Corners that two faces share meet at one height. It prints how far each landmark is from the scan.
- **BD TOPO has no roof materials here,** as in the rest of the Ardennes. `roofs` in `fr-sedan.mjs` measures each roof in the scan instead.
- **After a rebuild,** run `node site/scripts/art/sedan.mjs`.
