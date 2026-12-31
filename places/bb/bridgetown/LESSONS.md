# What we learned about Bridgetown

## Building it again

```sh
npm run new -- "Bridgetown, Barbados" --at "13.0975,-59.6165" --reach 4000 --most 44200 --extract barbados.osm.pbf
node site/scripts/art/bridgetown-landmarks.mjs places/bb/bridgetown
npm run roads -- places/bb/bridgetown --extract barbados.osm.pbf
```

`new` drops `heights` from `place.json`, so put it back. It also brings back an address in `about.json` for w384222182 that starts with a phone number, so take the number out.

## Heights

- **Almost every height is a satellite estimate from June 2023.** The map has floors for 167 buildings and those win. The counts in `place.json` call the estimates recorded. No published height was found for any tall building. They are good to a few meters, and nothing here was measured.
- **Sheds and palms read too tall.** A piece of 25 square meters by the beach read 14 m. Nothing from the satellite may be taller than twice its width, or 8 m.
- One tall building in Hastings, at 13.0752, -59.6006, reads 26 m and isn't on OpenStreetMap, so nothing confirms it.
- **Tom Adams Financial Centre** has 8 floors on the map and ten on Wikipedia. The satellite says 33.5 m, which is used. A renovation of its outside was announced in 2025 and isn't shown.
- **Storage tanks came out as round offices with windows.** The 12 mapped ones have a plain file in `buildings/`.
- Hotel Indigo in Hastings opened in June 2026. OpenStreetMap only has its old building site, so it is missing here.

## Ground and water

- **The world's ground heights left the Careenage 2 to 4 m above the sea,** with a hill of 8 m between it and the beach. `ground` in `builder/cities/bb-bridgetown.mjs` puts the inlet at sea level and lets the quays rise from 1.8 m. The quays and the slope of the canal behind are estimates.
- Cloudless days are rare. January 12, 2025 is the best of the six we looked at.

## Landmarks

- **Four landmarks were compared with an openly licensed photo: Parliament, Kensington Oval, George Washington House and the Barbados Museum.** All but the Oval looked quite different before. The house is ochre with green shutters, a hipped shingle roof and a porch, not a cream block. The museum has a brick gatehouse between pink walls with wooden galleries, under red metal roofs. One photo shows one side, so everything behind is estimated.
- **Not compared with a photo:** the cathedral, the synagogue, the Main Guard and the Tom Adams Financial Centre. Their windows, trim, roof shapes and colors are estimates, and whatever no source mentions is left plain.
- **George Washington House faces east.** The photo has no direction, but the porch needs the outline's one straight long side, and the mapped paths run past it as they do in the photo. In the photo the walls look slightly taller than ours. The satellite's 7.8 m stays, because nothing better was found. The satellite's greenness put trees on its front lawn, which the photo shows open, so the script takes those out. Run the script again after `new`.
- **The museum's gatehouse** isn't on the map. The satellite's tallest cells put it about 22 m from the south end of the west wing. How far the galleries reach is estimated.
- **Parliament's photo shows the south end of the West Wing.** Its round end is on the map, which settles the direction. It has louvered box windows under red hoods there, an arcade of tall pointed arches over sloping buttresses toward the courtyard, and a parapet that hides the roof. The stone is weathered gray, not cream. The number of arches, the west side, the north end and the part north of the tower are estimates, and so is all of the East Wing except its stone, which is taken from the West Wing.
- **The clock tower stands in the courtyard, on the south side of the part that sticks out to the east,** not on the roof at the south end. The dials are 7 feet wide, so in the photo they work as a ruler: about 22 m to the battlements and 28 m with the flagpole. The walls look about 10.8 m tall. The satellite gives 12.4 m for the roof, which stays.
- **The Main Guard's clock tower** is red brick in a written source. Its height of 13 m and its place are estimates.
- **The cathedral's square tower is missing.** Sources name it but not its place or height. The square part on the north side reads 12 to 13 m, lower than the nave, so it isn't drawn as the tower.
- The satellite sees about 4 m, so it misses every slim tower.
- **Kensington Oval** is `leisure=stadium` without `building`, so no plain bowl is drawn. Its five stands are buildings of their own, in one model on w1271524154, which replaces the other four. `also` in `place.json` may only name w1271524154, because the others are gone. The Oval's id has a `shape` there and a name in `facts.json`.
- **The Oval's photo shows the three southern stands from the north.** The order, gaps and white roofs match ours. Its seats look gray from afar and no daylight shows behind them, so the backs are now closed. The two northern stands, the outsides and the slope of the seats are estimates. The design is recent, so tiers, roof edges and seat patterns are left out.
- George Washington House and Parliament's museum may be closed for a while. Look before you say they are open.

## Walking

- **Don't mark the Oval's stands `open`.** That mark lets people walk through every wall. Without it the stands stop them, and the pitch between them stays open.
- **The walk starts on the bank of the Careenage,** in front of the trees. Twenty meters back, under them, nobody sees Parliament.
