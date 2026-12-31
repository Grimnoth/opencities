# What we learned about Thousand Oaks

## Building it again

The center lies 2.4 km west of downtown, so the map holds the Stagecoach Inn and all of Cal Lutheran.

```sh
osmium tags-filter -i -R .cache/ThousandOaks.osm.pbf w/natural=coastline -o .cache/ThousandOaks-inland.osm.pbf
npm run new -- "Thousand Oaks, California" --at "34.18,-118.862" --reach 6000 --most 44200 --extract .cache/ThousandOaks-inland.osm.pbf
npm run measure -- places/us/thousand-oaks --extract .cache/ThousandOaks-inland.osm.pbf
npm run roads -- places/us/thousand-oaks --extract .cache/ThousandOaks-inland.osm.pbf
```

- **Take the coastline out of the extract first.** The city is inland, but a wide extract holds a piece of Malibu's coast that ends in the middle. The builder then found no land at all, took everything for sea, and left out every lake and pool, with no warning. If `water` in `scene.json` is empty, this is why. With the coastline gone, Westlake Lake and 126 others came back.
- **Then repair what comes back from OpenStreetMap.** Its website for the Stagecoach Inn Museum was reported to lead to an unrelated site, and its opening hours are out of date, so both are left out of `facts.json` and `about.json`. Civic Arts Plaza has no name or address there, so both are added by hand. Teledyne's headquarters, `w1379407391`, has an old name there. Its file in `buildings/` corrects the page, but the search reads `facts.json`, so change the name there too.

## Heights

- **The scan is from 2018 and doesn't say what is a tree.** `wooded` in `builder/cities/us-thousand-oaks.mjs` catches most of them. We looked at every small building over 8 m. Most are real homes of two floors on a slope. 42 were trees over low homes, and each has a file in `buildings/`. The apartments around 34.132, -118.813 are the worst place.
- **Anything finished since 2018 came out 2.5 m tall,** because the scan shows bare ground there. To find them, list the buildings whose outline is flat in the scan. The 20 largest have a file in `buildings/`, mostly with an estimated height. Another 50 with a map id and 67 that only Overture knows still stand 2.5 m tall. Some are car decks or drawings of what is gone, and most are new homes.
- **Microsoft gives some huts a tree's height.** The city's file ignores its heights for anything under 80 square meters.
- **The terrain model has an older survey in two patches along the county line,** up to about 15 m off, and more on a few steep slopes. A hill that was cut away long ago buried a large office building there. `site/scripts/art/thousand-oaks-ground.mjs` takes the ground in both patches from the laser scan of 2016. Run it after `npm run new`. To find such a patch, subtract the bare ground of a scan from the map's ground every 40 m. Everywhere else the two agree within half a meter.
- The corner in Los Angeles County comes from a scan of 2023, and `place.json` counts the 2018 one as 2019, the year it was published.

## Landmarks

- Civic Arts Plaza is to be partly rebuilt from 2027. The model shows the building of 2018.
- The Stagecoach Inn Museum was compared with a photo of its south and east sides. It has a hipped roof and a balcony on the porch, which the scan alone didn't show. The stairs at the west end are left out, and the two other sides are estimates.
- Grant R. Brimhall Library was compared with photos of its entrance and its northeast corner. Its walls are white and mostly blank. The exact place of the entrance is estimated, and no photo shows the south and west sides.
- Samuelson Chapel was compared with the photo of its east side. It stays plain, because the design is recent: the doors, windows and cross are left out. Seen from the west, its curved wall and spire are hidden behind the roof or look like a thin pole, so look at it from the east.
- Civic Arts Plaza and the Chumash museum have no open photo that we found, so their colors and windows are estimates.
