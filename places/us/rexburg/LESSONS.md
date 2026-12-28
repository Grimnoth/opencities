# What Rexburg taught us

- **Low walls and terraces are smaller than the map's ground squares,** but they show clearly in the laser scan's bare ground at 1 m. Saved as a small grid, that ground lets the gardens follow the real land.
- **`floors` in `scene.json` lets people walk on those terraces.** Without it they sank under the plaza, because the map's own ground is lower there. `site/scripts/art/rexburg-floors.mjs` writes it. Run it last, after `npm run landmark`.
- **A plain temple with detailed gardens is a model too, not sections.** Sections replace every model that carries the building's id, so the gardens would vanish.
