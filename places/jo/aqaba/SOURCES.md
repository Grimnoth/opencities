# Aqaba

Accessed 2026-12-28. The models are original procedural geometry. The drawings use mapped footprints, published measurements and estimates of architectural proportions and color. No photograph was traced, adapted into a texture or included in the map. The visitor credit links to the original drawing code. The licenses below describe the reference photographs.

## Wikimedia Commons photographers

The file links below give the original descriptions and licenses.

- Senia L, *View of Aqaba 1*, and Michael Goodine, *Aqaba Fort* ([CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)).
- Freedom's Falcon, *Aqaba Castle Palm trees and Flagpole* and *Aqaba Mosque JO*, Oyoyoy, *Aqaba flagpole 2013*, and Tarek7, *Ayla01* and *Ayla02* ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)).
- Bel Adone, *Early church of Aqaba02* (public domain).

## Gulf and hills

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The [city node](https://www.openstreetmap.org/node/798842911) supplies population. Roads, footprints, beaches, piers and trees come from [Geofabrik's Jordan extract](https://download.geofabrik.de/asia/jordan.html). To close the coastline around the north end of the Gulf, include coastline ways and their nodes from the [adjacent extract](https://download.geofabrik.de/asia/israel-and-palestine.html). Use matching snapshots. Terrain comes from [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The palette approximates the cream roofs and dry hills in [View of Aqaba 1](https://commons.wikimedia.org/wiki/File:View_of_Aqaba_1.jpg) (CC BY 2.0).

```sh
osmium tags-filter israel-and-palestine-latest.osm.pbf w/natural=coastline -o coast.osm.pbf
osmium merge coast.osm.pbf jordan-latest.osm.pbf -o gulf.osm.pbf
npm run new -- "Aqaba, Jordan" --at "29.531,35.0135" --reach 3900 --extract gulf.osm.pbf
node site/scripts/art/aqaba.mjs balwahidi
```

Keep the saved view, walk, local style, credits and tour when rebuilding.

## The tour

- **Aqaba Castle**. [Way 106995824](https://www.openstreetmap.org/way/106995824) gives a roughly 56 m square curtain, three projecting corner towers and a gate to the north. [Aqaba Fort](https://commons.wikimedia.org/wiki/File:Aqaba_Fort.jpg) (CC BY 2.0) shows the paired drums, arrow slits and arch. Wall heights around 7 m above the courtyard, a 10 m gate, internal bays and colors are estimates. Ground rises about 3.8 m across the eastern approach relative to the center. The courtyard is raised 4.2 m above center ground to clear that rise. The walls extend 5 m below center ground.
- **Aqaba Flagpole**. [Node 1507836211](https://www.openstreetmap.org/node/1507836211) in [Great Arab Revolt Plaza](https://www.openstreetmap.org/way/1072067990). [Technical data](https://en.wikipedia.org/wiki/Aqaba_Flagpole) gives “Pole height : 130 meters”, “103 inches” at the bottom and “42 inches” at the top. The map lists 132 m. We used the technical figure for the shaft, with a separate estimated 2 m pedestal and simplified circular paving. Two arcs of palms follow the plaza. Their number, spacing and heights are estimates from [Castle palms](https://commons.wikimedia.org/wiki/File:Aqaba_Castle_Palm_trees_and_Flagpole.jpg) (CC BY-SA 3.0). The mast stands bare under the project's flag rule. [Photo reference](https://commons.wikimedia.org/wiki/File:Aqaba_flagpole_2013.jpg) (CC BY-SA 3.0).
- **Sharif Hussein bin Ali Mosque**. [Way 93325184](https://www.openstreetmap.org/way/93325184) gives the rotated main hall and narrower extension. [Aqaba Mosque JO](https://commons.wikimedia.org/wiki/File:Aqaba_Mosque_JO.jpg) (CC BY-SA 3.0) shows the dome grouping. The 12 m roof, 27 m central dome apex and 48 m minaret, including their positions, are visual estimates in a simple massing model.
- **Ayla**. Position and orientation from [way 107234118](https://www.openstreetmap.org/way/107234118). The [Wikidata label](https://www.wikidata.org/wiki/Q407451) has coordinates several kilometres away. [Aqaba history](https://en.wikipedia.org/wiki/Aqaba) describes a historical rectangle of “170 by 145 metres” with walls “2.6 metres (8 ft 6 in) thick”. The visible enclosure is shortened to about 158 by 136 m to fit the mapped excavation. [Ayla 01](https://commons.wikimedia.org/wiki/File:Ayla01.jpg) and [Ayla 02](https://commons.wikimedia.org/wiki/File:Ayla02.jpg) (both CC BY-SA 3.0) show surviving low masonry. The two crossing streets, interrupted walls, chambers and tower stubs are schematic. Remnant heights of roughly 0.5–2.5 m are estimated. Each corner follows the slope with buried footings.
- **Aqaba Church**. [Way 486154423](https://www.openstreetmap.org/way/486154423) covers the site. [Aqaba Church](https://en.wikipedia.org/wiki/Aqaba_Church) describes an east-west basilica with a rectangular apse measuring “85 feet (26 m) by 53 feet (16 m)”. The reported “walls up to 4.5 metres” refer to excavation. The model estimates current wall heights at about 1–2.4 m and simplifies the aisle divisions from [Early church of Aqaba 02](https://commons.wikimedia.org/wiki/File:Early_church_of_Aqaba02.jpg) (public domain). Each wall follows the local ground.
