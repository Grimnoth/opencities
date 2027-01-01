# What we learned building Savannah

## Making the map

- **The map crosses the river into South Carolina.** Geofabrik's Georgia file stops at the state line, so the same box was cut out of the Georgia and South Carolina files and merged before `npm run new`.
- **Say that the ground is hilly.** The whole map has about 22 m of relief, which counts as flat, and `npm run measure` refuses flat places. `builder/cities/us-savannah.mjs` keeps the ground heights and reads one every 20 m, so the bluff over River Street stays steep.
- **One scan covers all of it.** `GA_Statewide_B5_2018` marks roofs and plants, but it puts spires, domes and lanterns among the plants. Read those from the raw points.
- **The aerial photo server answered 504 for half an hour.** The place was built without a photo, and nothing failed. Look for "No aerial photo" in what `npm run new` prints, and build again.
- **7,440 buildings kept an estimated height,** many of them small, or under trees that hide the roof from above. So did everything built after 2018, such as Enmarket Arena and the AC Hotel.
- **A name can hold a phone number.** One shop had its number in its name on the map. Take it out of `facts.json` again after every `npm run new`.
- **A typing mistake can look like a new tower.** A low building at 21 East Broad Street has 23 floors on the map. `measure` listed it as probably built since the scan. The scan has its roof at 9 m, so `buildings/w400317021.json` draws it that way.

## The oaks

- **Which trees are live oaks is an estimate.** No open list names their species, and OpenStreetMap has it for two. `site/scripts/art/savannah-trees.mjs` gives the live oak's shape to 1,348 trees by where they stand and how wide the 2018 laser scan measures their crowns.
- **Where:** in the historic squares, Forsyth Park and Emmet Park, up to 6 m outside them, and within 14 m of the middle of Oglethorpe Avenue and Liberty Street. The outlines are OpenStreetMap's.
- **Which:** trees 8 to 22 m tall whose crown is at least as wide as the tree is tall. The width is how far the leaves go in 16 directions before they are lower than half the height. Crowns that touch count as one.
- **The scan bears this out.** In most squares, 80 to 100% of the treetops pass, and 15% in the rest of the old town. In Forsyth Park, 61% do, so its narrower trees keep the usual shape. Openly licensed photos of [Monterey Square](https://commons.wikimedia.org/wiki/File:Monterey_Square_panoramic.jpg), [Calhoun Square](https://commons.wikimedia.org/wiki/File:Calhoun_Square,_Savannah,_Georgia.jpg) and [Forsyth Park](https://commons.wikimedia.org/wiki/File:Tree_Lined_Walk.jpg) show wide crowns that meet overhead.
- **`measure` leaves out trees over a road,** because in most cities those are wires, signs and trucks. Here the crowns meet over the street, so the old town came out half bare. The script reads the scan's plants again between the river and the far end of Forsyth Park, and plants 9,181 trees.
- **Move a trunk to the curb, not away.** A treetop over a road moves out to 2 m past the road's drawn edge.
- **Run it once more after every `npm run measure`,** which writes all trees again.
- The moss isn't drawn.

## The railway

- **Most of the 295 km of track belongs to the port.** About 1% of it lies inside buildings: sidings that run into warehouses, and the railroad museum's roundhouse. Check the lines that trains run on instead of all tracks.

## The bridge

- **The scan shows every cable.** Seen from the side, its points give the cables, both beams and the towers of the Talmadge Memorial Bridge. The towers reach 127.4 m above the sea, and the map has 127 m.
- **The towers are also buildings on the map,** as two outlines 127 m high. The model takes their place with `replaces`.
- **The road splits before it comes down.** `road.along` follows the middle between the two carriageways, which bank by up to 1 m in the curve.
- **A bridge with a model needs no `shape` among the landmarks.** The check refuses it.

## Landmarks

- **City Hall is two floors taller at the back.** It stands on the edge of the bluff, so its walls go 8.5 m below Bay Street. The same goes for the Cotton Exchange, which starts on River Street.
- **City Hall's height depends on what is counted.** Wikipedia gives 42.67 m. The scan has the top of the lantern 42 m above Bay Street and the flagpole at 48.8 m.
- **The architect's drawings of City Hall are free to use.** The Historic American Buildings Survey (HABS GA-2165) has the front, the sides and the back with every floor's height. The scan agrees with them to about 1 m, up to the lantern.
- **The cathedral's cross is 65.5 m above the street in the scan,** or 215 feet. Visitor pages say 214.
- **The Independent Presbyterian Church has few points on its steeple,** so its floors are estimated from photos between the points that are there.
- **Old Fort Jackson is a wall around a yard.** The map has its outline as one block. The model is `hollow`, so people can look into the yard.
