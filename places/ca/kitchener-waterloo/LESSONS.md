# Kitchener-Waterloo

- **Two cities are one map.** `npm run new` only knows Kitchener. The name in other languages, the population and Waterloo's ring in `border.json` were added by hand. The Canadian Encyclopedia has both census numbers on one page.
- **Almost every roof is measured, by a laser scan of 2018.** 43,742 of the 44,200 buildings have a height from it or from the map. The survey of 2025 only reaches the west and northwest edge.
- **OpenStreetMap lies 0.5 m west and 0.9 m north of the scan,** measured on 28,656 walls. By neighborhood it differs by up to 0.2 m.
- **Trees made towers out of sheds.** The scan has leaves, so a garden shed under a maple came out 25 m tall, and pulled up the block of houses that it was joined with. `underTrees` in `builder/cities/ca-kitchener-waterloo.mjs` finds 5,094 small unnamed buildings that are too tall for their size under something rough, and gives sheds one floor and houses two. Those heights are estimates. Another leafy city can use the same function.
- **Look for blocks on a roof.** A mast or hoist made a block of 33 m on Kings Tower, and the tower next door made one of 41 m on The Cooperage's shops. `FALSE_TOPS` leaves them out.
- **Church and clock towers were trees too.** The scan's list of trees had one on the clock tower and one on each tower of St. Mary's, which stood inside the models and hid the church's front. The city's file leaves them out. Look for a tree as tall as the tower at the same spot.
- **A block of flats clad in metal had no windows.** The map says `building:material=metal`, and below 30 m the builder reads that as a shed or a spire. The city's file gives that building (map id w995768935) its color instead.
- **An outline can be off by a whole wing.** The One Hundred's tower is several meters from its outline on the map, so half of it had vanished. A list of tall spots in the scan where nothing tall is drawn found it.
- **About 25 larger buildings are newer than the scan.** Only TEK Tower and the Union Towers have a published height that may be used. The rest are drawn from their floors at 3.4 m each, which is often a little too much. Hespeler House and Elora House take the measured height of Fergus House, which has as many floors.
- **New towers without a mapped base are too bulky.** The map gives one outline for the base and the tower. DTK and Young got a base and a slimmer tower, whose sizes are estimated from the number of homes. Where Young's tower stands on its base is a guess. Charlie West, 308 King, Vogue, Circa 1877, One28, The Bow and The Bright Building still rise straight up from their whole outline. Improve them from plans.
- **DUO at Station Park isn't on the map.** SkyscraperPage says that it was finished in 2026, and OpenStreetMap has no outline of it.
- **Five landmarks were compared with photos.** One photo shows both the gaol and the Governor's House, and the others have one each. SOURCES.md lists the photos.
  - *St. Mary Our Lady of the Seven Sorrows:* the photo shows the front only. Without it we had drawn battlements, three doors and dark glass. The real front has corner piers with copper pinnacles, two doors under a porch, and pale windows. The sides, the back, the priests' house and the roof's color are estimated. So is the height of the pinnacles, which are too thin for the scan.
  - *Dana Porter Library:* five plain blocks from the scan with ordinary windows, on purpose, because its designers may still hold rights. Only the colors follow the photo.
  - *Perimeter Institute:* a plain shape from the scan on purpose. Only the colors follow the photo, which was taken before the Stephen Hawking Centre was added. The scattered windows of the black south wall are drawn as ordinary rows.
  - *Waterloo County Gaol:* the photo shows the west gable. It made us read the scan again: the roof is two gabled wings joined by a lower ridge, not one long gable with a lean-to. The brick chimney isn't in the scan, so its height and exact place are estimated. So are the windows on the other sides.
  - *Governor's House:* the photo shows the street front. The tower's roof is cut off below a cornice, not a point, and a porch on columns stands in front of it. A sloping cut-off roof is made of four `slope` sections around a box. The depth of the porch and the other sides are estimated. Arches, brackets, round roof windows and a brick chimney behind the tree are left out.
- **The clock tower and the other landmarks have no photo yet.** Their colors, windows, arches and trim are typical.

The landmarks are in `buildings/` and `models/`, so they stay when the map is built again. This is a December 2026 snapshot:

```sh
npm run new -- "Kitchener, Ontario" --name "Kitchener-Waterloo" --at="43.462,-80.519" --reach 5000 --most 44200
npm run roads -- places/ca/kitchener-waterloo
npm run signs -- places/ca/kitchener-waterloo
```

Then check `name`, `names`, `population`, `populationSource` and `qualifies` in `place.json`, and add the ring of `relation/2062154` to `border.json`.

To draw the two models again:

```sh
GLB=.cache node site/scripts/art/kitchener-waterloo.mjs
npm run landmark -- places/ca/kitchener-waterloo .cache/clock-tower.glb --building n481297037 --at "43.44851,-80.49386" --name "Victoria Park Clock Tower" --by gdilla --source "https://www.openstreetmap.org/node/481297037" --license ODbL-1.0
npm run landmark -- places/ca/kitchener-waterloo .cache/st-marys.glb --building w43352704 --at "43.45217,-80.4903" --name "St. Mary Our Lady of the Seven Sorrows" --by gdilla --source "https://www.openstreetmap.org/way/43352704" --license ODbL-1.0
```
