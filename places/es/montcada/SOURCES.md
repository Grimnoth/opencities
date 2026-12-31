# Montcada survey notes

## First survey pass, superseded totals and tile availability

The initial PNOA survey heights included 870 from 2009. Other heights use mapped values, floor counts or estimates. 730 of 870 survey readings lack a matching Catastro sample. Older surveys may predate construction. The ledger lists metres above local ground by survey year. OSM keys refer to ways. Keys beginning with `ign:` identify zero-based building rows in the checksummed scene. Use only a single unchanged outline without its own height or floor count. Exclude OSM ways with construction, part, ruin or shaped-roof tags. Keep explicit data and avoid changing roofs by over 12 m without two surveys within 2 m.

[IGN first coverage](https://pnoa.ign.es/pnoa-lidar/primera-cobertura), Obra derivada de PNOA-LiDAR MDSn Edificaciones 2009 CC BY 4.0 scne.es. Take the median of at least eight positive interior cells with at least 85% coverage and no more than 3 m between the 10th and 90th percentiles. Round to half metres. These readings may predate current construction. The 2.5 m grids in EPSG:25830 are [712-4373.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=712000,4373000,718000,4380000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [718-4373.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=718000,4373000,724000,4380000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4373.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4373000,730000,4380000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [712-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=712000,4380000,718000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [718-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=718000,4380000,724000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4380000,730000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4387.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4387000,730000,4394000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc).

[DG Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0. Checked 145 proposals where one floor count covered at least 80% of a footprint in the sample. Withheld 5 discrepancies of more than 4 m against 3.4 m per floor plus 0.6 m without corroborating flights. These are sample checks.

[CV-32 over the A-7](https://www.openstreetmap.org/way/23321272) uses [IGN MDS05](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mds05&CRS=EPSG:25830&BBOX=725850,4385930,726350,4386230&WIDTH=100&HEIGHT=60&FORMAT=application/asc), CC BY 4.0 scne.es. The 5 m surface cells suggest about 62.6 m above sea level at the west end, 63.2 m near the middle and 63.0 m at the east end. Anchor only the ends. OpenCities estimates the span because the terrain grid smooths the motorway cutting, so fixing the middle at the measured elevation would leave insufficient clearance. The grid cannot resolve kerbs or individual lanes.

## Tour outlines

Exclude all tour stops from the automated height edits. Two stops have custom sections based on the OSM footprint, PNOA height grid and any additional sources listed on each model. The other three retain their base shapes. The model files list sources and approximations.

- [Església de Sant Jaume](https://www.openstreetmap.org/way/24304797)
- [Ajuntament de Montcada](https://www.openstreetmap.org/way/24304528)
- [Ermita de Santa Bàrbera](https://www.openstreetmap.org/way/24305083)
- [Castell de la Senyoria - Palau dels Cruïlles](https://www.openstreetmap.org/way/910928891)
- [Església de Sant Honorat](https://www.openstreetmap.org/way/886559905)

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. IGN outlines and floors via [Overture](https://docs.overturemaps.org/attribution/), release 2026-12-16.0.

## Supplementary survey pass

The additional survey pass replaces 865 estimates and refreshes 478 older measurements. Of 19,024 individual buildings, 1,711 have measured or recorded heights, 15,291 use floor counts and 2,022 (10.6%) still use estimates. New 2023 survey assignments include 827 high-confidence and 481 moderate-confidence measurements. The 2015 flight supplies cross-checks only in this pass.

PNOA laser surveys provide heights for 1702 buildings (1310 from 2023, 392 from 2009). Catastro supplies 35 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.

The additional pass uses [PNOA 2023](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) and [PNOA 2015](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) from IGN and CNIG, CC BY 4.0 scne.es. The earlier [2009 surface grid](https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado) supplies additional comparisons. We checked plain, single-outline OSM buildings against their original geometry. A typical 2023 height uses the median of classified roof cells one metre inside the walls, minus the median of nearby classified ground. The scan must cover at least 70% of the interior cells with at least twelve roof cells and fifteen ground cells. Doubtful cases are withheld. Survey agreement cannot rule out later alterations.

[Dirección General del Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0, supplies checks and floor counts. New floor-only proxies require at least 96% coverage at one floor count. Each uses 3.4 m per floor plus 0.6 m rounded to half metres. Dates are used only where supplied. A record update date does not establish construction. The 2015 comparison uses IGN data via the [Flai Open LiDAR Hub mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). Attribution follows the original IGN CC BY 4.0 scne.es terms.

Among 61,373 trees, 3,960 receive new heights. Inventory records support 0 of those heights. Inventory matches supply 1 new crown shape. Positions and existing authored shapes are preserved. 15 street bins from València’s municipal inventory pass the location and clearance checks. Existing bin coordinates are retained. Crown widths are diagnostics only. Joined canopies may mask shorter trees. See the individual dataset credits in [place.json](place.json).

The upstream fence generator read 1,179 barriers from the same regional OpenStreetMap extract. Known materials are sparse. Unspecified materials use the standard renderer defaults. © OpenStreetMap contributors, ODbL.

## 2023 roof survey tiles

The roof sample had 70 of 70 tiles that intersect the tested footprints’ bounding boxes with a 12 m buffer for nearby ground. These are inputs to the sampler. A listed tile may yield no accepted roof height.

Each filename is `PNOA_2023_VAL_X-Y_H30_NPC02.laz`. The table gives the northwest corner in kilometres in ETRS89 / UTM zone 30N (EPSG:25830). The easting ranges include both endpoints.

| Northing (Y) | Eastings (X) |
|---:|:---|
| 4378 | 718, 720–727 |
| 4379 | 719–727 |
| 4380 | 718–727 |
| 4381 | 718–719, 721–727 |
| 4382 | 718–721, 723–727 |
| 4383 | 720–721, 723–726 |
| 4384 | 723–725 |
| 4385 | 717–719 |
| 4386 | 717–718, 723–724, 726 |
| 4387 | 717–718, 722–726 |

## Source access

The original regional LiDAR inputs shared with the València survey were downloaded on December 30, 2026. The expanded 2023 roof cache includes later tiles whose individual retrieval dates are unavailable. Supplementary INSPIRE Buildings WFS requests are logged on December 30, 2026 (UTC). The València municipal tree inventory was captured on December 30, 2026. The OpenStreetMap regional extract used for the survey comparisons is stamped `2026-12-29T21:22:51Z`.

## Barranc del Carraixet

The open bed of [intermittent stream 1496644182](https://www.openstreetmap.org/way/1496644182) follows [the northern bank outline](https://www.openstreetmap.org/way/31583928) and [the southern one](https://www.openstreetmap.org/way/31584182). © OpenStreetMap contributors, ODbL. The two polygons use the tall-grass shade to distinguish the channel from surrounding fields. Cover changes with the season and the year. Patches of standing water visible in recent imagery were dry in 2015.

Compared [PNOA 2015](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities), [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) and the [ICV 2025 orthophoto](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities). The Carraixet orthophoto views were retrieved on December 31, 2026. Obra derivada de PNOA 2015 y PNOA Máxima Actualidad, CC BY 4.0 scne.es. Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025, CC BY 4.0 Generalitat. The current IGN and ICV mosaics can share exposures.

For the dry-weather view the ledger removes only the generated water strips for [w1496644179](https://www.openstreetmap.org/way/1496644179), [w1496644181](https://www.openstreetmap.org/way/1496644181), [w1496644183](https://www.openstreetmap.org/way/1496644183), [w1496644184](https://www.openstreetmap.org/way/1496644184), [w1496644185](https://www.openstreetmap.org/way/1496644185), [w1496644186](https://www.openstreetmap.org/way/1496644186). These OpenStreetMap ways have `intermittent=yes`. Each strip exactly matches the default 12 m builder geometry, including the margin outside the playable square. The tall-grass shade follows the mapped intermittent bank outlines [w31584405](https://www.openstreetmap.org/way/31584405), [r12013438](https://www.openstreetmap.org/relation/12013438), [w31584280](https://www.openstreetmap.org/way/31584280), [w31425465](https://www.openstreetmap.org/way/31425465), [w31425319](https://www.openstreetmap.org/way/31425319), [w31425317](https://www.openstreetmap.org/way/31425317), [w31316725](https://www.openstreetmap.org/way/31316725), [w31316354](https://www.openstreetmap.org/way/31316354), [w31584902](https://www.openstreetmap.org/way/31584902), [w37415843](https://www.openstreetmap.org/way/37415843), [w96652712](https://www.openstreetmap.org/way/96652712), [w1496664219](https://www.openstreetmap.org/way/1496664219). This is a seasonal interpretation. It does not predict water levels after rain.

## Mapped agricultural plots

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [plot ledger](../../../site/scripts/art/montcada-plots.json) identifies 126 mapped fields and 26 orchard outlines in the same OSM extract. Only closed ways edited in 2020 or later were eligible. Edits do not establish the survey date. A small inward drawing margin separates plots. These are land-use boundaries, unsuitable for property decisions.

[PNOA third coverage](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3), 2023 VAL H30 NPC02, CC BY 4.0 scne.es. The ledger lists the grid tiles. Class 6 returns in the two-metre inset exclude a plot. For orchard shading, at least 10% of the screening cells have first-return class 5 vegetation. Ordinary fields need ground returns and a consistent shade across existing satellite-derived plots. [ESA WorldCover and Copernicus Sentinel](https://esa-worldcover.org/en/data-access) credits remain in place. No individual trees, crop species or cadastral divisions are inferred from the shading.

## Industrial roofs and ground

At these sites the coarse grid rose toward roof level. The [2023 PNOA survey](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) separates building returns from ground returns. The new half-metre heights use the difference between the median roof cell inside each outline and median ground cell outside it within its bounding box extended by 24 m. Overlapping scenes share one measurement per way. The single roof plane cannot capture every step, particularly on way 790339042.

| OSM way | Previous height | New height | 2023 roof / ground elevation | 1 m roof / ground cells used | Grid vertices lowered |
|---|---:|---:|---:|---:|---:|
| [790339042](https://www.openstreetmap.org/way/790339042) | 7 m estimate | 15 m | 77.7 / 62.6 m | 40,340 / 40,636 | 48 |
| [439649532](https://www.openstreetmap.org/way/439649532) | 7 m estimate | 11 m | 82 / 71 m | 18,212 / 20,597 | 23 |

Ground beneath the roofs is interpolated. Eight-metre squares supply median ground elevations if they contain at least eight observed cells and differ by less than 2.5 m from the local median. Each estimate uses the eight closest such squares weighted by 1 / (distance² + 16) in metres. Only grid vertices inside the footprint or within 16 m of its edge and over a metre too high change. One in five squares was held out from both estimates. On those squares the median absolute error decreased for both roof elevation and affected exterior ground at each site.

Run `node site/scripts/art/montcada-ground.mjs` after the earlier map overlays on the reviewed input. The script checks the original rows and height counts before applying these changes.
