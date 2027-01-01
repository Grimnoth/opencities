# What we learned building Cologne

## By kind of place

- **A big city whose state doesn't answer:**
  - **The state's file server was down on the days we built this.** It has the real shape of every roof (LoD2), and Oelde's map reads it with `nrwHouses`. We used the same survey's wall heights from EUBUCCO instead (`builder/eubucco.mjs`), so the roofs on ordinary houses are typical ones. Reading the real roofs would still make the city better.
  - **The old town needs its own rule.** The builder joins small houses into flat blocks, but the city's photo shows a steep slate roof on nearly every house by the river. There, `slate()` in `builder/cologne.mjs` keeps each house apart and puts a typical slate gable on its measured walls.
  - **The city has its own photo service.** Its true orthophoto of July 2022 shows roofs straight from above and is free to use. `builder/cologne.mjs` reads it only for Cologne. Its infrared photo of 2020 finds the trees that the list below lacks, in woods, parks and gardens.
  - **The city's tree register gives heights and kinds of trees.** A tree without a height gets a usual one for its kind and age.
  - **The ground is almost flat, but the river is far below it.** With `hilly: true` the map keeps the cathedral's low hill and the deep cut of the Rhine, so the bridges stand at their real height.
- **A very ornate landmark:**
  - **Openwork falls apart when a program simplifies it.** The first light version of the cathedral lost the tops of both spires. Each drawing in `site/scripts/art/cologne-*.mjs` takes `far`, which draws the same outline with far fewer pieces. The map and phones use that one.
  - **Count triangles by part before cutting.** The small leaves on the gables and pinnacles took a quarter of them, and two triangles less for each changed nothing you can see.
  - **Look up the heights first.** The cathedral publishes its own. The bridge's arches have no published height, so we measured them in a photo, with the published span as the scale.
- **A station beside the landmark:** the map leaves out roofs without walls, so the great hall next to the cathedral was only a smeared photo on a bank. We drew the hall, the roofs around it and the viaduct as one model that joins the bridge.
- **A railway on an old bank:** `npm run trains` takes a long bridge for a viaduct 7 m above the ground. Here the ground already holds the bank, so trains climbed through the roof of the station and sank 7 m on the great bridge. `site/scripts/art/cologne-rails.mjs` uses the same code and corrects the heights: level through the station, and on the deck of the Hohenzollern Bridge. Run it after `npm run roads`, in place of `npm run trains`.
- **A tower with a wide platform:** the map had the platform's outline as a building of its own, so it stood 44 m wide from the ground up. It is now a building with its lowest piece high in the air.
- **Recent buildings:** the crane houses, the tower Colonius and the museums are plain shapes, because their architects may still hold rights.
