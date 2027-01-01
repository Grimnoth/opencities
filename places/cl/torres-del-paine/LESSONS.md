# Lessons from Torres del Paine

To rebuild, run

    npm run new -- "Torres del Paine National Park" "--at=-51.02,-73.065" --reach 11000 --name "Torres del Paine"
    npm run woods -- places/cl/torres-del-paine
    sed -i '' -e 's/-50.9951126,-73.0866514/-51.0001,-73.095/' -e 's/"elevation":3050/"elevation":2884/' places/cl/torres-del-paine/sights.json
    sed -i '' 's/"Cerro Paine Grande",-3032,5541,3050/"Cerro Paine Grande",-4200,4430,2884/' places/cl/torres-del-paine/scene.json
    sed -i '' 's/"The mountains beyond the map"/"The mountains beyond the map, and the ground beside Cerro Paine Grande where Copernicus has a gap"/' places/cl/torres-del-paine/place.json

- **Correct Cerro Paine Grande after every build, and after `npm run languages` or `npm run ready`.** OpenStreetMap says 3,050 m, but a team [measured 2,884 m](https://publications.americanalpineclub.org/articles/12201217102) in 2011. Its point also lies about 800 m from the highest peak, which is where [Wikipedia's page on the range](https://en.wikipedia.org/wiki/Cordillera_Paine) has it. Those commands write the old number and point back into `sights.json`, and a build also into `scene.json`.
- **The usual heights are wrong here.** Terrain Tiles cut the highest of the Cuernos off 575 m too low and have a hole below the sea on Monte Almirante Nieto. NASADEM was worse. Copernicus GLO-30 is the best of the three, and `builder/cities/cl-torres-del-paine.mjs` uses it.
- **Radar can't see thin towers.** GLO-30 has none of the three Torres at their height, and a flat patch beside Cerro Paine Grande. The same file fills the patch from the usual heights and raises seven summits to their published heights. Their shapes between foot and top are estimates.
- **A round summit looks like a traffic cone.** The first try did. An uneven foot, and lifting the ridge that is already there instead of putting a cone on it, looks like a mountain.
- **A landmark's `shape` needs a part between its summits.** The tour measures how close people are to the nearest part. With only the three Cuernos, the flight stopped on the way and the stop never counted. The fourth part, along their ridge, fixed that.
- **Heights in a `shape` count from the map's own zero,** which is 23 m above the sea here.
- **The photo is from December 18, 2021,** a day without clouds over the map and with short shadows. Sentinel-2 pictures from before 2022 start at 0, not at 1000, so `range` does too.
- **The lakes can't get more turquoise from here.** The engine mixes the photo of a lake with one water color that all places share.
- **Estimated:** the share of the two southern beeches (80% lenga, 20% ñire) and the walls of most buildings.
- **The card needs a view of its own,** because the opening one cuts off the summits there: `ZOOM=1 VIEW="-51.0195,-73.004,352,4100,0.09" node site/scripts/pictures.mjs cl/torres-del-paine`.
