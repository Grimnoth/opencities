# Montreal

- **A mapped tower can hide how low its base is.** Where mappers had drawn a few sections of a city block, the whole block got the tower's height: Complexe Desjardins stood 64.5 m tall over 29,220 m². `bases` in `builder/cities/ca-montreal.mjs` now measures only the ground that no section covers, and splits off a tower that nobody drew, such as Place Ville Marie's.
- **One building can lie inside another.** The bus terminus is on the lower floors of 1000 de la Gauchetière, and got all of that tower's sections, so the page of the terminus said 205 m and the tower's said 50 m. `INSIDE` in `builder/cities/ca-montreal.mjs` leaves the terminus out.
- **OpenStreetMap's stadium has no roof tag,** so the builder drew the Olympic Stadium as an open bowl that nobody could click, with an office block for its leaning tower. Two simple models from `site/scripts/art/montreal-stadium.mjs` replace them, each on its own building's id, so both open a page. The scan is from December 2023, before the new roof. The roof works are planned to end in 2028 and the tower is closed until spring 2027, so look at both again then.
- **The scan is from 2023.** What was built later keeps the map's word. Two are such towers, both finished in 2025: the first tower of [Carré Windsor](https://forum.agoramtl.com/t/le-750-peel-35-x-x-etages/301) at 45.4960, -73.5669, with 35 floors and 120 m, and [Le Vittorio](https://forum.agoramtl.com/t/450), with 20 floors and 68 m. The forum is a list of projects by volunteers, so look for a better source.
- **The map can still call a finished tower a building site.** Le George, at 1001 Rue Lucien-L'Allier, is in `completed` in `place.json`. Take the line out once OpenStreetMap agrees.
- **Terraces need sections of their own.** Sun Life, the Royal Bank and both parts of Haleco had low parts as high as a tower, because the map's sections are rough. Their outlines in `buildings/` are read from the scan, one for each terrace.
- **The opening view decides the speed.** Looking over downtown opened in 1.6 s with 1.15 MB, because thousands of buildings were in view. From Place d'Armes, Notre-Dame shows its front, with the Old Port and Habitat 67 behind it, and it opens in 0.85 s with 0.62 MB.
- **Only part of the houses stay single.** Mappers drew about 67,000 buildings here and the map holds 44,200, so small row houses are joined into blocks. The largest buildings and all with a name stay single.
- **The Oratory stands on a hillside** that rises 29 m under its outline. Heights count from the average ground there.

The landmarks are in `buildings/`, `bridges/` and `models/`, so they stay when the map is built again:

```sh
npm run new -- "Montreal, Quebec" --at "45.5253,-73.5743" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/montreal
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of most trees are estimated.

To draw the stadium and its tower again:

```sh
node site/scripts/art/montreal-stadium.mjs .cache
npm run landmark -- places/ca/montreal .cache/olympic-stadium.glb --building w108505523 --at "45.557792,-73.551643" --name "Olympic Stadium" --by gdilla --source "https://www.openstreetmap.org/way/108505523" --license ODbL-1.0
npm run landmark -- places/ca/montreal .cache/montreal-tower.glb --building w20213158 --at "45.559481,-73.552182" --name "Montreal Tower" --by gdilla --source "https://www.openstreetmap.org/way/20213158" --license ODbL-1.0
```

The Jacques-Cartier Bridge first had its road 12 to 25 m above the river, where the scan has it at 47 to 55 m. Its road height, two towers and the truss over the Seaway are now in `bridges/`.
