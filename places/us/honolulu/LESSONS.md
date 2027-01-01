# Lessons from Honolulu

## Waikīkī, Kaimana Beach and Waiʻalae Avenue

- After rebuilding the map or measuring the ground again, run `node --experimental-strip-types site/scripts/art/honolulu-south.mjs places/us/honolulu` for the hotels, Hau Tree, lifeguard station, Queen Theater and beachfront trees. Run `node --experimental-strip-types site/scripts/art/honolulu-sections.mjs places/us/honolulu` for the Waiʻalae shops. Each storefront uses its own ground level because the street climbs about 15 m across these blocks.
- `waikiki-trees.json` records selected crowns from multiple laser returns, in half meters east and north, then height in decimeters and tree shape. The selection excludes streets, buildings and water. A narrow crown suggests a palm, not an identification. The Moana's broad crown is one banyan, not a palm for every high point. The script skips any tree within 4 m of one already on the map.
- Give Hau Tree its restaurant node, separate from the hotel. Its canopy is open to walkers, with floor strips under the tables so people stand on the terrace rather than the sand.

## Kaalawai Place

- `node --experimental-strip-types site/scripts/art/kaalawai.mjs places/us/honolulu` draws the lane, its 27 houses and gardens, and plants their trees. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **The 2020 laser scan is far sharper than the map uses.** It has about 25 points to a square meter here, and `npm run measure` keeps one. A roof made of a few hipped rectangles, fitted to all the points, is mostly within 3 cm of the scan.
- **The scan doesn't label plants in this city,** so `npm run measure` found only 3 trees around this lane. A pulse that comes back more than once marks leaves. That finds hedges and treetops without an infrared photo, and could plant the other neighborhoods too.
- How strongly the ground reflects the laser tells asphalt, concrete and grass apart. Pools show as holes, because water returns nothing.
- OpenStreetMap calls the lane a service road, so the builder leaves it out. It is part of the model, because the viewer would give a road from `scene.json` raised sidewalks, and this lane has grass beside it.
- **Feet and walls.** The paving lies 14 cm over the map's ground, so `floors` in `scene.json` holds people up. The strips overlap, and each lies as low as the ground beside it, because the highest one counts on a slope. `open` on a model lets people through everything, so this one has `houses` instead, with an outline for every garden wall and hedge too.
- **Making a model lighter flattens thin things,** and people bump into the light version. The garden walls are added after that step.
- Pools and solar panels made of `glass` light up like windows after dark. Use `paint` and `metal`.
- `island-houses.mjs` draws a house from a list of roof parts, for other neighborhoods with low houses and deep eaves.
- Colors, doors, windows and the kinds of plants are typical ones. No openly licensed photo of the lane was found.

## Tradewinds School

- `node --experimental-strip-types site/scripts/art/tradewinds.mjs places/us/honolulu` makes the ground around the school finer, draws the school as one model, clears the first map's trees from its yard, puts its banyan there and names the school. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat, and it keeps the fine ground of other drawings.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **A wall beside a road cut needs finer ground.** The map's 20 m grid drew the freeway's bank as a slope across the campus, 6 m too high at the wall. With `hills.fine` the ground follows the scan every 2.5 m. The drop itself lies behind the drawn wall, under a slab, so its steps don't show.
- **Draw a raised floor as part of the model, over level ground.** The lanai, its ramp and the slab at the door stand 0.4 to 0.7 m over the parking lot in the scan. Laid on the ground they came out as a wavy slope. Pulses that slip in under the eaves show such a floor and its rail.
- **Rails and fences stop people only if the light version has them too.** An outline in `houses` alone does nothing. `addRails` puts a plain strip there for each, 0.8 m thick, over an outline of 0.5 m.
- **Steps that people climb are a floor with flat stretches,** and each rise between them needs 0.1 m, or rounding joins its two ends.
- **Average the ground under thin paving.** The scan's noise of a few centimeters came through asphalt that lies 5 cm over it.
- **OpenStreetMap's outlines lie 3.5 m west of the scan here.** The model is measured in the scan and moved to the outlines, so it fits its neighbors and the streets.
- OpenStreetMap calls the hall next door The Cole Academy, a school that has left. The script takes that name out.
- `slate` draws the seams of a metal roof. For shingles, use `dull` with thin lines.
- The tree over the yard is a banyan, as a person who knows the school told us. The captions on the school's site call it a monkeypod.
- **One famous tree can be a model of its own.** The banyan comes from the [Tree Maker](https://github.com/andyszy/treemaker): `ficus-microcarpa` with `height: 14.8, width: 27, lean: [-3, 3.1], roots: 0, seed: 5`, fitted to the laser scan. To change it, save `tradewinds-banyan.glb` and a plain `tradewinds-banyan-light.glb` in a folder and add that folder to the end of the command above. Without it, the script keeps the tree that is there.
- **Split the leaves of such a tree over several materials,** each on fewer than 2,500 triangles, or phones drop their picture. From far away no picture shows at all, so the light version is a closed green crown.
- **Keep the outline of its `houses` to the trunk,** so people can walk under the crown.

## The streets around Kaalawai Place

- **Two commands draw a whole neighborhood from the laser scan,** and they work for any place in the US whose scan has about ten points to a square meter:
  - `node site/scripts/art/neighborhood-scan.mjs places/us/honolulu "21.25815, -157.7983" 500 kaalawai-streets "Homes near Kaalawai Place" andyszy kaalawai` measures the homes within 500 m and writes `site/scripts/art/kaalawai-streets.json`. It takes about 8 minutes and reads 21 million points. The last word names a drawing whose ground it leaves alone.
  - `node --experimental-strip-types site/scripts/art/neighborhood.mjs places/us/honolulu kaalawai-streets` draws them, in about 2 minutes. After a conflict in `scene.json` or `trees.bin`, take main's files, run `kaalawai.mjs` first and then only this one.
- Of 278 homes here, 273 got their own roof. Half of all roof heights are within 5 cm of the scan, and the worst tenth is more than 13 cm off.
- **The map's streets are often wider than the real ones,** so real hedges and garden walls stood on them and stopped people. Everything within a mapped street is left out.
- Paving on top of a mapped street hides its markings when it lies high, and flickers from the air when it lies low. So the streets stay the map's own.
- The scan is from 2020. Homes built since then keep the plain block or the older roof.
- **Leave the underside of a flat roof out of the light version.** Making it lighter melts the two together, and the roof turns black from far away.
- The light version of each block has only roofs, plain walls and the larger lawns, because it loads with the city.

## The university, the civic center, Ala Moana and Ossipoff's buildings

- Five scripts draw them, all with `node --experimental-strip-types site/scripts/art/NAME.mjs places/us/honolulu`: `manoa-quad`, `manoa-campus`, `honolulu-civic`, `honolulu-ossipoff` and `honolulu-sections`. Run them again after `npm run new`, `npm run measure` or a change of the ground. **After a conflict in `scene.json` or `facts.json`,** take main's files and run them again.
- **The map's ground is wrong under Ala Moana Center.** It takes the parking deck for the street, so the ground is 8 m up on the Ewa side and 1 m on the other. `honolulu-sections.mjs` works in meters above the sea and takes the map's ground off, so roofs line up from one piece to the next.
- **The arena and Ala Moana Center have simple sections,** because the arena and parts of the mall are from after 1990. The other buildings are older. Sculptures and murals are left out.
- The map gives the State Capitol 31 m and Honolulu Hale 23 m. The 2020 laser scan shows the crown and the tower higher.
- ʻIolani Palace already has a detailed shape in `buildings/w67136074.json`. The Capitol's two pools are on the map, so its model has none.
- Colors are estimated from openly licensed photos. Sides that no photo shows are plain. The files in `models/` say which.
- **A terrace or porch under a roof needs `floors`, or feet sink into it.** Where a roof hangs over a floor, people stand on the map's own ground. Give the building `floors` in its script, and `honolulu-kit.mjs` lays strips into `scene.json`. `ways` lets people in under the roof. A way can only be left at its ends, so Jefferson Hall has one across each corner. Keep a floor at least 10 cm over the ground, or the ground shows through.
