# What we learned building Toulouse

## Shapes

- **A roof scan plus drawn fronts is a good recipe for brick churches and mansions.** `site/scripts/art/toulouse-monuments.mjs` takes the outline from OpenStreetMap and the roof from IGN's LiDAR HD surface model, then draws the fronts by hand from openly licensed photos. Each model's notes say which sides are a guess.
- **Check a scanned courtyard against the aerial photo.** The scan closes the court of the Hôtel de Bagis at roof height, but OpenStreetMap and BD ORTHO both show it open.
- **Remove a building from the groups of typical fronts when it gets its own model.** Otherwise the old front stays in front of the new one, as it did on the Musée Saint-Raymond.
- **Recent buildings stay plain on purpose.** The Médiathèque José Cabanis, the Arche Marengo and the Soufflerie de Banlève are blocks with measured heights, because their designs may still be protected.

## Water, rails and trees

- **The Garonne has three levels at the Bazacle:** 132.4 m above the weir, 131 m in the basin and 127.5 m below.
- **The plane trees along the Canal du Midi stand in rows.** `neat: true` on a city's tree list lines them up, and `treeless` keeps trees off places that have none, such as Place du Capitole.
- **Changing the size of the map moves everything that is saved in map units.** Run the scripts for canals, quays, rails and models again, or trees end up in the river.

## Clicks and names

- **A row of drawn fronts must not take the click from the houses behind it.** `pick.ts` puts fronts second, so each house opens its own page.
- **Give each hall its own model if the map names it.** The Gare d'eau was first part of the Cales de radoub, so nobody could find it.
