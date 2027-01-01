# Lessons from Aranmula

- **The temple's hill needed its levels set by hand.** The satellite heights blur a terrace over about 30 m, so the yard sloped and the steps floated. `finer` in the city file sets the yard, the lower court, the street and both flights of steps from the map's outlines and the photos. `step: 20` makes the fine squares 2.5 m wide, which is just enough for the steps.
- **`read` in `finer` counts its meters from the spot in `spots`,** not from the landmark. The first try stood 30 m off.
- **The dry riverbed at Maramon is mapped as a marsh inside the river,** so it was drawn as water. The city file raises it by 0.9 m, and `scene.json` lists its outline under both `islands` and `sand`. A rebuild loses those two lists, so put them back.
- **A model that covers a walled yard needs the ways of the other models in that yard too.** Each outline is taken as one shape around everything, so the gate, the pavilion and the shelter are listed for both temple models.
- **With several ways at one spot, only the first counts.** Let them overlap end to end along a walk, with the wide one first.
- Photos of the temple's north gate, its west and south walls, and a palliyodam from close by would improve the place the most.
- **Look for satellite houses inside the models, not only inside the temple's box.** Two stood where the boat lies at Arattupuzha, one on the river steps and two in the temple's walls. `IN_MODELS` in the city file leaves them out.
- **A hall that stands partly outside the terrace needs a foundation.** The ground falls 4 m within a few steps there, and the hall's end hung in the air.
- **The ground lies 0.3 m lower under the temple's paving and steps,** or it shows through. `floors` in `scene.json` carry people there, in narrow lanes, because a floor has round ends. A rebuild loses them, so put them back.
