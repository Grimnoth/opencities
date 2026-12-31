# What we learned about Jaipur

## Building it again

The center lies between the old city and Amber. A little further north, Birla Mandir and Moti Doongri Fort fall off the southern edge.

```sh
npm run new -- "Jaipur, India" --at "26.944,75.835" --reach 6000 --most 44200 --extract jaipur.osm.pbf
node --experimental-strip-types site/scripts/art/jaipur-hawa-mahal.mjs places/in/jaipur
```

Then run `jaipur-amber-fort` and `jaipur-palaces` the same way, about 3 minutes in all. Amber and Nahargarh stand on the map's own ground, so run them again whenever it changes. `new` drops `heights` from `place.json`, so put it back.

## Heights

- **Almost every height is a satellite estimate from 2023, not a measurement.** OpenStreetMap has a height or floors for about 40 of 10,000 buildings. The counts in `place.json` call the estimates recorded.
- **Few heights could test it.** The state assembly, Vidhan Bhavan, is published as 44 m. Its highest single reading is 45 m, at the dome, but the method used here, the upper quarter of the readings over the whole outline, gives 29 m. Two buildings of 7 to 9 floors read 30 to 31 m, but others of 9 floors read 12 and 24 m, one of 11 floors reads 27 m, one of 14 floors 38 m and one of 6 floors 10 m. So the estimates often run low. No published height or floor count was found for the other tall buildings.
- **One tower raised whole blocks.** Many large outlines hold a tower beside a low hall or a yard, and the tower's height went to all of it. `towerIn` in `builder/cities/in-jaipur.mjs` found 46 of them and draws the tower by itself. Such a tower has no map id, so a click opens nothing there.
- **Small pieces beside a tower read the tower's height,** so nothing is taller than three times its width, or 12 m.
- **Water tanks on legs came out as blocks of flats.** `TANKS` leaves out six that OpenStreetMap maps as water towers, and one that it doesn't: 38 m tall and 15 m wide among village houses of 5 m. More are probably left, such as the 29 m block at 26.90247, 75.85631 and the 31 m one at 26.95339, 75.89316.
- **Thin towers read far too low.** Isarlat came out 18 m tall and is published as 140 feet, 42.7 m, so it has its own file in `buildings/`.
- Two workshops are 20 m tall on the map with 3 and 2 floors. `trueFloors` counts their floors instead.

## Ground

- **Taking a palace off the ground can cut a hole in the hill.** GEDTM30 has a dent of 25 m in the ridge under the middle of Amber Fort. The court of public audience came out 12 m below Jaleb Chowk, though people climb to it by the main stair, and the queens' court 27 m above the garden. The world's terrain tiles keep the ridge, and put the four courts at 473, 480, 484 and 488 m, so the fort stands on those. They include some of the palace's own height, so the levels are estimates.
- **The peaks on the map are no test for the hills.** Two peaks mapped as 450 and 550 m read 536 and 577 m here. The terrain tiles give 545 and 568 m, and Copernicus' ground heights 549 and 578 m. All the peaks nearby are mapped as whole steps of 50 m, some with the note "estimated from DEM", so the ground stays as it is.
- **Don't lower the streets here.** Taking false hills out of the streets, as in flat cities, would cut 10 to 15 m from the foot of the ridges. The old city moves by about 1 m either way.
- **On the ridges the satellites took rocks and walls for houses.** About 60 pieces on steep ground with no height and no neighbor are left out.
- Jantar Mantar's sundials also came out as houses, so nothing from the satellites is drawn inside its wall.
- The satellite picture is from October, after the monsoon, so it finds green on hills that are dry for most of the year. `style.json` paints it as dry scrub, and the parks with it.

## Monuments

- **Four monuments were compared with openly licensed photos** on December 29, 2026: the Hawa Mahal, the lake side of Amber Fort, the court side of the Chandra Mahal and one side of Jal Mahal. The photos are in `SOURCES.md`. Every one had been wrong: the Hawa Mahal was a pyramid of 13, 13, 11, 9 and 5 bays, but it is a wide wall four storeys high with a curved crown, and Jal Mahal was one storey too low.
- **Still without a photo:** Albert Hall Museum, the Samrat Yantra, Nahargarh Fort, Isarlat, Vidhan Bhavan, the other sides of the four above and the courts inside Amber Fort.
- **The Hawa Mahal's 15 m leave out its ground storey.** Another page gives them "from its elevated base". The photo agrees: with a front about 26.5 m wide, as Google's heights show it, 15 to 16 m lie above the ground storey and 20 m above the street. One magazine, [Sahapedia](https://www.sahapedia.org/hawa-mahal-more-just-breezy-affair), says 87 feet, 26.5 m, which the photo doesn't support.
- **Curved roofs came out dark brown** because their upper and lower faces lay in the same place and the shading canceled out. `barrel` in `jaipur-kit.mjs` now keeps them 12 cm apart.
- **Amber's lake side still differs from the photo.** The ramps, lower gates and garden walls on the hillside aren't drawn, so the outer walls run down to the ground as one tall face, up to about 20 m, and the three towers look taller and closer together. The hill is steeper and rockier in the photo.
- **The Hawa Mahal has no outline of its own.** The map draws it with the houses beside it as one block, "Saraogi Mansion" (r1460207). The model covers the street front with the walls beside it, and the block's page now carries the name Hawa Mahal.
- The City Palace is only an outline of its grounds, so its stop on the tour is the Chandra Mahal, its tallest part.
- Among the monuments with models, published heights were found only for the Hawa Mahal, 15 m, and the great sundial, 27 m.
