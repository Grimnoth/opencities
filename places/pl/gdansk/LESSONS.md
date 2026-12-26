# What we learned building Gdańsk

## Heights

- **Look for a map's reach as a circle.** `reach` is a distance from the center, not half of a square. In Gdańsk, Westerplatte is north-east of the old town and Oliwa is north-west, so a center in the old town lost Oliwa's cathedral. Moving the center 2 km north-west kept both.

## Shapes

- **Flat faces can be fitted, even when they lean.** The tower of the Museum of the Second World War in Gdańsk is a leaning block with eight corners. A plane fitted to each face in the surface model, and the points where three planes meet, gave its corners, with the tip within 0.3 m of the published height. The side that leans outward can't be seen from above, so it joins the measured corners. `site/scripts/art/gdansk-museum.mjs` draws it.
- **Look at the grid before you call a height wrong.** In Gdańsk, 13 heights disagreed with the survey office's one number per building. The 0.5 m grid showed that the map was right about the height of four of them, because one middle number reads low for a tower with low wings and high for a small building beside a tall one. `measured` in `site/scripts/art/gdansk.mjs` corrects the rest, wing by wing.
- **Read a gable's ledges from the scan before you trust a photo.** At the Green Gate in Gdańsk, a guess from photos put the eaves 3.7 m too high. In the 0.5 m grid, every ledge is a flat step, at 13.7, 17.5, 21.1 and 23.5 m, and a straight-on photo then fits them all with one scale. `site/scripts/art/gdansk-green-gate.mjs` draws it.
