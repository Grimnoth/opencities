# What we learned about Ephraim and Manti

- **Two towns, one map.** They lie 11 km apart. The middle is between them, and the two sharp photos are at the temples. There is no `border.json`, because the map's middle is in neither town. `npm run new` brings Ephraim's back, so take it out again.
- **The 2018 laser scan here has no labels:** every point is "unclassified", so `npm run measure` finds no ground and no roofs. We took the lowest and the highest point of each square meter, kept as ground what never climbs faster than a steep hill, and gave both to the project's own `measure`. It agrees with the terrain tiles within 0.1 m in the middle.
- **A cloud of stray points about 100 m over central Manti** turned sheds into towers. Leave out everything above 1,765 m there before measuring.
- **The hill of the Manti temple needs ground every 2 m** (`ephraim-and-manti-hill.mjs`), and people need `floors` on its terraces and stairs. Run the hill first, then the temples and grounds, and `ephraim-and-manti-temple-manti-floors.mjs` last.
- **Ephraim's temple is newer than the scan, and OpenStreetMap has only a point for it.** The aerial photo of July 2024 shows its whole site.
