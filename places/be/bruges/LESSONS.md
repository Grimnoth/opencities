# What we learned building Bruges

## Data

- **One height model gives everything.** `builder/bruges.mjs` reads Flanders' surface and terrain models on a point every meter, one square of 1 km at a time, and `cities/be-bruges.mjs` says what is special here. Of the 41,350 buildings drawn, 40,535 have a recorded height, 56 come from their floors and 759 are estimated. No account is needed for the service.
- **The laser points themselves have a stricter license.** Only the two finished models are free to use, so nothing here comes from the raw scan.
- **The scan is from 2013 to 2015.** `NEWER` in the city's file lists five buildings where it shows an older one or a building site: the BRUSK museum, the convention center on the Beursplein, and three apartment houses. They have an estimated height. To find more, look for apartments under 5.5 m.
- **The old town is one even level.** It lies between 5 and 9 m above the sea, and a ground height every 32 m made its quays wavy. All ground under 9 m is drawn at 7 m, and what is higher rises slowly from there: the railway's bank, the mounds of the windmills and the sand ridge in the southwest. `finer` draws the mills and the station with heights 4 m apart.
- **Cut the houses into parts.** Most old houses are a front house with wings behind it, and one roof over all of it was wrong for 16,778 of them. `cutRoofs` uses `roofParts` from `gables.mjs` for that.
- **Even out the photo before you read roof colors.** The sunny slate of the Church of Our Lady is (111, 108, 115) in red, green and blue, and that of the market halls (101, 99, 114). That blue made four of five clay roofs gray around the Markt. `CAST` takes 4% off green and 12% off blue, and now more than half of the sloped roofs there are clay, as in the photo.
- **The heritage inventory knows the gables.** It describes the old houses one by one, often down to the number of steps: "trapgevel (8 treden + topstuk)". `site/scripts/art/bruges-facades.mjs` reads 2,947 descriptions and keeps only plain facts: the direction of the ridge, whether a stepped gable stands on the street, and the paint. `houses.json` names the 728 houses that have one. 664 of them get it up close. Of the other 64, about half have a roof that the scan measured as mostly flat or an outline with many corners, ten are museums, schools and the like, and the rest have no free wall toward their street.
  - A description can also mention the neighbors, the back or a dormer. The first try marked 1,471 houses, and the second still had about 90 whose gable is at the side, on a neighbor or long gone, as in "verbouwing van trapgevel". The script now reads the whole sentence, and goes on to the next mention when one doesn't count. Read a sample of the sentences yourself: five houses needed a list by hand.
  - Some descriptions cover a row or a few houses and don't say which has the gable. Then the houses closest to the street get it, up to three. That goes for 166 of the 728.
  - The street with the lowest cost isn't always the one with the gable. The viewer put the door of 72 corner houses on another side than the gable. `houses.json` now says for 643 houses which way the front looks (`facing`), and leaves it out where the scan's ridge says otherwise.
- **A drawbridge can lie level with its street.** The rules for roads lifted the one at the Gentpoort by 6 m, with ramps through the streets around it. The scan has its road at 7.9 m, like the street, so `gentpoort` in the city's file says so. Asking the scan about every bridge was worse: trees and banks gave the high bridges steps.
- **A slim turret looks like a dome to the fit.** On square meters it is mostly wall. The one on the Historium, right on the Markt, got a round top like a bullet, so `pointed` gives turrets under 7 m wide a spire.
- **Supports of bridges can be buildings on the map.** They came out as brick houses in the water, so `tidy` leaves them out, with the shelters of the bus station.
- **Some buildings are on the map twice.** A shopping center has an outline of its own and one for each shop, and a school has one more for the boarders on its third floor. Both were drawn on top of each other. `once` in the city's file leaves out one that others cover for at least 85%, and keeps the one with a name. A bigger outline without a name takes over the name of the one inside it.
- **There is no open list of trees.** The city publishes one data set, and it isn't trees. The 43,687 trees are treetops in the scan that are bright in the infrared photo, so their species are typical.
- **After `npm run new`,** run `node site/scripts/art/bruges-facades.mjs EXTRACT FOLDER`, which compares the gables with the new roofs, and `node site/scripts/art/bruges.mjs FOLDER`, which puts the models back. Run the first one before the build too when the inventory has changed, because the roofs use it.

## Landmarks

- **Turn the scan to the building's own walls.** Each plan is read from a grid along the building's axes. That shows the galleries of the Belfry at 29 and 50 m, and the four steps of the church tower.
- **Heights with a page to check,** all read on December 30, 2026:
  - Belfry: 83 m, by [Musea Brugge](https://www.museabrugge.be/en/visit/locations/belfort) and [Visit Bruges](https://www.visitbruges.be/en/belfort-belfry). The scan has 80.9 m, without the thin tips.
  - Church of Our Lady: 115 m, by [Visit Bruges](https://www.visitbruges.be/en/onze-lieve-vrouwekerk-church-of-our-lady). The scan has 114.2 m, and the cross brings the model to 115.5 m.
  - St. Salvator's Cathedral: [Wikipedia](https://en.wikipedia.org/wiki/St._Salvator%27s_Cathedral) says 99 m, which can't be right. The scan has 78.8 m, and OpenStreetMap 79 m.
  - The Kruispoort and the windmill have no published height that we found, so theirs are from the scan alone.
- **The halls run across the foot of the Belfry.** The tower's front and the hall's front are one wall, so drawing both made them flicker. The tower's front starts at the parapet.
- **The square needs all of its palaces.** Without a model, the Provincial Court beside the Belfry came out as an orange block with rows of roof windows. The scan shows its ridges at 27, 30 and 36 m and its four turrets. The tips of the turrets, all windows, the sides and the back are estimated.
- **Sails move.** The model has them standing like an X, facing west over the town as on the day of the scan.
- **Photos we compared with,** all from Wikimedia Commons:
  - Belfry by Jean-Pol Grandmont ([front](https://commons.wikimedia.org/wiki/File:0_Beffroi_et_halle_aux_draps_-_Bruges_(Belgique)_1.jpg), [tower](https://commons.wikimedia.org/wiki/File:0_Beffroi_de_Bruges_(Belgique)_1.jpg)) and Giles Laurent ([from the air](https://commons.wikimedia.org/wiki/File:1012_Grand-Place_of_Bruges_and_Belfry_of_Bruges_Photo_by_Giles_Laurent.jpg)), all CC BY-SA 4.0
  - Provincial Court by [Calips](https://commons.wikimedia.org/wiki/File:Belgie_Brugge_Markt_Provinciaal_Hof_01.jpg), [Zairon](https://commons.wikimedia.org/wiki/File:Br%C3%BCgge_Markt_Provinciaal_Hof_1.jpg) and [Spotter2](https://commons.wikimedia.org/wiki/File:Provinciaal_Hof_-_na_de_restauratie_van_2021_-_Brugge.jpg), all CC BY-SA 4.0, and [LimoWreck](https://commons.wikimedia.org/wiki/File:Brugge_-_Provinciaal_Hof_1.jpg) (CC BY 2.5)
  - Church of Our Lady by [Robot8A](https://commons.wikimedia.org/wiki/File:Bruges,_aug_2021,_img_7.jpg) (CC BY-SA 4.0) and [Fred Romero](https://commons.wikimedia.org/wiki/File:Brugge_-_Onze_Lieve_Vrouw_Brugge_(48196316501).jpg) (CC BY 2.0)
  - St. Salvator's Cathedral by [stephanemat](https://commons.wikimedia.org/wiki/File:Bruges2014-015.jpg) (CC BY-SA 3.0) and [Robot8A](https://commons.wikimedia.org/wiki/File:Bruges,_aug_2021,_img_5.jpg) (CC BY-SA 4.0)
  - Kruispoort by [Chris06](https://commons.wikimedia.org/wiki/File:2025_Kruispoort_(Brugge)_(1).jpg) and [Calips](https://commons.wikimedia.org/wiki/File:Belgie_Brugge_Kruispoort_01.jpg), both CC BY-SA 4.0
  - Sint-Janshuismolen by [STEFGLIB](https://commons.wikimedia.org/wiki/File:Sint-Janshuismolen_Brugge_-_2024.jpg) (CC0) and [Phyrexian](https://commons.wikimedia.org/wiki/File:Brugge_-_Sint-Janshuismolen_0454.JPG) (CC BY-SA 4.0)
  - Stepped gables by [Ricardalovesmonuments](https://commons.wikimedia.org/wiki/File:Beenhouwersstraat_101.jpg) (CC BY-SA 4.0)

## What is estimated or left out

- Windows, ornaments and colors of the six models are estimated from those photos. The round shield on the Belfry is a plain disk, and its clocks don't tell the time.
- A stepped gable is as wide and as tall as the house on the map, and has the color that the inventory names. Which wall it stands on is worked out from the ridge and the streets, and in a row it can be a neighbor's. Its windows, door and number of steps are typical.
- The Concertgebouw, the BRUSK museum and the station are plain, because they are recent works.
- The canals are drawn at the usual depth under the quays. The low meadows outside the ring lie up to 4 m lower than drawn.
- Low bridges have a gentle hump that is estimated.
- Nobody has drawn the postboxes of this country yet, so there are none.
