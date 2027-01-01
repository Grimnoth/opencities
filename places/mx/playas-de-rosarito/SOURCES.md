# Playas de Rosarito

Map: OpenCities, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
Extract by OpenStreetMap France, 2026-12-23T02:18:51Z. The study area covers part of the urban locality.
Vertical dimensions are estimates except where a specific source is given. Recorded OSM heights may also be estimates.
Terrain adapted from Mapzen Terrain Tiles via AWS. Fuente: INEGI, Relieve continental, 2016.
USGS 3DEP, GMTED2010 and SRTM, NOAA ETOPO1. Terrain was resampled independently of INEGI.
The original display grid levels landmark foundations and blends into the surrounding samples over two cells.
The shoreline sets the display water surface to zero. Negative coastal land samples are shown at zero. No depths or tides are modeled.
The pier centerline is a symbolic 6 m map stroke. Closed pier outlines retain their mapped widths.
Mapped tree points remain. Generated tree symbols avoid the original landmark sites.

## Reproducible map data

The [source selection](https://github.com/chekos/baja-california-3d/blob/6f4181b0a9718dc08b2d3de2b0494592d437437f/review/opencities-revision/osm/playas-de-rosarito.json) gives each public way, its coordinates and the 2020 population tag on node/3602376339. Checked 2026-12-30.
OpenStreetMap France distributed the [Baja California extract](https://download.openstreetmap.fr/extracts/north-america/mexico/).
Its SHA-256 is `bdde371391c161bc33e26e920392005ae5b508d55f1b9d0ae4a7332f58149458`. The distributor rotates the latest file.
The official street and about commands read this extract. The read date records processing. Hours and addresses can change.
The building information comes from OSM. No linked Wikidata records were available in the facts file for this extract.

## Landmark geometry

All section outlines use the referenced OSM ways. Neutral colors and renderer window styles are schematic. No third-party photograph, texture, logo or artwork is included.
The building totals count unique mapped structures and supplemental outlines. Multiple parts of a single structure share one ID. Contributed sections replace their base building at display time. They do not add another building.

- Acceso del Hotel Rosarito (`w561630241`). The mapped entrance wing as a plain extrusion. Height is the base map estimate.
- Hotel Rosarito · A (`w563942702`). Plain extrusion. The height is a generic estimate. No tower names are inferred from room listings.
- Hotel Rosarito · B (`w563942704`). Plain extrusion. The height is a generic estimate. No tower names are inferred from room listings.
- Hotel Rosarito · C (`w563942707`). Plain extrusion. The L-shaped outline has ten mapped levels. Its height is estimated from the level count. No tower names are inferred from room listings.
- Palacio Municipal (`w558301231`). One outline from the OSM town hall. Height is approximate. Glazing, trim, ramps, palms, lettering and arches have been omitted.
- Centro Acuático Rosarito (`w559596428`). One plain mapped envelope. Height is approximate. No trusses, translucent strips, tile or pool interior.

### Hotel, park and market

The hotel parcel is `w892985276`. Its entrance and three connected tour targets use the separate building ways above. Their individual names and floor counts are not inferred from marketing descriptions.
The park uses the mapped paths and the original plain OSM buildings. A selection area follows path `w561346039` in park `w285604273`. No new cultural centre or historic stage is reconstructed. This map may predate recent work.

The market outline and pedestrian ways w563960070, w563960072, w563960074, w563960076, w563960080, w563960083 and w563960085 establish a grid of walkable corridors. The eastern opening faces Boulevard Benito Juárez. Stall divisions, low roofs and placement of merchandise are illustrative. Mapped commercial buildings along the south edge stay in the base layer. All colors and textile details are original.

The [original procedural market](https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs#L162-L241) is the only retained model. The market boundary and seven OSM paths above were independently checked against the source extract on 2026-12-30. The generic booths are illustrations. They do not identify individual vendors or reproduce an architect’s design. The artwork is MIT licensed. The underlying map is ODbL.

## Street coverage

One label describes a furniture service instead of the mapped shop and was omitted. The remaining 144 records come from the street command.

## Supplemental building outlines

Microsoft Global ML Building Footprints. Only open data was used.
These detections exclude overlaps with mapped buildings and street centerlines.
Heights for these footprints are estimated by the engine. The upstream source does not provide verified heights.
https://github.com/microsoft/GlobalMLBuildingFootprints

- https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=Mexico/quadkey=023013223/part-00045-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz (SHA-256 8224db7a1a8283b96a079f8aecfd8bfb24bea624c747744b7a74883c762b596f)

Community Data License Agreement - Permissive - Version 2.0

This is the Community Data License Agreement - Permissive, Version 2.0 (the "agreement"). Data Provider(s) and Data Recipient(s) agree as follows:

1. Provision of the Data

1.1. A Data Recipient may use, modify, and share the Data made available by Data Provider(s) under this agreement if that Data Recipient follows the terms of this agreement.

1.2. This agreement does not impose any restriction on a Data Recipient's use, modification, or sharing of any portions of the Data that are in the public domain or that may be used, modified, or shared under any other legal exception or limitation.

2. Conditions for Sharing Data

2.1. A Data Recipient may share Data, with or without modifications, so long as the Data Recipient makes available the text of this agreement with the shared Data.

3. No Restrictions on Results

3.1. This agreement does not impose any restriction or obligations with respect to the use, modification, or sharing of Results.

4. No Warranty; Limitation of Liability

4.1. All Data Recipients receive the Data subject to the following terms:

THE DATA IS PROVIDED ON AN "AS IS" BASIS, WITHOUT REPRESENTATIONS, WARRANTIES OR CONDITIONS OF ANY KIND, EITHER EXPRESS OR IMPLIED INCLUDING, WITHOUT LIMITATION, ANY WARRANTIES OR CONDITIONS OF TITLE, NON-INFRINGEMENT, MERCHANTABILITY OR FITNESS FOR A PARTICULAR PURPOSE.

NO DATA PROVIDER SHALL HAVE ANY LIABILITY FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING WITHOUT LIMITATION LOST PROFITS), HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE DATA OR RESULTS, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.

5. Definitions

5.1. "Data" means the material received by a Data Recipient under this agreement.

5.2. "Data Provider" means any person who is the source of Data provided under this agreement and in reliance on a Data Recipient's agreement to its terms.

5.3. "Data Recipient" means any person who receives Data directly or indirectly from a Data Provider and agrees to the terms of this agreement.

5.4. "Results" means any outcome obtained by computational analysis of Data, including for example machine learning models and models' insights.

## License for the procedural market

MIT License

Copyright (c) 2026 Baja California 3D contributors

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
