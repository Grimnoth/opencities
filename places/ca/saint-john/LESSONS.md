# Saint John, New Brunswick

- **The national scan is from September 2025 here,** the newest of any Canadian city so far, with whole tower tops. It lies 0.17 m west and 0.5 m south of OpenStreetMap, measured on the walls of 5,153 buildings.
- **The map still holds buildings that are gone.** Where the scan saw bare ground, hundreds of outlines are left out, such as an old mall and oil tanks. An outline drawn after the survey stays, because it may be newer.
- **A port grows false trees.** Cranes, stacked containers and the edges of the Harbour Bridge look like treetops in a scan. `canGrow` in `builder/cities/ca-saint-john.mjs` keeps trees off the docks and the bridges.
- **The builder guesses bridges too low over a deep gorge.** The Reversing Falls and Harbour bridges were up to 12 m off, so their heights are read from the scan.
- **Oil tanks were drawn as houses with windows.** `plainTanks` makes them plain steel.
- **The Reversing Falls Bridge is in plain bars on purpose,** because one of its engineers died in 1958. Its arch can't be seen from above, so it follows photos. The railway bridge beside it is a truss in real life, and has plain piers here.
- **Carleton Martello Tower was under a repair shelter in the scan,** 18 m high, so its heights come from photos. Which way the command post on top faces is an estimate. The tower itself was closed for repairs in December 2026, while the grounds stayed open. Look again when it opens.
- **99 King is drawn from its 13 floors,** because it was still being built when the scan was made. The later buildings of Fundy Quay aren't on the map yet.
- **The hills under Fort Howe and the Martello Tower are real.**

The landmarks are in `buildings/` and `models/`, so they stay when the map is built again:

```sh
npm run new -- "Saint John, New Brunswick" --name "Saint John" --at="45.274,-66.066" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/saint-john
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of most trees are estimated.

To draw the six models again:

```sh
node site/scripts/art/saint-john.mjs .cache
npm run landmark -- places/ca/saint-john .cache/cathedral.glb --building w163037015 --at "45.278297,-66.056585" --name "Cathedral of the Immaculate Conception" --by gdilla --source "https://www.openstreetmap.org/way/163037015" --license ODbL-1.0
npm run landmark -- places/ca/saint-john .cache/city-market.glb --building w134706515 --at "45.273914,-66.05997" --name "Saint John City Market" --by gdilla --source "https://www.openstreetmap.org/way/134706515" --license ODbL-1.0
npm run landmark -- places/ca/saint-john .cache/martello-tower.glb --building w163525866 --at "45.252031,-66.076293" --name "Carleton Martello Tower" --by gdilla --source "https://www.openstreetmap.org/way/163525866" --license ODbL-1.0
npm run landmark -- places/ca/saint-john .cache/blockhouse.glb --building w135048200 --at "45.277966,-66.070926" --name "Fort Howe Blockhouse" --by gdilla --source "https://www.openstreetmap.org/way/135048200" --license ODbL-1.0
npm run landmark -- places/ca/saint-john .cache/trinity-church.glb --building w159765135 --at "45.272265,-66.059295" --name "Trinity Church" --by gdilla --source "https://www.openstreetmap.org/way/159765135" --license ODbL-1.0
npm run landmark -- places/ca/saint-john .cache/reversing-falls-bridge.glb --building w910511869 --at "45.259518,-66.086714" --name "Reversing Falls Bridge" --by gdilla --source "https://www.openstreetmap.org/way/910511869" --license ODbL-1.0 --open
```

Keep `road` in `models/reversing-falls-bridge.json`, and build the map again after drawing the bridge. Without that last step the bridge lies on the water, and the road stands on plain posts.
