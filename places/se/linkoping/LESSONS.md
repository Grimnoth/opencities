# What Linköping taught us

- **Mappers paint clay tiles pale pink too.** Nearly 700 pieces here have the roof color `#ffb5b5`, and whole blocks came out pink. `roofColor` in `builder/sections.mjs` now reads that as clay tiles, as it does pure red.
- **An open-air museum has no building of its own.** Gamla Linköping is about 50 houses, so its landmark is the Bank Museum on the main square, with the museum's own Wikidata number.
- **Recent landmarks stay plain here.** Sweden's law lets people depict buildings, but it is unclear whether that covers 3D models. The Saab Arena and the Swedish Air Force Museum keep the map's simple blocks.
- **A landmark can be on the map twice.** The cathedral is a building and also a relation, `r6239680`, that holds the same tower and roofs. When the map was built again, those stood inside the model, so its `replaces` lists the relation. Look at a landmark with a model again after every rebuild.
