# What we learned about Agra

## Building it again

The center lies between the Taj Mahal and Akbar's tomb, so that one map holds both.

```sh
npm run new -- "Agra, India" --at "27.193, 78.003" --reach 6000 --most 44200 --extract agra.osm.pbf
node --experimental-strip-types site/scripts/art/agra-taj-mahal.mjs places/in/agra ground
```

Then run `agra-taj-mahal`, `agra-fort`, `agra-fort-palaces`, `agra-itimad`, `agra-akbars-tomb`, `agra-sikandra-gates`, `agra-jama-masjid` and `agra-chini-ka-rauza` the same way, without `ground`. Together they take about 13 minutes. `new` drops `heights` from `place.json`, so put it back.

## Heights

- **Almost every height is a satellite estimate from 2023.** OpenStreetMap has a height or floors for only 14 of about 2,400 buildings. The counts in `place.json` call the estimates recorded.
- **It reads tall flats too high.** Shanker Greens came out at 64 and 68 m, and has 14 and 15 floors. `FLATS` in `builder/cities/in-agra.mjs` sets it to 48 m. No floors were found for the other towers, so those may be too tall as well.
- **Small pieces beside a tower read the tower's height.** One of 34 square meters came out 40 m tall, so no piece is taller than three times its width.
- Water tanks on legs are drawn as solid blocks.

## Monuments

- **The satellite took terraces for houses.** Pieces without a map id stood inside the Taj Mahal's terrace and other monuments. `GROUNDS` in the city's file leaves them out.
- **It also saw a hill under Akbar's tomb,** 15 m high, where the garden is flat. `HILLS` takes the ground from around it. The `ground` step does the same for the Taj Mahal, whose terrace needs finer ground.
- **The Taj Mahal's exact place isn't settled, so it wasn't moved.** Counted east from the tomb's outline in OpenStreetMap, the middle line lies at 0 m by that outline and 10 m by the map's own channels and Great Gate, at 4 to 7 m in 16 Sentinel-2 pictures, and at 1 m (Great Gate), 3 m (mosque and jawab) or 5 to 7 m (side pavilions) in Google's Open Buildings, while Overture has no Microsoft outline of these buildings. The models stand at 10.3 m, on the line of the channels, so all of it is probably some 5 m too far east.
- **Draw narrow water in the model.** The map's paint is too coarse for a pool under 6 m wide: it faded into sand at the edges. The garden's model has its own water in all four channels. A picture of the models alone doesn't show the map's water, so look at the site.
- **Small white fountains look like a dashed road line from above.** They are gray stone bulbs, 6 m apart as in the photo, and the light shape leaves them out.
- **To compare from where a photographer stood, walk.** The camera of the map stays 25 m above the ground, but `city.explore` stands at eye height.
- **Polished marble is `paint`, not `stone`.** `stone` runs dark streaks of rain down the dome.
- The writing on the Taj Mahal is a plain band, because no letters are invented.
- **Compared with photos:** the Taj Mahal and the north half of its long pool, the tomb of Itimad-ud-Daulah (one front), Akbar's Tomb (south side) and the outer wall of Agra Fort. One photo each shows one side, and the other sides copy it.
- **Not compared:** the Taj Mahal's mosque, jawab, Great Gate and side walls, and the south half of its garden. Only photos of its inside were at hand for Chini Ka Rauza, so its outside is unchanged. The hoods on the fort's inner wall copy those on the outer one.
- **A photo with known sizes in it gives the camera's place.** The four minarets are 94.7 m apart, and the front and back pairs look 604 and 369 pixels apart. That puts the camera 196 m from the tomb. Platform, minarets and finial then come out within half a meter of their published heights, so everything else can be read the same way.
- **The published curve of the Taj Mahal's dome has the right shape but the wrong size.** The paper scaled it from photos and says 33.6 m wide. Here it is 28.9 m, on a drum about 12 m tall.
- **Mughal arches are low:** they rise about 0.4 of their width, with round shoulders and a small point. `arch` in `agra-taj-kit.mjs` and `round4` in `agra-kit.mjs` draw that. The fort's palaces, Jama Masjid, Chini Ka Rauza and the gates at Sikandra still have steeper ones.
- The cypresses belong to the garden's model, because the satellite's round trees stood there. The `ground` step takes those away.
- No published height was found for Jama Masjid, Chini Ka Rauza or the whole of Itimad-ud-Daulah.
