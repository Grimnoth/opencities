## Alboraia landmark shapes

Consulted December 30, 2026. The two shapes use [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, for the [church perimeter](https://www.openstreetmap.org/way/1201528740) and [chapel perimeter](https://www.openstreetmap.org/way/217909005).

Roof heights above local ground and the positions of the bell tower, crossing, nave and lower rear roof come from [IGN, LiDAR-PNOA third coverage](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3). Obra derivada de LiDAR-PNOA-cob3 2022-2025 CC BY 4.0 scne.es. The 2023 survey tiles are 727-4376, 729-4376 and 730-4376, zone 30, NPC02. The modeled tops are estimates. Thin structures such as weathervanes can go undetected.

The town’s descriptions of the [parish church](https://www.turismoalboraya.es/es/descubre/activa/lugares/parroquia-de-la-asuncion-de-nuestra-senora) and [Ermita dels Peixets](https://www.turismoalboraya.es/en/discover/active/places/ermita-dels-peixets) identify the chapels and transept, and the gable, buttresses and pinnacles.

We checked the facades and estimated colors against two Wikimedia Commons photographs. Neither image was traced or included as a texture.

- [Alboraia. Església.JPG](https://commons.wikimedia.org/wiki/File:Alboraia._Esgl%C3%A9sia.JPG), © Enrique Íñiguez Rodríguez (Qoan), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
- [Ermita Els Peixets.jpg](https://commons.wikimedia.org/wiki/File:Ermita_Els_Peixets.jpg), Echiner, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

## First survey pass, superseded totals

On December 30, 2026 we matched plain, single outlines to [Geofabrik's OpenStreetMap extract](https://download.geofabrik.de/europe/spain/valencia.html). We kept explicit heights, levels, separate sections, historic buildings and named height facts. Footprints over 3,000 square metres were excluded.

- [PNOA 2023](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) supplied 928 heights. File names use the northwest corner in kilometres in EPSG:25830. We used the 24 files matching `PNOA_2023_VAL_X-Y_H30_NPC02.laz` with X from 725 to 730 and Y from 4374 to 4377. Subtract the median nearby ground elevation within 12 m of the walls from the median roof elevation at least 1 m inside. Require 12 roof cells covering at least 70% of the interior and 15 ground cells. The middle 80% of the readings must span at most 3 m on the roof and 1.5 m on the ground.
- [IGN's normalized building grid](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=725000,4373000,732000,4380000&WIDTH=2800&HEIGHT=2800&FORMAT=application/asc) supplied 592 heights. Obra derivada de PNOA-LiDAR MDSn Edificaciones 2009 CC BY 4.0 scne.es. Require eight valid cells, at least 85% coverage and a spread of at most 3 m between the 10th and 90th percentiles. Older records can miss subsequent changes.
- Use only surveys after a mapped construction year. Omit disagreements between flights over 4 m. Changes over 12 m from laser data need both flights within 2 m. Round the retained roof heights to half metres.
- [DG Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0. Where one above-ground floor count covers at least 80% of the footprint, compare the laser height with 3.4 m per floor plus 0.6 m. Of 214 sample matches, four differences over 4 m without agreement between flights were held back. Another 13 buildings use Catastro floors corroborated by the older grid. These are floor estimates.

## Tour

[Port Saplaya](https://www.openstreetmap.org/relation/2169641) uses a narrow clickable strip on the water. The [Palauet Nolla point](https://www.openstreetmap.org/node/2541159063) falls within [this mapped building](https://www.openstreetmap.org/way/888214816). [Horchatería Daniel](https://www.openstreetmap.org/way/413186456) uses its existing outline.

The original OpenStreetMap build supplied three recorded heights. The two PNOA sources contribute the other 1,520. The first pass had 2023 tiles only in the south. The supplementary pass includes Meliana and the rest of the map. These are survey dates, not a guarantee of current roof height.

For the 13 additional floor estimates, require the older grid to have at least five positive cells covering at least 60% of the outline and a median between 2.7 times the floor count and 3.6 times the count plus 1 m. Round the floor estimate to the nearest half metre. A high or multi-level roof can differ from this proxy.

The [reviewed heights](../../../site/scripts/art/alboraia-heights.json) list OpenStreetMap IDs by source. The two PNOA groups give metres above ground. The Catastro group gives the 13 above-ground floor counts. The extract checksum identifies the input used in [the rebuild](LESSONS.md). The outline checksum covers the original building and part rows sorted by the selected IDs, serialized as a compact JSON array. Both use SHA-256.

## Supplementary survey pass

The additional survey pass replaces 570 estimates and refreshes 342 older measurements. Of 9,248 individual buildings, 2,072 have measured or recorded heights, 2,888 use floor counts and 4,288 (46.4%) still use estimates. The earlier 2023 survey pass included 610 high-confidence and 277 moderate-confidence measurements. One further moderate-confidence measurement comes from 2015.

PNOA laser surveys provide heights for 2069 buildings (1818 from 2023, 1 from 2015, 250 from 2009). Catastro supplies 36 floor counts, 12 in the first pass and 24 in the follow-up. Other heights use mapped values, floors or estimates. Older surveys may predate construction.

The additional pass uses [PNOA 2023](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) and [PNOA 2015](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) from IGN and CNIG, CC BY 4.0 scne.es. The earlier [2009 surface grid](https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado) supplies additional comparisons. We checked plain, single-outline OSM buildings against their original geometry. A typical 2023 height uses the median of classified roof cells one metre inside the walls, minus the median of nearby classified ground. The scan must cover at least 70% of the interior cells with at least twelve roof cells and fifteen ground cells. Doubtful cases are withheld. Survey agreement cannot rule out later alterations.

[Dirección General del Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0, supplies checks and floor counts. New floor-only proxies require at least 96% coverage at one floor count. Each uses 3.4 m per floor plus 0.6 m rounded to half metres. Dates are used only where supplied. A record update date does not establish construction. The 2015 comparison uses IGN data via the [Flai Open LiDAR Hub mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). Attribution follows the original IGN CC BY 4.0 scne.es terms. For 3 stepped outlines, cadastral parts match distinct roof levels. A fifth of the roof cells were withheld from fitting and the rounded sections were checked again.

Before removing five synthetic trees from the channel, the inventory contained 26,620 trees. Of these, 4,160 receive new heights. Inventory records support 727 of those heights. Inventory matches supply 2,537 new crown shapes. A further 286 crowns match the earlier Benimaclet corrections on shared trees. 727 trees change both height and crown shape. Positions and existing authored shapes are preserved. 335 street bins from València’s municipal inventory pass the location and clearance checks. Existing bin coordinates are retained. Crown widths are diagnostics only. Joined canopies may mask shorter trees. See the individual dataset credits in [place.json](place.json).

The upstream fence generator read 1,980 barriers from the same regional OpenStreetMap extract. Known materials are sparse. Unspecified materials use the standard renderer defaults. © OpenStreetMap contributors, ODbL.

## 2023 roof survey tiles

The roof sample had 43 of 43 tiles that intersect the tested footprints’ bounding boxes with a 12 m buffer for nearby ground. These are inputs to the sampler. A listed tile may yield no accepted roof height.

Each filename is `PNOA_2023_VAL_X-Y_H30_NPC02.laz`. The table gives the northwest corner in kilometres in ETRS89 / UTM zone 30N (EPSG:25830). The easting ranges include both endpoints.

| Northing (Y) | Eastings (X) |
|---:|:---|
| 4374 | 725–730 |
| 4375 | 725–730 |
| 4376 | 725–730 |
| 4377 | 725–730 |
| 4378 | 725–730 |
| 4379 | 725–730 |
| 4380 | 725–731 |

## Source access

The original regional LiDAR inputs shared with the València survey were downloaded on December 30, 2026. The expanded 2023 roof cache includes later tiles whose individual retrieval dates are unavailable. Supplementary INSPIRE Buildings WFS requests are logged on December 30, 2026 (UTC). The València municipal tree inventory was captured on December 30, 2026. The OpenStreetMap regional extract used for the survey comparisons is stamped `2026-12-29T21:22:51Z`.

## Barranc del Carraixet

The channel continues in the open between Alboraia and the estuary. [OpenStreetMap way 1521794776](https://www.openstreetmap.org/way/1521794776) marks the intermittent bed, [way 1496644178](https://www.openstreetmap.org/way/1496644178) its general course and [way 31584602](https://www.openstreetmap.org/way/31584602) the permanent mouth. © OpenStreetMap contributors, ODbL.

The bed uses the tall-grass shade. The narrow line within it follows the course visible in [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities), checked against the [ICV 2025 orthophoto](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities). The Carraixet orthophoto views were retrieved on December 31, 2026. The dry sand line marks the channel in a typical dry spell. Its two-metre width and colour are visual conventions. Water and reeds vary with season and rainfall. The two mosaics can share exposures. Obra derivada de PNOA Máxima Actualidad, CC BY 4.0 scne.es. Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025, CC BY 4.0 Generalitat.

Five synthetic tree records were removed from the narrow trace. The [2023 PNOA LiDAR](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) NPC02 tiles (728-4377, 729-4377, UTM 30N) give dense ground coverage and zero class 5 vegetation returns within three metres of the reviewed positions. PNOA Máxima Actualidad and ICV 2025 both show a continuous channel at those positions. Obra derivada de LiDAR-PNOA-cob3 2022–2025 CC BY 4.0 scne.es. The [replay ledger](../../../site/scripts/art/alboraia-carraixet.json) records the exact removals.

For the dry-weather view the ledger removes only the generated water strips for [w1496644177](https://www.openstreetmap.org/way/1496644177), [w1496644179](https://www.openstreetmap.org/way/1496644179), [w1496644181](https://www.openstreetmap.org/way/1496644181). These OpenStreetMap ways have `intermittent=yes`. Each strip exactly matches the default 12 m builder geometry, including the margin outside the playable square. The tall-grass shade follows the mapped intermittent bank outlines [w31584538](https://www.openstreetmap.org/way/31584538), [w31584405](https://www.openstreetmap.org/way/31584405), [r12013438](https://www.openstreetmap.org/relation/12013438), [w31584280](https://www.openstreetmap.org/way/31584280). This is a seasonal interpretation. It does not predict water levels after rain.

## Roof profiles in Almàssera and Bonrepòs i Mirambell

The [Dirección General del Catastro INSPIRE Buildings service](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities) supplies divisions inside 50 mapped outlines in Almàssera and 17 in Bonrepòs i Mirambell. Heights use classified [2023 PNOA roof and ground samples](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) and [2015 PNOA controls](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2), CC BY 4.0 scne.es. The [OpenStreetMap](https://www.openstreetmap.org/copyright) outlines and IDs remain intact. The ledger marks 196 of 698 sections (24.2% of area) as estimates. Of these, 29 are above the former height. Each has supporting roof returns in that section. The remaining estimates retain or reduce the original height. All 67 outlines stay in the estimated count.

The original 7.5 m outline of [way 887379319](https://www.openstreetmap.org/way/887379319) now has roof sections between 19.5 m and 23 m. Across the accepted outlines, the mean absolute difference on 21,539 reserved 2023 roof cells fell from 4.85 m to 1.29 m. Both the older flight and the reserved subset helped select the changes. These results describe the accepted roofs only. The area-weighted share of ground-only interior cells was about 6.3% in 2023. A courtyard can still be filled by the original perimeter. Where most interior returns indicate ground, we retain the previous height.

## Industrial roofs

[Catastro INSPIRE BuildingPart](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities) supplies the divisions inside these [OpenStreetMap](https://www.openstreetmap.org/copyright) outlines. The [2023 flight](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) supplies heights. The [2015 flight](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) checks them. The 2015 tiles came through the [Flai mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). The original credits in place.json apply to these sections.

| OSM way | Measured sections | Estimated sections | Measured heights | Reserved 2023 cells | Mean absolute difference in m, before → after |
|---|---:|---:|---:|---:|---:|
| [886994456](https://www.openstreetmap.org/way/886994456) | 19 | 4 | 6–9 m | 1,871 | 1.02 → 0.40 |
| [887538318](https://www.openstreetmap.org/way/887538318) | 20 | 2 | 7–12 m | 4,651 | 1.67 → 0.45 |
| [887989290](https://www.openstreetmap.org/way/887989290) | 3 | 1 | 8.5–10 m | 1,300 | 1.51 → 0.40 |

Each footprint keeps its original outside edge and map ID. Each section uses the median classified roof return above nearby ground, rounded to 0.5 m, or keeps the old estimate where the evidence is weak. The building stays in the estimated count if any section retains the original height. Local floors alone would make several tall sheds too low.

The comparison uses a fifth of the interior cell locations reserved during fitting. Each measured section had to pass checks against those returns and the earlier flight. The figures describe accepted roof sections and exclude unmeasured edges. They do not measure error across the whole map. The two shared outlines use identical measured heights in Alboraia and Massamagrell. Their remaining edge sections retain each map’s original estimate.

At Bonrepòs i Mirambell the 2023 and 2015 inputs both use tile 726-4378, with different sizes. The cadastral query covers ETRS89 / UTM zone 30N from (726000, 4377000) to (727000, 4378000). Twenty main groups cover 26,537 m² of the 28,992 m² rendered footprint. We kept the two less certain areas at 7.5 m. No passage was cut through a roof solely because the cadastre lacked a polygon.

## Mapped agricultural plots

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [plot ledger](../../../site/scripts/art/alboraia-plots.json) identifies 721 mapped fields and 30 orchard outlines in the same OSM extract. Only closed ways edited in 2020 or later were eligible. Edits do not establish the survey date. A small inward drawing margin separates plots. These are land-use boundaries, unsuitable for property decisions.

[PNOA third coverage](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3), 2023 VAL H30 NPC02, CC BY 4.0 scne.es. The ledger lists the grid tiles. Class 6 returns in the two-metre inset exclude a plot. For orchard shading, at least 10% of the screening cells have first-return class 5 vegetation. Ordinary fields need ground returns and a consistent shade across existing satellite-derived plots. [ESA WorldCover and Copernicus Sentinel](https://esa-worldcover.org/en/data-access) credits remain in place. No individual trees, crop species or cadastral divisions are inferred from the shading.

## Shared building height

[OSM way 887921824](https://www.openstreetmap.org/way/887921824) now uses the same 10.5 m 2023 PNOA height as Massamagrell. The earlier three-floor Catastro proxy gave 10.8 m, rounded to 11 m. The 2023 measurement has 312 samples with 98.4% interior coverage. An inset check gave 10.9 m and the 2015 survey gave 11 m. This updates one part and the survey totals. No terrain changed.

Run `node site/scripts/art/alboraia-ground.mjs` after the earlier map overlays on the reviewed input. The script checks the original rows and height counts before applying these changes.

## Small agricultural roof

The 2023 PNOA-LiDAR flight places the roof of [way 985549664](https://www.openstreetmap.org/way/985549664) at a median elevation of 14.2 m. All 12 one-metre cells centred inside its outline have class 6 returns. Class 2 cells outside it within 20 m give a median of 11.5 m, a difference of 2.7 m. The model uses the survey importer’s 3 m lower bound in place of an 8 m estimate. Confidence is moderate because of the small footprint. The 2015 flight lacks roof returns there. Current imagery and the 2025 orthophoto show a roof. The adjacent Catastro record is on a different footprint and supplies no height here.

Imagery credits for these checks include [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) and [PNOA 2015](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0 scne.es, and [Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0.

## Additional roof check

The [Alcampo retail building](https://www.openstreetmap.org/way/30093279) has one mapped floor. Its previous 4 m proxy left the roof partly underground. PNOA 2023 gives a median roof elevation of 11.8 m from 16,372 one-metre cells and median exterior ground of 3.2 m within the bounding box extended by 24 m. The rounded height is 8.5 m. The 2015 medians were 11.9 m and 3.3 m.

For ground beneath this building, 8 m squares with at least eight exterior ground observations and a median within 2.5 m of the local median supply controls. Each terrain vertex uses the eight nearest controls weighted by 1 / (distance² + 16) in metres. Only 21 vertices inside the footprint or within 16 m of the edge were more than one metre too high. On the fifth of squares withheld from the fit, median absolute elevation error fell from 1.41 to 0.36 m for roof cells and 1.68 to 0.06 m for affected exterior ground cells.

Run `node site/scripts/art/alboraia-site.mjs` last, after all other scene changes.
