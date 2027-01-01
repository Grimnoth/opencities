# What we learned building Givet

- **IGN's aerial photo ends just past the border,** while its laser scan goes on. North of 50.157 the northwest corner of the photo came back white. The map is centered on 50.133 and reaches 2,500 m, so it stays inside the photo.
- **Ditches need finer ground.** Charlemont is over 1.2 km long, so six small spots in `finer` follow its ridge and Fort Condé instead of one large one.
- **The Tour Victoire is called "Fortifications" on OpenStreetMap,** `w99636851`. The scan shows a round tower, 8 m across and 17 m high, where photos have the Tour Victoire. Its name is set in `facts.json`, and has to be set again after a rebuild, as do the Wikidata numbers of both towers.
- **BD TOPO has no roof materials here,** as in the rest of the Ardennes. The roofs are measured with the code of Charleville-Mézières.
- **The town hall stays a plain block.** We didn't find out who designed it.
- **The ramparts are four 3D models.** `site/scripts/art/givet-walls.mjs` stands a stone wall wherever BD TOPO has a retaining wall and the scan's bare ground drops at least 2.5 m. Each line first moves onto the steepest spot, up to 4 m away.
- **Lower the ground beside such walls.** The map's ground needs 2 m to climb, and it stuck out of the stone as a row of teeth. `ramparts` in `fr-givet.mjs` takes the lowest ground within a meter, so the slope starts behind the face.
- **One landmark in several models needs several ids.** With one id for all three parts of Charlemont, the tour flew to the first model while its pin stood on the highest, 800 m away. The other two now have the id of one of their walls, listed under `also` in `place.json`.
- **After a rebuild,** run `node site/scripts/art/givet.mjs`, then `node site/scripts/art/givet-walls.mjs`, then `npm run fences -- places/fr/givet`.
