# What we learned from Arlington, Massachusetts

- **The usual 26,000 buildings leave out real houses here.** The map has 38,642 within its reach, and the first build left out 3,992 inside the town, more than half of them over 60 m². `--most 39000` draws them all. Count the buildings inside `border.json` against the map after a build, because the opening view looks complete either way.
- **A thin stone tower can be marked as a tree.** The 2021 scan has the lantern of Town Hall as tall plants (class 5), so `npm run measure` sees only a gap in the roof. The raw points gave its height and width.
- **Turkey Hill is real.** `npm run check` asks about the 21 m rise under the water tank there (`w809592053`). The scan has bare ground at 112 m all around it.
- **Building it again:** `npm run new -- "Arlington, Massachusetts" --name "Arlington Massachusetts" --at "42.4164,-71.1664" --reach 3500 --most 39000`. The long name gives the folder its address, since larger places are called Arlington too. Afterwards set `name` in `place.json` back to `Arlington`, and `qualifies` too, then run `npm run measure`.
