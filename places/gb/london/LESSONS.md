# What we learned building London

## Shapes

- **An older, finer scan can draw the edges, and a newer one what changed.** England's 2012 scan is twice as sharp as the one of 2020. At the National Theatre in London their roof levels agree within about 0.1 m, so the terraces come from 2012, and the new wing at the back and the roof pavilion from 2020. A scan looks straight down, so it shows where a terrace ends but not how deep its edge is or how far the wall behind it is set back. Those came from photos. `site/scripts/art/national-theatre.mjs` has a small helper, `edge`, that draws such a terrace as a floor and a deep rim, so its underside stays open.
