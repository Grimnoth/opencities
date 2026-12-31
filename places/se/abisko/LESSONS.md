# What we learned building Abisko

- **Center the map between the sights.** Lapporten, the valley everybody knows, lies about 10 km outside the park's border. A map around the park alone would leave it out.
- **Lapporten is a valley, not a building or a peak.** It has a `shape` of three blocks along its floor, with the map's own id for the valley, so people can click it and visit it on the tour.
- **Sentinel-2 pictures from before 2022 are darker.** They start at 0, and newer ones at 1000. With the usual range the photo came back almost black, and the builder called it blank.
- **July 27, 2019 is the day to use.** There were no clouds over the mountains, the sun was high and little snow was left. Most other clear days here have more snow or long shadows.
- **A pixel is as wide as the main road.** On the photo alone, the buses on the E10 drove over grass. `roads` in `PHOTOS` paints the roads in.
- **The birches are low.** The builder fills a park with trees of 12 to 24 m. `site/scripts/art/abisko-trees.mjs` takes their places and heights from an open map of tree heights instead. Half of the trees are 5 m or lower.
- **The tree line fits two sources.** The research station's page about Nuolja says that the birch forest ends at about 680 to 720 m. In the map of tree heights, 47 % of the land at 400 to 500 m has trees of 2 m or more, 20 % at 600 to 700 m, and 3 % above 700 m.
- **The usual reader of that map skips trees under 5 m,** which is most of the birches here. The script reads the heights itself.
- **A model may reach 500 m from its own spot.** The chairlift is 1.9 km long, so it is two models. They belong to the same map id, so each needs `partly`, or saving the second one replaces the first. On a slope they also need `terrainFit`, or the map pushes their low corners into the ground, here by up to 10 m.
- **To improve next:** the canyon of Abiskojåkka is shallow, because the ground has a height only about every 22 m. Kungsleden's gate, the Sami camp and the chairs' movement are missing.
