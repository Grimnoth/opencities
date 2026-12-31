# Lessons from Ponnani

- **Two towns' sights fit on one map.** The river mouth with the lighthouse and the temple at Thirunavaya are 11 km apart. A center on the river at 10.824, 75.945 and a reach of 6.2 km hold both, and leave a gap to Guruvayur's map.
- **Overture fills in the town.** OpenStreetMap has few of the houses. `outlines: overturePieces` and `houses: unmapped` add the rest, and small ones are joined into blocks.
- **Level a temple yard in the city file.** The world's ground heights hold part of the trees and roofs, so the compound at Thirunavaya sloped by 5 meters. `YARD` in `in-ponnani.mjs` sets one level and blends it out over 30 meters.
- **A bridge longer than a kilometer needs two models.** A model may reach 500 meters from its own spot, so the river bridge is an eastern and a western half, each with its own `road`. The second is `partly`, or it would replace the first.
- **Check heights before trusting them.** The map gave a primary school 157 floors. `trueFloors` drops such numbers.
- **Show the temple from the outside only.** It is an active place of worship. The doors are closed, and there are no figures of gods, people or signs.
- **Look out for footbridges that the map calls roads.** The hanging bridge at Biyyam is a tertiary road in OpenStreetMap, so cars and trucks drove over it, and the streets climbed to its deck. `walkedBridges` in the city file closes it to cars, and its model brings stairs down to the street.
- **Imported outlines take a dam for houses.** Microsoft's outlines are inside OpenStreetMap here, so filtering Overture isn't enough. The bridge's model lists the false ones under `replaces`.
- **The sea has to lie at 0.** Pits of up to 1.3 meters in the world's heights lifted all the land. `settle` in the city file takes them out, and `bareGround` keeps the low hills that `townGround` cut.
- **Leave out added houses that stand on roads.** Overture had 713 small houses here with their middle, or more than a third of the spots looked at, on a road or in water. `onLand` in the city file takes them out before the houses are joined into blocks, with OpenStreetMap's own roads and water. Houses on the river's islands stay.
