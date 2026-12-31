# Angers

## Working from the survey

Keep the castle and cathedral on the fine terrain patches in `fr-angers.mjs`. A 16 m cell can straddle the courtyard and the bottom of the dry moat. Reading the ground model at 1 m spacing and letting the builder refine the steep banks keeps the base of each tower in the ditch. The castle drawing uses absolute elevations. Rebuild the ground before importing it.

The cathedral nave had a temporary cover in the surface survey. The transept gives a better guide to its roof pitch. At Saint-Jean the 10.8 m map height is close to the eaves. The east finial reaches 27 m. Across La Doutre, applying the full tower heights to the two neighbouring churches made a wall along the skyline. Their nave roofs are both around 27 m high.

## Rebuilding the models

The original build used the Pays de la Loire extract from Geofabrik. Replace the extract path below if needed. Keep the individual building drawings in `buildings/`, the style and the tour when refreshing the data.

```sh
npm run new -- "Angers, Pays de la Loire" --at "47.47135,-0.55770" --reach 4350 --most 44200 --extract .cache/pdl.osm.pbf
node site/scripts/art/angers-chateau.mjs places/fr/angers
node site/scripts/art/angers-cathedrale.mjs places/fr/angers
node site/scripts/art/angers-theatre.mjs places/fr/angers
node site/scripts/art/angers-hopital.mjs places/fr/angers
node site/scripts/art/angers-adam.mjs places/fr/angers
node site/scripts/art/angers-stade.mjs
node site/scripts/art/angers-verdun.mjs
node site/scripts/art/angers-statues.mjs places/fr/angers
node site/scripts/art/angers-mail.mjs places/fr/angers
node site/scripts/art/angers-roofs.mjs places/fr/angers .cache/pdl.osm.pbf
node site/scripts/art/angers-survey.mjs places/fr/angers .cache/pdl.osm.pbf
npm run roads -- places/fr/angers --extract .cache/pdl.osm.pbf
node site/scripts/art/angers-ponts-maine.mjs places/fr/angers
node site/scripts/art/angers-rails.mjs places/fr/angers .cache/pdl.osm.pbf
node site/scripts/art/angers-quais.mjs places/fr/angers
node site/scripts/art/angers-ponts-tram.mjs places/fr/angers .cache/pdl.osm.pbf
node site/scripts/art/angers-trees.mjs places/fr/angers .cache/pdl.osm.pbf
```

Check the OSM IDs before a refresh. The castle is the historic site `r6370229`. Its other outline `r6370230` and the buildings inside it are in the model's replacement list. The stadium is a single leisure area `w302691255` with separate buildings for the stands. The centre of the pitch provides a stable anchor for the four roofs.

Run the roads step after importing Pont de Verdun so that traffic follows its surveyed deck and the generic supports disappear. The city archives count eight openings. The hydraulic report counts eight piers. The drawing follows the archives for the openings and uses the report for the pier dimensions. See [the sources and remaining estimates](SOURCES.md).

## Measuring gables

After importing the landmarks, run the roof survey before rebuilding the roads. Use the same extract as the base map. The survey uses the longest wall and the projected extents the renderer sees, so it can also recognise a ridge across the short side. Roof shapes already specified in the extract, grouped buildings and individual edits take priority. The procedure and acceptance thresholds are in [SOURCES.md](SOURCES.md). Run it on a fresh city build to compare counts.

## Railways and tram platforms

Run `angers-rails.mjs` after the roads. It restores the two shared bridge decks, builds the mainline railway and adds low platforms along the mapped Irigo edges. The tram survey locates the decks and 82 platforms. Street trams and their tracks are not rendered.

## Roof survey and trees

The second survey covers the full sector. Use a fresh build for the two roof passes. When only colour changes, preserve the hipped roof that the viewer would have drawn. Use the same version of the IGN rasters throughout. The original ground grid is reused across tile boundaries.

Use plain walls on outbuildings and shelters tagged `building=roof`, `carport`, `garage`, `garages`, `shed`, `service`, `hut`, `greenhouse`, `barn` or `wall=no`. Keep the original base and roof profile. A raised roof on its own would float above the ground.

Run the tree pass once on the newly generated tree file. Its first entries are mapped trees. The rest were seeded by the builder. Keep the order and encoded shape when refining heights. Heights from OSM take precedence. Check that the inferred trunks stay off the tram corridor and either bank of the river remains clear of trees in open water.

## Southern roof measurements

| Plan | East, north (m) | Surface − ground (m NGF) | Roof levels (m) |
| --- | --- | --- | --- |
| [Maison médicale des spécialistes](https://www.openstreetmap.org/way/125991708) | 435480, 6712138 | 50.466 − 36.997 | 10.9, 13.5 |
| [Le Puits d'Émerveille](https://www.openstreetmap.org/way/125997479) | 435358, 6712192 | 43.775 − 39.020 | 3.4, 4.8 |
| [Résidence La Fayette III](https://www.openstreetmap.org/way/126908191) | 432329, 6712740 | 60.054 − 41.809 | 12.5, 15.5, 18.2 |
| [IRM/Scanner](https://www.openstreetmap.org/way/126914089) | 433328, 6711007 | 41.561 − 37.063 | 3.1, 4.5 |
| [Résidence Le Noailles](https://www.openstreetmap.org/way/126917015) | 432431, 6712809 | 61.308 − 41.326 | 16.4, 20.0 |
| [Fragonard](https://www.openstreetmap.org/way/126918695) | 431787, 6711271 | 46.214 − 27.318 | 13.6, 16.2, 18.9 |
| [Athéna](https://www.openstreetmap.org/way/126919612) | 431924, 6711342 | 72.197 − 28.547 | 40.8, 43.6 |
| [Fragonard](https://www.openstreetmap.org/way/126919922) | 431822, 6711222 | 48.824 − 27.337 | 13.5, 16.2, 18.9, 21.5 |
| [Résidence La Fayette II](https://www.openstreetmap.org/way/126921141) | 432320, 6712797 | 60.234 − 42.281 | 12.6, 15.5, 18.0 |
| [Résidence du Bon Repos](https://www.openstreetmap.org/way/126922101) | 433092, 6711861 | 59.007 − 36.874 | 19.6, 22.1 |
| [CPAM des Pays de la Loire](https://www.openstreetmap.org/way/126922309) | 433489, 6713524 | 66.562 − 37.595 | 2.0, 7.5, 10.6, 25.8, 29.0 |
| [Résidence du Bon Repos](https://www.openstreetmap.org/way/126922481) | 433052, 6711850 | 55.993 − 36.699 | 16.6, 19.3 |
| [Résidence La Fayette V](https://www.openstreetmap.org/way/126922839) | 432437, 6712750 | 59.165 − 41.003 | 11.6, 14.5, 18.2 |
| [Résidence le Washington](https://www.openstreetmap.org/way/126922963) | 432397, 6712874 | 61.381 − 43.090 | 3.8, 11.9, 14.6, 18.3 |
| [Pôle de consultations Tassigny](https://www.openstreetmap.org/way/126923096) | 433443, 6711149 | 51.511 − 36.164 | 13.2, 15.3 |
| [Espace Frédéric Mistral](https://www.openstreetmap.org/way/126923240) | 431577, 6711099 | 46.674 − 29.070 | 3.8, 15.2, 17.6 |
| [Artémis](https://www.openstreetmap.org/way/126923271) | 431833, 6711318 | 71.922 − 28.647 | 40.5, 43.3 |
| [Les Maulévries](https://www.openstreetmap.org/way/126923306) | 433014, 6711296 | 49.127 − 31.786 | 6.6, 14.1, 17.3 |
| [Agathides](https://www.openstreetmap.org/way/126923313) | 431884, 6711278 | 72.022 − 28.534 | 40.8, 42.4, 43.5 |
| [Bâtiment Chanoine Jeanneteau (I)](https://www.openstreetmap.org/way/126923473) | 432940, 6712834 | 64.054 − 41.884 | 4.9, 6.0, 14.2, 16.4, 22.2 |
| [Agence de l'environnement et de la maîtrise de l'énergie](https://www.openstreetmap.org/way/126924254) | 428771, 6712526 | 60.180 − 46.857 | 8.0, 11.2, 13.3 |
| [Résidence Georges Bizet](https://www.openstreetmap.org/way/126924357) | 432880, 6712369 | 62.412 − 36.473 | 10.0, 12.7, 21.2, 23.8, 25.9 |
| [Centre Jean Vilar](https://www.openstreetmap.org/way/126935674) | 431541, 6711030 | 39.533 − 28.354 | 4.8, 6.8, 8.2, 10.5, 11.2 |
| [Orange](https://www.openstreetmap.org/way/126935995) | 428858, 6714048 | 58.590 − 50.624 | 5.3, 7.0, 8.0 |
| [Orange, Direction Régionale](https://www.openstreetmap.org/way/126953282) | 432958, 6711457 | 54.790 − 34.218 | 6.0, 7.8, 14.9, 18.6, 20.6 |
| [Résidence de la chambre aux deniers](https://www.openstreetmap.org/way/126953350) | 428799, 6713356 | 53.160 − 34.099 | 2.6, 10.8, 13.5, 16.8, 19.1 |
| [Résidence de La Morellerie](https://www.openstreetmap.org/way/126958216) | 432996, 6711857 | 58.285 − 36.298 | 1.8, 20.2, 22.0 |
| [Bâtiment Jean Ladrière (N)](https://www.openstreetmap.org/way/126960371) | 432854, 6712812 | 62.243 − 39.689 | 6.3, 12.7, 15.9, 19.2, 22.6 |
| [Résidence Bon Repos](https://www.openstreetmap.org/way/126965882) | 432982, 6711964 | 58.628 − 36.553 | 19.9, 22.1 |
| [Central téléphonique](https://www.openstreetmap.org/way/126969638) | 432888, 6711528 | 42.675 − 34.008 | 5.2, 7.0, 8.7 |
| [Caisse Nationale d'Assurance Maladie](https://www.openstreetmap.org/way/273059077) | 432826, 6710952 | 44.819 − 31.173 | 10.4, 11.7, 13.6 |
| [Centre ophtalmologique Saint-Joseph](https://www.openstreetmap.org/way/633889429) | 435515, 6712072 | 44.720 − 37.386 | 6.5, 7.3 |
| [Maison médicale des spécialistes](https://www.openstreetmap.org/way/633889430) | 435464, 6712112 | 49.001 − 37.023 | 7.3, 10.9, 12.0 |
| [Bâtiment I](https://www.openstreetmap.org/way/758198732) | 433110, 6713262 | 64.962 − 43.815 | 6.5, 12.8, 16.2, 21.1 |
| [Bâtiment H](https://www.openstreetmap.org/way/758198733) | 433071, 6713258 | 62.932 − 45.253 | 8.0, 11.4, 17.7 |
| [Résidence Carré Mareau](https://www.openstreetmap.org/way/759383609) | 432124, 6712553 | 51.484 − 41.818 | 8.6, 9.7 |
| [Crous(S)pace’Rabelais](https://www.openstreetmap.org/way/904861515) | 432874, 6712865 | 50.333 − 41.516 | 7.6, 8.8 |
| [Bâtiment Maine](https://www.openstreetmap.org/way/917162219) | 432833, 6710861 | 45.348 − 31.233 | 7.3, 11.1, 14.1 |
| [Centre de soins de suite Saint-Claude](https://www.openstreetmap.org/way/964983009) | 435415, 6712158 | 57.215 − 38.090 | 16.2, 17.4, 19.1 |
| [Bâtiment Sarthe](https://www.openstreetmap.org/way/968243478) | 432903, 6710888 | 46.011 − 32.036 | 11.4, 14.0 |
| [Bâtiment Layon](https://www.openstreetmap.org/way/968908548) | 433070, 6710818 | 43.478 − 33.071 | 7.6, 10.4 |
| [Bâtiment Authion](https://www.openstreetmap.org/way/968908549) | 433085, 6710796 | 43.100 − 32.800 | 7.3, 10.3 |
| [Bâtiment Oudon](https://www.openstreetmap.org/way/968908550) | 433111, 6710751 | 45.421 − 32.279 | 8.0, 11.7, 13.1 |
| [Bâtiment Aubance](https://www.openstreetmap.org/way/968908551) | 433052, 6710859 | 43.472 − 33.339 | 7.8, 10.1 |
| [Bâtiment Mayenne](https://www.openstreetmap.org/way/968908552) | 432962, 6710902 | 47.296 − 32.580 | 11.4, 12.8, 14.7 |
| [Espace Arobase](https://www.openstreetmap.org/way/976647069) | 432987, 6711355 | 49.482 − 31.766 | 14.1, 17.7 |
| [Bâtiment F](https://www.openstreetmap.org/way/1180071392) | 431951, 6712091 | 46.560 − 34.170 | 3.9, 7.3, 9.2, 12.4 |
| [Bâtiment C](https://www.openstreetmap.org/way/1180071394) | 431889, 6712042 | 47.822 − 33.643 | 11.5, 14.2 |
| [Ehpad Les Plaines](https://www.openstreetmap.org/way/1245605695) | 435913, 6711611 | 49.797 − 35.852 | 3.8, 7.0, 10.7, 11.6, 13.9 |
| [Institut du cœur](https://www.openstreetmap.org/way/1315929154) | 435299, 6712034 | 57.862 − 38.399 | 7.8, 11.7, 15.4, 18.2, 19.5 |

## Fountains, bandstand and platform shelters

Checked 2026-12-28. Original models by Alexandrevbr, CC BY 4.0. OpenStreetMap contributors (ODbL), IGN LiDAR HD MNS/MNT (Licence Ouverte 2.0) and the existing architectural references in SOURCES.md also apply here. Regenerate the station shelters after the railway so that the canopy heights follow the track profiles.

- The [Jardin du Mail](https://www.angers.fr/vivre-a-angers/la-nature-a-angers/les-parcs-et-jardins-publics/patrimoine/parcs-et-jardins/jardin-du-mail/index.html) has a twelve-sided bandstand. [OSM 162295597](https://www.openstreetmap.org/way/162295597) gives the eaves and the IGN surface at its centre is 52.25 m over ground at 42.70 m. The [city's history of the fountain](https://www.angers.fr/fileadmin/user_upload/10maa_fontaine_imp.pdf#page=2) describes the two bowls, two statue groups and height of 7 m. The [fountain](https://www.openstreetmap.org/node/7874993446) sits in a [basin](https://www.openstreetmap.org/way/162295609) with a 21 m radius. The [Ralliement basin](https://www.openstreetmap.org/way/193089523) measures 13.4 by 6 m. The [city](https://www.angers.fr/l-action-municipale/transition-ecologique-et-developpement-durable/usage-de-l-eau-en-periode-de-secheresse/index.html) mentions restrictions on its use. The simulated jets have no connection to the water supply.
- References only, no pictures copied into the models. [Mith, bandstand](https://commons.wikimedia.org/wiki/File:Kiosque_%C3%A0_musique_du_Mail,_Angers.jpg) and [Émeric, square](https://commons.wikimedia.org/wiki/File:Angers_-_Place_du_Ralliement.jpg) (CC BY-SA 3.0), [Fab5669, fountain](https://commons.wikimedia.org/wiki/File:Angers_-_jardin_du_Mail_02.jpg) and [GO69, garden](https://commons.wikimedia.org/wiki/File:Angers_(49)_Fontaine_du_Mail.jpg) (CC0). Folds, lighting, ironwork and water levels are estimates.
- Saint-Laud has [southern](https://www.openstreetmap.org/way/611770186), [middle](https://www.openstreetmap.org/way/611770187) and [northern](https://www.openstreetmap.org/way/611770188) shelters. IGN surface heights over ground of 3.4 to 3.6 m near the centre lines. Follow the rendered track levels to clear the sloping platforms. The three simple roof planes, skylights, supports and lamps are schematic.
- Castle pole positions follow [the first](https://www.openstreetmap.org/node/9579281945) and [second](https://www.openstreetmap.org/node/9579281946) towers of the town gate and [the tower by the river](https://www.openstreetmap.org/node/9579281947). Pole heights, schist relief and flowers, rose window colours and leadwork, timber corbels, bridge mouldings and lamps are illustrative. The existing bridge deck and centre line stay unchanged.

## Two shared tram bridges

Checked 2026-12-28. The [Confluences outline](https://www.openstreetmap.org/way/620138602) and [Arts et Métiers outline](https://www.openstreetmap.org/way/676297076) come from © OpenStreetMap contributors, ODbL 1.0, via the same Pays de la Loire extract as the trams. The deck profiles reuse the IGN LiDAR HD elevations in SOURCES.md. Original structural sections by Alexandrevbr, CC BY 4.0. Keep these recent bridges schematic. The artwork and architectural details are omitted.

- **Pont Confluences.** The [AFGC engineering paper, pp. 1–4](https://www.afgc.asso.fr/app/uploads/2009/12/11-Pont-sur-la-Maine-a-Angers-VF.pdf) distinguishes the five spans of 161, 32, 40, 35 and 25 m from the 149 m between the feet of the arch. The crown rises 12.30 m above the road. The [AFGC site visit](https://www.afgc.asso.fr/app/uploads/2011/06/04-Pont-tramway-Angers.pdf#page=4) gives the 98 m radius and 1.22 m depth of the steel box. Set the arch between the two tracks, where their common axis moves north of the simplified path. Keep the 5 m spacing of the hangers. The 18.10 m box sits beneath the existing 20 m walking and cycling surface. The transition to the concrete feet, anchorage positions, pier widths at ground level, colours and hanger angles are estimates. There is no pier in the navigable channel.
- **Pont des Arts et Métiers.** The [public works notice](https://fr.openprocurements.com/tender/2017-construction-d-un-ouvrage-d-art-pour-le-franchissement-de-la-maine-dans-le-cadre-du-projet-de-r/) gives spans of 39.70, 58 and 37.50 m between bearings, girders 1.10 to 1.65 m deep and two 3 m paths. The [city](https://www.angers.fr/l-action-municipale/ville-en-mouvement/angers-coeur-de-maine/centre-ville-maine/index.html) rounds the length to 130 m. Preserve the middle span within the 132.56 m shared path by trimming the same distance at both ends. The two tapered piers each carry four [steel struts](https://www.anjouloireterritoire.fr/operation/centre-ville-maine). The section of the piers, brace angles and colours are estimated. Keep the 15 m deck and approach heights unchanged.

After rebuilding roads, run these two commands in order. The second uses the same extract to centre the Confluences arch and check both bridge widths against the track alignments.

```sh
node site/scripts/art/angers-rails.mjs places/fr/angers .cache/pdl.osm.pbf
node site/scripts/art/angers-ponts-tram.mjs places/fr/angers .cache/pdl.osm.pbf
```

## Road bridges and former rail crossings on the Maine

Checked 2026-12-28. Original models by Alexandrevbr (CC BY 4.0). Run `node site/scripts/art/angers-ponts-maine.mjs places/fr/angers` after rebuilding the roads. Reapply the other bridge scripts if needed, then rebuild the tram survey. Keep the road endpoints, horizontal alignment, widths and order fixed so the street survey still matches. The script replaces generic intermediate supports on those carriageways and reuses the map’s surfaces and curbs. The two sides of a divided road keep their own approach levels. The outer spans ease into existing road junctions, so the end heights can differ from the survey. This is most visible at Haute-Chaîne and Pruniers.

The plan follows the [regional OSM extract](https://download.geofabrik.de/europe/france/pays-de-la-loire.html), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Elevations come from [IGN LiDAR HD MNS](https://www.data.gouv.fr/datasets/mns-lidar-hd) on the same half-metre Lambert 93 grid as the roofs. For each station, take the median of seven surface samples at one-metre intervals across the carriageway to exclude most traffic, handrails and poles. Heights below are in metres NGF. The main structural reference is [SCE, Étude hydraulique du comportement de la Maine, pp. 5–6](https://www.angersloiremetropole.fr/fileadmin/user_upload/etude_hydraulique_saint_serge_-_rapport_final.pdf#page=5).

- [Basse-Chaîne](https://www.openstreetmap.org/way/629103823) rises from 25.46 to 25.94 and falls to 24.39. The 124 m crossing has two masonry piers, 18.5 by 1.3 m. The [structural description](https://fr.wikipedia.org/wiki/Pont_de_la_Basse-Cha%C3%AEne#Caract%C3%A9ristiques) gives eight reinforced concrete beams per span and schist facing. The OSM outline widens at both ends. Include the approach up to the first split and place lamp standards at the repeated projections.
- [Haute-Chaîne](https://www.openstreetmap.org/way/629098650) peaks at 23.71. The two 17.12 by 2.50 m piers stand on 18.12 by 3.50 m footings. The [bridge record](https://fr.wikipedia.org/wiki/Pont_de_la_Haute-Cha%C3%AEne) and the study agree on three spans.
- [Jean-Moulin](https://www.openstreetmap.org/way/629275889) drops from 26.42 to 24.45. Two 13 by 2.4 m river piers support the main deck. Keep the forked approach outside the custom deck.
- [Atlantique](https://www.openstreetmap.org/way/629273049) has two 3 m piers in the river. Both carriageways are close to 26 m at mid-span. Model their common extent and retain their distinct slopes near the abutments.
- [Viaduc de la Maine](https://www.openstreetmap.org/way/629274949) curves and climbs from about 29.4 to 34.5. Follow the centre between the two lanes. [Infociments](https://www.infociments.fr/sites/default/files/article/fichier/CM-OA-2007_0.pdf#page=31) gives seven 63 m middle spans and 44 m end spans. The two river supports are about 12 by 3 m in the SCE report. See also the [metropolitan project description](https://www.angersloiremetropole.fr/fileadmin/plugin/tx_dcddownloads/metropole-5.pdf#page=16) for the side screens.
- [Segré](https://www.openstreetmap.org/way/454902294) has a central pier of 12.5 by 4 m. The former rail bridge now carries a [path](https://www.openstreetmap.org/way/44358673). The [metropolitan plans](https://presse.angers.fr/private/uploads/piecesjointes/boucles-vertes-ponts-de-segre-et-paperie.pdf#page=4) show an 8 m timber walkway. Fit its floor at 23 m and truss tops near 28.3 m. Use the mapped 130 m between path ends including approaches around the 120 m river crossing.
- [Pruniers](https://www.openstreetmap.org/way/629107579) has a narrow steel cage spanning three bays. The [departmental survey](https://www.maine-et-loire.fr/espace-presse/communique-de-presse/le-departement-va-investir-12-meur-pour-des-travaux-de-rehabilitation-et-de-valorisation-du-pont-de-pruniers) gives a width of 4 m, height of 6 m, centre span of 58.2 m and two outer spans of 46.6 m. The centre of the deck is at 25.36 m. The outer trusses follow the scanned deck all the way to the abutments. At either end a short estimated ramp carries the path across the low bank to the terrain grid. The mapped path carries walkers, and the model supplies its visible deck.

Pier stationing and nose profiles, structural depths and girder spacing, bearing pads, truss subdivisions, finishes, lamps and railings are approximate. The low-detail shapes omit balusters and small fittings. The traffic surfaces remain separate from the decorative parts.

### Separate profiles for Pont de l’Atlantique

Checked 2026-12-29. Use `node site/scripts/art/angers-ponts-maine.mjs places/fr/angers --atlantique` to rebuild only this crossing. The full command also applies the correction. The two road lines retain their plan, widths, traffic direction and order from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, [bridge outline](https://www.openstreetmap.org/way/629273049).

Compare the [IGN LiDAR HD MNS](https://www.data.gouv.fr/datasets/mns-lidar-hd) surface with the [MNT](https://www.data.gouv.fr/datasets/mnt-lidar-hd) terrain, Licence Ouverte 2.0. The surveys use the same half-metre Lambert 93 grid as the roofs. At each mapped bend and each end, take the median of seven samples set a metre apart across the road. On the southern carriageway, the eastern and western ends of the mapped bridge still stand over the banks. The surface is 26.47 m and 25.73 m NGF where the ground beneath reads about 20.0 m and 22.6 m. Interpolating from that ground into the first span had created slopes of 18.3% and 11.6%.

`angers-atlantique.mjs` fits four road sections independently, including the two short extensions of the northern carriageway. The terrain carries the landward approaches on the same two-metre grid as other detailed parts of Angers. The flare of each embankment, the median cover and the transition back to ordinary ground are estimates. Check both carriageways, both kerbs and the southeast slip road after a road or terrain rebuild. The mean profile in the model describes the median, so it cannot stand in for either traffic line.

## Checking the tour

Saint-Maurice and the Grand Théâtre are only 189 m apart. The third stop takes visitors farther east to the Maison Bleue on boulevard Foch. The Grand Théâtre remains clickable.

### Maison Bleue, rue d’Alsace and boulevard Foch

Checked 2026-12-29. Start with [way 126911720](https://www.openstreetmap.org/way/126911720), © OpenStreetMap contributors, ODbL 1.0, from the local Pays de la Loire extract. Take the longest edge along rue d’Alsace as the direction of the building. In the 50 cm [IGN LiDAR HD MNS](https://www.data.gouv.fr/datasets/mns-lidar-hd) and [MNT](https://www.data.gouv.fr/datasets/mnt-lidar-hd) grids (Lambert 93, Licence Ouverte 2.0), 2,602 cell centres fall within the outline. Median terrain is 45.425 m NGF. Most of the roof stands 27.1 m above that level, two rear volumes reach about 31 m and several high returns on a narrow projection reach 79.5 m NGF.

The [heritage record](https://pop.culture.gouv.fr/notice/merimee/PA49000016) counts eight occupied levels. The [city guide](https://www.angers.fr/vivre-a-angers/culture/patrimoine/angers-patrimoine/ressources/fiches-patrimoine/laissez-vous-conter-la-maison-bleue/index.html) shows the setbacks at the top. Keep the main block and the stepped silhouette in plain colours. The model uses one main block, three stepped levels and one plain rooftop block. The setbacks are approximate. Leave out façade ornament and projecting details.

### Stade Raymond-Kopa

Checked 2026-12-29. The pitch in [OSM](https://www.openstreetmap.org/way/31053176) points at [Colombier](https://www.openstreetmap.org/way/126965398) to the east-southeast. The pitch's local X axis is 22.57° south of east. [Coubertin](https://www.openstreetmap.org/way/126928744) faces it, [Saint-Léonard](https://www.openstreetmap.org/way/1087565578) is to the north and [Jean-Bouin](https://www.openstreetmap.org/way/302691256) to the south. Use the same simple terraces and four measured roof planes in the distant and close views. Keep the stands free of lettering, logos and individual fittings. Refresh both close views with `node site/scripts/art/angers-stade.mjs --near-only places/fr/angers`.
