# Venice

To rebuild, download the [north-east extract](https://download.geofabrik.de/europe/italy/nord-est.html) of the map and run

    npm run new -- "Venice, Veneto, Italy" --name Venice --at "45.4385, 12.3375" --reach 3000 --extract nord-est.osm.pbf
    node site/scripts/art/venice.mjs FOLDER
    npm run roads -- places/it/venice --extract nord-est.osm.pbf

`npm run new` takes the models off the map, and the second line puts them back. The roads come last, because the Rialto Bridge brings its own path. After an update of the map's bridges, first run `node site/scripts/art/venice-bridges.mjs nord-est.osm.pbf`.

## Water and bridges

- **The ground is flat on purpose.** Satellite heights are 30 m wide, and most canals are 5 m wide, so they would lie under slopes. The squares really are only about 1 m above the water. Water and streets share one level here.
- **The lagoon is one outline with a hole for each island.** The viewer fills such a hole with green, on top of all water. That hid every canal and turned the squares into lawns. So `lagoon: true` in the city's file cuts the islands out of the water instead.
- **People walk over the bridges, so each one has its own line.** The map says which pieces are stairs, and the region's survey says how high the deck is. A bridge without a surveyed deck gets the usual 1.6 m.
- **21 short stairs are steeper than real ones.** They are 0.5 to 2 m long, mostly where two of the map's paths meet on one bridge with different heights. For each meter forward they climb 1.7 m at w447875025, 1.3 at w446658085, w446658071 and w464533707, 1.2 at w1136302526 and 1.1 at w446527898. The others climb 0.67 to 0.86: w451572194, w436921457, w451596884, w447875017, w448546848, w321550246, w240496242, w446912143, w447875022, w240909088, w448546847, w448359340, w240496269, w446658052 and w446912151.
- **23 of the 713 paths end at a wall.** Four are gangways to boat stops by the station. The others mostly lead to a passage under a house, and the map draws no openings in houses. People can walk over all the others both ways, also over the Grand Canal.
- **A path beside the cars is as high as their bridge.** About 15 of them are on the flyovers to the port and Tronchetto, up to 9.7 m high. They first got the usual 1.6 m, and pulled the road down with them where they crossed it.
- **The survey's long road bridge starts outside the map.** Its height was missed at first, and the bridge to the mainland stood 34 m high, as if for ships. It is 2 m above the street.
- **Cars stay around Piazzale Roma, Tronchetto, the port beside them and the Lido.** The other islands have no street for them.
- **Three bridges over the Grand Canal stay plain.** The Scalzi and Accademia bridges are by Eugenio Miozzi, who died in 1979, and the Constitution Bridge is by Santiago Calatrava. Italy protects a work for 70 years after that, and has no exception for public places. So they are only paths at the surveyed height. This is our careful reading, not legal advice.

## Heights

- **The survey was flown in 2010.** We compared it with an older survey of 1994 and with published heights.
- **Santo Stefano's tower keeps the survey's 57 m.** Pages say 61 or 66 m, but both surveys agree with each other to about 1 m. Somebody drew its sections on the map only 52 m high, so the tower has a file of its own in `buildings`.
- **The Frari's tower is drawn 61 m high.** That is where the map's own sections end, and the survey says 61.8 m. Pages say 70 m. An engineering paper gives its top terrace at 56.6 m, which is a level that the survey has too, so 70 m doesn't fit.
- **San Giorgio Maggiore is 65.1 m high, not 71.** The map's 71 m has no source. The survey says 65.1 m, and a book by Cesare Augusto Levi says [63 m](https://www.visit-venice-italy.com/bell-tower-venice-italy/bell-tower-san-giorgio-maggiore-island-venice.html). In the [photo from the air](https://commons.wikimedia.org/wiki/File:Markusplatz_Aug_2020_13.jpg), the levels of the tower fit the survey. The dome and its lantern came from the survey too, and are about 5 m lower than on the map.
- **Six more churches follow the survey where the map's sections were 3 to 11 m off:** San Francesco della Vigna, Santi Giovanni e Paolo, Sant'Elena, San Pietro di Castello, Sant'Antonin and San Simeon Piccolo. The numbers are in `SECTIONS` in the city's file. San Simeon Piccolo's lantern was missing on the map, and so were small towers of a few other churches. These come straight from the survey.
- **The angel explains the last 5 m of St Mark's Campanile.** The survey stops at 93.5 m, and the [basilica's page](https://www.basilicasanmarco.it/en/campanile) says 98.6 m. In the photo from the tower of San Giorgio, the stone spire ends where the survey does. The bronze base and the angel above it are about 5 m high. No page gives the angel's own height.
- **Heights that people typed on the map win over the survey, also where they differ.** These are far apart, as map and survey in meters: w138800825 (20, 7.7), w138800503 (16, 4.9), w138802857 (16, 4.9), w138800896 (16, 5.2), r2086521 (20, 11.4), w138843156 (5, 13.2), w138802539 (16, 8.2), w333247284 (11.9, 19.4), w138842098 (12.2, 19.5), w138841923 (15.4, 8.2), w138842118 (12.3, 19.1), w138841140 (7.5, 14.1), w447052562 (16, 9.5), w447536395 (11, 17.5), r2375821 (13.1, 6.7) and w818555831 (8, 14.1). The map has no source for them. Somebody who can go there should look.
- **The survey's outlines lie up to a meter outside the map's.** The builder leaves out a section with too many corners outside its house, so 981 houses were plain blocks at first. Such corners now move onto the nearest wall.
- **Check every bell tower against the survey.** The map draws many as a section of a church. Four were lost: one stood a few centimeters over its church's wall, one had no height, and two stood outside every building. The Frari's top floated without its shaft. Two towers of 11 m² are still left out, because the builder draws nothing under 12 m²: w156729266 on Murano and w416601133.
- **The map draws some houses twice, as a line and as a group.** Then both got the same roofs, or a plain block hid them. Now the copy with a name stays, and an unnamed outline around several houses gives way to them. The survey's own file also has 29 volumes twice.
- **Boat stops, piers and huts had the height of the palaces beside them.** Without a height, a stop near the Doge's Palace stood 14 m high. Stops and piers now get 3.5 m and huts 3.3 m, as estimates. These are the middle values of those that the survey has: only 3 stops, but 299 huts.
- **About 790 buildings aren't in the survey.** Most are boat stops, roofs, huts and pavilions. They have the map's own height or an estimate, and anything built after 2010 is among them. The map gives no year for any of these.

## Landmarks

- **The Campanile may be drawn.** It fell in 1902 and was rebuilt in its old form until 1912. The architects of that work, Luca Beltrami and Gaetano Moretti, died in [1933](https://it.wikipedia.org/wiki/Luca_Beltrami) and [1938](https://it.wikipedia.org/wiki/Gaetano_Moretti). The reliefs below its spire are left out.
- **A bridge's model is counted from its road, not from the street.** The Rialto was first drawn from the street up, so it floated 6.6 m above its own path. From most sides it looked right. Look under every bridge. Its three paths say `model: true`, so people walk on them and see only the model's steps.
- **The Rialto's arch looks lower than published.** Its 7.5 m count from the water, which this map draws level with the street.
- **The Basilica's domes are measured, the rest of it is estimated.** The survey gives the middle, the width and the top of all five domes. Portals, gables and small towers follow photos. The mosaics are plain gold, and the statues are plain stand-ins.
- **The Basilica isn't one of the five stops.** It stands right between the Campanile and the Doge's Palace, so arriving there would check off all three.
- **The pavilions of the Biennale are only plain shapes.** Many of their architects died less than 70 years ago.

## Look

- **Start the walk well clear of walls.** The first spot was 2.8 m inside the library, and the view was only a dark wall. The camera also needs about 5 m behind the person.
- **Salt marshes, thickets and fields are green, without trees.** They have the map's own outlines. Mud that the tide covers stays bare, and so do places that the map calls a wetland without a kind, because most of those are shallow water. The cemetery island of San Michele is bare too, like every cemetery that the builder takes for stone.
- **There is no ground photo.** The region's own air photos may only be looked at in its viewer, so nothing here was taken or traced from them. Satellite photos with an open license are too coarse for alleys of 2 m.
- **Row houses have several faded plaster and clay tile colors.** They are typical of the city, not recorded for each house.
- **Tall old houses looked like offices.** The viewer gives some houses over 18 m long bands of glass. The survey's houses now say `separate`, so each has ordinary windows.
- **Five homes stay unnamed.** The map names them after people, or may, so `private` keeps those names away.

## Photos

Shapes and colors were compared with these photos. None is part of the map.

- Campanile and roofs: [from the Campanile to San Giorgio](https://commons.wikimedia.org/wiki/File:Venezia,_san_giorgio_maggiore,_vista_dal_campanile_10_san_marco.jpg) (CC BY 3.0), [from San Giorgio](https://commons.wikimedia.org/wiki/File:Venezia_-_2021-11-10_16-45-23_-_From_San_Giorgio_Maggiore_-_4863.jpg) (CC BY 4.0), [from the air](https://commons.wikimedia.org/wiki/File:Markusplatz_Aug_2020_13.jpg) (CC BY-SA 4.0)
- Basilica: [the front](https://commons.wikimedia.org/wiki/File:2018-09-25_Venedig_-_Markusdom_01.jpg) (CC BY-SA 4.0), [the south side beside the palace](https://commons.wikimedia.org/wiki/File:Venedig_Markusdom_1.JPG) (CC0)
- Roofs beside the square: [from the Campanile](https://commons.wikimedia.org/wiki/File:Blick_vom_Campanile_Markusdom_Venedig_01.jpg) (CC BY-SA 4.0)
- Salute: [from the sky](https://commons.wikimedia.org/wiki/File:Santa_Maria_della_Salute_seen_from_the_sky.jpg) (CC0), [from the canal](https://commons.wikimedia.org/wiki/File:Santa_Maria_della_Salute_in_Venice_001.jpg) (CC BY-SA 3.0), [from the side](https://commons.wikimedia.org/wiki/File:Exterior_of_Santa_Maria_della_Salute_(Venice)_14.jpg) (CC0)
- Rialto Bridge: [from above](https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Aug_2020_1.jpg) (CC BY-SA 4.0), [from the bank](https://commons.wikimedia.org/wiki/File:2010-08-09_Venice_Rialto.jpg) (CC BY-SA 3.0), [the view from it](https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto,_Grand_Canal_-_panoramio.jpg) (CC BY 3.0)
