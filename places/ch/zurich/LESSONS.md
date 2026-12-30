# What we learned building Zurich

- **Zurich:** the first city read with `builder/switzerland.mjs`. What it taught us:
  - **The survey office shares everything we need for the whole country,** at 0.5 m for heights and 10 cm for photos, free for any use with its name beside it. The reader only fetches the parts of each file that it needs. For another town, write a file in `builder/cities/` with a `box`, as `ch-zurich.mjs` does.
  - **The newest photo isn't always the best one.** The photo of 2025 was taken in early spring, with bare trees. The one of May 2022 has leaves, true blue-green water and no seams, so the ground and the roofs use it. `before` picks the year, and each region was flown in other months, so look before you choose. The bare trees of 2025 still help: what is green then is a conifer.
  - **A list of 100 million heights is too long for `Int16Array.from`.** Node stopped with "invalid array length" at a reach of 6 km. A plain loop works.
  - **Most of the city didn't fit at first.** At 6 km, only 26,000 of 65,919 buildings were drawn. With a reach of 5 km and `--most 44200` nearly all of them are.
  - **Thin spires get lost in a scan.** The builder reads the eaves of a church as its height when the map says nothing about its tower. The four old churches have models of their own for that reason.
  - **Old clay roofs are hardly red from the air.** In the photo, the brown roofs of the old town are only 3% more red than green and 10% more red than blue. The shared rule was made for bright clay and painted them gray, so `switzerland.mjs` has its own.
  - **A big building with a tower or a dome comes out as a block.** The museum, the opera house, the ETH main building, the Wasserkirche and the lookout tower have files in `buildings/` for that reason. Lay the scan and the aerial photo side by side with a grid in meters, and the corners, eaves and ridges of each wing can be read off. The scan misses the thin lookout tower, so its shape comes from the map and a photo.
  - **A river between walls needs finer ground.** The Limmat runs 2 to 4 m below the streets. With a height every 20 m, the water climbed up to the quays like a ramp. `finer` in `ch-zurich.mjs` has a height every 2.5 m along the river and the lake's quays, read with `swissFine`.
  - **Measure the water's level too.** With `calm`, the lake and the river first lay 8 m too low, because joined water takes the height of its lowest end, and the Limmat drops on its way out of the city. The survey has the right levels, so `calm` is off. Only at the Rathausbrücke and the Quaibrücke, which it keeps as ground, did the river rise to the bridge. `basins` keeps it at 405.7 m there.
  - **The Rathausbrücke is missing on purpose.** OpenStreetMap says that it is being rebuilt until 2028, so only the temporary bridge beside it is drawn. The photo of 2022 still shows the old one, faintly, on the water.
  - **The landmarks with models come from `site/scripts/art/zurich.mjs`.** `npm run new` takes them off the map, so run `node site/scripts/art/zurich.mjs OUT_FOLDER` after it.
  - **Still missing.** Nobody has drawn the country's postboxes, buses and taxis yet, so there are no postboxes, and the traffic is the usual mix. Trams are left out in every city. The city shares a register of its trees under CC0, but its server didn't answer, so the kinds of trees come from OpenStreetMap and the photos.
  - **A photo of a building may be shared, a copy in 3D may not.** The law lets anyone share pictures of works that stand in public, but only if they aren't three-dimensional (article 27, as [Wikimedia Commons explains it](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Switzerland)). So only old buildings have detailed models, and the museum's new wing and the lookout tower are plain shapes. Newer art in them, such as windows and bronze doors, is left out.

## Photos behind the models

All from Wikimedia Commons, looked at for windows, ornaments and colors, and not copied:

- **Grossmünster:** "Grossmünster - Limmatquai - Wühre 2018-09-05 15-58-02.jpg", "Das Grossmünster in Zürich (2013).jpg" and "Church towers of Grossmunster SL41 21R20L small.jpg" (CC BY-SA 4.0), "Grossmünster - Kirchgasse 2010-09-04 15-24-20 ShiftN.jpg" and "Grossmünster - Grossmünsterplatz - Kirchgasse 2012-10-06 12-50-45.JPG" (CC BY-SA 3.0), "7472 - Zürich - Grossmünster.JPG" (CC BY-SA 2.5).
- **Fraumünster:** "Fraumünster - Limmatquai 2011-08-10 11-46-16.jpg", "Fraumünster - Münsterhof 2010-08-27 18-21-58 ShiftN.jpg", "Fraumünster - Münsterbrücke - Grossmünsterplatz 2012-10-06 12-42-37 ShiftN.jpg" and "Fraumünster - Paradeplatz 2011-08-01 16-34-56 ShiftN.jpg" (CC BY-SA 3.0), "7193-7194 - Zürich - Fraumünster.jpg" (CC BY-SA 2.5), "Esterno Fraumünster, Zurigo 01.jpg" (CC BY-SA 4.0).
- **St. Peter:** "Zürich St. Peter Turm 912.jpg" and "Zürich St. Peter Turm 913.jpg" (CC BY-SA 4.0).
- **Predigerkirche:** "Predigerkirche aussen.jpg", "Predigerkirche in Zürich.jpg" and "Predigerkirche und Universität Zürich.jpg" (CC BY-SA 4.0).
- **Swiss National Museum:** "Swiss National Museum (LandesMuseum) in Zurich ( Ank Kumar ) 08.jpg" (CC BY-SA 4.0).
- **Zurich Opera House:** "CH Zürich, Opernhaus 001.jpg" (CC BY 4.0) and "Ansicht vom neu gestalteten 'Sechseläutenplatz' auf das Opernhaus in Zürich 2013-08-31 18-32-35.JPG" (CC BY-SA 3.0).
- **Wasserkirche:** "Grossmünster - Helmhaus-Wasserkirche - Wühre 2010-08-31 16-22-56 ShiftN.jpg" (CC BY-SA 3.0).
- **ETH Zurich Main Building:** "ETH-BIB-Zürich, ETH Zürich, Hauptgebäude (HG), Fassade West-Ans 03772.tif" (CC BY-SA 4.0), which is black and white.
- **Uetliberg Lookout Tower:** "Aussichtsturm auf dem Uetliberg.jpg" (CC BY-SA 4.0) and "Aussichtsturm Uetliberg14082016.png" (CC BY-SA 3.0).
- **Colors of walls, roofs and water:** "7359-7361 - Zürich - View from Grossmünster.jpg" and "7380-7381 - Zürich - View from Grossmünster.jpg" (CC BY-SA 2.5).
