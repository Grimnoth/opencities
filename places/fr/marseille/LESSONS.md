# Marseille — lessons

- **The hill needs `hilly: true`.** Notre-Dame de la Garde stands on the top 2% of the map's ground, which is cut off without it.
- **The map's dome is in the wrong place.** OpenStreetMap has the basilica's dome about 6 m too far east. The laser scan shows it over the transept.
- **The fort isn't one building on the map.** Its terraces come from the laser scan's surface model: 152 m, 155 m and 159 m above the sea.
- **Run `node site/scripts/art/marseille.mjs FOLDER` again after `npm run new`,** which takes the models off the map.
- **Fort Saint-Jean can't be on the tour as it is,** because the map has no building for it.
- **The Mucem and its footbridge stay simple shapes.** They are from 2013, and `BUILDING.md` says what we found about architects' rights in France. The basilica may have detail: its architect died in 1874 and the statue's sculptor in 1887.
- **Compare every height with the laser scan's surface model.** Over 19,158 buildings the middle difference is 0.75 m. About 4% stand more than 5 m too tall, mostly because they are newer than the scan. The walls and sheds on the breakwater were wrong, though: 20 m on the map, and from level with the ground to 9 m in the scan. They have files in `buildings/`, and the flat ones are drawn 0.3 m high.
- **The scan's grid is turned from true north** by 1.6° here. Mix up the direction and a landmark is out of line by twice that.
- **Longchamp's gallery is one arc of a circle** 39 m in radius. Only the arch and the gallery are a model, so the two museums keep their own map ids.
- **Château d'If stands up to 2 m too far north-east on the map,** compared with the laser scan.
