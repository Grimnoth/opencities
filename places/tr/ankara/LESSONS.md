# Ankara

Central Ankara (`39.922, 32.854`, reach 4,200 m) covers Anıttepe, Kızılay, Kavaklıdere, Çankaya north to Atakule, the Grand National Assembly complex, Ulus, and the Citadel quarter around the Museum of Anatolian Civilizations.

## Base map

Built from the Geofabrik Turkey extract (`turkey-latest.osm.pbf`) with `--extract` after Overpass returned busy errors:

```bash
npm run new -- "Ankara, Turkey" --at "39.922,32.854" --reach 4200 --extract .cache/turkey-latest.osm.pbf
```

The map draws 26,000 of 33,570 mapped buildings (443 recorded heights, 1,126 from floors, 24,431 estimated), 48,757 trees, 240 m of relief, and railway tracks and platforms (including metro/commuter lines). No official city border polygon was returned from OpenStreetMap, so roaming transitions halfway across overlaps. `npm run signs` hit an Overpass 504 during the initial run and can be retried later.

Turkey does not have postbox models in `engine/explore/postboxes.ts` yet, so no `postboxes.json` is generated.

## Style

`style.json` uses a local `ankara` palette calibrated from daylight Wikimedia Commons photos: cream, pale sand, and ochre plaster apartments, Anatolian pink-brown andesite stone, terracotta clay tile roofs on older quarters, dusty flat concrete roofs elsewhere, and semi-arid central Anatolian hillside tones.

## Landmarks

- **Anıtkabir (`w28241512`, `Q615404`)**: The OSM complex had 54 plain flat parts and a separate `w397750660` (`min_height=22, height=25`) parapet/roof slab that floated over the mausoleum because contributed building files only replace sections sharing the same ID. To keep it out across rebuilds without editing shared builder code, `packages/opencities/src/builder/cities/tr-ankara.mjs` defines a `roofs` hook for Ankara's bounding box that removes `way/397750660` in place from both `buildings` and `drawn` and returns `0` (so `addRecords` emits no source credit), covered by `packages/opencities/tests/tr-ankara.test.mjs`; the matching entry was also removed from `scene.json` (`parts`) and `street.json` (`raised`). The Ceremonial Plaza (*Tören Meydanı*) lies to the southwest (`-u` along the mausoleum's rotated axis), flanked by Aslanlı Yol to the northwest and the flagpole to the southeast. Because Turkey protects architectural works for 70 years after the last architect's death and its public-place exception covers drawings and photographs rather than 3D models, the contributed shape keeps the verified 22.8 m foundation-up height (Wikipedia) and Eskipazar travertine/lead colors with simplified massing: a plain main block and solid porch volume on its podium and three wide steps, without the 44 columns. Opening `view` and `walk` look northeast straight up the staircase across the Ceremonial Plaza.
- **Kocatepe Mosque (`r6276462`, `Q853935`)**: OpenStreetMap represents the mosque as a multipolygon (`way/422198754` outer, `way/422198755` inner courtyard) with a single flat 15.5 m part. For the same copyright reason, the contributed shape uses simplified massing keeping the verified 88 m minaret height, 48.5 m dome top, and limestone/lead colors: plain courtyard perimeter wings, one continuous plain prayer hall (`0–26 m`, removing the former 1 m gap below the upper hall), one plain central dome on a plain drum, and four plain minarets without small domes or balconies.
- **Atakule (`w681425145`, `Q753230`)**: The 125 m tower itself is mapped separately in OSM as `way/72079962` (`man_made=tower`, `building:part=yes`) without a standalone `building=yes` outline, so the base map drew only the 18.5 m Atrium shopping mall (`w681425145`). Because Ragıp Buluç (1940–2020) falls within Turkey's 70-year post-mortem architectural copyright rule, the contributed file uses simplified 5-section massing keeping the Atrium mall base, plain cylindrical shaft, plain upper drum, plain dome cap, and plain mast to 125 m centered on `way/72079962` (reference photo `File:Ankara_asv2021-10_img10_Atakule.jpg` is licensed under the Free Art License).
- **Museum of Anatolian Civilizations (`w363095473`, `Q754322`)** and **Grand National Assembly of Turkey (`w67624843`, `Q25907014`)** round out the five-stop tour. Note `Q25907014` refers specifically to the current parliament building rather than the institution (`Q274918`).
- **Ankara Castle (`Q206225`)** is a historic fortification whose walls and towers are not represented as a single building outline in `scene.json`.
