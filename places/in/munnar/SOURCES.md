# Sources for Munnar

- **OpenStreetMap contributors** (ODbL-1.0, https://www.openstreetmap.org/copyright): buildings, roads, water, tea and forest, names, and the heights of the peaks.
- **OpenGeoHub, GEDTM30 v1.2** (CC BY 4.0, https://zenodo.org/records/18887460): bare ground.
- **Terrain Tiles** (https://github.com/tilezen/joerd/blob/master/docs/attribution.md): the mountains beyond the map, and the slopes that the picking paths follow.
- **Overture Maps Foundation**, from Microsoft Global ML Building Footprints (ODbL-1.0) and Google Open Buildings (CC BY 4.0, also offered under ODbL-1.0): houses that OpenStreetMap doesn't have. Outlines on a road or in water are left out: `packages/opencities/src/builder/cities/data/in-munnar-misplaced.json`.
- **Copernicus Sentinel-2**, `S2A_MSIL2A_20240207T051001_R019_T43PGM_20240207T101743`, February 7, 2024, contains modified Copernicus Sentinel data 2024: the ground's colors, and where tea and forest grow.

## Landmarks

`site/scripts/art/munnar.mjs` (MIT) draws them. No photo was copied or traced.

- **Mattupetty Dam** (`w44141031`): line from OpenStreetMap, outlines of the powerhouse and one valve house from Overture. The Kerala State Electricity Board's sign at the dam gives 237.75 m of length, a full lake at 1,599.59 m, a road at 1,600.20 m and three radial gates (https://commons.wikimedia.org/wiki/File:Mattupetty_Dam_-_%E0%B4%AE%E0%B4%BE%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B5%81%E0%B4%AA%E0%B5%8D%E0%B4%AA%E0%B5%86%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B4%BF_%E0%B4%85%E0%B4%A3%E0%B4%95%E0%B5%8D%E0%B4%95%E0%B5%86%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B5%8D-2.jpg, കാക്കര, CC BY-SA 3.0). The slope, the gates, the overflow, the powerhouse's height and the ground at the foot were measured from the first two photos below, scaled by the powerhouse's outline, good to about 2 m. How far each end reaches into the hillside, and how high the streets at both ends are, are estimates:
  - https://commons.wikimedia.org/wiki/File:Mattupetty_Dam_Area_151503.jpg, Rameshng, CC BY-SA 3.0
  - https://commons.wikimedia.org/wiki/File:Mattuppetty_Dam_-_%E0%B4%AE%E0%B4%BE%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B5%81%E0%B4%AA%E0%B5%8D%E0%B4%AA%E0%B5%86%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B4%BF_%E0%B4%85%E0%B4%A3%E0%B4%95%E0%B5%8D%E0%B4%95%E0%B5%86%E0%B4%9F%E0%B5%8D%E0%B4%9F%E0%B5%8D-4.JPG, കാക്കര, CC BY-SA 3.0
  - https://commons.wikimedia.org/wiki/File:Mattupetty_Dam_-_panoramio.jpg, Jaseem Hamza, CC BY 3.0
  - https://commons.wikimedia.org/wiki/File:Mattupetty,_Kerala_685616,_India_-_panoramio_(6).jpg, Raman Patel, CC BY 3.0
- **Anamudi** (`n5224499201`): 2,695 m on OpenStreetMap. The rock slabs are a typical pattern on the steepest sides, after https://commons.wikimedia.org/wiki/File:View_of_Anamudi_from_Rajamala,_Munnar.jpg, Jiths, CC BY 2.0.
- **CSI Christ Church** (`w1597414133`): outline from OpenStreetMap, which lacks the tower and the south arm. Heights and the missing parts were measured from photos by Pinakpani, September 2, 2026, CC BY 4.0, good to about 1 m:
  - https://commons.wikimedia.org/wiki/File:Munnar_CSI_Christ_Church.jpg
  - https://commons.wikimedia.org/wiki/File:C.S.I.Christ_Church_at_Munnar_in_Kerala_06.jpg
  - https://commons.wikimedia.org/wiki/File:C.S.I.Christ_Church_at_Munnar_in_Kerala_09.jpg
