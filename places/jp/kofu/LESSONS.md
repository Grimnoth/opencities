# Kofu

- **PLATEAU's recorded height counts antennas.** It is the highest point that the airplane saw, so an office of 45 m under a radio tower was 90 m tall. Of the 487 buildings listed at 20 m or more, 298 stood over 4 m too high. The simple solid in the same file has the usual height of the roof. `readModel` in `builder/cities/jp-kofu.mjs` uses that one where the two are far apart, and keeps the masts and towers as steps where the city drew its roofs in detail.
- **A few wide buildings are too low because of that.** Outside downtown the city drew no detailed roofs, so a tower on a wide base looks the same as a mast. The Kofu Kinenbi Hotel is missing its tower (recorded 60.8 m, drawn 13.3 m). The NTT building at `w170042074` (69.4 and 20.8 m) and the hospital at `w226825642` (27.5 and 17.9 m) may be too low as well. 34 buildings are in doubt, most of them only with a pole on the roof.
- **Yamanashi Prefecture has an open laser scan from 2024** that would settle these. It isn't used here, because downloading it means accepting the prefecture's terms.
- **Volunteers haven't drawn the southwest yet.** Only one in ten of its houses was on the map, so it looked like bare fields. `undrawn` adds the city's own outlines from 45 square meters up, about 20,000 houses.
- **The city's ground survey stops at its border.** The builder reads a gap as water, so `mended` fills it with the world's heights and mixes the two along the seam.
- **Only the base of the Takeda Shingen Statue is here, on purpose.** The bronze is from 1969 and still protected, and `BUILDING.md` says to leave sculptures in Japan out. The granite base stays as the tour's stop. Don't add the figure.
- **The turret stands on a wall as high as itself.** PLATEAU measures it from the foot of that wall, 25 m, and the turret alone is 10.9 m. The map's ground has a point every 20 m, so the other stone walls of the castle are only slopes.
- **The opening view starts 640 m from the turret, looking southwest, on purpose.** Within about 560 m the viewer loads a landmark's detail, and here that arrived together with the trains. Someone's first visit then froze for up to 0.3 s. From this view it was 82 to 232 ms in fifteen first visits, 4 of them over the limit of 200, so it is better but still close. Coarser ground, a smaller photo and fewer far houses didn't help. The direction matters too: run `FIRST=1 npm run speed -- jp/kofu` ten times after changing the view.
- **Mount Fuji can't be seen.** It is about 36 km away, and the country beyond a map's edge is drawn out to 20 km.

The landmarks are in `models/`, so they stay when the map is built again:

```sh
npm run new -- "Kofu, Yamanashi, Japan" --name Kofu --at="35.668,138.5735" --reach 4000 --most 44200
npm run tree-shapes -- places/jp/kofu
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of most trees are estimated.

To draw the four models again:

```sh
node site/scripts/art/kofu.mjs .cache
npm run landmark -- places/jp/kofu .cache/inari-yagura.glb --building w226826581 --name "Kofu Castle" --at "35.665992, 138.572042" --by gdilla --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kofu.mjs" --license MIT
npm run landmark -- places/jp/kofu .cache/kai-zenko-ji.glb --building w168133506 --name "Kai Zenko-ji" --at "35.665868, 138.592901" --by gdilla --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kofu.mjs" --license MIT
npm run landmark -- places/jp/kofu .cache/takeda-shrine.glb --building w226949641 --name "Takeda Shrine" --at "35.686697, 138.577383" --by gdilla --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kofu.mjs" --license MIT
npm run landmark -- places/jp/kofu .cache/takeda-shingen-statue.glb --building n2354928303 --name "Takeda Shingen Statue" --at "35.6668346, 138.5679942" --by gdilla --source "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kofu.mjs" --license MIT
```

Drawing a model again puts its notes back to a plain line, so write them again afterwards.
