# Lessons from Petra

- **OpenStreetMap's rock-cut facades are only small footprints.** The Treasury's outline is narrower than its facade. Widening it toward the proportions seen in openly licensed photos, with the estimate disclosed, makes its height and width look much less like a tower.
- **Several famous sights are not buildings in OSM.** `building=ruins` sights such as the Great Temple are deliberately left out of the drawn scene. All five landmarks are drawn procedurally in `site/scripts/art/petra.mjs` and added with `addLandmark`; invisible `shape` blocks are only a fallback when no real model exists.
- **The hills are smooth at canyon scale.** The Siq and rock walls lose their sharpness at the terrain grid's resolution. Rock-cut masses need to reach well below the local ground so the terrain can intersect them instead of leaving them floating. Check the opening view and walking height separately.
- **One heading cannot show both rock faces.** The Treasury faces northeast and the Monastery southwest. Set each landmark’s `facing` to the direction a visitor looks toward the carving, clockwise from north. Check its direct link as well as the tour.
- **Regenerated models can look unchanged because of browser caching.** Static place files are cached; clear the visible browser's cache or hard-reload before deciding that a geometry change did not draw.
