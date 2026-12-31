# What we learned about Cebu

## Building it again

```sh
npm run new -- "Cebu City, Philippines" --name Cebu --at "10.305, 123.9" --reach 5000 --most 44200 --extract cebu.osm.pbf
node site/scripts/art/cebu-landmarks.mjs places/ph/cebu
npm run roads -- places/ph/cebu --extract cebu.osm.pbf
```

`new` drops `heights` from `place.json`, so put it back. The map holds downtown, the port, the South Road Properties, Lahug and part of Mactan and Cordova. There are no railways.

## Heights

- **Most heights are satellite estimates from 2023.** OpenStreetMap has a height or floors for about 3% of the buildings, among them most of the tallest. The counts in `place.json` call the estimates recorded.
- **The satellite's heights lie 4 m east and 8 m north of the map,** so they are read there. Above 8 m they are also lowered by a fifth, and all by 0.5 m.
- **A mall takes the height of the towers on it.** The whole block under Solinea's towers came out 73 m tall. What stands around or beside a tower is now read without the spots within 12 m of the tower.
- **It stops at 100 m,** so a tower that nobody has counted the floors of ends below about 80 m.
- **Published heights win.** `PUBLISHED` in `builder/cities/ph-cebu.mjs` holds them, and each has a file in `buildings/` with its page. The Skyscraper Center comes before Wikipedia's list, which is up to 27 m higher for the same tower.
- **SM Seaside Tower is 147 m, not 170 m.** Its owner says so, and its shadow agrees.
- **A shadow checks a new tower.** In Sentinel-2 pictures, Masters Tower's shadow of December 2025 fits its 172 m, so it is drawn although lists don't call it open. Solinea's Palatine and Cerule fit too.
- **Mandani Bay Quay's 183 m doesn't fit.** The shadows of its first two towers fit about 110 m, so `SHADOWS` draws them there as an estimate. Tower 3 is listed at 137 m, keeps the satellite's 77 m, and its shadow fits about 80 m. Look for an official height.
- **Nustar's two hotels are on the map as parts without a height.** They were missing from the skyline, and the whole site was one block of 27 m.
- **Under 60 square meters nothing gets more than 10 m from the satellite.** On the hills it read trees as sheds of up to 22 m. Beside the Taoist Temple, w150352336 still reads 18.5 m, and nothing else says how tall it is.
- **One tower is on the map twice, under one name.** Cityscape Grand Tower's outline without a height hid the one with a height.

Where the map and the satellite disagreed:

- w290801491 has [12 floors on a stored copy of its owner's page](https://web.archive.org/web/20250709214110/https://ayalalandoffices.com.ph/offices/cebu/ebloc-4), not 9.
- w1091608835 said 5 m, which can't be right for flats. It follows the satellite now.
- w1135157777 keeps 18 floors. It was half built in 2023, and its shadow now matches its twin.
- w1451865952 keeps 17 floors, because a tall shadow falls there. For w1451865953 and w1451865954, with 10 floors, nothing could be checked.

Not found on the map: J Tower in Mandaue, probably w1448329492, Lucima, Vertex Central, 128 Nivel Hills, The Suites at Gorordo, and Ultima Prime Residences.

## Landmarks

- **The fronts of the Basilica, the Capitol and the cathedral were compared with one photo each.** Written descriptions had led to a small Basilica front with a tower set back from it, and to a Capitol with a balcony, many narrow windows in the curve and a dome with windows. The cathedral got a front half as wide as the real one. All of that was wrong. Look for a photo before you draw from words.
- **A photo gives heights too.** The Basilica's front is 20.6 m wide on the map, so its cornice is about 11 to 12 m up and the tower's about 17 to 18 m. The Capitol's middle is 19.2 m wide. The photo's angle alone made it about 15% higher than drawn, more than its doors and the satellite allow, so all of it was lowered alike. These are still estimates.
- **Not seen in a photo:** the Basilica's other sides, court and roofs, and the Capitol's low wings, sides and back. The Capitol's wings are drawn at 10.9 m, between their floors and the satellite's 12 to 13 m. The carvings, the Capitol's inscription and the figures' details are left out.
- **The gate of Fort San Pedro was compared with one photo.** It had been a plain arch in a cream wall. The photo shows dark, weathered stone, a pale frame with a pediment, and above it three open arches and two tall pillars. With the wall's 6.1 m as the scale, the pillars end at about 11.5 m. How far the sloping wall stands behind the front, the flagpole's height, the rooms' roofs, the bastions and the court are still estimated.
- **Magellan's Cross, the Taoist Temple and SM Seaside Tower weren't compared with a photo.** They follow OpenStreetMap's outlines and written descriptions. Look at the windows, colors and roofs first.
- `bar` in `site/scripts/art/tools.mjs` draws its faces from inside, so light trim came out nearly black. `cebu-landmarks.mjs` turns them around for its own buildings. Other places that use `bar` may have the same dark lines.
- **Sizes on Wikipedia can come from Google Earth.** The Basilica's did, by their footnote, so they were taken out and the church follows the map's outline. How far back it goes isn't on the map. The cathedral's sizes there were older than the building of today, so they were taken out too.
- No published height was found for the cathedral, the Basilica, the Capitol, Magellan's Cross or the Taoist Temple.
- The Taoist Temple, SM Seaside Tower and Nustar are plain shapes on purpose, because their designs are recent.
- The Taoist Temple has no name on OpenStreetMap, and the Capitol's name is on another outline than its walls. The Temple is the only temple there, about 30 m from Wikipedia's coordinates.
- No page was found that says how the landmarks stand after the earthquake of September 2025.

## Ground

- **The world's ground heights held a hill of 23 m where SM City stands.** `MALL` in `builder/cities/ph-cebu.mjs` takes the ground from around it.
- The mound of about 15 m near 10.269, 123.867 was kept. It may be a landfill, and no source was checked.

## Walking

- **Give the pavilion of Magellan's Cross a gate, not the `open` mark.** That mark lets people walk through its walls and iron grilles. With a gate they go in only through the one open arch, up to the cross.
