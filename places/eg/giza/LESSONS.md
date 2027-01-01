# What we learned building Giza

## The map and its edges

- **BBBike's Cairo file is too small.** It starts at 31.13° east and cuts off the Pyramid of Menkaure, the western desert and the museum. Geofabrik refused the connection. OpenStreetMap France's file of [Egypt](https://download.openstreetmap.fr/extracts/africa/) (205 MB) has everything.
- **The map ends in the Nile,** at 31.2205° east, so Cairo can have the east bank and the middle of the city.
- To build it again: `npm run new -- "Giza, Egypt" --at "29.998,31.166" --reach 5000 --most 44200 --extract .cache/egypt.osm.pbf`

## Buildings

- **OpenStreetMap has about one building in eight here.** It has about 10,000 on this map, and Overture adds about 75,000. Outlines on the plateau are left out, because the photos took tombs and rubble for houses (`NECROPOLIS` in `builder/cities/eg-giza.mjs`).
- **Almost no height is recorded.** Of about 9,200 ordinary buildings on OpenStreetMap, 335 have one and 80 more have floors. About 8,400 of the others, and three quarters of the added houses, take theirs from a satellite, through `builder/giza-heights.mjs`. The build counts those as recorded. Those are rough: for 411 buildings with a known height, the middle of each group was within about 3 m from 11 to 28 m, houses under 9 m read 2 to 3 m too low, and the tallest towers up to 10 m too low.
- **Heights in `scene.json` are in half meters.** The tallest building stands about 95 m, not 189 m.
- **The satellite can't see the Grand Egyptian Museum or the monuments,** so their heights have other sources.
- **The necropolis was empty at first.** The map has some 600 tombs around the pyramids, tagged `building=ruins`, which the builder leaves out. `builder/cities/eg-giza.mjs` draws them as low walls of bare stone, 1 to 5 m high by their size. Nobody records their heights, so those are estimates.
- **The museum was drawn twice,** as a relation and as its own outer line. `TWICE` drops the second.
- **Some shops on OpenStreetMap have a complaint about prices for a name.** They were left out of `street.json`. `npm run street` would bring them back, so look for them after running it.

## The ground

- **World elevation models contain the pyramids.** GEDTM30 still has 15 to 25 m of them, and the usual tiles all of the Great Pyramid. `builder/giza.mjs` puts level ground under each: 60 m above the sea for Khufu, 70 m for Khafre, 73 m for Menkaure and 20 m for the Sphinx.
- **The dense city looks like hills to a satellite,** 13 to 34 m high. Only high ground that is joined to the desert in the southwest counts as the plateau. Everything else is one even plain at 19 m.

## Landmarks

- **Heights are today's, not the original ones,** and the notes of each building give both. The Great Pyramid is 138.5 m now and was 146.6 m.
- **The three pyramids and the Sphinx are models drawn by `site/scripts/art/giza-monuments.mjs`.** To make one again, run `node site/scripts/art/giza-monuments.mjs khufu khufu.glb`, and then:

```bash
npm run landmark -- places/eg/giza khufu.glb --building w4420397 --name "Great Pyramid of Giza" --at="29.97917,31.134212" --by armandParser --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/giza-monuments.mjs" --license MIT --credit "OpenCities, giza-monuments.mjs"
```

  The others are `khafre` (w4420396, "Pyramid of Khafre", 29.97599,31.130737), `menkaure` (w4420398, "Pyramid of Menkaure", 29.97251,31.128261) and `sphinx` (w540058405, "Great Sphinx of Giza", 29.97528,31.13766). The `notes` in `models/` are written with `--notes`.
- **The dome of Cairo University can't be clicked,** because the map has it as a part of a building (w1424342932). The tour uses the building under it, r19540751.
- **Recent works stay simple.** Wikimedia Commons says that Egypt has [no freedom of panorama](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Egypt) that allows commercial use. So the Grand Egyptian Museum is one plain shape. The ancient monuments are free to model in detail.

## Still weak

- The sunken yard around the Sphinx and the causeways aren't shaped, and the temples and tombs are plain low blocks.
- The heights of the queens' pyramids G I-b (12 m) and G I-c (18 m) are estimates. The map had those of the finished pyramids, about 30 m, and we found no published height of today's ruins.
- Khufu's Boats Museum, beside the Grand Egyptian Museum, is open but still tagged as construction, so it isn't drawn. We found no height for it.
- Nobody has drawn Egypt's postboxes, and OpenStreetMap has no border for the city of Giza.
