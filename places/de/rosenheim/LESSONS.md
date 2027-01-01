# Lessons from Rosenheim

To build it again, get [Geofabrik's map of Upper Bavaria](https://download.geofabrik.de/europe/germany/bayern/oberbayern.html), then run

    npm run new -- "Rosenheim, Bavaria, Germany" --name Rosenheim --at "47.8560,12.1273" --reach 4000 --within none --extract .cache/Oberbayern.osm.pbf
    node site/scripts/art/rosenheim.mjs

- **Look at every church first.** Geisenfeld's way of reading roofs draws a building with more than 14 roof planes as a plain block as tall as its highest point, so about 15 churches stood here as towers of up to 62 m with the footprint of a nave. Munich's `munichRoofs` draws churches plane by plane.
- **A nave can still be thrown out.** The scene leaves out a section with too many corners outside the map's outline, and the survey's largest nave planes have up to 29 corners, one for each buttress, often a hand's width outside. `fitSections` in `builder/cities/de-rosenheim.mjs` moves them onto the outline first.
- **`bavariaTrees` takes its layers as the second argument,** and the builder passes a function for messages there. Used directly as `read`, it fails and the town gets no measured trees. Wrap it, as in Rosenheim's file. Geisenfeld's file still has this, so it would fail when it is built again.
- **The tower of St. Nikolaus is a building of its own on the map,** so it has its own file in `buildings/`, and the landmark lists it under `also`.
- **The surface model has the body of an onion dome, and not its tip.** It reads 54 m at St. Nikolaus, which is published as 65 m.

## What is estimated or left out

- Both onion domes above the surface model, the clocks, the windows, the arch of the gate and all colors, from one photo of each building.
- Windows on the sides that the photos don't show.
- The Alps, which stand behind the town on a clear day, are beyond the edge and not drawn yet.
- The cables of the Aicherpark bridge.
