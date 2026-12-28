# Quebec City

- **The province's scan is eight years newer than the national one.** Canada's mosaic has the survey of June 2017 here. The province lists every square of every survey in an [index](https://diffusion.mern.gouv.qc.ca/diffusion/RGQ/Lidar/_Index/Index_lidar_GPKG.zip), and `builder/quebec.mjs` reads the one of June 2025. Other towns in the province only need its folder, their zone and their own `moved`.
- **The first build downloads about 5 GB** from a slow server, which takes 15 to 25 minutes. Only a grid of 290 MB stays in `.cache`, so the next build takes under a minute. If you change `moved` or `area`, it reads everything again.
- **OpenStreetMap lacks about three homes in ten here.** The City's own outlines fill them in, and Overture's do in Lévis. Where the scan saw nothing stand, there is no house.
- **Finer ground costs a freeze.** With a height every 10 m, the longest freeze on a first visit was 0.19 s of the 0.2 s allowed. With one every 16 m it is about 0.1 s, and the cliff still follows the scan to about 0.6 m.
- **The scan sets the bridges too.** Estimated heights left 33 of 188 bridges 3 to 7 m off, mostly on the Autoroute Dufferin-Montmorency. `bridges: scan.decks` reads each from the scan. The survey files some short overpasses under ground, so a road well below and close by gives those away. One small overpass near 46.8416, -71.2539 is still about 4 m too high.
- **Dufferin Terrace isn't ground in the survey.** It is a boardwalk on a frame, so the first map sloped down the cliff there, and the 5 m gazebos on it stood 15 m tall. `floors` in the city's file raises the ground to such a deck.
- **Look for things that hang in the air.** The map's shape for Le Concorde had its round restaurant at 76 m and nothing under it. Marie-Guyart's thin mast was a wide cone.
- **The Citadelle's walls are only soft slopes,** because its ramparts are earth and the ground has a height every 16 m. Its gate, houses and barracks are there.
- **What opened after June 2025 isn't in the scan.** The museum's Espace Riopelle opened in October 2026 and was still under cranes, so its hall comes from the museum's page and an aerial photo of 2026.

To build the map again:

```sh
npm run new -- "Quebec City, Quebec" --name "Quebec City" --at="46.8135,-71.2165" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/quebec-city
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees that the City doesn't list are estimated.
