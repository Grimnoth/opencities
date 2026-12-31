# Bursa

## OpenCities map

- Buildings, streets, parks, water and mapped trees © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The builder used [Geofabrik's Türkiye extract](https://download.geofabrik.de/europe/turkey.html).
- Additional building outlines from [Overture Maps Foundation](https://docs.overturemaps.org/attribution/), release 2026-12-16.0, ODbL 1.0. All the additional outlines in Bursa came from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints). The builder estimates their heights.
- Ground heights from [Mapzen Terrain Tiles hosted by AWS](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). See the linked notices for the contributing datasets.

## Ulu Cami and Koza Han

[Bursa 3D models, tile 38](https://github.com/UrbanVoxel/opencities/blob/1764920c7b2f7f207fdeeaaafd5efc84ebd3de14/edges/models/38.glb) © UrbanVoxel. The original mesh geometry and vertex colors are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See the [archive notice](https://github.com/UrbanVoxel/opencities/blob/1764920c7b2f7f207fdeeaaafd5efc84ebd3de14/LICENSE.md). Underlying map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Overture Maps Foundation and contributors](https://docs.overturemaps.org/attribution/), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) where applicable.

The three meshes were separated from the tile, aligned to the map, fitted to the slope, assigned materials using their vertex colors and converted with `npm run landmark`. Heights are estimates from the models.

- Ulu Cami follows its [mapped footprint](https://www.openstreetmap.org/way/26434413). The [municipal description](https://alanbaskanligi.bursa.bel.tr/ulu-cami/) documents the hall, 20 domes and two minarets.
- The [two-storey inn](https://www.openstreetmap.org/relation/1018973) surrounds [Koza Han Mescidi](https://www.openstreetmap.org/way/1271698329). See the [local culture directorate's account of the inns](https://bursa.ktb.gov.tr/TR-70239/hanlar.html).
- The shapes of all three are based on UrbanVoxel's own photographs. Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor, as the author [confirmed on December 28, 2026](https://github.com/william-wei-zhu/opencities/pull/852).

## Yeşil Türbe

The geometry and vertex colors come from [Bursa 3D models, tile 43](https://github.com/UrbanVoxel/opencities/blob/1764920c7b2f7f207fdeeaaafd5efc84ebd3de14/edges/models/43.glb) © UrbanVoxel, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [archive notice](https://github.com/UrbanVoxel/opencities/blob/1764920c7b2f7f207fdeeaaafd5efc84ebd3de14/LICENSE.md) credits [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation and contributors](https://docs.overturemaps.org/attribution/) for the underlying map data, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) where applicable.

[UrbanVoxel confirmed on December 28, 2026](https://github.com/william-wei-zhu/opencities/pull/870#issuecomment-8149379169) that the original Yeşil Türbe model in tile 43 was based on the author's own photographs and open data. When creating the tomb model and adapting it for OpenCities, UrbanVoxel copied or traced nothing from Google Maps, Google Earth, Street View, Apple Maps, Bing, Yelp or Tripadvisor and used no 3D data from those services.

The extraction kept the tomb separate from the surrounding paths. We aligned it to [OpenStreetMap way 254313386](https://www.openstreetmap.org/way/254313386), set the doorway on the slope, assigned materials from the vertex colors and converted it with `npm run landmark`.

Checked on December 28, 2026. [Bursa's municipal inventory, page 47](https://alanbaskanligi.bursa.bel.tr/wp-content/uploads/sultan-kulliyeleri.pdf#page=47) describes the octagonal plan and pointed dome. The mesh rises about 25.3 m above the doorway, close to the [reported 25.5 m above the landing](https://www.bursadabugun.com/haber/zamani-durduran-mekan-yesil-turbe-42826.html). These references were used to check the model.

## Emir Sultan Camii, the adjoining courtyard and tomb, and Muradiye Camii

Original modeled geometry and colors © [UrbanVoxel](https://github.com/UrbanVoxel/opencities), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The outlines and terrain follow the map sources above. Checked on December 28, 2026. Heights, roof curves, openings, color and decorative details are estimates. The photographs were visual references only. No photographic textures or third-party meshes are included.

- [Emir Sultan Camii](https://www.openstreetmap.org/way/254312132) and the [courtyard and tomb](https://www.openstreetmap.org/way/385004428) have separate map IDs. The [TDV account of the complex](https://islamansiklopedisi.org.tr/emir-sultan-kulliyesi) describes the twelve drum windows, two stone minarets, marble arcades, octagonal fountain and tomb. The model shows the mosque and the connected court buildings. The detached baths and other outlying structures are outside its scope.
- UrbanVoxel supplied entrance and rear views and an aerial view bearing an İHA watermark for context. The north gallery, minaret balconies and window proportions were checked against Dick Osseman's [entrance](https://commons.wikimedia.org/wiki/File:Bursa_Emir_Sultan_Camii_May_2014_7091.jpg), [gallery](https://commons.wikimedia.org/wiki/File:Bursa_Emir_Sultan_Camii_May_2014_7092.jpg) and [minarets](https://commons.wikimedia.org/wiki/File:Bursa_Emir_Sultan_Camii_May_2014_7107.jpg), and [Yahia.Mokhtar's exterior view](https://commons.wikimedia.org/wiki/File:Emir_Sultan_Camii_-_Bursa_2017_%281%29.jpg).
- [Muradiye Camii](https://www.openstreetmap.org/way/397551853) follows the T-shaped footprint and [TDV's description](https://islamansiklopedisi.org.tr/muradiye-kulliyesi--bursa) of the paired main domes, side rooms, five entrance bays, brick minarets and turquoise trim. UrbanVoxel's own photograph shows the lead roofs and the two different spires. See also Dick Osseman's [side elevation](https://commons.wikimedia.org/wiki/File:Bursa_Muradiye_Mosque_Exterior_8037.jpg), [portico](https://commons.wikimedia.org/wiki/File:Bursa_Muradiye_Mosque_Exterior_1433.jpg) and [portal](https://commons.wikimedia.org/wiki/File:Bursa_Muradiye_Mosque_Exterior_8038.jpg).

The linked Wikimedia Commons photographs are licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
