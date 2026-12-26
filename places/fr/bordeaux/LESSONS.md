# What we learned building Bordeaux

## Heights

- **France's laser scan covers most of the country.** `franceGround` in `builder/france.mjs` reads IGN's bare ground (LiDAR HD MNT), and another French city only needs a box in `records.mjs`. Look at it before you trust it. In Bordeaux a cruise ship moored at the quay had become a 32 m hill in the river, so `calm: true` levels wide water. With a height only every 32 m, the quays sagged 3 m below the ends of the Pont de pierre, and `step: 16` fixed it.
- **A surface model can leave out monuments.** IGN's (MNS) has no Girondins column, no Porte Cailhau and no towers of the Chaban-Delmas bridge, and one palace of Place de la Bourse was under a scaffold roof. Check each landmark in the scan before you measure it. The grid's north also leans 2.6° in Bordeaux, so turn the measurements.
- **Southern roofs are paler.** South of 46.3° north, French tile roofs use the colors of canal tiles, measured from aerial photos of Bordeaux.

## Shapes

- **Look at a model from straight above, and walk up to it.** A building can be on the map twice, as a way and as a relation, and the plain block then shows through the model: name both in `replaces`. On a narrow wing, a roof pushed in from both sides folds over itself. `bar` in `site/scripts/art/tools.mjs` draws its faces inside out, and `bordeaux.mjs` has a corrected copy.
- **A reflecting pool is water, although the map calls it a fountain.** The builder paints ways with `water=reflecting_pool`, such as Bordeaux's Miroir d'eau, and people can walk on it.
