# What we learned building Herborn

## Heights

- **Hesse, in Germany, measures every building from the air.** The survey office, HVBG, shares 3D buildings with roofs (LoD2), the ground and its surface every meter, and aerial photos, one ZIP for each municipality and kind, and `builder/hessen.mjs` reads them. In Herborn they gave 9,995 of 10,565 buildings a measured height. To add a town there, give it a box and list the municipalities it touches.
  - **The links carry today's date and stop working the next day,** so the list of files is read again each time, and the answers are kept under each file's own name.
  - **A ZIP can be huge, but it can be read in pieces.** Its list of files is at its end, so only the squares inside the map are downloaded.
  - **The photo box of North Rhine-Westphalia reaches into Hesse,** so Hesse's comes first in the list.

## Roads

- **On hills, the aerial photo can hide every street.** With all of the photo showing, pale asphalt in low sun looked like sand, and cars seemed to drive across fields. The map's own picture of the streets has only about 2 m per pixel on hills, so showing less of the photo left them pale and blurred. `roads` in `HESSEN_PHOTO` paints them into the photo, which is much sharper, in the color of the bridges, and `photo: 0.7` in the style keeps the rest of it softer.
- **Measure bridges in a valley.** The bare ground leaves bridges out, so roads worked out from it sagged into the valley: the A 45 viaducts were up to 13 m too low. The surface model (DOM1) keeps bridges, and `bridges` in the city's file gives their roads those heights. Uneven spots, such as treetops, don't count, and neither does the valley floor where half of a viaduct was being replaced on the day of the flight.

## Trees

- **Herborn lies between woods.** The laser scan finds over 260,000 treetops within the map, more than one JavaScript call can take as arguments, so long lists are added one by one.

## Landmarks

- **Start a model from the survey's own walls and roofs.** The survey gives each wing its true outline, eaves and ridge, so only windows, colors and small parts are drawn by eye. `site/scripts/art/herborn-survey.mjs` cuts windows into those walls and warns when no wall holds one.
- **Small towers are missing in LoD2.** The castle's tower with four pinnacles, the lantern of the town hall and the top of the church tower are only in the surface model (DOM1).
- **On a slope, one height isn't enough.** The castle's street side is 7 m higher than its garden side, so each model keeps eight ground heights around it, and the middle difference to the map's ground lifts or lowers it.
