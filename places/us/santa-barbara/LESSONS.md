# What we learned about Santa Barbara

## Building it again

The center lies 800 m north of downtown, so the map has more foothills and less sea.

```sh
npm run new -- "Santa Barbara, California" --at "34.428,-119.698" --reach 5000 --most 44200 --extract .cache/SantaBarbara.osm.pbf
npm run measure -- places/us/santa-barbara --extract .cache/SantaBarbara.osm.pbf
node --experimental-strip-types site/scripts/art/santa-barbara-mission.mjs
node --experimental-strip-types site/scripts/art/santa-barbara-courthouse.mjs
node --experimental-strip-types site/scripts/art/santa-barbara-arlington.mjs
node --experimental-strip-types site/scripts/art/santa-barbara-wharf.mjs
npm run roads -- places/us/santa-barbara --extract .cache/SantaBarbara.osm.pbf
npm run trains -- places/us/santa-barbara --extract .cache/SantaBarbara.osm.pbf
```

`GLB=/some/folder` before one of the drawings only saves the models for a look, and leaves the map alone.

## Heights

- **The scan of 2018 doesn't say what is a tree,** and oaks hang over many homes. `wooded` in `builder/cities/us-santa-barbara.mjs` keeps them from counting as roofs: of 24,121 small buildings, 57 came out above 10 m.
- **It agrees with the published heights downtown.** The Granada reads 34 m (published as 114 and 116 ft), the Balboa Building 23.5 m (76 ft), and the Courthouse 33.7 m to its roof peak (111 ft).
- **The map's own heights are often wrong here.** It gives the Courthouse 30 m, the Granada 27.8 m and the County Administration Building 14.2 m, where the scan reads 20 m.
- The scan is from 2018, so anything finished later keeps the map's word.

## The wharf

- The map doesn't count the wharf as a building, so it is a model with its own `road`, as in Santa Cruz.
- Its buildings are plain, because the Sea Center and those at the far end are newer than 1990. The row of flagpoles by the shops is left out, because we have no source for their places.

## The Mission and the Courthouse

- We found no published height for the Mission's towers. The scan reads about 22 m to the lanterns.
- The landmark record gives the Courthouse tower as 28 ft square. The scan shows nearly 10 m, and the model follows the scan.
- In the Courthouse, the scan settles what a photo leaves open: a terrace 7.4 m up along the garden side of the Figueroa Street wing, a landing at 1.55 m, and a round chimney 24.5 m high on the old jail.

## Compared with photos

On December 29, 2026 we set one photo of each landmark beside our model from the same side.

- **Courthouse,** from the clock tower over the garden. The jail tower had no front wall, and the garden door stood without its terrace. Both are fixed, and so are the jail's windows. Still estimated: the windows that the palms hide, the vines, and the sizes of all openings.
- **Old Mission,** from the front left. The domes have four pairs of ribs, not eight single ones, and the pedestals and the door's frame are tan stone, not pink. Still estimated: the statues, the crosses, and the ranges behind the church.
- **Arlington Theatre,** from the sidewalk. The canopy's ceiling lies high inside its boards, with a second board over flatter arches. Still estimated: the ironwork and the lobby behind the arches. The lettering is left out.
- **Stearns Wharf,** from the beach. It shows the Sea Center and the brown shops well, and only their colors needed a change. The photo doesn't show the restaurants at the far end.

## The mountains and the first steps

- **Set `clear` in the style.** The map has its mountains beyond the edge, but the usual haze turned them into a flat cream wall. With `"clear": 30000` the Santa Ynez Mountains stand behind the Mission.
- **The middle of the opening view is a street beside the Mission,** and a walk began facing away from it. `walk` puts people on the lawn in front of the church instead.
