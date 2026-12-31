# What we learned building Munich

## Data

- **The state's survey office has nearly every roof.** `builder/munich.mjs` reads its [3D building models](https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=lod2), the same files as in Geisenfeld. 64,647 of the 70,692 buildings read are in them, and 43,518 of the 44,200 buildings drawn have a recorded height.
- **Read a city's files one at a time.** The files around Munich hold about 10 GB, against 0.7 GB for what the map needs of them. So each file is read, cut down and forgotten, and only the small copy stays in `.cache/munich/`. That copy depends on the folder you start from, so start every script in the project's own folder.
- **Download slowly served files side by side.** The office sends each connection about 0.6 MB a second, and ten at once come about ten times as fast. Compare each file's size with the one the server names: a computer that went to sleep had left 180 files cut short, and nothing had complained.
- **A height can be a guess in the survey too.** The files say where each roof height came from. Those with source 3000 are only supposed, so they are left out.
- **The survey sees the base of a monument.** The statue of Bavaria is 8.9 m there, which is its pedestal, and the column of the Angel of Peace is missing. The surface model blurs thin tops: Saint Peter's is 73 m in it and 91 m in truth.
- **Photos of 4,096 pixels were too heavy.** Three of them took 9.8 MB of the 10 MB a place may weigh. At 2,048 they take 4 MB.
- **One mapped turret can hide a whole roof.** A building with sections on the map kept them, and the Residenz has a single one, so the palace was one flat block of 26 m. Now the map's sections stay only when they cover 40% of the building (`drawnWell`). 358 more buildings show their measured roofs.
- **The center needs blocks.** 60,953 buildings are mapped here and 44,200 can be drawn, so 16,753 small unnamed houses are joined into 11,198 blocks.
- **A full list of trees still got made-up ones.** `every: true` should keep only the real trees, but on a map with photo spots of its own (`--near`, `--mid`) the builder added 38,900 typical ones, also on the open lawns of the English Garden. The trees here were built with that corrected in `builder/scene.mjs`. After building again, compare `trees` in `place.json`: it should be 110,000.
- **Shops write phone numbers into their opening hours.** About 25 had one, or an email address. `site/scripts/art/munich.mjs` takes those hours out of `street.json` after each build.
- **A home can carry somebody's name on the map.** Three are listed under `private` in `place.json`, so they show no name.
- **One downloaded map file answers everything.** `npm run trains`, `postboxes`, `one-way` and `tree-shapes` take `--extract` too, so they need no free map service.

## Landmarks

- **Draw from the roof planes, turned to the building's own walls.** `site/scripts/art/munich.json` holds the survey's planes for five buildings, and `site/scripts/art/munich.mjs` adds fronts, windows and towers. The survey's grid points 1.9° east of north here, so take that off the angle.
- **Look at who stands in front.** Saint Peter's was a gray box with a turquoise spire right in the opening view, so it became a model too.
- **A building can be on the map twice.** Saint Peter's is there as a way and as a relation, and the second one stood in front of the model's aisles as gray blocks. The model's `replaces` takes it off.
- **Building again takes the models off.** After `npm run new`, run `node site/scripts/art/munich.mjs FOLDER` once more.
- **New buildings get simple sections.** Germany's exception for works in public places names painting, drawing, photography and film, not 3D models, and a design is protected for 70 years after its maker's death ([Wikimedia Commons' summary](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Germany)). So the Olympic Tower, the Siegestor, which was rebuilt after the war, and the Angel of Peace are simple sections in `buildings/`. The tent roofs of the Olympic Park and BMW's buildings keep the shapes of the map and the survey. This is our careful reading, not legal advice.

## What is estimated or left out

- The Siegestor's bronze lions and figure reach about 28 m, estimated from one photo. The stone gate below is 21 m, which the surface model confirms. Its three arches are square openings.
- The hall and the terrace under the Angel of Peace have estimated heights. The whole is 38 m, as [the city says](https://www.muenchen.de/sehenswuerdigkeiten/friedensengel).
- The Monopteros was a closed drum, as the survey and the map have it. Its columns, their number and all heights below the published 16 m are estimated from two photos.
- The Olympic Tower's widths above 192 m, its single floors and its colors are estimated.
- The needle of Saint Peter's above 74 m is estimated, so that the cross ends at the published 91 m. The flagpole of Nymphenburg Palace and the thin rod on the Chinese Tower are estimated too.
- Windows, friezes, statues and colors of all models are estimated from photos.
- 488 buildings have an estimated height, and 194 have one from their number of floors.
- The Allianz Arena is too far north for this map.

## Photos we compared with

All are from Wikimedia Commons. Nothing was traced or copied from them.

- **The Frauenkirche:** [Diliff](https://commons.wikimedia.org/wiki/File:Frauenkirche_Munich_-_View_from_Peterskirche_Tower.jpg) (CC BY 2.5), [Wolfgang Pehlemann](https://commons.wikimedia.org/wiki/File:Luftbild_M%C3%BCnchen_Dom_zu_Unserer_Lieben_Frau_Frauenkirche_Liebfrauendom_Foto_April_2009_Wolfgang_Pehlemann_Wiesbaden_IMG_1336.jpg) (CC BY-SA 3.0 de), [D. Fuchsberger](https://commons.wikimedia.org/wiki/File:Blick_auf_die_Frauent%C3%BCrme.jpg) (CC BY-SA 4.0), [Urmelbeauftragter](https://commons.wikimedia.org/wiki/File:Muenchen_Frauenkirche_Suedturm_03062009.JPG) (CC BY-SA 3.0), [Mediatrotter](https://commons.wikimedia.org/wiki/File:Liebfrauendom_von_unten.JPG) (CC BY-SA 4.0).
- **The New Town Hall:** [Steffen Flor](https://commons.wikimedia.org/wiki/File:Neues_Rathaus_M%C3%BCnchen_2018.jpg) (CC BY-SA 4.0), [Maximilian Dörrbecker](https://commons.wikimedia.org/wiki/File:M%C3%BCnchen_-_Marienplatz_%28Luftbild%29.jpg) (CC BY-SA 2.5), [Nino Barbieri](https://commons.wikimedia.org/wiki/File:Munich_%E2%80%93_New_Town_Hall_-_Loggia.jpg) (CC BY-SA 2.5), [Memorino](https://commons.wikimedia.org/wiki/File:Neues_Rathaus_M%C3%BCnchen_Glockenspiel.jpg) (CC BY-SA 3.0).
- **The Theatinerkirche:** [Wilfredo Rodríguez](https://commons.wikimedia.org/wiki/File:Exterior_of_Theatinerkirche,_Munich.jpg) (CC0), [Uwe Barghaan](https://commons.wikimedia.org/wiki/File:M%C3%BCnchen_Theatinerkirche_1.jpg) (CC BY 3.0), [Cmcmcm1](https://commons.wikimedia.org/wiki/File:M%C3%BCnchen,_THEATINERKIRCHe_St._Kajetan_%281%29.jpg) (CC BY-SA 4.0), [Martin Falbisoner](https://commons.wikimedia.org/wiki/File:Theatinerkirche_Munich,_March_2018.jpg) (CC BY-SA 4.0).
- **Nymphenburg Palace:** [Richard Bartz and Crassic](https://commons.wikimedia.org/wiki/File:Image-Schloss_Nymphenburg_Munich_CC_edit3.jpg) (CC BY-SA 2.5), [Carsten Steger](https://commons.wikimedia.org/wiki/File:Aerial_image_of_Schloss_Nymphenburg.jpg) (CC BY-SA 4.0), [Gryffindor](https://commons.wikimedia.org/wiki/File:Schloss_Nymphenburg3.jpg) (public domain), [an unnamed author](https://commons.wikimedia.org/wiki/File:Schloss_Nymphenburg2.jpg) (public domain), [Saptarshi Pal](https://commons.wikimedia.org/wiki/File:Nymphenburg_Palace,_Munich,_Germany.jpg) (CC BY-SA 4.0).
- **The Chinese Tower:** [Diliff](https://commons.wikimedia.org/wiki/File:Munich_English_Gardens_-_Chinese_Tower_Beer_Garden_-_August_2006.jpg) (CC BY 2.5), [Daderot](https://commons.wikimedia.org/wiki/File:Chinesischer_Turm,_Munich_-_DSC07116.JPG) (public domain), [an unknown author](https://commons.wikimedia.org/wiki/File:Val_189_6.jpg) (public domain).
- **Saint Peter's:** [Jorge Royan](https://commons.wikimedia.org/wiki/File:Munich_-_The_Alter_Peter_tower_-_7411.jpg) (CC BY-SA 3.0).
- **The Olympic Tower:** [Taxiarchos228](https://commons.wikimedia.org/wiki/File:M%C3%BCnchen_-_Olympiaturm_-_Gesamtansicht1.jpg) (FAL).
- **The Monopteros:** [Julian Herzog](https://commons.wikimedia.org/wiki/File:Monopteros_Englischer_Garten_Munich_2014_01.jpg) (CC BY 4.0), [Jakub Hałun](https://commons.wikimedia.org/wiki/File:Monopteros,_Englischer_Garten,_Munich,_20251110_0842_6041.jpg) (CC BY 4.0).
- **The Siegestor:** [Diego Delso](https://commons.wikimedia.org/wiki/File:Puerta_de_la_Victoria,_M%C3%BAnich,_Alemania,_2012-04-30,_DD_01.JPG) (CC BY-SA 3.0).
