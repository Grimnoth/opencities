# What we learned in Berkeley

- **The stadium is dug into a hillside.** The ground behind its eastern stands is as high as the top row, so the map's hill came up through the seats. `pits` in `place.json` cuts the ground open just inside the rim. `node site/scripts/art/berkeley-memorial-stadium.mjs OUT.glb --ground` writes that cut.
- **Every model counts from its own ground,** read from the scan where its origin stands: the field for the stadium, the terrace in front of the main door for Doe Library. Give those spots with `--at`, not the middle of the outline.
- **The scan marks only ground and everything else.** Oaks lean over the houses in the hills, so `us-berkeley.mjs` sets `wooded`, and an infrared photo says where trees stand.
- **The map has 69,000 buildings, more than it may draw.** The smallest and farthest are joined into blocks. The campus keeps every outline.
- **Sather Gate is a point on OpenStreetMap,** not a building. Its model uses that point's id, and `gates` lets people walk through all three openings.
- **A gate at the end of a bridge needs deep foundations.** The creek's bank falls 1.5 m beside Sather Gate, so its stone goes 2.5 m into the ground.
- **Let the ground follow the seats of a stadium.** People stand on the light version of a model, which leaves out some steps, so they fell through the seats to the flat floor of the cut. In both venues the floor of the cut now climbs in flat pieces a little below the seats. The two art scripts write it with `--ground`.
- **Walk in through the real tunnel.** The laser scan shows the northwestern tunnel of Memorial Stadium climbing 2 m from the field to the street. The cut has that slope, and `gates` in the model lets people pass under the seats. The southeastern one stays closed, because the map's ground is 18 m higher there.
- **The map's ground was 0.6 m too high in the Greek Theatre's orchestra,** and up to 3 m too high beside its stage, where the scan shows a flat yard. The model stands 0.6 m lower to make up for it, and the cut includes the yard. It ends where the hillside comes down to the same height.
- **Lay the colors of a field side by side at one height,** not one on top of the other, or shoes sink into the top one.
