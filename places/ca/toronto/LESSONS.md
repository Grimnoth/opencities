# Toronto

- Lake Ontario is an OpenStreetMap water relation, so its shore has to continue past the edge of an inland map. The builder uses the complete lake relation for this place. Check the Inner Harbour, Gibraltar Point and the new Don River mouth after rebuilding. The harbour's vertical zero is 74.1 m CGVD2013, from Ontario LiDAR, and the map uses ground tiles for survey gaps.
- Toronto's 2026 massing release contains triangulated surfaces and some groups spanning towers and podiums. A group's highest height is a poor match for a broad podium. This build uses the more conservative 2025 LiDAR heights on matched lower footprints and checks prominent new or changed towers individually. The heights for One Bloor West and SkyTower represent the topped-out structures during construction, with simplified exteriors.
- Between Strachan and near Spadina, the typical bridge estimate put the Gardiner too close to the streets. The build samples the top of each carriageway in Ontario's surface raster and keeps the usual approach solver where the measured profile ends.
- The southern lake view should keep the CN Tower and the open Rogers Centre in the same frame. The five tour stops use their actual mapped locations. The tower and stadium are only 199 m apart, so a flight can register them together.
- The stadium playing field sits below the terrain around the bowl. The model and the pit share a 77.5 m field datum, and both remain visible through the open roof. The original poses load with the desktop and phone close-up models. The light model keeps the diamond at a distance.
- Casa Loma sits above Davenport Road near the northern edge. Moving the map center 278 m north and extending the reach to 3,975 m keeps the castle inside the playable area and retains the southern island shoreline. The opening camera still looks inland from the same point in the harbour. After rebuilding, check the castle against the LiDAR ground and reseat the Rogers Centre field.
- Billy Bishop's pavement and the Centre Island paths are fit to the scene's terrain triangles. When the map center or terrain changes, regenerate both with `site/scripts/art/toronto-airport.mjs` and `site/scripts/art/toronto-islands.mjs`, then place the resulting models on the rebuilt scene. Use the airport generator's `trees.bin` to keep its mapped trees and woodland while clearing the generic trees from the airfield grass.

Rebuild the map using the checked extract, then reseat the stadium against the rebuilt ground. The landmark authoring scripts are in `site/scripts/art/toronto-*.mjs`.

```sh
npm run new -- "Toronto, Ontario" --at "43.6455,-79.382" --reach 3975 --most 44200 --extract .cache/Toronto.osm.pbf
node site/scripts/art/toronto-stadium.mjs --reseat places/ca/toronto
npm run languages -- places/ca/toronto
npm run dev
```

The map is a December 2026 snapshot. Train movements, bridge profiles, building finishes, playing field elevation and the precise construction progress on individual floors are illustrative.
