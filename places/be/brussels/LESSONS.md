# What we learned building Brussels

## Data

- **The region measured nearly every roof.** `builder/brussels.mjs` reads UrbIS [3D Constructions](https://geobru-geonetwork.irisnet.be/geonetwork/srv/api/records/e9ec2aa4-cffd-11ee-bccc-00090ffe0001), one square of 1 km at a time. Of the 168,513 mapped buildings it reaches, 160,662 are in it, so 43,989 of the 44,200 drawn have a recorded height.
- **The survey's floors lie under the ground.** Most are 1.1 m below the lowest bare ground at the walls, so every building came out that much too tall. Heights now count from the ground model of the same office. Compare floors with the ground before you trust a height "above the floor".
- **A long low room can set the height of a tall house.** Many houses here have a low annex that covers more ground than the house itself. The level that most of the roof lies at was then the annex, so 15,140 of 187,878 houses in the survey came out far too low, some of 28 m as 4 m. `mainPlanes` leaves the low planes out where the high ones cover a quarter of the house. To find this, compare drawn heights with the floors on the map, and read the lowest buildings that have a name.
- **Mapped parts need the survey too.** A tower part with only a number of floors stood at 136 m over a building of 100 m, and another was mapped 33 m too high. `measurePart` gives each part the roof measured over it.
- **The two maps have no number in common.** The `ref:UrbIS` on the map isn't the number of the 3D files, so houses are matched by the ground they cover. 231 outlines that both have were 0.004 m apart in the middle, which also shows that the datum shift is right.
- **The parcels have another license.** The cadastral parcels in the same catalog aren't CC0, and aren't used.
- **The region's own aerial photo was down,** and its 2.5 GB download is packed in a way (Deflate64) that Node can't open. Flanders' summer photos cover Brussels too. That service refuses a request now and then when it is busy, so `pictureOf` asks again and checks that a picture came back.
- **Leaves show in infrared.** The surface model has no classes, so what stands above the ground is a tree only where the infrared photo is bright and no house stands. The lists of the region and the parks give the species of those within 5 m of a listed tree. White willow, yew, sweet chestnut and black alder have no shape of their own in `plants.mjs`, so they are round.

## Landmarks

- **Draw from the roof planes, turned to the building's own walls.** `site/scripts/art/brussels.json` holds the planes of the Town Hall, the cathedral and the arcade, and `site/scripts/art/brussels.mjs` adds the rest. Heights there still count from the survey's low floor, so the script takes 2.0 m, 2.9 m and 2.4 m off.
- **A wide photo stretches its lower part.** Read against the 96 m of the spire, the gutter of the Town Hall came out at 24 m. The survey says 22.1 m, so everything below the tower's first gallery was lowered to fit.
- **The survey splits the Cinquantenaire Arcade over three buildings.** The middle is one, and each end belongs to a museum, together with half of the colonnade. The model covers the whole arch and puts columns in front of the curved museum walls.
- **A guess can give a palace the windows of an office.** The Palace of Justice, the Royal Palace, the stock exchange, the King's House and the museums beside the arcade came out with ribbon windows. Each now has a file in `buildings/`, with one piece per roof plane and `"windows": "separate"`.
- **Clear the ground under a model.** The map also draws pillars of the arcade as buildings of 33 m, which stood in its arches. `modeled` in the city's file leaves out what lies wholly under the model.
- **Every step of every roof is too much.** With them the place took 262 MB of shapes. Beyond 600 m from the sights, only buildings over 1,400 square meters keep their steps.
- **Building again takes the models off.** After `npm run new`, run `node site/scripts/art/brussels.mjs FOLDER` once more.
- **Some landmarks stay plain.** The dome of the Palace of Justice was rebuilt in 1948 by Albert Storrer, and the basilica at Koekelberg was finished in 1970, so rights may still hold. Both are plain pieces in `buildings/`, from the survey's roof planes, with a simple round dome. The Atomium lies outside this map, 6 km north.
- **Photos looked at for the models,** all from Wikimedia Commons: Town Hall by EmDee (CC BY-SA 3.0), Szilas (CC BY 4.0) and iMahesh (CC BY-SA 4.0); cathedral by Luc Viatour and Donaldytong (CC BY-SA 3.0) and Jola Sik (CC BY 3.0); arcade by Ad Meskens (CC BY-SA 3.0), Marc Ryckaert (CC BY 3.0), Trougnouf (CC BY 4.0) and Diego Delso (CC BY-SA 4.0); Palace of Justice by Martin Mycielski (CC BY-SA 3.0), Fred Romero (CC BY 2.0) and -wuppertaler (CC BY 4.0).

## Estimated or left out

- Walls and windows are typical, except the stone color of a few well-known buildings, which comes from open photos. The guild houses on the Grand-Place have their measured height, ridge and gable direction, but not their carved gables.
- The front stairs of the cathedral are plain and their steps are estimated.
- Nobody has drawn the postboxes of this country yet, so there are none. Dutch isn't a language of the site, and `stations.mjs` has no signs for the Brussels metro.
- Photos of 4,096 pixels made the place 12.4 MB, over the limit of 10 MB, so they have 2,048.
- **Make it lighter after every build:** `npm run plainer -- places/be/brussels`. With its tracks and trains it took 241 of the 250 MB allowed for shapes. The command straightens steps of up to 0.5 m in the outlines of plain buildings away from the center.
