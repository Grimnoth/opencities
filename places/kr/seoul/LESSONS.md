# Central Seoul

Build with `npm run new -- "Seoul, South Korea" --name Seoul --at "37.5745,126.9870" --reach 2500 --extract .cache/Seoul.osm.pbf`.

Then run `npm run woods -- places/kr/seoul`. It gives the hills their red pines and
oaks, and takes trees off the bare granite of Inwangsan and Bugaksan. The kinds come
from surveys of Bukhansan and their shares are rounded, because no map shows single trees.
Bukhansan itself stands past the map's edge, in `backdrop` in `builder/cities/kr-seoul.mjs`.
The world's heights leave its summits about 25 m short and blur Insubong away, so the three highest are raised.

Run `node --experimental-strip-types site/scripts/art/seoul-hanok.mjs` after
each rebuild. It adds curved eaves over the original walls, leaving the
inside of L- and U-shaped houses open. A second run skips existing roofs.
`site/scripts/art/seoul.mjs` regenerates the palace and cathedral models when
their drawings change. For just the five throne halls, run
`node --input-type=module -e 'import { halls } from "./site/scripts/art/seoul.mjs"; await halls()'`.

After rebuilding the ground, run `node --experimental-strip-types site/scripts/art/seoul-amisan.mjs`.
The ground already rises about a metre behind Gyotaejeon. Measure the steps
from the front path, not from the slope beneath each bed.

Run `node --experimental-strip-types site/scripts/art/seoul-palace.mjs`
after rebuilding to correct the automatic tower heights on the old palace,
shrine and school grounds, and to give each wing of a court its own roof.
A second run changes nothing. It also colors every bare roof on those grounds,
or the city's green roof paint would cover the palace galleries. `node --experimental-strip-types site/scripts/art/seoul-metro.mjs`
regenerates the station entrances from `.cache/Seoul.osm.pbf`.
Run `node --experimental-strip-types` with `site/scripts/art/seoul-plain.mjs` to
regenerate Orakai and Nakwon, and with `seoul-sejong.mjs`, `seoul-jongno.mjs` or
`seoul-g1.mjs` in the same folder for King Sejong's base, Jongno Tower or G1 Seoul.
For simple buildings, use `facades` to give occupied walls the viewer's
generic windows without reproducing the architect's design. Exclude supports
by color or set `windowsAbove` to the top of the piers in meters.
Way 1136100460 is a construction area, not a building, so `completed` cannot
restore G1 Seoul. Recheck both footprints when OpenStreetMap adds the towers.

## Cheonggyecheon, from Cheonggye Plaza to Samilgyo

`npm run new` fills the stream in again: it drops the cut in the ground, the
bridge decks, the moved lanes, the sidewalk colors and the street trees. Run all
the scripts above first, then these three, in this order:

```sh
export NODE_OPTIONS=--experimental-strip-types
node site/scripts/art/cheonggyecheon-line.mjs --read .cache/Seoul.osm.pbf
node site/scripts/art/cheonggyecheon-ground.mjs
node site/scripts/art/cheonggyecheon.mjs
```

The second script cuts the ground once and refuses to cut it again. Keep a copy of
the scene.json that `npm run new` made, and to change the cut pass it with
`--from copy.json`. The third can run any number of times. All three write the
same files every time.

- From OpenStreetMap: the lines of the walls, water, paths, stairs, fountain basin, stepping stones and crossings.
- Estimated: every height (the water is 5 m below the street), where the wall steps back, the shore, the planting, the willows, the 94 street trees, the bridge beams and piers, the cascade and the exact place of the lanes. Lanes beside the stream moved away from the wall so that no car drives over its edge. Keep them 9 m wide where there is room, because the viewer puts no traffic on narrower streets. The north street between Gwanggyo and Samilgyo has no room, so it has none.
- Phones hold 140,000 triangles of close-up shapes at once, for everything nearby. The third script stops if a landmark would lose its close-up within 500 m, so thin the planting before adding more.
- People bump into the light shape, not the detailed one. Its barriers are 1.9 m high and reach 0.7 m behind the wall, because anyone on a deck can step up 1.6 m. Its cascade starts below the street for the same reason: a flat lip there is a foothold around the railing.
- The map draws its own thin rail beside a footbridge in pieces of up to 3.5 m. A piece that ends past the stream's railing becomes a step over it, so the deck's length is chosen to stop short.

- The plain-shape precaution does not apply to public-domain palace designs. Draw the historic roofs, timberwork and terraces in detail. Check modern additions, creative reconstructions, artwork and source licenses separately: a designer's death alone does not end copyright. Where rights are unclear, keep the main forms, height and plain colors. Leave the figure out of a protected statue and keep its base.
- The automatic estimates turn any large footprint without floors into a tower, so a palace hall came out 56 m tall. Look at every old palace, shrine and school on the map, not only the one with the opening view.
- The world terrain put Cheonggye Plaza on a false hill: the surface dropped over 20 m in 80 m near 37.56922, 126.97885. GEDTM30 with road settling brings the difference below 2 m. Check this again if a rebuild falls back to the coarse heights.
- Samil-daero runs at grade beneath Nakwon Arcade. The map labels those carriageways as tunnels. Keep the raised model open, replace both overlapping blocks and include the surface roads on a road refresh too.
- Tapgol Park is relation 11504980. Anchor the whole park at 37.571206, 126.988295, not the pavilion center. Fit the park to local ground at each vertex before importing: a flat version floats at the west wall and sinks at the east. Keep `open` and `hollow` on the model, and `open` on Nakwon. Regenerate the scene after changing these flags, since the importer copies them into the scene.

## The lights of the Avenue of Youth

```sh
node --experimental-strip-types site/scripts/art/seoul-lights.mjs
```

It writes `lights.json`, and the `notes` in that file say what comes from the map,
what from photos and what is estimated. Run it again after the buildings or the
roads change. It asks OpenStreetMap once and keeps the answers in `.cache/`, so
delete `.cache/avenue-of-youth.json` and `.cache/seoul-floors.json` to read the map again.

- To put a name on a sign, add the business to OpenStreetMap with its `level`, and its `addr:floor` too, because `level` 1 alone is left out. To take one down, correct it there. Never write a name into the script.
- Names hang only in the two neighborhoods in `VERTICALS`, the Avenue of Youth and Myeong-dong. Both are known for signs on every floor, and a photo shows it. To add another, add its box and an openly licensed photo.
- A business that the map has twice within 60 m gets no second sign, also when the other one is at street level.
- No business on the avenue itself has a floor on the map, so its boards carry no writing yet. One in a lane east of it does, and it has its name.
- The roof over the middle of the avenue, its stalls and the signs on the pavement aren't on the map, so they are left out.

## The sign at the Jongno end of the Avenue of Youth

```sh
BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-youth-sign.mjs
```

Run it again after a rebuild. It reads the outlines of its letters from `seoul-youth-sign.json` beside it, so it needs no fonts.

- The shape is from one photo by the author, taken from Jongno. The Sulbing and the buildings beside it in that photo match the map, and place the sign about 13 m south of the curb, facing north. The board's lower edge is 7 feet (2.13 m) up, as its author says from the spot. The other sizes and the spot are estimated.
- The letters glow after dark, because the sign's author says that it lights up at night. How bright and in which color is a guess.
- It carries the id of the neighborhood, relation 8063761, because OpenStreetMap has no object for the sign.
- **Merge overlapping outlines before you turn letters into triangles.** Korean and Chinese letters in open fonts are drawn from strokes that cross, and every crossing became a hole.
- **Give raised letters a simple shape for far away,** with `plain` in `addLandmark`. Simplified letters turn into splinters, and people see them for a moment before the detail arrives.

## Red paving of Supyo-ro

```sh
BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-supyo-paving.mjs
```

Run it again after a rebuild or `npm run roads`, because it follows the street's line and the ground in `scene.json`.

- It covers Supyo-ro from Jongno to Cheonggyecheon-ro, 200 m. The author's photos show the first 60 m or so. The rest is from what the author says. The yellow lines stop at the side streets, which is a guess.
- The blocks are about 30 cm, estimated from the photos. The white lettering, arrows and speed limit are left out.
- **Paving on a street needs `floors` too.** People stand on the map's ground, so their shoes sank into the blocks 8 cm above it. The script writes three strips along the street into `floors` in `scene.json`, which hold them up. One strip wasn't enough, because the street leans sideways.
- **Paving needs a point every meter.** With one every 2.5 m, the street came through where the ground bends.
- The street's map id, way 215843535, came from the sources that Overture Maps lists for its roads.

## Heights that nobody recorded

- **The first map guessed too tall.** Most recorded heights here are towers, and the usual height came from them: 41 m for 250 to 900 square meters, 52 m above that. The map was built hours before the builder learned to allow for that.
- `npm run guesses -- places/kr/seoul` now gives each one the height of its lower neighbors, at most 24 m. It changes no recorded height and none that a script here set by hand.
- **Satellite surface heights don't help.** In the free 30 m Copernicus model, a tower of 131 m reads 3 m. Google's Open Buildings doesn't cover Seoul.
- The national building register would be better than any guess. It is under KOGL Type 1, which asks for credit: https://www.data.go.kr/data/15029175/standard.do . Nobody has connected it yet.

## The museum with the glass box (MMCA Seoul)

```sh
BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-mmca.mjs
```

Run it again after a rebuild, because it stands on the ground in `scene.json` and plants six trees in `trees.bin`.

- **It stays a simple shape.** The museum opened in 2013. Korea's exception for works in public places leaves out copies made for sale ([article 35](https://www.copyright.or.kr/eng/laws-and-treaties/copyright-law/chapter02/section04.do)), which this project's open license allows. So the glass box, the east end of way 517933798, has plain bands of glass in panels of a made-up width, and no rooms or furniture. This is our careful reading, not legal advice.
- The bands, the clear windows, the slope and the path are from the author's own photo. The architects' page gave the clay walls, the dark glass strip and the brick building's height, and confirmed the height of the box. The panels' width, the slope's exact shape and the trees' spots are estimated.
- **Milky glass that glows evenly is a picture that is lit after dark,** with `withPictures` from `masonry.mjs`. The material `lamp` came out too yellow, `neon` is white by day, and `glass` lights single windows at random.
- **A slope of grass in a model needs `floors` to hold people up.** On its outer parts they stood on the map's own ground, up to 90 cm under the grass. The script lays strips along the slope into `scene.json`, each as low as the grass anywhere under it. People now stand within 10 cm of the grass.
- **Look at a landmark's neighbors too.** The map gives no height for the museum's other wings, and the builder's guess for such wide buildings in the center was 47 to 57 m. They are at most 12 m. Okcheopdang, a hall of one floor, was 38 m. The rest is fixed too: see "Heights that nobody recorded".
