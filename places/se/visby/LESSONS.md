# What Visby taught us

- **The map doesn't draw city walls or ruins.** Walls are lines and roofless churches are `building=ruins`, so both were missing. `site/scripts/art/visby.mjs` draws them from their outlines.
- **A long wall needs several models.** A model may reach at most 500 m from its own spot, so the wall is nine stretches. The landmark is one of them, and its `also` lists the others.
- **Give a model on a slope its lowest spot.** Gates open 2 to 30 m above the ground at that spot, and the hill from the shore to the eastern wall is steep.
- **Gray roofs hid the old town.** Large and odd-shaped houses get a flat roof, so the `visby` style mixes clay red into the flat roof colors too.
- **The smaller church ruins are simple.** Their outlines are real, but their broken wall tops are made up.
