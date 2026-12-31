# Lessons from Honolulu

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
