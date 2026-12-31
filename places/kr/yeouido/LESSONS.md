# What Yeouido taught us

- **It is a map of its own, beside Seoul.** Seoul's map ends 3 km to the northeast. The box in `builder/cities/kr-yeouido.mjs` stops where Seoul's begins.
- **The ground is flat on purpose.** The world's usual heights read the towers as hills up to 70 m high. The island was leveled, so `flat` is right for it. The slope from the streets down to the park is missing.
- **The water is written by hand on top of the map.** After `npm run new` or `npm run pools`, run `node site/scripts/art/yeouido-pools.mjs`. It writes Mulbit Plaza and its canal, and takes out trees that would stand in them.
- **What is real and what is estimated:** the outlines of the pools, the wooden deck, the promenade and the canal come from OpenStreetMap, and the depth of 15 cm and the lamps in the floor from the text of the park's page. The jets stand in plain rows of our own. The canal's width and banks are guesses.
- **The steps, seats and terraces are missing, because we have no open photo.** The city's own photos, at hangang.seoul.go.kr and mediahub.seoul.go.kr, are under KOGL Type 4, which allows no changes and no commercial use. So don't shape anything after them. Wikimedia Commons had none of the plaza on 2026-12-31. A photo under CC BY-SA would let someone add these parts.
- **The real fountain runs from April to October.** Here it runs all year.
- OpenStreetMap draws the plaza as two pools with a path between them, in one relation.
- The lower canal ends at Mulbit Plaza, because there it runs under the promenade. When the promenade wasn't drawn, the canal looked like a road that stops in the grass. So draw what a canal or a path leads to, or it looks like a mistake. The promenade and its lawns are in `site/scripts/art/yeouido-paving.json`.
