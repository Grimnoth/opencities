# Lessons from building Khiva

- **Rebuild with** `npm run new -- "Khiva, Uzbekistan" --at "41.3783,60.3610" --reach 2500 --most 44200 --extract .cache/uzbekistan.osm.pbf`, using Geofabrik's extract of Uzbekistan. Then run `node site/scripts/art/khiva-landmarks.mjs places/uz/khiva`.
- **OpenStreetMap has 3,879 buildings here, mostly in and near the walled city.** Overture adds about 8,300 more houses, so the town no longer looks empty.
- **Many monuments are drawn with one floor.** Muhammad Amin Khan Madrasa has two in photos, so its model is taller than the map says.
- **OpenStreetMap has Islam Khodja Minaret at 45 m,** which is the height of its platform. The whole minaret is 56.6 m.
- **The landmarks stand close together,** because nearly everything that visitors come for is inside the walls. `npm run check` mentions it.
