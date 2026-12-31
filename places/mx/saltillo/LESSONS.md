# Saltillo

To rebuild, run

    npm run new -- "Saltillo, Coahuila" --at "25.4216,-100.9997"
    node site/scripts/art/saltillo.mjs .cache/saltillo

and put the three models back with `npm run landmark` if their shapes changed.

- **OpenStreetMap has about 1,500 buildings here, and Overture 219,000 more.** Without Overture's outlines nearly every neighborhood stood empty.
- **Google's satellite heights are in the list `87_EPSG_32614_2023_06_30.json`, zone 14.** The list that begins with 85 has the same zone and stops farther south, so every height came back empty without an error. Look at how many heights are recorded after a build.
- **They fit here.** 44 buildings with two floors on the map typically read 5.7 m, and one with 10 floors 42.5 m. Torrelit, published as 73 m, reads 63 m, probably because its pointed top is small.
- **Heights in `scene.json` are in half meters.** Halve them before you compare them with a published height.
- **Torre Vita and Torre Moranta are newer than those heights.** Both were finished after 2023, so they may be missing or too low.
- **The cathedral is on the map twice.** Way 89826767 is the building and has no name. Way 89826772 has the name, covers the whole lot and isn't a building. The model stands on the first.
- **Published heights of the cathedral disagree:** 77 m without the cross (INAH), 81 m with it (UNAM), and 71.25 m in a local newspaper. A photo with a known lens, scaled by the width of the front on the map, comes closer to 81 m. The tower's base is drawn about 15 m wide, as in the photos. On the map it is 12.5 m.
- **The Ateneo Fuente is the unnamed way 180616456.** Its name is only on a point beside it.
- **The street in front of the cathedral is about 4 m lower than the middle of the building,** so the model is lowered by that much, and its foundations reach deeper than they look.
- **October 12, 2026 was a clear day for Sentinel-2,** at the end of the rains. The city lies on the seam of two tiles, and 14RKP holds all of it.
- **No openly licensed photo of the outside of the Museo del Desierto was found,** so it keeps its plain shape.
- **The Rectoría stands beside the Ateneo Fuente, way 180617640.** Its porch is open on three sides.
- **The Rectoría has a simple shape on purpose.** The university says it [opened in 1968](https://www.uadec.mx/visita-y-conoce-los-edificios-que-forman-parte-del-patrimonio-arquitectonico-de-la-uadec/), and no source was found for its architect. The law's exception for works seen from public places names drawings, paintings, photos and audiovisual means ([article 148, VII](https://mley.mx/LFDA/articulo/148/)), but not 3D models, and a design is protected for 100 years after its author's death ([Wikimedia Commons' summary](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Mexico)). So it keeps its outline, height, plain arches and open porch, and leaves out the name, the shield and fine detail. It rests on one openly licensed photo, which shows no stairs, so those are missing too. This is our careful reading, not legal advice.
- **The Ateneo Fuente has a simple shape too, for the same reason.** It opened in 1933, and Zeferino Domínguez, who designed it, [died in 1966](https://vanguardia.com.mx/coahuila/saltillo/zeferino-dominguez-el-hombre-que-construyo-saltillo-MVVG3587759). It keeps its outline, heights, taller middle, wings and plain windows, and leaves out the shield, the stepped blocks, the ornaments and the decorated porch.
