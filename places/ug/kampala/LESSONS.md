# What we learned about Kampala

## Building it again

```sh
npm run new -- "Kampala, Uganda" --at "0.3163,32.5822" --reach 6000 --most 38000 --extract kampala.osm.pbf
```

`new` drops `heights` from `place.json`, and the National Mosque's name from `facts.json`, so put both back. It keeps the view, tour, landmarks and businesses. If OpenStreetMap's query service is busy, it keeps the old street furniture too.

## Houses

- **OpenStreetMap has about 326,000 buildings here,** more than seven times what one map draws alone. The largest and the named ones keep their outline, and the rest are joined into about 125,000 blocks. The map still opens with about 6.5 MB.
- **It also has holes.** Whole neighborhoods in the south and west are missing, so Overture's outlines fill them in.

## Heights

- **Almost every height is a satellite estimate from 2023,** or comes from floors on the map. The counts in `place.json` call the estimates recorded.
- **Google's satellite heights read too high.** Against about 10,000 buildings with floors on the map, houses read 1.5 m too high and towers about a third. `corrected` takes that off, so Workers House would come out at 60 m. With its 20 floors, it is 68 m.
- **Two towers on one base share one outline on the map.** Crested Towers and Cham Towers came out as huge blocks. `towersOn` finds where the towers stand in the satellite's heights and draws them as rectangles on a low base, for 24 buildings. Where they stand is good to about 4 m.
- **Small buildings beside a tower read the tower's height,** so none is taller than three times its width.
- **Some mapped numbers are the neighbor's.** `trueFloors` has them. A part of the hotel w898479400 had a roof 42 m high on top of its 42 m, so roofs are held to the height of their own part.
- **Only two towers have a published height:** the Pearl of Africa Hotel (w170317260, 90 m) and the Uganda Revenue Authority's (w612807060, 101 m). The map names neither. The first is the only 24-floor building on Nakasero Hill, and the second stands beside the authority's old headquarters.
- Towers without floors on the map, such as w282025236, w935869504 and w498655878, are satellite estimates and may be 10 m off or more. Anything finished after June 2023 is missing or too low.
- **Pension Towers is left out** while it is being built. See `unfinished` in `place.json`.

## Landmarks

- **Church House (w317917318) is an office tower that the map tags as a place of worship,** so the builder gave it no windows. Its own file has them.
- **Five landmarks and the minaret were compared with one photo each:** the National Mosque, Namirembe, Rubaga, the Bahá'í temple and Kasubi. `SOURCES.md` lists the photos. The camera's place was worked out from corners of the map's outline that the photo shows, and heights were then read from the photo. That gives about 1 m for walls and 2 m for towers and domes.
- **What one photo doesn't show is a guess:** the west side and north end of Namirembe, the south and west sides, transept ends and middle of the front of Rubaga, the two back domes of the mosque, and seven of the nine sides of the Bahá'í temple, which repeat the two in the photo.
- **Makerere's Main Building, Parliament and the towers had no photo.** Their colors and windows are guesses. Makerere's bell and the 54.9 m tower of Parliament are left out, because no source says where they stand.
- **Rubaga's towers, 28 m, and Namirembe's dome, 29 m with its cross, come only from the photos.** The satellite shows nothing at the towers and 19 m at the dome. A quick search found no published height for Namirembe.
- **Read a drum's height at its near side, not at its axis.** Namirembe's drum is about 5 m nearer to the camera than the middle of the dome. Reading its eaves at the axis made it 1.3 m too tall. The first version was also a quarter too wide. From the photo's own camera, 48 m away, the drum's radius is 5.4 m, its eaves are at 20 m and the dome's top is at 25 m, give or take 1.5 m.
- **Compare from the photo's own height.** The viewer never goes lower than 25 m above the ground, and from up there a dome behind a gable looks much taller than from the street. For the comparison, the camera was put at eye level in a copy of the viewer.
- **The Kasubi photo is from before the fire of March 2010.** The house was rebuilt after it.
- **The map draws the mosque's steps as a building** without a name (w395299649), which becomes a low block. The steps in the mosque's file are drawn over it, so their lower half is steeper than the real one.
- **Uganda's copyright law has no exception for 3D models of buildings,** so recent buildings stay plain. Protection lasts 50 years after the architect's death. Namirembe's Beresford Pite died in 1934 and the Bahá'í temple's Charles Mason Remey in 1974, so those two have details. The year in which Rubaga's Brother Gilbert died was not found, so its brick patterns are left out.
- **7.5 m is the height inside the Kasubi tomb,** though the map gives it as the building's. The satellite sees 14 m.
- **The satellite misses thin things.** It reads 20 m for the 50.5 m minaret and 19 m for the 39.6 m Bahá'í temple.
- **Parliament has two outlines in one relation,** and the builder draws the larger. The city's file adds the block with the chamber as w1562493384.
- The map has no name for the National Mosque, so its name in `facts.json` comes from the tour's list.

## Ground

- Kampala lies just north of the equator, so the satellite's grid is zone 36 without `south`.
- The heights are bare ground. The hills are real: 26 m under the Bahá'í temple isn't a mistake.
- February 22, 2025 had no cloud over the city. The clearest day by the archive's own count, June 29, 2026, has clouds over Makerere.

## Speed

- **By the check, the shapes took 243.4 MB before the smallest blocks went.** A thousand more buildings drawn alone cost about 1.6 MB: `--most 42000` took 250 MB and `--most 44200` took 253 MB. Sloping roofs and round domes cost the most.
- **The check counts less than the browser does.** It leaves out the ground, water and streets, so it said 243 MB while the speed test read 252. `lighter` in `ug-kampala.mjs` now leaves out blocks under 27 m², about 7,700 sheds and other small outbuildings, and the check says 234 MB. Every small shape has a sloping roof, so their number counts, not their corners.
- **`--most 38000` joins the smallest buildings with their neighbors.** The 4,000 it takes from the 42,000 cover less than about 180 m² each, and half of them are more than 5 km from the center. They are still there, as part of a block of houses without their own outline.
