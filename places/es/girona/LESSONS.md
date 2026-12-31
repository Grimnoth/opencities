# What Girona taught us

- **A row of homes can be one outline 200 m long on a steep hill.** With one flat roof, the hill came up to 9 m through it. `downhill` in `builder/cities/es-girona.mjs` cuts such a building into steps of 25 m that follow the ground. Those with a name or a courtyard stay whole.
- **Large roofs stay in Spain's bare ground here too.** `SHEDS` in the same file lists four, as rectangles around OpenStreetMap's outlines, and `bareGround` fills in the land under them. Spots on a big roof must be at most 25 m apart, or a table stays in its middle.
- **Two squares of ESA WorldCover meet at 42 degrees north,** inside the city, so `greenery` needs both.
- **The national scan lies about 2 m west and south of OpenStreetMap's outlines.** Take positions from one and heights from the other. Don't mix them in one drawing.
- **After `npm run new`,** run `node site/scripts/art/girona.mjs places/es/girona` and then `npm run roads -- places/es/girona`.
- **A ruined fortress can be mapped as buildings.** Montjuïc got roofs, windows and a hill 9 m through its roof. When the scan finds no roof in a large outline on a hill, look at what it is before cutting it into steps.
- **`clipBox` joins the loose parts of a bent shape by a line there and back.** Drawn as a block, that line is a wall without thickness, and cutting a shape on a grid adds a wall on every side of every square. The castle had 1,318 such pieces of wall. `cutTo` in `builder/cities/es-girona.mjs` gives separate outlines, and the drawing leaves out the sides where it was cut. Look at a cut shape from above: a grid on it is the sign.
- **A bridge drawn from code needs `along` in its `road`,** also when its footway is flat. Without it, the map's own path stays in sight as a gray strip under the drawing.
