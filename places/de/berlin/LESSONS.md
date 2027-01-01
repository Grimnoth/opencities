# What we learned building Berlin

## Data

- **The city shares everything a map needs, without conditions.** `builder/berlin.mjs` reads 3D buildings, bare ground, a laser scan of November and December 2025, a summer photo in which nothing leans, and the list of the city's own trees. Each is under the Datenlizenz Deutschland Zero 2.0. See [SOURCES.md](SOURCES.md).
- **Check every height against the newest scan.** Some roofs in the 3D models were off by several floors: homes of 21 floors on the Fischerinsel stood 72 m tall, and the scan has them at 58 to 63 m. `trued` moves a roof plane when most of it is more than 3 m from where the scan saw it, and leaves out a building that is gone. The map has mistakes too: a hotel of 18 floors was 95.7 m tall there, and 63 m in the scan. `tooTall` takes out such heights, but not those of churches and towers, whose spires are too thin for a scan.
- **Compare a sloped plane along its slope.** The first version compared the middle of each plane. A spire narrows to its top, so most of it is low, and the towers of Saint Nicholas lost 30 m.
- **A deck stands over the streets, not over the riverbed.** The ground under a bridge is lower than the quays, and the map draws both on one level. Measured from the riverbed, the Oberbaum Bridge stood 3 m too high. `deckOver` takes the streets around it.
- **Low ground is drawn as one level.** The valley of the Spree rises and falls by 3 or 4 meters over kilometers. Drawn as it is, streets and quays looked rough. Prenzlauer Berg, the Kreuzberg and the hills in the parks rise from there, as they do in the scan.
- **A guess from the number of floors is too low here.** Old houses, shops and offices have high floors. About 190 buildings with mapped sections stood 7 m or more too low, the Old National Gallery among them. `tallSections` measures such sections in the scan. Another 100 or so still have a tower or a raised part that isn't drawn.
- **A new scan can fill in what the survey lacks.** `scanned` gives a building without a height the one that the laser saw, about 1,000 of them on the map. Without it, the low entrance of the memorial's museum stood as tall as a house of six floors.
- **A listed tree beside a tower is not 35 m tall.** The scan saw the wall. `joined` keeps the height in the city's list when the scan is far above it.
- **A platform can hide its own trains.** The survey has the platforms of Zoo station as a roof, 9 m up. The station has its own file, with the floor under the tracks and the two halls over them.
- **The arches of the city railway are buildings on the map.** Someone rounded their height up to 8 m, so the tracks ran inside them. `arches` ends them just below the rails.
- **Leave out the smallest steps of an outline.** The 3D models draw every pilaster and doorway. `plainer` drops corners that stand out less than 0.6 m, which brought the shapes under the limit of 250 MB without losing a building.
- **A courtyard needs a slit.** A flat roof around a yard has a hole in the 3D models, and `munichRoofs` leaves out planes with holes. Here they become one line with a slit to the yard.
- **Building again takes the models off.** After `npm run new`, run `node site/scripts/art/berlin.mjs FOLDER` once more. It also takes phone numbers and email addresses out of the opening hours in `street.json`.
- **Two entries carry a family's name on the map,** a home and a tomb. They are listed under `private` in `place.json`.

## Landmarks

- **The 3D models know little about monuments.** They have the cathedral as one flat block, and no bridges. So the drawn landmarks take their heights from the laser scan, and their columns and outlines from OpenStreetMap.
- **Look for missing domes.** The twin towers on the Gendarmenmarkt are half drawn on the map, as flat drums 40 m tall. Each now has its own file in `buildings/`, with the drum and dome measured in the scan.
- **New buildings get simple shapes.** Germany's exception for works in public places names painting, drawing, photography and film, not 3D models, and a design is protected for 70 years after its maker's death ([Wikimedia Commons' summary](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Germany)). So the TV Tower is simple sections in `buildings/`, the dome of the Reichstag is a plain glass dome, and the new church beside the old tower of the Memorial Church keeps its mapped shape. This is our careful reading, not legal advice.
- **A protected artwork stays out, also as simple blocks.** The Memorial to the Murdered Jews of Europe is a work by Peter Eisenman from 2005. Plain blocks in the places of its stones would be the work itself, so the field is empty here and only its name is in the data.
- **A rebuilt part can be newer than its building.** Berlin Cathedral is from 1905, but its domes got their form of today in the rebuilding that began in 1975. They are plain round shapes, with the width and height of the scan.

## What is estimated or left out

- Berlin Cathedral's 98 m is from OpenStreetMap. The laser scan has no point above 93.4 m, because the cross is thin.
- The Victory Column's model is 66.8 m tall, and the published height is 67 m. The Brandenburg Gate's is 27.1 m, as in the scan, and the published height is "about 26 m".
- The Reichstag's inscription and flags are left out.
- The TV Tower's shaft, floors and colors are estimated from one photo.
- The middle of the Oberbaum Bridge is only a plain steel arch, because its designer may still have rights to it. The eagle and the bear on its towers are small dark shapes.
- The twin towers on the Gendarmenmarkt have no columns, gables or statues.
- Windows, reliefs, statues and colors of all models are estimated from photos.
- 212 buildings have an estimated height, and 172 have one from their number of floors.

## Photos we compared with

All are from Wikimedia Commons. Nothing was traced or copied from them.

- **The Brandenburg Gate:** [Brandenburger Tor morgens](https://commons.wikimedia.org/wiki/File:Brandenburger_Tor_morgens.jpg) (CC BY-SA 3.0), [Berlin, Brandenburger Tor -- 2016 -- 5584](https://commons.wikimedia.org/wiki/File:Berlin,_Brandenburger_Tor_--_2016_--_5584.jpg) (CC BY-SA 4.0).
- **Berlin Cathedral:** [Berliner Dom Museum Island](https://commons.wikimedia.org/wiki/File:Berliner_Dom_Museum_Island.jpg) (CC BY 3.0).
- **The Reichstag:** [Berlin, Reichstagsgebäude -- 2019 -- 6310](https://commons.wikimedia.org/wiki/File:Berlin,_Reichstagsgeb%C3%A4ude_--_2019_--_6310.jpg) (CC BY-SA 4.0), [Reichstag Ostseite-2](https://commons.wikimedia.org/wiki/File:Reichstag_Ostseite-2.jpg) (CC BY-SA 2.0 de).
- **The Victory Column:** [Berlin (DE), Siegessäule -- 2021 -- 8666](https://commons.wikimedia.org/wiki/File:Berlin_(DE),_Siegess%C3%A4ule_--_2021_--_8666.jpg) (CC BY-SA 4.0), [Berlin-Siegessaeule-24-Engel-2022-gje](https://commons.wikimedia.org/wiki/File:Berlin-Siegessaeule-24-Engel-2022-gje.jpg) (CC BY 4.0).
- **The Memorial Church:** [Exterior of Kaiser-Wilhelm-Gedächtniskirche, Berlin 01](https://commons.wikimedia.org/wiki/File:Exterior_of_Kaiser-Wilhelm-Ged%C3%A4chtniskirche,_Berlin_01.jpg) (CC BY-SA 4.0), [Kaiser-Wilhelm-Gedächtniskirche 2023-05-06 04](https://commons.wikimedia.org/wiki/File:Kaiser-Wilhelm-Ged%C3%A4chtniskirche_2023-05-06_04.jpg) (CC BY 4.0), [Kaiser-Wilhelm-Gedächtniskirche Sommer 2024](https://commons.wikimedia.org/wiki/File:Kaiser-Wilhelm-Ged%C3%A4chtniskirche_Sommer_2024.jpg) (CC BY-SA 4.0).
- **The TV Tower:** [Rotes Rathaus und Berliner Fernsehturm](https://commons.wikimedia.org/wiki/File:Rotes_Rathaus_und_Berliner_Fernsehturm.jpg) (CC BY-SA 4.0).
- **The Oberbaum Bridge:** [Berlin, Oberbaumbrücke -- 2011 -- 2282](https://commons.wikimedia.org/wiki/File:Berlin,_Oberbaumbr%C3%BCcke_--_2011_--_2282.jpg) (CC BY-SA 4.0), [Oberbaumbrücke von Westen](https://commons.wikimedia.org/wiki/File:Oberbaumbr%C3%BCcke_von_Westen,_Berlin,_170331,_ako.jpg) (CC BY-SA 4.0), [Oberbaumbrücke (Berlin) (1)](https://commons.wikimedia.org/wiki/File:Oberbaumbr%C3%BCcke_%28Berlin%29_%281%29.jpg) (CC BY-SA 4.0).
