# Shiraz

What we learned while building `places/ir/shiraz`.

## Base map and reach

- Built from the shared Geofabrik extract (`iran-latest.osm.pbf`) centered at `29.615, 52.545` with `--reach 3500`. That single 7 km × 7 km frame captures Arg of Karim Khan, Vakil Mosque and Bazaar, Shah Cheragh, Nasir-ol-Molk Mosque, Tomb of Hafez, Quran Gate, and Eram Garden.
- The world's usual elevation model treated dense old-quarter roofs as ground around the Arg of Karim Khan (a 20 m swing from 58 m to 78 m across the courtyard). Adding `packages/opencities/src/builder/cities/ir-shiraz.mjs` with `ground: townGround, groundSource: GEDTM` leveled the courtyard to within 0.8 m (28.9–29.7 m above `low`).
- OpenStreetMap has few recorded heights here (122 recorded, 580 from floors, 23,126 estimated out of 23,828 buildings). Historic complexes such as Arg of Karim Khan, Nasir-ol-Molk Mosque, Vakil Mosque, and Shah Cheragh came out as plain ~22–26 m blocks in `scene.json` before custom `buildings/` files replaced them.
- Notice `scene.parts` holds several major mosques and shrines (including `r2982490`, `r1082540`, and `w741730189`), while `scene.buildings` holds `r1082541`, `w380807926`, and `w380807927`. Both feed `outlinesOf(scene)` in `check.mjs`.

## Landmark outlines and heights

- **Arg of Karim Khan (`r1082541`)**: the OSM multipolygon traces all four circular corner towers in its 56-point outer ring and encloses a 4-point inner courtyard. Wikipedia gives 12 m walls (3 m thick at the base, 2.8 m at the top) and 14 m circular corner brick towers. Modeling the four curtain walls, four stepped corner drums, lower interior courtyard wings, and the southeast entrance gatehouse opens up the central courtyard that the plain 23 m block had buried.
- **Nasir-ol-Molk Mosque (`r2982490`)**: unlike congregational mosques, this Qajar private mosque has **no central dome**. Its real OSM multipolygon gives the exact rotated courtyard perimeter; modeling the four enclosing arcades, the western winter Shabestan's seven stained-glass door bays, the northern Pearl Arch iwan with twin low turrets, the opposing southern iwan, and the central reflecting pool keeps the silhouette true. Overall height is omitted from `facts` because no official height page was opened.
- **Shah Cheragh (`w741730189`)**: modeled directly on the 9-corner shrine footprint with its turquoise-glazed drum, bulbous dome, entrance iwan, twin flanking minarets, and smaller rear dome. Overall height is omitted from `facts` because no official height page was opened.
- **Tomb of Hafez (`w380807926`)**: present in `scene.buildings` as a 12 m × 12 m square without a `facts.json` entry, so its name and Wikidata ID (`Q129479`) were added to `facts.json` and `place.json` for the tour.

## Privacy

- Three `building=house` entries carried personal names on OpenStreetMap. Their names were removed from `facts.json` and their ids were listed under `"private"` in `place.json` so rebuilds leave them out.
