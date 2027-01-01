# Edmonton

- **The City's own laser scan does everything.** It is from June 2025, has whole tower tops, and gives a height every 20 cm. Canada's national mosaic, which Calgary and Ottawa use, cuts tall towers off.
- **It comes as two zips of 27 and 43 GB, but nobody has to download them.** The server sends any part of a file. So `builder/cities/ca-edmonton.mjs` reads the list at the end of each zip first, and then only the squares of 512 m that a map needs. It keeps the middle one of the 25 heights in each meter, so a wire or a bird doesn't count.
- **The survey is in Alberta's own grid,** EPSG:3776, not in UTM. A test holds a corner from the City's list of squares.
- **OpenStreetMap lies 1 m west and 0.6 m north of the scan,** measured on the walls of 5,254 buildings.
- **The scan overrules the map's heights.** Nearly every height on the map is older than the scan, and several belong to a plan or to a neighbor: a part of The Parks says 165 m and is 122 m. `overruled` takes away a height that is over 13% and 4 m too high.
- **Ice District Tower B is only planned,** so it isn't drawn, though the map gives it 142 m.
- **Tower tops are drawn for 39 towers.** A building gets the usual height of its roof, so the rooms on top were missing. Their parts are read from the scan. Thin masts are left out.
- **Falcon One is finished, whatever the lists say.** The Skyscraper Center still has it under construction with 123 m, which is an old plan. Its builder wrote in October 2024 that [people had moved in](https://www.grahambuilds.com/news/falcon-one-tower-transforming-downtown-edmonton-living/), and the scan of June 2025 shows the whole tower, 96.5 m high without its thin parts. Falcon Two beside it is under construction and planned for 2027. The map has no outline for it yet, so look again then.
- **High Level Bridge has cars below and rails above.** The scan sees the road only at its edges, 45.2 m over the river's lowest ground, and the rails 6 m higher. The builder guessed the road 11 m too low, so the bridge is a model with its own `road`.
- **Some roads that the map calls bridges lie on solid ground,** such as Emily Murphy Park Road. `onGround` keeps them there.
- **River Valley Road rises 3 to 6 m on both sides of the Groat Road bridge, and shouldn't.** It passes under that bridge on solid ground. But one of its two sides has `layer=1` on the map without being a bridge, so `levels` in `builder/roads.mjs` lifts it over the other side. Counting a layer above 0 only for bridges puts it back on the ground, and four more overpasses then clear the road beneath. That changes every city, so it needs its own pull request.
- **The river valley needs many trees.** With 60,000 it looked thin, and with 88,000 allowed the woods close. A fifth of the trees without a species are drawn as spruces, and that share is a guess.
- **All five stops of the tour were open in December 2026.** The Muttart Conservatory is four pyramids, and Rogers Place and the Art Gallery are plain masses, because their architects are living or died less than 70 years ago. **A model made from a scan can hold too much of a recent design,** even without windows: the review asked us to take the gallery's curved roofs and the arena's bands out.

The landmarks are in `buildings/` and `models/`, so they stay when the map is built again:

```sh
npm run new -- "Edmonton, Alberta" --at="53.5385,-113.4925" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/edmonton
npm run dev
```

The map is a December 2026 snapshot. Colors and windows are estimated.

To draw the six models again:

```sh
node site/scripts/art/edmonton.mjs .cache
npm run landmark -- places/ca/edmonton .cache/legislature.glb --building w42782487 --at "53.53365,-113.50657" --name "Alberta Legislature" --by gdilla --source "https://www.openstreetmap.org/way/42782487" --license ODbL-1.0
npm run landmark -- places/ca/edmonton .cache/muttart.glb --building r17644228 --at "53.5353,-113.478" --name "Muttart Conservatory" --by gdilla --source "https://www.openstreetmap.org/relation/17644228" --license ODbL-1.0
npm run landmark -- places/ca/edmonton .cache/rogers-place.glb --building w448626254 --at "53.5467,-113.4978" --name "Rogers Place" --by gdilla --source "https://www.openstreetmap.org/way/448626254" --license ODbL-1.0
npm run landmark -- places/ca/edmonton .cache/hotel-macdonald.glb --building w198826612 --at "53.54031,-113.48949" --name "Hotel Macdonald" --by gdilla --source "https://www.openstreetmap.org/way/198826612" --license ODbL-1.0
npm run landmark -- places/ca/edmonton .cache/art-gallery.glb --building w221525672 --at "53.54498,-113.48853" --name "Art Gallery of Alberta" --by gdilla --source "https://www.openstreetmap.org/way/221525672" --license ODbL-1.0
npm run landmark -- places/ca/edmonton .cache/high-level-bridge.glb --building w461598489 --at "53.529624,-113.51136" --name "High Level Bridge" --by gdilla --source "https://www.openstreetmap.org/way/461598489" --license ODbL-1.0 --open
```

Keep `road` in `models/high-level-bridge.json`, and build the map again after drawing the bridge.
