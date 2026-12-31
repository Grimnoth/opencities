# What we learned about Gandia

## Building it again

```sh
npm run new -- "Gandia, Spain" --at "38.986,-0.170" --reach 4000 --extract gandia.osm.pbf
npm run roads -- places/es/gandia --extract gandia.osm.pbf
npm run trains -- places/es/gandia --extract gandia.osm.pbf
npm run languages -- places/es/gandia
npm run check -- places/es/gandia
```

`new` drops `heights` from `place.json` and the name of the clock tower (`w1110091987`) from `facts.json`, so put both back.

## Heights

- **Nothing was measured.** Spain's laser scan (PNOA-LiDAR, third coverage) has what is needed. But on December 28, 2026, the download page asked for a reCAPTCHA and checked for automated browsers before it gave out a file, so a program can't fetch the tiles. Somebody could download them by hand. The property register, which has floors for every part of a building, couldn't be reached from here either.
- **About half of the buildings stand on a count of floors.** Mappers counted 1,088, mostly the towers at the beach. The national survey counted at least 6,300 more. Their heights are still estimates: 3.4 m a floor.
- **The old town is our own guess.** Mappers drew nearly every house there, but hardly any has floors. Overture leaves out the survey's copy of a building that the map has, so its floors are lost there. So within 750 m of the palace a house gets two floors, or three from 120 square meters. In the streets just around it, the middle count is two floors.
- **Elsewhere a guess follows the nine nearest counted buildings.** Hiding known floors one at a time, that missed by 0.6 floors for small buildings and 2.0 for wide ones. The usual height for a size missed by 0.6 and 2.4.
- **Following the neighbors needs limits.** Without them the towers made a school 20 m tall, a sailing school on the sand 30 m, and a block of the inner town 33 m, from a few counted ones. So guesses stop at five floors in town and seven at the beach, and schools, shops and huts on the sand stay low.
- **The summary of `new` calls the survey's houses estimated.** It counts floors only for buildings with a map id.
- **Huts were left out.** About 1,300 pieces under 60 square meters have no floors, and most stand alone among the orange groves.
- No published height was found for any beach tower. The tallest, Gandizar III, has 19 floors on the map. The only published height is the harbor's clock tower, 19 m.

## Landmarks

- **Three landmarks were compared with one photo each, on December 29, 2026:** the Palau Ducal, the Alqueria del Duc and Sant Nicolau. Wikimedia had no photo under an id for the other two, Escoles Pies and the clock tower. Those, the Col·legiata and the sheds are still plain shapes on their mapped outlines, with estimated heights apart from the clock tower.
- **A photo of a corner gives heights.** With both walls' lengths from the map, the picture's two vanishing walls give the camera's place, and then any height on those walls. At the Alqueria the eaves came out at 9 m from both ends of the south front, where we had guessed 7.5 m. At Sant Nicolau the same sum gave 13.5 m for the nave. The map's own outline error goes into it, so these stay estimates.
- **Which corner a photo shows** came from the same sum: only the southwest corner of the Alqueria fits the mapped lengths. The sundial on its shaded front and the evening sun agree.
- **The Palau Ducal's photo shows only its main courtyard.** From it come the ocher walls, three floors, tiled roofs and eaves at about 13 m, counted from the staircase's steps. The staircase, its arches and its gallery are not drawn, because neither the photo nor any page we could open says on which side of the courtyard they stand. The street fronts, the old watchtower and the Golden Gallery still need a source.
- **The Alqueria's north and east fronts and its courtyard** are still guesses. So is the ridge of its roof.
- **Sant Nicolau stands on a stone wall about 4 m above the water in the photo.** Our ground there is a flat shore, so it looks lower than it is. Its white ribs are left out on purpose.
- **All of this lives in `buildings/`,** which `new` reads, so a rebuild needs no extra step for it.
- The domes, bell towers and clock faces that the sources mention without a place or a size are left out too. `notes` in each file says which.
- Sant Nicolau's designers may still be protected by copyright, so it stays simple: only its masses and colors follow the photo.

## Ground and water

- **The scan has false pits in the sea.** 146 spots off the beach were up to 5 m below the water. The lowest ground is the map's zero, so the whole town stood 5 m above the sea. `settle` in the city's file raises them to 0.
- **A few pieces of bridges stayed in the scan,** as single spots 7 to 9 m above flat land. `settle` lowers a lone spot on the plain to its highest neighbor. To find both kinds, compare every ground height with its eight neighbors.
- WorldCover is cut at 39 degrees north, which runs through the beach, so `greenery` names two squares.
- The marsh and its straight ditches come from the map.
- The orange groves look like woods, because their trees aren't drawn in rows.
