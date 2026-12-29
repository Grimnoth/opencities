# Central Seoul

Build with `npm run new -- "Seoul, South Korea" --name Seoul --at "37.5745,126.9870" --reach 2500 --extract .cache/Seoul.osm.pbf`.

Run `node --experimental-strip-types site/scripts/art/seoul-hanok.mjs` after
each rebuild. It adds curved eaves over the original walls, leaving the
inside of L- and U-shaped houses open. A second run skips existing roofs.
`site/scripts/art/seoul.mjs` regenerates the palace and cathedral models when
their drawings change. For just the five throne halls, run
`node --input-type=module -e 'import { halls } from "./site/scripts/art/seoul.mjs"; await halls()'`.
Run `node --experimental-strip-types site/scripts/art/seoul-palace.mjs`
after rebuilding to correct the automatic tower heights on the old palace,
shrine and school grounds, and to give each wing of a court its own roof.
A second run changes nothing. `node --experimental-strip-types site/scripts/art/seoul-metro.mjs`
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
