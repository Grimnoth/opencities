# Lessons from building Bukhara

- **Rebuild with** `npm run new -- "Bukhara, Uzbekistan" --at "39.772,64.415" --reach 3500 --most 44200 --extract .cache/uzbekistan.osm.pbf`, using Geofabrik's extract of Uzbekistan. Then run `node site/scripts/art/bukhara-landmarks.mjs places/uz/bukhara`.
- **Old houses came out as tall as apartment blocks.** Most buildings with known floors are apartments, so `towers` in `builder/cities/uz-bukhara.mjs` compares each house with its own kind.
- **Overture has no more houses here than OpenStreetMap,** so the gaps east of the old city stay.
- **The Ark stands on a mound about as high as its walls.** The map's ground is flat there, so the buildings inside the walls stand too low.
- **OpenStreetMap has the dome of Kalyan Mosque at 38 m.** Wikipedia says 30 m, which fits photos better.
- **Some shops and homes are on the map under a person's or family's name.** They are listed under `private` in `place.json`. After a rebuild, look for new ones: чп, first names and bare surnames.
