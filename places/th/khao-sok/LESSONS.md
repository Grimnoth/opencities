# What we learned building Khao Sok

- **Count a landmark's parts in photos from more than one side.** We first drew four rocks for the Three Rocks, from one photo with a jagged fourth one at its left edge. That one is joined to a cliff, which mostly lies outside the picture. Two photos from a boat right in front show three rocks that stand free in the water. Draw what the name means, and check it from a second spot before you trust one picture.
- **A rock beside a cliff needs its cliff.** The map's ground is too coarse for the cliff next to the Three Rocks, so its foot looked like one more rock in open water. Leave such a piece out until the cliff is drawn too.
- **The map keeps its own copy of every model in `scene.json`.** Changing a file in `models/` alone changes nothing on the site. Build the place again, or put the one model back on the map with `placeModel` from `builder/models.mjs`, as we did here.
- **The card, the shared link and the tour's badge are saved pictures.** After a landmark changes, take them again with `node site/scripts/pictures.mjs th/khao-sok`, or they keep showing the old one.
