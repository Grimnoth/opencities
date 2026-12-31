# City data license

This covers everything in `places/`. The code is under the [MIT License](LICENSE).

City data is made available under the [Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/), because it is built on OpenStreetMap. Facts, shapes and businesses that people contribute here are under the same license.

In short, you can use it for anything, including commercial work, if you:

- **Credit it.** Show "© OpenStreetMap contributors" linked to openstreetmap.org/copyright, "OpenCities", and the other sources listed in that place's `place.json`. The viewer does this for you. [ATTRIBUTION.md](ATTRIBUTION.md) has a credit to copy.
- **Share improvements.** If you publish an improved version of the data, or something made from it, share the improved data under the ODbL too. Your own app and images made from the map stay yours.

This summary is not the license. Please read the full text.

## Street name signs

The names, crossings and station entrances in `signs.json` come from OpenStreetMap under the ODbL, as does the City of Sydney boundary in `sydney-sign-border.json`. The [local and bilingual plates](packages/opencities/src/engine/explore/signs/DISTRICTS.md) list the sources for their designs, inscriptions and street limits. The viewer draws them with [SheetMetalSigns](https://github.com/andyszy/sheetmetalsigns/tree/7acc16e4e9492c4a385880b4fa08e48a42f102d2) ([MIT](packages/opencities/src/engine/explore/signs/LICENSE), © 2026 andyszy).

Archivo Narrow, Barlow, Barlow Condensed, Cabin, Cinzel, Daikonic Transit Sans, DINish, Encode Sans Condensed, Gothic A1, Libre Baskerville, MetroSong TC, Overpass, Stardos Stencil and Tinos are under the SIL Open Font License 1.1. Roboto Slab is under the [Apache License 2.0](packages/opencities/src/engine/explore/signs/fonts/roboto-slab-Apache.txt). The [font list](packages/opencities/src/engine/explore/signs/FONTS.md) links to their sources and license texts and describes the subsets.

The plain sign, the low signs on two legs and the 110 m viewing distance are adapted from [Jetpack City](https://github.com/dannomayernotabot/jetpack-city) (MIT, © 2026 dannomayernotabot). See [JETPACK-CITY-LICENSE](packages/opencities/src/engine/explore/signs/JETPACK-CITY-LICENSE). No colors were taken from its table by country, which gives no sources.

## Sources under other terms

A place with sources of its own lists them in `SOURCES.md` in its folder, such as [Vancouver's](places/ca/vancouver/SOURCES.md). They are part of this license. Sources that many places share are here.

- **Some websites and links to official records** in `about.json`, and names in other languages in `place.json`: from [Wikidata](https://www.wikidata.org/), in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Aerial photos elsewhere in the US:** USDA NAIP, public domain. Treetops in parks are found in the same photos, read through Microsoft's Planetary Computer.
- **France:** building heights and materials from IGN's [BD TOPO](https://geoservices.ign.fr/bdtopo) and aerial photos from [BD ORTHO](https://geoservices.ign.fr/bdortho), under the [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/), cropped, recolored and simplified.
- **The Netherlands:** heights and shapes of roofs from [3DBAG](https://docs.3dbag.nl/en/copyright/) by tudelft3d and 3DGI, and aerial photos from Beeldmateriaal Nederland's [Luchtfoto 2025](https://data.overheid.nl/dataset/80585-luchtfoto-beeldmateriaal-2025-25cm-rgb-open-data), both under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trees come from the laser scan [AHN4](https://www.ahn.nl/), in the public domain under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- **Mainland Portugal:** aerial photos from the [Ortofotos 25 cm, 2025](https://dados.gov.pt/pt/datasets/ortofotos-25-cm-portugal-continental-2025/) by Direção-Geral do Território, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), cropped, recolored and simplified. Treetops in parks are found in the same photos. Ground heights in Nazaré come from the same agency's [laser scan of 2024 and 2025](https://dados.gov.pt/pt/datasets/dados-lidar-de-portugal-continental/), CC BY 4.0, read through [Mapterhorn](https://mapterhorn.com/attribution) and simplified. Houses there that OpenStreetMap lacks come from the Overture Maps Foundation (Global ML Building Footprints, licensed by Microsoft under the ODbL).
- **Laser scans and US ground heights:** US Geological Survey, public domain.
- **Ground heights in places made with `npm run new`:** [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md), which combines several open sources.
- **Landmark shapes** in San Francisco, Chicago, London, Itahari and Singapore come from the five MIT projects below, changed to fit this map.
- **Cities of a million people or more** that `/dev/metrics` counts, in `site/src/data/million.json`: the populated places of [Natural Earth](https://www.naturalearthdata.com/), public domain, without their countries.

## Street furniture

The spots in `furniture.json` come from OpenStreetMap under the ODbL. The viewer estimates extra spots near crossings. The shapes, colors and spacing are adapted from [Jetpack City](https://github.com/dannomayernotabot/jetpack-city/tree/6c0b6cc), revision `6c0b6cc`, Copyright (c) 2026 dannomayernotabot, under the MIT license below.

## Jetpack City (github.com/dannomayernotabot/jetpack-city)

The trees seen while roaming adapt Jetpack City's `src/scene/flora` geometry, growth, light and wind, including the lighter trees in `grow.ts` and the changes between levels in `index.ts`. The pictures in `site/public/drive` are repacked from its flora cards and bark, including the tropical additions in the `claude/project-thread-koliwq` branch of [andyszy/jetpack-city](https://github.com/andyszy/jetpack-city/tree/claude/project-thread-koliwq).

- [Poly Haven](https://polyhaven.com/) (CC0): `fir_tree_01` twigs for the fir and hemlock boughs; `bark_brown_02`, `japanese_cedar_bark`, `bark_platanus` and `sakura_bark` for the four barks, including slopes and heights.
- [ambientCG](https://ambientcg.com/) (CC0): `LeafSet010` for both sizes of lobed leaf, `LeafSet024` for the oval leaves and `LeafSet022` for the glossy leaves.
- The cedar spray in `tools/plants/cards.mjs` and the feather palm, monkeypod and ficus in `tools/plants/palms.mjs` are drawn, not scans. The palm is not a scanned fern.

The rooms seen through shop windows, how we choose them by trade and the awnings above them are adapted from Jetpack City.

MIT License

Copyright (c) 2026 dannomayernotabot

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Slop San Francisco (github.com/unable12/slop-sanfrancisco)

MIT License

Copyright (c) 2026 Mr.doob
Copyright (c) 2026 Kamil (@unable0_) — San Francisco contributions

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Chicago Open World (github.com/AllStreets/Chicago-Open-World)

MIT License

Copyright (c) 2026 Connor Evans

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Boris Bikes (github.com/terminum-labs/boris-bikes)

MIT License

Copyright (c) 2026 Boris Bikes contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Streetahari (github.com/Aayush0966/Streetahari)

MIT License

Copyright (c) 2026 Aayush Budhathoki

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Singaride (github.com/rajivjc/singaride)

MIT License

Copyright (c) 2026 Rajiv Cheriyan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Jetpack City (github.com/dannomayernotabot/jetpack-city)

**Mix of vehicles:** how often each kind drives in a country follows its table. The vehicles themselves are OpenCities' own.

**Rain on the streets:** the way to tell ground that holds water from ground that sheds it, and the rings of the drops, are adapted from its `src/scene/ground.ts`.

MIT License

Copyright (c) 2026 dannomayernotabot

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## The globe

The globe on the site uses NASA's Blue Marble picture, which is public domain.

The sharp squares in `site/public/brand/earth/`, which the contributors globe shows up close, are cut from [Blue Marble: Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/) with topography and bathymetry, July 2004. Credit: NASA Earth Observatory. NASA lets everyone use its pictures [with credit](https://www.nasa.gov/nasa-brand-center/images-and-media/) (checked 2026-12-28).

The large cities that are still open, in `site/src/lib/cities.json`, are the populated places of a million people or more from [Natural Earth](https://www.naturalearthdata.com/), also public domain. The page leaves out the countries.

## The sky

The following adaptations are under the MIT License:

- [Jetpack City](https://github.com/dannomayernotabot/jetpack-city/tree/b0eb1f9/src/scene): air, clouds, dome, haze, reflections in glass, light settings and drawing across frames. Copyright (c) 2026 dannomayernotabot
- [Cloud Lab](https://github.com/lovisdotio/cloud-lab/blob/ca81df1/engine/library.mjs): lighting values from alpine, dawn, gold, ember and moon. Copyright (c) 2026 Lovis Odin
- [Holo](https://github.com/andyszy/holo/tree/e1632d7/src/world): only the sky-light blend, sky rotation and Milky Way code, released under MIT for this contribution. Copyright (c) 2026 andyszy
- [Jetpack City](https://github.com/dannomayernotabot/jetpack-city/blob/a9c50f4/src/scene/film/lens.ts): the sun's flare in the lens. Copyright (c) 2026 dannomayernotabot

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Birds and squirrels

The birds and squirrels that people meet while roaming use these:

- **The birds' shape** in `bird-mesh.ts` is the bird of [3D Bird Reconstruction](https://github.com/marcbadger/avian-mesh) (Badger, Wang, Modh, Perkes, Kolotouros, Pfrommer, Schmidt and Daniilidis, ECCV 2020), made lighter and stretched into other kinds. Copyright (c) 2020 Marc Badger and Yufu Wang, under the MIT license below.
- **Their sizes** in `bird-sizes.json` are averages from [AVONET](https://doi.org/10.6084/m9.figshare.16586228) (Tobias et al. 2022, *Ecology Letters* 25, 581 to 597), from its table `AVONET1_BirdLife`, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), changed to meters. Their colors are our own estimates.
- **Which of them live in each place** in `wildlife-places.json` comes from counts of sightings between 2016 and 2026 in [GBIF](https://www.gbif.org/occurrence/search), read on 2026-12-30. We used only records under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [docs/wildlife-datasets.md](docs/wildlife-datasets.md) lists all 1,044 datasets by publisher and DOI, with their licenses, as counted on 2026-12-31. These five hold almost 98% of the 65 million records: [eBird Observation Dataset](https://doi.org/10.15468/aomfnb) (Cornell Lab of Ornithology, CC BY 4.0), [Artportalen](https://doi.org/10.15468/kllkyl) (SLU Artdatabanken, CC0), [Birda](https://doi.org/10.15468/6kud7x) (Birda, CC BY 4.0), [iNaturalist Research-grade Observations](https://doi.org/10.15468/ab3s5x) (iNaturalist.org, CC0 and CC BY 4.0) and [NABU|naturgucker](https://doi.org/10.15468/uc1apo) (naturgucker.de, CC BY 4.0). Thank you to everybody who recorded them. We changed the records into counts of each species per place, and copy none of them. How often a kind turns up is our estimate from those counts. A place with too few records has the birds of the nearest place that has enough, within 100 km.
- **The way squirrels are sewn from sheets and move** is adapted from [Jetpack City](https://github.com/dannomayernotabot/jetpack-city/tree/39b530f), revision `39b530f`. Copyright (c) 2026 dannomayernotabot, under the MIT license below.
- **How a flock keeps together** follows Craig Reynolds, [Flocks, Herds, and Schools](https://www.red3d.com/cwr/boids/), 1987. The code is ours.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
