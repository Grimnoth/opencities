# Lessons from Kodungallur

- **A map outline can be older than the building.** Cheraman Juma Masjid lost its later halls in 2022, and the outline still has them. Two photos that carry their camera's position, together with the angles between corners in them, put the smaller building in the western part of that outline.
- **Look for photos by year first.** Most open photos of the mosque show the front that is gone. The category on Wikimedia Commons had newer ones from 2024 to 2026.
- **Inner yards tell what a roof looks like.** Both temples are relations with holes for their courts. The holes gave the width of each wing, and which hall in the photos is which.
- **Give each hall its own model.** One model for a whole temple yard makes one outline around all of it. Thiruvanchikulam's gate tower and west hall have their own map ids, so they are models of their own.
- **Pillared halls need `gates`.** Any roof stops people who walk, also one on pillars. Each open hall has a passage as wide as the space between its pillars.
- **Satellite outlines stand on landmarks.** Houses from Overture whose middle lies on a landmark are left out by `LANDMARKS` in `builder/cities/in-kodungallur.mjs`. The bell tower of the basilica was drawn as a house, so that outline got the tower's shape.
- **Satellite outlines stand on roads and in water too.** Of 102,026 outlines, 1,156 have their middle there, or more than a third of themselves. `data/in-kodungallur-misplaced.json` lists their middles, worked out from the finished map, and the city file leaves them out before the houses are joined. Make the list again when the roads change.
- **Graves can look like houses from the air.** Three outlines stood in the graveyard behind the old church, where a photo shows only graves.
- **Low eaves over steps stop people.** The mosque's porch steps have a passage in `gates` and a slope in scene.json's `floors`, about 2 m wide. A rebuild drops `floors`, so add it again.
- **Names can be wrong.** The basilica's English name on the map is "religious".
- **Copyright.** The temples, the fort, the old church and the mosque's form are old, so they have detailed models. The basilica is more recent, so it is made of plain sections. This is our careful reading, not legal advice.
- **Measure in several photos at once.** Two or three photos of the same corners, solved together for the cameras and the building, gave sizes to about half a meter. Guessing from one photo at a time had made a wall 1 m too tall and a building 6 m too long.
- **Treetops hang over streets and roofs.** A list of crown tops put about 7,000 trees on streets, houses and water. `scanned` on each tree and `neat` and `curb` in the city file move them beside or leave them out.
