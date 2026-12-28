# What we learned building Dillenburg

- **Herborn's reader works as it is.** Dillenburg reads the same surveys through `builder/hessen.mjs`; only its box, and Haiger in the list of municipalities, were new. The two boxes meet at 50.715° north, because no two cities' boxes may overlap.
- **LoD2 can leave out most of a tower.** For the Wilhelmsturm it has only the 10 m base. The surface model (DOM1), sampled every meter or two around it, gave the shaft's width, its place and the heights of roof and turrets.
- **`numbers` in `hessen.mjs` already drops the repeated last corner.** Dropping it again cuts a real corner off every wall and roof, which leaves holes.
