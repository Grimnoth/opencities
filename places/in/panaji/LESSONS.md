# What we learned about Panaji

**The landmarks were compared with open photos:** Bom Jesus from the northwest, Se Cathedral from the southeast, the Immaculate Conception from the square, Reis Magos Fort from the river, St Cajetan from the northwest, and St Augustine's Tower from the east, the south and the air. What those photos don't show is still estimated: the other sides, the roofs behind the fronts, and Bom Jesus' cloister, belfry and west wing.

**Look for photos on Commons by its category, not only by a search.** A search found none of St Augustine's Tower, so its first version was drawn from descriptions: a jagged stump with an open arch through its foot. Its category holds 78 photos. They show five stories, a balustrade on top and a walled-up arch.

## Building it again

The center lies between Reis Magos Fort and Old Goa, so that one map holds both. Fort Aguada is outside: a map with it has over 70,000 outlines.

```sh
npm run new -- "Panaji, Goa" --at "15.496,73.863" --reach 7000 --most 44200 --extract goa.osm.pbf
node --experimental-strip-types site/scripts/art/panaji-bom-jesus.mjs places/in/panaji
```

Then run `panaji-se-cathedral`, `panaji-immaculate-conception`, `panaji-reis-magos`, `panaji-st-augustine` and `panaji-st-cajetan` the same way. The stair and the fort read the map's ground, so run them after every build. `new` drops `heights` from `place.json`, so put it back.

## Heights

- **Almost every height is a satellite estimate from June 2023, not a measurement.** Only about 180 buildings have floors on the map. The counts in `place.json` call the estimates recorded.
- **They fit low buildings.** On 155 buildings with floors on the map, one to ten floors come out within about 2 m in the middle.
- **They read tall flats too high.** All four buildings that read 33 m or more and have known floors have only six to nine. So buildings without a source stop at 31 m, about nine floors. `MOST` in `builder/cities/in-panaji.mjs` does that. Real towers above it would be drawn too low.
- **New flats near 15.4837, 73.8169:** nothing stood there in 2021, it read 10 to 15 m in 2022 and up to 43 m in 2023, maybe with cranes. They stop at 31 m too, and no floors were found.
- **The hospital tower keeps its 42.5 m estimate.** State minutes seem to plan 46.65 m, but we couldn't read the table clearly, so that isn't a fact here.
- **The tallest building was a phone mast.** The satellite gave the low building at its foot 56 m. `MASTS` leaves that height out.
- The satellite took the paving before Se Cathedral's doors for two houses. `PAVED` leaves them out.
- Small pieces beside a tall building read its height, so no piece is taller than three times its width.
- **St Augustine's Tower is `building=ruins` on the map, which isn't drawn.** The city's file makes it a tower. It keeps its published 46 m, because the satellite read 14 m.

## Ground and water

- **The ground swelled under big buildings,** by 10 m under Se Cathedral and 7 m under Bom Jesus. `HILLS` takes the ground from around them, and from around St Cajetan, the university library and the hospital's Medicine Block.
- `fromSea` brings the cliffs down to the sea, `calm` levels the Mandovi, and `hilly` keeps the hills.
- The casinos on the river are ships on the map, and got red tiled roofs until the city's file made them flat.
- The share of palms is a guess.

## Landmarks

- **Written descriptions misled us most about shape and color.** The front of Bom Jesus is pale stone between laterite, not dark basalt. The house beside it is white with three rows of windows, not bare laterite with two. Se Cathedral's tower has a flat top, not a tiled roof.
- **Bom Jesus' nave is as high as its front's third story,** and its buttresses are solid walls. They stand 8 m out, which is a guess.
- **Se Cathedral's tower stands higher than its gable in the photo.** The published 115 ft is for the front, so the gable's cross keeps 35 m and the tower reaches about 38 m, read by eye.
- **The Immaculate Conception's 78 steps can't be one climb.** That would lift the terrace about 12 m, and the photo shows about 7 m. We drew 12 steps in the middle and 33 on each side, 45 in one climb. No source says how the 78 are counted.
- **Reis Magos Fort's five houses stand where the photo shows them.** We lined it up with the map's outline by eye, so they may be off by several meters, and their depth is a guess. Trees cover the slope in the photo, but not here.
- **The hill under the fort is too low.** The photo suggests about 30 m from the river to the upper yard, and the ground data gives half that. The upper yard stands only 10 m above the lower one instead of about 20 m.
- St Francis beside Se Cathedral has white walls and tiled roofs because a photo shows them far in the background. The shape of its roofs is a guess.
- Other churches are plain blocks without roofs.
- Reis Magos Fort's website on the map is for sale now, so it is taken out of `facts.json`. A new build brings it back until the map is corrected.

## Walking

- **Nobody can walk through St Augustine's Tower.** The large arch at its foot is walled up, so it has neither `gates` nor the `open` mark.
