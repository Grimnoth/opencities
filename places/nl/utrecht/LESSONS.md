# What we learned building Utrecht

## Data

- **The Dutch reader works here too.** `builder/cities/nl-utrecht.mjs` names a box, the old town, the level of the canals, the color of the photo and the brick of the churches. 43,493 of the 44,200 buildings drawn have a recorded height, nearly all from 3DBAG or the laser scan it is made from.
- **The aerial photo of 2025 is a little green, so clay roofs came out gray.** Only 1% of the pitched roofs in the old town were clay. We measured the sunny slate roofs of five old churches in it, and `cast` now makes them nearly neutral. The share of clay went up to 14%. The sunny slate measured (red, green, blue): Pieterskerk 137, 153, 150; Jacobikerk 124, 140, 138; Janskerk 134, 148, 139; Buurkerk 153, 162, 156; St. Catharine's Cathedral 138, 147, 139. The middle of all the slate planes has 1.12 times as much green as red, and 1.09 times as much blue. Evening that out fully would be `[1, 0.89, 0.92]`. We chose `[1, 0.91, 0.92]`, a little less, because real slate is slightly cool. Most roofs in the old town are gray in photos taken from the Dom Tower too.
- **A scan can catch scaffolding.** The Dom Tower stood in scaffolding when the laser flew over, so 3DBAG draws it too wide, and gave a house beside it a part 46 m tall. The tower's model follows the map's outline and published heights, and `buildings/w262779735.json` draws the house. Look for a tall thin block beside every tower that was under repair.
- **The canals of the old town lie at 0.58 m above sea level,** as the [water board's sign](https://www.hdsr.nl/publish/pages/114775/infobord_muntsluizencomplex_utrecht.pdf) at the Munt locks says. The reader takes one level for a whole town, and the Vecht and the Amsterdam-Rhine Canal are about a meter lower. So houseboats there can be drawn up to a meter too low.
- **Medieval churches come out as one flat block.** They have many roofs, so no simple roof fits. `site/scripts/art/utrecht-churches.mjs` turns each of 3DBAG's roof planes into a section with a slope, for nine churches. It works for any church in the country: add its map id and run it.
- **Churches without a recorded color would be pale stone.** Nearly all of them are brick here, so the city file gives those a brown brick, which is an estimate.
- **A height can belong to the low part of a building.** Westraven's tower is 85 m tall, and its page said 13.6 m, the height of the offices around it. `buildings/w169529715.json` corrects it.
- **Galaxy Tower isn't drawn.** The map still calls it a construction site, so `npm run new` leaves it out. Build again when it is finished.
- **Building again takes the models off.** After `npm run new`, run `node site/scripts/art/utrecht.mjs FOLDER` once more, and `utrecht-rails.mjs` for the tracks.
- **Four homes and a houseboat with a person's name keep it to themselves.** They are in `"private"` in `place.json`.

## Railways

- **Many tracks here run on banks, 3 to 6 m above the streets.** OpenStreetMap doesn't say so and the map is flat, so `npm run trains` laid them on the ground, right through the garage and shops under Vaartsche Rijn station. `site/scripts/art/utrecht-rails.mjs` lifts them to the height of the bare ground in the laser scan AHN4. Run it after each `npm run trains`. It needs only a place's center and folder to work for another flat Dutch town.
- **The scan is empty under a bridge, or sees the ground far below it.** So dips shorter than 80 m along a track are filled from both sides.
- **16 small buildings and bridge piers stand under the tracks.** 3DBAG measures up to the platform roofs above them, so they came out 8 to 14 m tall. The same script draws each as a block that ends below the deck. Their own heights aren't known.
- **Utrecht Centraal was one block 62 m tall.** Only its office tower is that high. `buildings/w362826547.json` draws the tower, and the hall 16 to 28 m tall that stands over the tracks.
- **The map says `covered=yes` where tracks run through a building.** `buildings/w300110632.json` leaves a passage for the tram at the university. The railway museum's halls keep their walls, so its sidings run straight through those.
- Trains, how often they run and the heights of bridges are estimates.

## Landmarks

- **The Dom Tower and the Dom Church are two buildings,** with an open square between them where the nave stood. Each has its own model, so people can walk across the square and through the gate under the tower.
- **The Dom Tower is 112.32 m tall,** as [its own website](https://www.domtoren.nl/het-verhaal/) says. One newspaper gave 113.4 m after the restoration of 2019 to 2024, and we found no second source for that.
- **The Rietveld Schröder House is five plain blocks.** Its architect died in 1964, so the rights described in `BUILDING.md` still run. We first drew its balconies and colored posts, then took them out, because they are the design itself. De Inktpot's architect died in 1952.
- **The flying saucer on De Inktpot is left out,** because it is a work of art by a living artist.
- **Rijn en Zon's sails are 24.9 m across** ([Wikipedia](https://nl.wikipedia.org/wiki/Rijn_en_Zon)). They turn, so the mill's page has no height.
- **Photos we compared with,** all from Wikimedia Commons:
  - The Dom Tower by [Iiwikii](https://commons.wikimedia.org/wiki/File:De_Dom_van_Utrecht_na_de_restauratie_in_2024.jpg) (CC0), [HenkvD](https://commons.wikimedia.org/wiki/File:Domtoren_2024.jpg) (CC BY-SA 4.0), [Johan Bakker](https://commons.wikimedia.org/wiki/File:36075_Domtoren.jpg) (CC BY-SA 4.0) and [Victor van Werkhooven](https://commons.wikimedia.org/wiki/File:2012_Domtoren_Utrecht.jpg) (CC BY 3.0).
  - The Dom Church by [HenkvD](https://commons.wikimedia.org/wiki/File:Domkerk_2024_gezien_vanaf_de_Domtoren.jpg) (CC BY-SA 4.0), [ArjanH](https://commons.wikimedia.org/wiki/File:Domkerk_Utrecht_03May14.jpg) (CC BY-SA 3.0), [pepijntje](https://commons.wikimedia.org/wiki/File:Dom_vanuit_het_zuidoosten.JPG) (CC BY-SA 3.0) and the [Cultural Heritage Agency](https://commons.wikimedia.org/wiki/File:Dom,_gezien_vanuit_het_zuiden_-_Utrecht_-_20231815_-_RCE.jpg) (CC BY-SA 4.0).
  - De Inktpot by [Johan Bakker](https://commons.wikimedia.org/wiki/File:46955_Hoofdgebouw_I,_Hoofdgebouw_II_en_Hoofdgebouw_III_(De_Inktpot).jpg) (CC BY-SA 4.0), [Jip Bosch](https://commons.wikimedia.org/wiki/File:De_Inktpot.jpg) (CC BY-SA 4.0) and the [Cultural Heritage Agency](https://commons.wikimedia.org/wiki/File:Voorgevel_-_Utrecht_-_20235288_-_RCE.jpg) (CC BY-SA 4.0).
  - Rijn en Zon by [FaceMePLS](https://commons.wikimedia.org/wiki/File:Molen_-_Adelaarstraat_Utrecht.jpg) (CC BY 2.0), [De Kolonel](https://commons.wikimedia.org/wiki/File:Molen_Rijn_en_Zon_Utrecht.jpg) (CC BY-SA 4.0) and [Mark Ahsmann](https://commons.wikimedia.org/wiki/File:2013-04-01_Utrecht_30.JPG) (CC BY-SA 3.0).
  - The Rietveld Schröder House by [Steven Lek](https://commons.wikimedia.org/wiki/File:Rietveld_Schr%C3%B6der_House.JPG) (CC BY-SA 4.0) and [Husky](https://commons.wikimedia.org/wiki/File:Rietveld_Schr%C3%B6derhuis_HayKranen-10.JPG) (CC BY 3.0).
  - Nothing was traced or copied from them.

## What is estimated or left out

- The low wharves and cellars along the Oudegracht are missing. The map can only cut into the ground where it has hills, and this one has 11 m of relief. The canal lies at street level, as in Amsterdam.
- Windows, tracery, ornaments and colors of the four models are estimated from the photos.
- The nine old churches have no windows. Their brick color is estimated from photos on Wikimedia Commons by [Pepijntje](https://commons.wikimedia.org/wiki/File:Buurkerk_Utrecht.JPG) (CC BY-SA 3.0), [Michielderoo](https://commons.wikimedia.org/wiki/File:18297-Pieterskerk.JPG) (CC BY-SA 3.0 nl), [Fnorp](https://commons.wikimedia.org/wiki/File:Utrechtnicolaikerk.jpg) (CC BY-SA 3.0) and [HenkvD](https://commons.wikimedia.org/wiki/File:Utrecht_-_Sint_Catharinakathedraal_RM36264.JPG) (CC BY-SA 3.0). For the Willibrordkerk it is a guess.
- TivoliVredenburg, Utrecht Centraal, Stadskantoor and other new buildings keep the simple shapes that 3DBAG gives them, because of the architects' rights described in `BUILDING.md`.
