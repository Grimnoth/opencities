# What we learned about Manila

## Building it again

```sh
npm run new -- "Manila, Philippines" --name Manila --at "14.585,120.982" --reach 2600 --most 44200 --extract manila.osm.pbf
node site/scripts/art/manila-san-sebastian.mjs places/ph/manila
node site/scripts/art/manila-rizal-monument.mjs places/ph/manila
node site/scripts/art/manila-cathedral.mjs places/ph/manila
node site/scripts/art/manila-san-agustin.mjs places/ph/manila
node site/scripts/art/manila-national-museum.mjs places/ph/manila
npm run roads -- places/ph/manila --extract manila.osm.pbf
npm run trains -- places/ph/manila --extract manila.osm.pbf
```

A reach of 3,000 m holds about 75,000 buildings, too many to draw one by one. Makati and Bonifacio Global City need a map of their own.

`new` drops `heights` from `place.json`, so put it back.

## Heights

- **The map wins.** OpenStreetMap has a height or floors for about 5,900 buildings here. The rest are satellite estimates from 2023, not measurements, although the counts in `place.json` call them recorded.
- **The satellite reads low houses too tall:** 7.4 m for one floor and 8.4 m for two. `truer` in `builder/cities/ph-manila.mjs` corrects readings under 30 m. One and two floors still come out 1 to 3.5 m too tall.
- **It stops near 95 m,** so a tower without floors or a published height would be too low.
- **A low outline around a tower is usually its podium.** Where the map has sections, the podium is read only away from them.
- **A house beside a tower reads the tower's height.** Spots within 8 m of a tower don't count, which changed 220 buildings.
- **Some mappers gave only the floors of a podium,** and no section for the tower. `WRONG` in the city's file uses the satellite for seven of them: w824726514 (92 m, and really taller if it is above the satellite's limit), w182955968, w183944619, w308674610, w59342709, w267170870 and w27650454. The whole outline gets one height, podium included. w108851409 is the podium around w824726514, so it stays low.
- **About 30 other buildings of 4 to 10 floors read far taller than their floors,** such as w104219895, w181385609 and w817419210. Tall neighbors and tall old floors explain some, so the map's floors stay until someone finds a source.
- **The opposite also happens.** w542686799 and w642781529 got the 28 floors of a plan on the map in 2022, and the satellite saw 15 and 28 m in June 2023. The satellite's height is used. If they are finished now, take them out of `WRONG`.

## Landmarks

- **Five landmarks were compared with one photo each,** always of the front: San Sebastian Church, Rizal Monument, Manila Cathedral, San Agustin Church and the National Museum of Fine Arts. Their sides, backs, roofs and courtyards are still estimated. Quiapo Church and the towers were not compared with a photo.
- **Colors guessed from the map were wrong.** The cathedral and San Agustin are gray stone, not cream, San Agustin has red tiles, and the museum is cream with gray bands. Look at a photo before choosing a wall color.
- **San Sebastian Church is 48 m tall, not 32 m.** OpenStreetMap's two towers and Wikipedia, which cites a 2007 book, say 32 m. An engineering study of 2022 says that the bell towers are 48 m high. A photo from about 26 m in front, measured against the width of the mapped front, gives about 44 m with the crosses, give or take 2 m, and the satellite reads up to 38 m. So 48 m is about 9% above the photo, and 32 m is 27% below it. The study doesn't say whether the crosses count. We count them, because that is nearest to the photo. The study's church is also 25 m wide, and ours is 23 to 24 m, which explains about half of the difference.
- **Read a height from a photo with the camera worked out.** The upright lines of a front lean together, and that gives the tilt of the camera. The lens stays unknown when the photo is cropped, so a known depth has to settle it, such as the towers' own. Reading heights straight off the photo made the church too low.
- **Two buildings stood before San Sebastian's doors.** They had no map id, came from outlines found in pictures, and hid the doors in the street, although the photo of August 2023 shows open paving there. `NOT_HOUSES` in the city's file now leaves them out.
- **A wall corner inside a pier turns the whole wall black up close.** The viewer darkens hidden corners. `bays` in the San Sebastian script draws each bay on its own, so its corners stand clear of the piers.
- **The National Museum's portico is measured by eye.** The west front follows a photo. The east front follows a blog that describes equal pediments, and nobody has compared it.
- **Rizal Monument stood in a forest.** The satellite's greenery has squares of 10 m and covered the plaza with trees. The map has each tree there, so `open` in the city's file keeps guessed trees off the middle of the park. The round paving, steps and balustrade are part of the model. OpenStreetMap gives the base 5 and 6 m, and the photo shows about 4 m.

## Homes

- **Leaving out the smallest buildings would have emptied parts of Tondo and Baseco,** where homes of 10 to 20 square meters stand wall to wall. About 7,200 homes under 45 square meters are joined with neighbors that nearly touch them, up to six in one outline. These have no map id.
- **Outlines found in pictures include containers, ships and tents.** `NOT_HOUSES` leaves them out in the port and Rizal Park.

## Towers under construction

- **Five are drawn, listed in `completed`,** because a page says that they are topped off or that people are moving in. A topped-off tower may still lack its finish.
- **Nine are still missing,** although the satellite saw them near full height in 2023: w189479171, w308596436, w308673931, w183550353, w308695369, w824733052, w826024307, w826024308 and w824726513. So is w1062295628, seen at about 84 m of a planned 207 m. They leave gaps in the skyline, mostly in Binondo. Add each to `completed` once a page says that it is built.

## Rights

- **A building from before November 14, 1972 may be drawn in detail here.** Later ones need simple shapes. SOURCES.md has the page.
