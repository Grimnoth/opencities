# What we learned building Marrakech

- **Flat roofs need a style without `tiles`.** With `tiles` in the style, small houses got green pitched roofs. The medina has terraces.
- **OpenStreetMap leaves gaps in the medina.** Overture's outlines fill them, with `outlines: overturePieces` and `houses: unmapped` in `builder/cities/ma-marrakech.mjs`. That brings the map to the limit of 44,200 buildings, and nearly all their heights are estimates.
- **Palms:** the map names the species of few trees. `palms` in the city's file gives the share of palms at a spot, for trees without a recorded species. The shares are guesses.
- **A satellite photo from March** shows the groves and orchards green. In summer they look as dry as the plain.
- **The walls** are 22 light models, because one model reaches at most 500 m from its spot. `site/scripts/art/marrakech.mjs` cuts them up, sets them on the map's ground and opens them where streets cross. Run it again after `npm run new`. The gates, such as Bab Agnaou, have no shape yet.
- **There is no exception for pictures or models of recent buildings** in the copyright law, according to the table on Wikimedia Commons. So the Majorelle villa, the Yves Saint Laurent museum, the station and the Royal Theatre stay plain. The Koutoubia and the walls are old enough.
- **Check every Wikidata number by opening it.** One typed from memory gave Bahia Palace the names of a rock album in ten languages.
