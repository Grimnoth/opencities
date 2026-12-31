# El Molino, Plaça de la Bella Dorita and the steps on Carrer de Salvà

Original models by enmarc4, MIT. Run [poble-sec.mjs](../../../site/scripts/art/poble-sec.mjs) from the repository root on the original Barcelona map. References checked on 2026-12-28.

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, provide the outlines, level count and locations below. Elevations come from the existing Barcelona terrain.

## El Molino

The [building outline and eight levels](https://www.openstreetmap.org/way/1276469501) give an estimated overall height of 27.5 m. The [city heritage catalogue](https://ajuntament.barcelona.cat/informaciourbanistica/cerca/ca/fitxa/1852/--/--/cp/) lists the theatre at level B. The [architects’ association](https://www.arquitecturacatalana.cat/ca/obres/el-molino) credits Manuel Joaquim Raspall with the 1910 theatre and Josep Alemany i Juvé with the mill added in 1929. The [2006–2010 renovation](https://www.arquitecturacatalana.cat/ca/obres/reforma-del-molino) is represented by a plain upper block.

The [Catalan architectural inventory](https://invarquit.cultura.gencat.cat/card/42518) gives the 6 m setback and describes three doors between four dark columns. Simple rectangles mark the entrances on the lower block. Four bars on a hub represent the sails. The 11.9 m lower roof, colors and proportions are estimates. [Enric’s view from the square](https://commons.wikimedia.org/wiki/File:755_El_Molino,_c._Vila_i_Vil%C3%A0_99_-_pl._Bella_Dorita_(Barcelona).jpg) (CC BY-SA 4.0) helped check the orientation of the sails. No photograph is included.

## Plaça de la Bella Dorita

The [local extract](https://api.openstreetmap.org/api/0.6/map?bbox=2.1655,41.3739,2.1679,41.3752) gives the [square](https://www.openstreetmap.org/way/136363076), [drinking fountain](https://www.openstreetmap.org/node/5001908962) and cycle parking for [ten](https://www.openstreetmap.org/node/6933487706) and [eight](https://www.openstreetmap.org/node/13250811821) bicycles. The paving is simplified. Furniture design and the spacing of individual stands are estimates.

## Carrer de Salvà

The [steps to Passeig de l’Exposició](https://www.openstreetmap.org/way/753439997) follow the mapped route with handrails. The width, finish and spacing of the posts are estimates. The number of treads follows the change in ground height, with a target rise of 16 cm per step.

## Carrer de Salvà footprints

OpenStreetMap contributors, ODbL. Checked 2026-12-29. The December 2026
Barcelona map keeps 44,200 buildings. Six mapped houses on this street
were below the cut. After rebuilding the city, run
`node site/scripts/art/salva-infill.mjs` from the repository root.
It restores only outlines that are still missing and keeps the original
building order. The [six outlines and level counts](../../../site/scripts/art/salva-infill.mjs)
come from the `missing` rows of the earlier OpenStreetMap survey of this street.

| Number | OpenStreetMap element |
| --- | --- |
| 13 | [r17519377](https://www.openstreetmap.org/relation/17519377) |
| 79 | [w1276474469](https://www.openstreetmap.org/way/1276474469) |
| 81 | [w1276474502](https://www.openstreetmap.org/way/1276474502) |
| 90 | [w1278066409](https://www.openstreetmap.org/way/1278066409) |
| 91 | [w1276474501](https://www.openstreetmap.org/way/1276474501) |
| 92 | [w1278066418](https://www.openstreetmap.org/way/1278066418) |

### Street walls, roofs and openings

The [91 mapped entrances](#carrer-de-salvà-entrance-positions)
refer to 90 building outlines. Numbers 23 and 25 share one. Only the
house numbers, map ids, entrance coordinates and six missing outlines
from the OpenStreetMap survey are used here. No photographs, tracings, descriptions of individual doors
or business signs are used. The existing [street data](street.json)
locate shops. A few have a plain dark opening on the street. OpenCities
draws the windows. The position of a doorway comes from the entrance,
but its size, the plaster, stone and roof colors are estimates.

The [open building parts](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/public/data/buildings.binz)
from the Dirección General del Catastro INSPIRE building dataset,
December 2026, are used for changes of level and setbacks. The data are
available through orbitaloop/barcelona-3d. See the [credits](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/docs/credits/city.md),
[file format](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/docs/DATA.md)
and [height estimation](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/pipeline/buildings.py).
These are transformed open data. This map is neither cadastral cartography
nor official cadastral information. We estimate heights from the floor
counts using OpenCities' 3.4 m per level and 0.6 m for the roof, with small
adjustments for different parts. These are not measurements. Sources checked
2026-12-29.

* **13** has a frontage about 12 m wide. The four-level middle section
  is about 4.7 m wide. Both two-level flanks step down to the one-level
  rear. The small side recess stays open. The plain doorway is just left
  of the middle of the street wall. A shallow horizontal band suggests
  the old front.
* **17** has five floors facing the street, a small light well and a
  single-storey extension.
* **19** steps up from six levels to seven behind the street line, then
  down again at the rear.
* **20** is a six-level block with a two-level rear wing. Its street wall
  has plain windows and a simple doorway.

## Sant Antoni and the Poble-sec side of the Paral·lel

Original shapes by enmarc4, MIT. Sources checked 2026-12-29.
[The Barcelona map](https://github.com/william-wei-zhu/opencities/blob/e069edf69531d069ddfbcda939faa3651b82eff7/places/es/barcelona/scene.json),
[building records](https://github.com/william-wei-zhu/opencities/blob/e069edf69531d069ddfbcda939faa3651b82eff7/places/es/barcelona/facts.json)
and [street data](https://github.com/william-wei-zhu/opencities/blob/e069edf69531d069ddfbcda939faa3651b82eff7/places/es/barcelona/street.json)
are the December 2026 OpenCities extract from OpenStreetMap contributors
(ODbL). Estimates are for drawing and are not proposed corrections to
OpenStreetMap.

### Mercat de Sant Antoni

The map gives w249401797 four long halls, short diagonal ends, an
octagonal crossing, raised roof strips and the small top lantern. The
building record identifies the historic hall by Antoni Rovira i Trias,
1882, and gives a top of 24.4 m. The drawing keeps the X across the
Eixample block. The colors, pier spacing, solid plinths and simple dark
panes are estimates. The narrow outline w1597140879 ran through one of
the halls and stood 18.5 m high on the map. A low stone line marks its
outer portions. No excavation or underground rooms are modelled.

### Two repeated landmarks and an open-air theatre

Run `node site/scripts/art/paral-lel.mjs` after rebuilding the city. The
[script](../../../site/scripts/art/paral-lel.mjs) builds the light models
and adds them to the map. It keeps both sides of the avenue under one
map id, and all three chimneys under another.

* **Xemeneies de la Fecsa** (r21213771). The map gives 72 m but drew
  only the middle stack. Three 7.5 by 5.5 m building parts in the open
  [INSPIRE data](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/public/data/buildings.binz)
  locate the three bases. Their centers are about 25 and 23 m apart.
  The brick taper, rims and plinth heights are estimates. The nearby
  sports ground has its own id and stays where it was.
* **Torres Venecianes** (r21193576). The existing stepped base and ledge
  give the proportions of the towers. The [pair of positions](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/pipeline/landmarks_list.py)
  from [OpenStreetMap](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/docs/credits/landmarks.md)
  locate the other tower. We kept the Barcelona map’s 47 m.
  The catalogue estimates 49 m. The two towers have the same silhouette. The colors,
  piers, openings and roof slopes are estimates.
* **Teatre Grec** (w216954154). The stage and bank of seats (w1094217603)
  were two overlapping blocks, each 24 m high. The stepped bank follows
  the bends and ends of the mapped outline. The existing terrain sets
  the lower edge. Fourteen broad tiers stand for the bank of seats. Their
  number and rise, the stage height and the colors are estimates.

### Other gaps

Run `node site/scripts/art/paral-lel-lots.mjs` after the two scripts
above. The [input rings](../../../site/scripts/art/paral-lel-lots.mjs)
come from the same open INSPIRE building parts as the street above.
These are small parcels missing from the drawing, next to other buildings
or a mapped shop. We excluded sites with substantial overlap with mapped
buildings, parks, trees or roads. The script checks if a more recent map
already occupies each site. The 29 remaining houses use 54 simple parts.
They have no OpenStreetMap building id in the scene. The builder's zero
id keeps them anonymous. No address or business is created.

### Street blocks on both sides of the avenue

We compared the mapped buildings across both neighbourhoods with the open
INSPIRE floor polygons. The [neighbourhood boundaries](https://github.com/martgnz/bcn-geodata/blob/82f880f29a3f861e514d12671713817d4a7df70b/barris/barris.geojson)
are from Ajuntament de Barcelona, CartoBCN, via martgnz/bcn-geodata
([CC BY and metadata](https://github.com/martgnz/bcn-geodata/blob/82f880f29a3f861e514d12671713817d4a7df70b/README.md)).
They were used to select the area only. Checked 2026-12-29.

In addition to Carrer de Salvà, 102 ordinary buildings in Sant Antoni
and 312 in el Poble-sec have stepped roofs here. These were single
blocks. Each keeps its original ground plan and maximum height. We used
the floor records to distinguish lower rear extensions, upper levels set
back from the street and internal courts. A sampled overlap of at least
91% with one parcel was required. Edges close to the mapped boundary
were aligned to it. We left uncertain matches unchanged. The city's own
palette and ordinary windows keep the change to shapes and materials.

Where OpenStreetMap provides an [address](about.json), the entry uses it.
Otherwise a nearby [street](road-facts.json) gives the vicinity. The
street does not imply a particular door or postal address. All shapes
here are estimates. No names have been added to the city records.

### Theatres and public buildings

The [mapped venues](street.json) locate the Victòria, Condal, Teatre
Apolo and Sala Apolo. We kept each building's upper volumes. A plain
canopy and dark entrance distinguish each foyer on Paral·lel and Nou de
la Rambla. Their heights, widths and colors are estimates. No names or
logos are drawn. The Lliure and Mercat de les Flors keep their different
[roof outlines](scene.json) and open spaces. We estimated the low caps
on the Lliure and the tiled ridge over the hall.

On Tapioles the outline of Santa Madrona locates the apse. The small
octagonal upper floor in the open INSPIRE data locates the bell tower.
The [record](facts.json) gives 14.2 m. We used that for the nave and
estimated 36 m to the top of a simple spire. The tabulated floors are
not a measurement of a church tower.

In Sant Antoni the library keeps its 7 m high passage to the garden.
The old factories, the Manso health centre and Casa Granell Manresa
use the same two sources for their shapes as the houses. The volume
and color changes on the Poble-sec side include Centre Albareda,
Sant Salvador d'Horta and Espai Bombers. Several small buildings by
the Grec and the pavilion by the fountains were tall blocks. We used
the floor counts to lower them. Roofs, openings and finishes are
estimates. The modern buildings use simple shapes throughout.

### From Plaça d'Espanya to Montjuïc

* The three arms of the [fountain](scene.json) were drawn as a solid
  21 m wall. The arms are low and only the centre reaches 21 m. The
  simple stone and bronze shapes omit the sculpture.
* The [Palau Nacional](buildings/r21195792.json) keeps the mapped outline
  and both open courts. Two plain sections represent the main block and
  its higher centre. The INSPIRE parts help locate the central range. One
  plain dome fits between the courts and brings the building to the 58 m
  suggested by the [landmark list](https://github.com/orbitaloop/barcelona-3d/blob/01346e094c8f1eef24b234e7358be885624f82fe/pipeline/landmarks_list.py).
  The lower heights, dome proportions and colors are estimates. We left
  out the towers and lanterns because the design may still be protected.
* On the hillside we kept the mapped heights of the archaeology museum,
  the chapel of Santa Madrona and the lighthouse. The small octagon
  locates the lantern on the lighthouse. Floor counts in the open
  survey separate the low wings of the Fundació Joan Miró from the high
  part by the avenue and the side block of the Palau Municipal d'Esports
  from its hall. We used simple volumes and estimated roof profiles.

OpenStreetMap and INSPIRE credits are given above. Checked 2026-12-29.

### Along the Ronda, Floridablanca, Calàbria and Rocafort

[The mapped entrances and venues](street.json) locate the Renoir cinema
on Floridablanca, a theatre door at the north end of the building on
Muntaner, and the former brewery at 41 Ronda de Sant Antoni. The point
for the brewery is just across the line between two plots. The
[address](about.json) places it at 41. The two adjacent fronts keep
separate roof lines. The theatre point marked 4 Muntaner lands by the wall of the
building listed at 2. We left the building record alone.

The [cinema record](facts.json) gives 25 m. The floor survey has one
level in the two parts of the hall. We kept the recorded height and a
plain upper wall. For Calàbria 66–78, Rocafort 42 and the buildings on
Vilamarí and Plaça de la Universitat, we kept the original overall
heights and used the open floor survey to locate lower sections.
Doors, canopies, openings and colors are estimates. Checked 2026-12-29.

### Ground floors

We used [street.json](street.json) to locate premises on both sides
of the Paral·lel. Each point used is inside one building, close to a
wall facing a [mapped street](road-facts.json). We checked that the
street and number agreed where we had both addresses. We left out
indoor and upper-level premises, uncertain matches and points too close
together. The notes in each file give the map ids of the points used.

This gives 112 shopfronts in Sant Antoni and 72 in el Poble-sec, on
164 buildings, in addition to the work on Carrer de Salvà. Forty are
on the stepped buildings above. A shop point is not a survey of a door.
We used plain rectangles and estimated their exact positions, widths,
heights and colors. No trade names or lettering are drawn. No shop
records were added or changed. Sources checked 2026-12-29.

### Carrer de Salvà entrance positions

Extract from the earlier volunteer survey of OpenStreetMap on this street.
© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
The node numbers identify the address points, and the building ids
give the outlines we used. Coordinates are east and north in half metres
from the Barcelona map centre, 41.387, 2.1701. The map projects these
with the same scale as `scene.json`. Checked 2026-12-29.

| Number | Node | Building | East | North |
| --- | --- | --- | ---: | ---: |
| 1 | n11850651848 | r17519386 | -552.6 | -2759.1 |
| 3 | n6033605286 | w1276469521 | -558.9 | -2784.1 |
| 4-2 | n11962118883 | w1278064994 | -573.4 | -2753 |
| 5 | n11850651770 | r17519379 | -570 | -2793.7 |
| 7 | n11966051834 | w1276469436 | -576.3 | -2809.7 |
| 8-6 | n11962118878 | r17537105 | -587.7 | -2781.6 |
| 9 | n11850651397 | r17519370 | -587.3 | -2828 |
| 10 | n11865544880 | r17537108 | -598.3 | -2807.6 |
| 11 | n11966024159 | r17519382 | -593.8 | -2844.5 |
| 12 | n11962108645 | r17537106 | -607.6 | -2821.3 |
| 13 | n11850651774 | r17519377 | -602.6 | -2858.4 |
| 14 | n11865544879 | w1278065029 | -615 | -2840.7 |
| 15 | n11966051816 | r17519373 | -612.6 | -2881.8 |
| 16 | n11865544881 | r17537107 | -622.4 | -2855.4 |
| 17 | n11850651876 | w1276469456 | -623.8 | -2900.6 |
| 18 | n11865545159 | w1278065028 | -629.2 | -2869 |
| 19 | n11850651708 | r17519369 | -634.3 | -2921.4 |
| 20 | n11865545151 | w1278065140 | -636.7 | -2883.8 |
| 21 | n11850651795 | w1276469527 | -648 | -2948.7 |
| 22 | n3979813162 | r17537111 | -649.5 | -2901.6 |
| 23 | n4903475306 | w1276469505 | -669.4 | -2991.5 |
| 24 | n11962118897 | w1278065025 | -658.1 | -2921.3 |
| 25 | n11850651789 | w1276469505 | -671.2 | -2994.7 |
| 26 | n11962118914 | w1278065094 | -666.7 | -2938.4 |
| 27 | n11966024147 | r17519372 | -679.3 | -3014.6 |
| 28 | n11962118877 | w1278065043 | -679.8 | -2964.4 |
| 29 | n11966051803 | r17519367 | -687.3 | -3030.4 |
| 30 | n11865545082 | r17537115 | -692.5 | -2994.6 |
| 31 | n11850651792 | w1276469507 | -695.6 | -3043.1 |
| 32 | n11865545086 | w1278065105 | -706.1 | -3021.6 |
| 33 | n11850651852 | r17519378 | -703.1 | -3058 |
| 34 | n11865545084 | w1278065103 | -713.6 | -3036.5 |
| 35 | n11850661953 | w1276471321 | -721.9 | -3096.1 |
| 36 | n11865545116 | w1278065146 | -721.3 | -3051.7 |
| 37 | n11850661742 | r17519398 | -732.9 | -3117.7 |
| 38 | n11962108653 | r17537127 | -742.9 | -3090.2 |
| 39 | n11850661811 | w1276471292 | -740.8 | -3133.3 |
| 40 | n11962108648 | w1278065362 | -751.5 | -3107.2 |
| 41 | n11850661806 | w1276471383 | -746.1 | -3143.8 |
| 42 | n3979758048 | w1278065390 | -772 | -3127.8 |
| 43 | n11966024150 | w1276471357 | -750.4 | -3156 |
| 44 | n11865546910 | w1278065429 | -767.4 | -3142.9 |
| 45 | n11966051838 | w1276471373 | -755.4 | -3165.9 |
| 46 | n11865546877 | r17537124 | -774.3 | -3156.5 |
| 47 | n11966051871 | r17519395 | -761.1 | -3177.2 |
| 48 | n11865546868 | w1278065394 | -783.1 | -3174 |
| 49 | n11966051885 | w1276471338 | -766.2 | -3187.2 |
| 50 | n11865546891 | w1278065400 | -791.2 | -3189.9 |
| 51 | n11966024166 | w1276471326 | -771.6 | -3197.9 |
| 52 | n11962118881 | w1278065387 | -796.5 | -3196.4 |
| 53 | n11850661504 | r17519397 | -778.7 | -3208.3 |
| 54 | n11865546913 | r17537123 | -803.3 | -3214 |
| 55 | n11850661965 | w1276471331 | -783.9 | -3218.5 |
| 56 | n11962118901 | w1278065870 | -815.7 | -3249.3 |
| 57 | n11966051780 | w1276472863 | -794.7 | -3258 |
| 58 | n11962118919 | w1278065903 | -820.4 | -3267.3 |
| 59 | n11966051791 | r17519415 | -799.5 | -3276.5 |
| 60 | n11865551725 | w1278065872 | -822.6 | -3282.1 |
| 61 | n11966051856 | r17519420 | -804 | -3293.4 |
| 62 | n11865551727 | w1278065902 | -825.7 | -3293.6 |
| 63 | n11850670798 | w1276472865 | -809 | -3305.6 |
| 64 | n11865551651 | w1278065897 | -828.6 | -3304.9 |
| 65 | n11850671012 | w1276472887 | -812.1 | -3317.4 |
| 66 | n11865551748 | w1278065887 | -832.7 | -3320.4 |
| 67 | n11850670920 | w1276472890 | -815 | -3328.2 |
| 68 | n11865551674 | w1278065877 | -836.6 | -3335 |
| 69 | n11966051861 | w1276472919 | -816.8 | -3342 |
| 70 | n11962108665 | w1278065894 | -841.8 | -3347.8 |
| 71 | n11850670908 | w1276472893 | -821.2 | -3351.7 |
| 72 | n11962108649 | w1278065876 | -846.7 | -3366.3 |
| 73 | n11850670987 | r17519418 | -825.3 | -3367.5 |
| 74 | n11962108660 | w1278066381 | -857.1 | -3404.8 |
| 75 | n11850680876 | w1276474492 | -836.9 | -3411.4 |
| 76 | n11865556099 | r17537132 | -862.2 | -3431.4 |
| 77 | n11850680875 | w1276474529 | -843 | -3434.2 |
| 79 | n11964905188 | w1276474469 | -845.9 | -3452.1 |
| 80-78 | n11962118889 | w1278066360 | -869.7 | -3452.3 |
| 81 | n11964905183 | w1276474502 | -849.7 | -3466.3 |
| 83 | n11964905180 | w1276474504 | -855.1 | -3487 |
| 84-82 | n11962118925 | r17537133 | -875.7 | -3475.1 |
| 85 | n11964905197 | w1276474503 | -859.3 | -3502.9 |
| 87 | n11850680917 | w1276474507 | -863.1 | -3510.3 |
| 88-86 | n11962118921 | w1278066404 | -881.7 | -3497.2 |
| 89 | n11850662026 | w1276474514 | -866.1 | -3521.5 |
| 90 | n11865556170 | w1278066409 | -884.5 | -3515.6 |
| 91 | n11964905195 | w1276474501 | -869 | -3539.6 |
| 92 | n11962108643 | w1278066418 | -889.4 | -3525.7 |
| 93 | n11964905190 | w1276474530 | -873.6 | -3557 |
| 94 | n11865556183 | w1278066413 | -890.6 | -3538.6 |
| 95 | n11964905176 | w1276474509 | -876.4 | -3567.8 |
| 96 | n11865556041 | w1278066417 | -894.7 | -3553.8 |

## The tiles of the Passeig de Gràcia

`site/scripts/art/barcelona-passeig-de-gracia.mjs` draws them.

- **The tile:** Antoni Gaudí designed it in 1904, and the city paved the street with a new edition in 1997, says [its maker, Escofet](https://www.escofet.com/en/blog/true-story-gaudis-panot). It is [25 cm wide](https://hardscapeproducts.co.uk/product/urban-paving-gaudi/).
- **The pattern and the gray** are from photos on Wikimedia Commons: [Panot Gaudí, 2015](https://commons.wikimedia.org/wiki/File:Panot_Gaud%C3%AD.JPG) (CC BY-SA 4.0) and [Fale - Spain - Barcelona - 46](https://commons.wikimedia.org/wiki/File:Fale_-_Spain_-_Barcelona_-_46.jpg) (CC BY-SA 3.0). Nothing is copied from them. The shell, the starfish and the sea plant are drawn in a simpler form.
- **Estimated:** that the tiles reach from curb to wall on every block, and the granite curbs.

## Camp Nou

Original simple model by miquelt9-bot, MIT, drawn by
[barcelona.mjs](../../../site/scripts/art/barcelona.mjs). References checked
2026-12-30. OpenStreetMap contributors, ODbL, provide the stadium outline and
pitch in `barcelona.json`. FC Barcelona gives the 105 by 68 m playing area,
the pre-works 49.67 m maximum height, and describes the finished stadium,
roof included, at almost 105,000 capacity at <https://www.fcbarcelona.com/en/club/facilities>. Its Espai Barça
page describes the new third tier, double VIP ring, large terraces and
48,000 m² cable roof at
<https://espaibarca.fcbarcelona.com/en/spaces/future-spotify-camp-nou>.
Construction photographs checked for the three terrace slabs and recessed
structure include Pere López Brosa's July 2025 view
<https://commons.wikimedia.org/wiki/File:Obres_del_Camp_Nou_-_20250718_193920.jpg>
(CC BY-SA 4.0) and a December 2025 view
<https://commons.wikimedia.org/wiki/File:Photograph_of_construction_work_at_Camp_Nou_in_December_2025.jpg>
(CC0). No photograph or rendering is included or traced. Because Spain's
public-place exception names pictures rather than 3D models, the model stays
simple massing with generic stadium parts: no crest, lettering, seat pattern
or copied facade detail. Tier and terrace heights are estimates. No roof is
shown: the cable roof was not yet installed in December 2026, so the model
matches the stadium as it stood then. The roof can be added once it is in
place.


## Avinguda de la Reina Maria Cristina and the climb to the Palau Nacional

Run `node site/scripts/art/maria-cristina.mjs` after rebuilding the Barcelona
map, roads, road facts and trees. Checked 2026-12-29. The
[survey](../../../site/scripts/art/maria-cristina.json) comes from this
[OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map?bbox=2.1485,41.36825,2.155,41.376)
by OpenStreetMap contributors, ODbL 1.0. Distances are in metres from the
middle of the museum's main entrance. The second coordinate runs downhill
towards the gap between the Venetian Towers. The hall outline uses the
city's half-metre grid.

* **The avenue.** The two walks r14721228 and r14721229 flank the existing
  roads. Relations r9385560 through r9385565 give three groups of 11, 8 and
  3 separate basins on each side. The extract also locates the benches and
  flagpoles. [Didier Descouens’ view down the avenue](https://commons.wikimedia.org/wiki/File:%28Barcelona%29_Avinguda_de_la_Reina_Maria_Cristina_view_from_Pla%C3%A7a_de_Josep_Puig_i_Cadafalch.jpg) helped with
  the paving, lamps and edging. The open map already supplies the hedges.
  Ways w61885619 and w61885626 carry foot traffic across the junction at
  Rius i Taulet next to w818085813 and w818085816. The bridge widths,
  clearance, furniture and lamp spacing are estimates.
* **Plaça de Carles Buïgas.** The [Font Màgica](https://ca.wikipedia.org/wiki/Font_M%C3%A0gica_de_Montju%C3%AFc)
  by Carles Buïgas has circular upper pools 35 m and 12 m across, with
  rises of 1.50 m and 1.85 m. The outer pool and lawn use w35816134
  and w305835540. The plain basins show the fountain at rest.
  The two raised pools have solid footprints just inside their rims so
  walkers can pass around them without walking under the water.
  [Jordi Domènech’s photograph](https://commons.wikimedia.org/wiki/File:La_font_de_Montju%C3%AFc_amb_Collserola_al_fons.jpg) helped locate the rings.
  [The view from Rius i Taulet](https://commons.wikimedia.org/wiki/File:Barcelona_-_Avinguda_de_Rius_i_Taulet_-_View_SSE_towards_Pla%C3%A7a_de_Carles_Bu%C3%AFgas_%26_Font_Magica_de_Montju%C3%AFc_1922_by_Carles_Bu%C3%AFgas%2C_4_Ionic_Columns_%281928%2C_rebuilt_in_2011%29_by_Josep_Puig_i_Cadafalch_%26_Palau_Nacional_1929.jpg) shows the lower steps on either side
  of the three channels w532827757, w560644410 and w560644411.
* **Plaça de Josep Puig i Cadafalch.** [Les Quatre Columnes](https://ca.wikipedia.org/wiki/Les_Quatre_Columnes)
  gives 20 m including the bases. Relation r1819559 locates all four.
  [Didier Descouens’ photograph](https://commons.wikimedia.org/wiki/File:%28Barcelona%29_Quatre_Columnes_%28Four_Columns%29_by_Josep_Puig_i_Cadafalch.jpg) shows their spacing and color.
  Simple shafts and slabs stand for Josep Puig i Cadafalch’s columns.
  The two flights at each side of w126852908 have a landing between them.
* **The climb.** Ways w126838622 and w126838623 give 15 steps to
  Plaça de les Cascades (w61885588), and w61885591 gives 74 above it.
  The two runs of thirteen pools (r9385566 and r9385567) flank the
  [three rounded basins](https://commons.wikimedia.org/wiki/File:Barcelona_-_Montju%C3%AFc_-_Pla%C3%A7a_del_Marqu%C3%A8s_de_Foronda_-_View_SSE_towards_Les_Cascades_de_Montju%C3%AFc_%26_Palau_Nacional_1929.jpg). The upper stairs w61885612, w61885587
  and w1559026060 turn twice around the planted banks. The walk reaches
  w882862811 on the mirador and the two mapped lines of steps by the
  entrance, w666599332 and w666599335. The paired halls and the stairs
  are visible [from the lower square](https://commons.wikimedia.org/wiki/File:Barcelona_-_Pla%C3%A7a_de_Josep_Puig_i_Cadafalch_-_View_SE_towards_Palau_Nacional_1929_-_Palau_d%27Alfons_XIII_%281919%29_%26_Palau_de_Vict%C3%B2ria_Eug%C3%A8nia_%281923%29_-_Neo-Baroque_architecture.jpg).

The three views from Rius i Taulet and the squares are by Txllxt TxllxT.
The Commons views are CC BY-SA 4.0 except Jordi Domènech’s (CC BY-SA 3.0).
No images are included. Terrace heights interpolate the city's existing
IGN ground survey. The other step counts, risers, coping, water levels,
materials, colors and planting heights are estimates. The builder's extra
trees on the newly paved area are omitted. The mapped trees remain.

### Exhibition halls on both sides of the avenue

The [OpenStreetMap extract](https://api.openstreetmap.org/api/0.6/map?bbox=2.1485,41.36825,2.155,41.376)
and the existing Barcelona scene give the outlines. The INSPIRE Buildings
dataset of the Dirección General del Catastro, December 2026, through
orbitaloop/barcelona-3d as credited above, has the building parts. Its
INSPIRE license allows reuse and transformation, as those credits say, and
place.json names the source. The parts help locate the changes in height at the
Palau del Vestit and Hall 1. They also show that the restaurant building
beside Hall 1 (w1106176151) has two levels. Its generated 24.5 m block
becomes 8.7 m.

[Fira’s venue guide](https://guestevents.firabarcelona.com/web/app/uploads/2022/02/fira-montjuic-2.pdf)
shows the open Plaça de l’Univers, the exhibition halls and their roof
profiles. Its Hall 1 sheet gives 13.90 m for the exhibition space, higher
than the 11 m on the map. The hall gets a 14.15 m wall above average
ground and shallow pitches to 16.9 m, keeping the roof above a rise in
the terrain grid. At the Palau de la Metal·lúrgia, w1551280527 locates
the octagonal roof and n3387999595 the main entrance.

[Fira’s renovation plan](https://www.firabarcelona.com/en/montjuic-renovation/)
says the new congress centre will stand within the existing Palau d’Alfons XIII.
Its construction tag left the whole palace off the map. We restore
w22886369 and draw the two stepped halls beside the fountain with their
eaves at about the same elevation. The former conference centre and
Hall 4 stay out, as do the future buildings.

[Fira’s venue page](https://www.firabarcelona.com/en/montjuic/),
[Canaan’s view of the avenue](https://commons.wikimedia.org/wiki/File:Av_M%C2%AA_Cristina_%2828-4-11%29.jpg)
and [Txllxt TxllxT’s view of the fountain](https://commons.wikimedia.org/wiki/File:Barcelona_-_Pla%C3%A7a_de_Carles_Bu%C3%AFgas_-_Font_Magica_de_Montju%C3%AFc_-_View_SSE_towards_Palau_Nacional_1929_-_Palau_d%27Alfons_XIII_%281919%29%2C_4_Ionic_Columns_%281928%2C_rebuilt_2011%29%2C_Palau_de_Vict%C3%B2ria_Eug%C3%A8nia_%281923%29_by_Josep_Puig_i_Cadafalch.jpg)
helped check the colors and silhouettes. Both Commons photos are CC BY-SA
4.0. No imagery is included. The sections are simple, with estimated
roof pitches, opening widths, heights and colors. Checked 2026-12-29.
