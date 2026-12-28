# What we learned building Delft

## Data

- **Everything Dutch comes from one reader.** `builder/netherlands.mjs` gives the roofs, trees and photo, as it does for Amsterdam. `builder/cities/nl-delft.mjs` holds only what is special here.
- **Check how many roofs are red.** The photo of 2025 is a little green here. Clay tiles in half shade had almost as much green as red, so the reader called them slate, and about 10% of the measured sloping roofs in the old town came out as clay. In photos from the church tower it looks more like half. We measured roofs and the paving of the Markt in the photo, and `cast: [1, 0.92, 0.93]` in the city's file evens it out. Try this in any Dutch town whose old center looks too gray. The values we measured, as red, green and blue: a clay roof in half shade is 136, 125, 109 and a sunny slate roof 124, 127, 118. A neutral gray should have three equal values, so choose the numbers that make your slate and paving equal, then check that known clay roofs come out red.
- **"light_grey" is not a color name the builder knows.** Mappers wrote it on the slate roofs of the Maria van Jessekerk, and the whole roof took the brick red of its walls. The city's file now turns it into slate gray.
- **The map has City Hall and the Aula without a name,** so searching for them by name finds nothing. Search by the Wikidata number.
- **The TU Delft Library was on the map twice,** as a relation with a name and as the outline in it, so its new shape stood inside the old one. The city's file keeps only the outline.
- **The reach is 2.5 km on purpose.** It covers the old town and the university. A wider one adds fields and the edges of other towns.
- **Building again takes the models off.** After `npm run new`, run `node site/scripts/art/delft.mjs FOLDER` once more. Then look at `sources` in `place.json`: the laser scan was listed once more after each build, because the trees and the models share it.

## Landmarks

- **The Oude Kerk's lean can be measured.** In the half-meter laser scan AHN4 the middle of its spire stands 2.0 m west of the tower's foot at 52 m, 2.2 m at 60 m and 2.7 m at 74 m. That is 1 m for every 27 m. The church says "[almost two metres](https://oudeennieuwekerkdelft.nl/en/old-church/tower/history)". The model leans evenly from the ground up. That is a guess, because the scan looks down and can't see the lower walls.
- **Scan first, then photos.** A height map of the scan, turned so that the walls run straight, gave the plan and every ridge and step of the five models in `site/scripts/art/delft.mjs`. Photos from the air gave the windows, dials and colors.
- **The scan misses thin tips.** The Nieuwe Kerk ends at 102.8 m there, and the church gives [108.75 m](https://oudeennieuwekerkdelft.nl/en/new-church/tower/history).
- **De Roos's sails are 25.35 m across** and its stage is 12 m up, as [the mill says](https://molenderoos.nl/actueel/techniek/over-de-techniek-van-deze-stenen-stellingmolen/).
- **Photos we compared with,** all from Wikimedia Commons: the [Nieuwe Kerk](https://commons.wikimedia.org/wiki/File:Delft_NewChurch_DJI_0137.jpg), [Oude Kerk](https://commons.wikimedia.org/wiki/File:Delft_OldChurch_DJI_0182.jpg), [City Hall](https://commons.wikimedia.org/wiki/File:Delft_CityHall_017_5590.jpg) and [Oostpoort](https://commons.wikimedia.org/wiki/File:Delft_EasternGate_DJI_0084.jpg) by Ludvig14 (CC BY-SA 4.0); the [Nieuwe Kerk's tower](https://commons.wikimedia.org/wiki/File:Delft_Nieuwe_Kerk_Turm_3.jpg) and the [view over the old town](https://commons.wikimedia.org/wiki/File:Delft_Blick_von_der_Nieuwe_Kerk_auf_die_Oude_Kerk_1.jpg) by Zairon (CC BY-SA 4.0); the [Oude Kerk's tower](https://commons.wikimedia.org/wiki/File:Delft-Oude_Kerk-04-Turm-2010-gje.jpg) by Gerd Eichmann (CC BY-SA 4.0); the [back of the Oostpoort](https://commons.wikimedia.org/wiki/File:Netherlands-4599_-_Back_of_Eastern_Gate_(12217814393).jpg) by Dennis G. Jarvis (CC BY-SA 2.0); [De Roos](https://commons.wikimedia.org/wiki/File:Delft,_molen_de_Roos_RM12159_IMG_4374_2024-08-05_17.41.jpg) by Michielverbeek (CC BY 4.0); the [library](https://commons.wikimedia.org/wiki/File:Library_Delft_University_of_Technology_01.jpg) by M8scho (CC BY-SA 4.0); the Aula by [Steven Lek](https://commons.wikimedia.org/wiki/File:Aula_TU_Delft_2018.jpg) and [Ymblanter](https://commons.wikimedia.org/wiki/File:Delft_University_of_Technology_Aula_seen_from_the_southwest.jpg) (CC BY-SA 4.0). Nothing was traced or copied from them.

## What is estimated or left out

- Windows, ornaments, dials, statues and colors of the models are estimated from photos. The back of City Hall is simplified.
- The TU Delft Library and the Aula keep simple shapes, because of the architects' rights described in `BUILDING.md`. The library's leaning poles are one straight pole, and the sloping underside of the Aula is two steps.
- The sails of De Roos face as they did in the scan. The real ones turn with the wind.
- Stepped, bell and neck gables of the canal houses are drawn as plain gables, because we found no open source for which house has which.
- Royal Delft, the pottery, is only a point on the map, so it isn't on the tour.
- The Kruithuisweg is a bridge over the railway near Delft Campus. Here it stays near the ground and meets the tracks, because the builder raises a bridge only over other roads, and the map gives no heights.
