# Lessons from Brisbane

- **After every `npm run new`, run the art scripts again,** in the order at the end of this page. `npm run new` draws the bridges flat, takes the names off the Gabba and the Wheel, and moves the ground under the models. A model with its own file in `models/` stays, so with the same ground and the same map only the bridges, `road-facts`, the canopies, the lights and the trees have to run. The sizes are in the scripts, so change those and not the files they write.
- **Queensland's own aerial photos may not be used commercially**, so the ground is a satellite picture. Nearly every other set of the state and the council is under CC BY 4.0. Read the terms of each one.
- **Pick a dry day for the trees and a green day for the ground.** After the summer rain the lawns were as green as the trees, and the City Botanic Gardens became a forest. So `greenery` reads a day in September, at the end of the dry winter, and the picture of the ground is from April. The lawns of the Botanic Gardens, New Farm Park and Anzac Square are watered all year, so under `open` the satellite adds no trees there. Woods on the map still fill, as the groves in the gardens should. `cleared` also stops those, for the lookout and for the Great Court at St Lucia, where a mapped wood covered part of the lawn.
- **A wood on the map closes the view from a lookout.** The map draws one wood over the whole top of Mt Coot-tha, with the terrace and the car park in it, and people saw only trunks. `cleared` in the city's file keeps trees off the terrace and the slope below it.
- **Whole suburbs had streets and no houses on the map.** Overture has them, from outlines that a computer found in aerial pictures. Without them Hawthorne, Ashgrove and Bulimba were empty lawns.
- **The wooden houses make the suburbs look like Brisbane.** The style `queenslander` in `houses.json` gives them stumps, a veranda, stairs and a tin roof, most with a gable and some with four slopes that meet in a point. The council's areas of old character say how common they are, not which house is one. `ownHouses` keeps the true outlines near the center. A block of joined houses gets the paint, the tin roof and the stumps, but no door or stairs, because it stands for several houses. Without the style, those blocks turned whole streets into brown brick.
- **Each small house costs a little, and there are 120,000.** `lighter` joins the smallest, and the ground has a point every 25 m and not every 20 m. With them the city stays under the limit of 250 MB of graphics memory. A detail on every house soon adds up. A detail on one bridge doesn't.
- **Look for towers under the wrong number.** The map often gives a whole site the height of its low podium, and the tower is a second outline inside it. Sort by the tallest part of each building, then compare the list with the Skyscraper Center by address. A search for buildings over 100 m missed 480 Queen Street and 80 Ann Street. Two published heights turned out to be the highest floor and not the top.
- **Leave out what isn't finished.** Waterfront Brisbane, 240 Margaret Street and the fifth tower of Queen's Wharf were still being built in December 2026. Waterfront Brisbane shows its building site, and the others are empty or keep what stood there. The Skyscraper Center calls [a tower of The Oscar](https://www.skyscrapercenter.com/building/the-oscar-tower-a/47240) completed in 2025, but its [developer](https://www.meriton.com.au/residential-buy/the-oscar/) still gives 2029 to 2030, so the old building w48850874 stands there until the map changes. Two finished towers were still tagged as construction on the map, so `completed` in `place.json` lets them in.
- **A roof that spans several buildings needs one level.** The Sky Deck lies over four buildings, and each stands on ground of another height. Work out one height from all of them, or the ends don't meet.
- **Awnings make a Brisbane shopping street.** The map has the covered footpaths as `covered=yes`, so `brisbane-awnings.mjs` and `brisbane-canopies.mjs` draw the roofs over them. Keep each model within 500 m of its own spot, and split a long street.
- **Walk through every open building.** A wall in a model also stops the visitor. The paths under Queen's Wharf, around the Gabba and between the museum and the gallery were closed at first, and nothing but a walk showed it.
- **Look for people's names on houses.** Some homes on the map carry the name of a person. `private` in `place.json` keeps them off.
- **Bridges:** measure a deck against the same triangles of ground that the viewer draws. On a grid of 25 m a landing can lie a meter over the bank that a survey shows. Keep the ends and the direction of each road when you raise it, or `road-facts` loses its lanes.
- **Look at the Story Bridge from the southwest or the northwest.** The light on every map comes from the south, so the east side is in shade in the afternoon. At sunrise it glows from Wilson Outlook.
- **Compare the map with street photos from the same spot.** Look closely at the first 20 metres above the street. Steps, terrace walls, handrails, awnings, trees and stone colours are often what make a place recognisable.
- **Follow each track through the station.** A footprint across a railway may be a concourse. Check the space for the train and its overhead wire against the underside, walls and supports of every crossing.
- **A boardwalk can turn into a street.** The road pass drew the New Farm Riverwalk and the walks at Customs House and the Botanic Gardens in asphalt with lanes. `bne streets` lists them as paths and takes out the road under them. Look along both banks for more after rebuilding the roads.
- **Check the ground along both kerbs.** A low sample in a building lot can pull a whole street into a pit. A satellite lawn across the middle of the street can hide both footpaths. Inspect the street in both directions and check the adjoining doors and trees again after changing the ground.
- **A tree in the wrong spot hides more than a missing building.** The satellite put typical trees on two paved plazas, and they covered 443 Queen Street and a church. `felled` in `brisbane-planting-*.mjs` takes them off, and `planted` puts figs, palms and pines where they stand.
- **Paving must lie above the viewer's own sidewalks.** Along a street through a square the viewer draws raised sidewalks, which showed as tan strips through our paving. The paving now lies just above them, with floors that a visitor walks on.
- **A white ceiling comes out dark blue.** The viewer darkens faces that look down. Under 443 Queen Street a light stone material close up came nearest to the bright ceiling.
- **Make room before you add.** Aim for 2.5 MB for the opening view. More detail costs both download time and graphics memory. Compare pictures of the suburbs before and after simplifying joined houses and dividing satellite greenery into smaller patches. Run `npm run speed` as well as `npm run check`.
- **A plain building can change color when `--most` or `lighter` changes,** so give a building its own file if its color matters in a street view.
- **Next to try:** Queensland has an open laser scan on [ELVIS](https://elevation.fsdf.org.au/), which would give every house its own height and each tree its place. It has to be ordered with an email address.

## Build it again

Run this in Bash from the root, and keep `place.json` and `bridges/`.

The satellite finds many more trees than the map can draw. Brisbane gives the woods at Mount Coot-tha and four inner suburbs first pick of the 128,000 crowns. Run `bne groves` before drawing the covered walks to keep the extra crowns off streets and out of houses. It leaves mapped and hand-planted trees alone.

Bare ground between white roofs looked like sand, because one satellite pixel covers 10 m. Run `bne ground` before `bne lighter`. It reads infrared light from the same day and paints yards, paving and roads into the satellite pictures. A painted picture carries a note and is not painted twice. To start again, delete `far.webp` and run `npm run new`.

Two walls in exactly the same place flicker when the camera moves. This happened where a glass tower was drawn on the same outline as the stone floors inside it. `bne seams` finds such walls and moves the one behind 10 cm into its building. Run it after every script that draws buildings, and before `bne lights`, because lit floors follow the walls.

Run `bne lighter` last. It joins lawns along the seams of the satellite squares and skips lawns already inside larger parks. It also makes the phone pictures from the full-size ones. Keep the picture beyond the city at its original size for the view from Mount Coot-tha.

```sh
set -e
unset DRAW_ONLY
export BY=jernejk
p=places/au/brisbane
f=.cache/Brisbane.osm.pbf
d=.cache/bne
mkdir -p $d
a=site/scripts/art/brisbane
bne() { node "$a-$1.mjs" "${@:2}"; }
npm run new -- "Brisbane, Queensland" --at=-27.4690,153.0290 --reach 7500 --most 42000 --extract $f
bne bridges-taylor $p $d
npm run roads -- $p --extract $f
bne streets $p
npm run bridges -- $p
bne bridges $p $d
npm run road-facts -- $p --extract $f
bne towers --quay "$d/quay.glb"
npm run landmark -- $p "$d/quay.glb" --building w64143008 --at=-27.467868,153.018582 --by "$BY" --name "205 North Quay" --license MIT --source "https://github.com/william-wei-zhu/opencities/blob/main/$a-towers.mjs" --notes "The tower has a published height of 150.8 m. Its footprint and colours are estimated from the mapped construction lot and an open photo."
bne towers
bne heritage $d
bne heritage-sections
bne heritage-grounds $d
bne suburbs $d
for s in cliffs culture ferries frame grounds pitches park parkland river track wharves wheel
do bne southbank-$s
done
bne houses
bne awnings
bne mall $f
bne mall-fronts
bne adelaide-cliff
bne adelaide-awnings
bne squares $f
bne squares-fronts
bne riverside $d
bne gardens
bne groves
bne canopies
bne seams $p
bne lights $p $d
bne heritage-trees
node packages/opencities/bin/opencities.mjs famous-trees $p
bne planting
bne southbank-frame lookout
bne benches
bne wharves-grounds
bne ground
bne lighter
npm run ready -- au/brisbane
```
