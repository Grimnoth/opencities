# Reno

- **One map holds downtown and the northwest hills.** With the middle halfway between them, `--at "39.534, -119.856" --reach 5400` keeps the arch, the university and the hills under Peavine Peak, and all but the smallest buildings.
- **The mountains need `mountains: true`,** in `builder/cities/us-reno.mjs`. The style needs `"clear": 30000`, or they fade into the haze.
- **The heights come from the laser scan of 2017.** It is dense and quick to read. A scan of 2023 is shared as plain files, 13 GB for this map, so newer buildings still have estimated heights. `npm run measure` picks the 2023 one by itself when its server answers.
- **A lighter photo shows the streets.** The aerial photo hid the street grid downtown. `"photo": 0.4` in `style.json` lets it through.
- **A terrace on a hillside needs finer ground.** The map's heights lie 20 m apart, so the temple's terrace came out as one long slope. `site/scripts/art/reno-ground.mjs` cuts the squares there into pieces of 2.5 m with the builder's own `finerGround`.
- **Order after `npm run new` or `measure`:** `reno-ground.mjs`, then the models, then `reno-floors.mjs`.
- **A close opening view needs `facing` on the landmarks.** Reno opens 30 m from the arch, so a link to a landmark such as `/reno?building=w1274561369` kept that distance and looked past it. With `"facing"` on each of the five in `place.json`, the page shows the whole building.
