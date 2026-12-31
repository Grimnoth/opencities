# What we learned building Paris

## Ground

- **The world's heights count roofs as ground.** Paris lay 8 m too high on average, and the quays of the Seine rose and fell by up to 12 m between the houses and the river. The ground now comes from the national laser scan (IGN, LiDAR HD).
- **A quay needs a finer ground than the rest.** It drops 5 to 10 m to the river within a few meters, so a height every 32 m, or even every 16 m, tilts the road beside it. `site/scripts/art/seine-ground.mjs` adds squares with a height every 4 m along the streets by the river.
- **The bare ground of the scan has no bridges, and lacks part of the street behind each one.** The script gives those streets the height that the surface scan shows where the bridge starts. Otherwise there is a dip in front of every bridge.
- **Make it again in this order:** `seine-ground.mjs`, then `npm run roads`, then `npm run trains`, each with `--extract` and a map file of Paris from BBBike. After them come the scripts of whatever stands on the ground.
- **Count the bridges before and after `npm run roads`,** and look at the river from above. Bridges closed to cars, such as the Pont des Arts and the Pont d'Iéna, are the easiest to lose.
- **A scan from above sees the metro, not the path below it.** On the Pont de Bir-Hakeim that path stood 7 m too high. `npm run roads` now gives a bridge that the map calls `covered` the height of the roads beside it.
- **Bare ground shows the railway cuttings.** Streets over the tracks of the Gare du Nord and the Gare Saint-Lazare dipped into them, because their bridges looked no higher than the street. `bridges` in the city's file gives every bridge the height that the scan saw.
- **Finer ground belongs under the streets only.** Each finer square costs 128 triangles when the city opens. Asking how far the wide squares miss the scan under a street, not over the whole square, took them from 2,005 to 886. The quays look the same, with 5.2% of their road steeper than 5% instead of 4.5%. Choosing by the whole square needed 1,102 squares and left more of it steep.

## Les Invalides

- **Turn the scan to the building's own axes first.** With the heights and the aerial photo on one grid in meters, every wing became a rectangle with an eaves and a ridge. `site/scripts/art/invalides-hotel.mjs` lists them in `WINGS`.
- **The scan can show a building site.** A cover stood over the northeast wing, up to 6 m above its real roof. The aerial photo shows the roof itself, so compare the two.
- **The scan misses thin spires.** It sees nothing of the dome above 94 m, but the cross is at 107 m.
- **Look for a building's parts under other map ids.** The dome, the soldiers' church and the Hôtel are three buildings on the map, so each has its own model and page.

## The Opéra Garnier

- **Draw a roof once, facing up.** Drawn on both sides, the two faces lie on each other and the roof flickers in dark patches. `slope` in `site/scripts/art/opera-garnier.mjs` turns each piece the right way by itself.
- **Compare the scan with the aerial photo before you draw a block.** Scaffolding beside the stage house looks like a wing of 47 m on the scan, and isn't in the photo.
- **Draw the far shape apart from the start.** `opera(true)` leaves out the ornament, and takes 100 KB instead of the 550 KB that simplifying the detailed one can take.
- **Look at the shape that phones get.** The pictures from `shots.mjs` show the one for computers. Simplifying the model for phones tore a window whose glass and mullions stood 5 to 35 cm out. More depth keeps them whole, and takes nothing from the shape for computers.

## The Panthéon

- **Its height is to the top of the cross.** The laser scan shows it at 91.3 m above the square. The 83 m that Wikidata gives is about where the lantern's roof begins.
- **Close the back of a balustrade.** `block` in `masonry.mjs` has no back, because it stands against a wall. On a roof edge people look through it, so `solid` in `site/scripts/art/pantheon-paris.mjs` adds one.
