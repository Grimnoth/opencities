# Massamagrell survey notes

## First survey pass, superseded totals and tile availability

The initial PNOA survey heights included 1124 from 2009. Other heights use mapped values, floor counts or estimates. 862 of 1,124 survey readings lack a matching Catastro sample. Older surveys may predate construction. The ledger lists metres above local ground by survey year. OSM keys refer to ways. Keys beginning with `ign:` identify zero-based building rows in the checksummed scene. Use only a single unchanged outline without its own height or floor count. Exclude OSM ways with construction, part, ruin or shaped-roof tags. Keep explicit data and avoid changing roofs by over 12 m without two surveys within 2 m.

[IGN first coverage](https://pnoa.ign.es/pnoa-lidar/primera-cobertura), Obra derivada de PNOA-LiDAR MDSn Edificaciones 2009 CC BY 4.0 scne.es. Take the median of at least eight positive interior cells with at least 85% coverage and no more than 3 m between the 10th and 90th percentiles. Round to half metres. These readings may predate current construction. The 2.5 m grids in EPSG:25830 are [724-4373.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4373000,730000,4380000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [730-4373.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=730000,4373000,736000,4380000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4380000,730000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [730-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=730000,4380000,736000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4387.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4387000,730000,4394000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [730-4387.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=730000,4387000,736000,4394000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc).

[DG Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0. Checked 273 proposals where one floor count covered at least 80% of a footprint in the sample. Withheld 11 discrepancies of more than 4 m against 3.4 m per floor plus 0.6 m without corroborating flights. These are sample checks.

[CV-32 over the A-7](https://www.openstreetmap.org/way/23321272) uses [IGN MDS05](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mds05&CRS=EPSG:25830&BBOX=725850,4385930,726350,4386230&WIDTH=100&HEIGHT=60&FORMAT=application/asc), CC BY 4.0 scne.es. The 5 m surface cells suggest about 62.6 m above sea level at the west end, 63.2 m near the middle and 63.0 m at the east end. Anchor only the ends. OpenCities estimates the span because the terrain grid smooths the motorway cutting, so fixing the middle at the measured elevation would leave insufficient clearance. The grid cannot resolve kerbs or individual lanes.

## Tour outlines

Exclude all tour stops from the automated height edits. Two stops have custom sections based on the OSM footprint, PNOA height grid and any additional sources listed on each model. The other three retain their base shapes. The model files list sources and approximations.

- [Església de Sant Joan Apòstol i Evangelista](https://www.openstreetmap.org/way/757412612)
- [Convent de la Magdalena de Massamagrell](https://www.openstreetmap.org/way/477641592)
- [Ermita de Sant Roc](https://www.openstreetmap.org/way/412940836)
- [Castell d'Albalat dels Sorells](https://www.openstreetmap.org/way/889390986)
- [Església de l'Assumpció de Nostra Senyora](https://www.openstreetmap.org/way/662608468)

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. IGN outlines and floors via [Overture](https://docs.overturemaps.org/attribution/), release 2026-12-16.0.

## Supplementary survey pass

The additional survey pass replaces 1,173 estimates and refreshes 858 older measurements. Of 15,973 individual buildings, 2,279 have measured or recorded heights, 10,693 use floor counts and 3,001 (18.8%) still use estimates. The earlier 2023 survey pass included 1,345 high-confidence and 659 moderate-confidence measurements. The 2015 flight supplies cross-checks only in this pass.

PNOA laser surveys provide heights for 2274 buildings (2008 from 2023, 266 from 2009). Catastro supplies 27 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.

The additional pass uses [PNOA 2023](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) and [PNOA 2015](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) from IGN and CNIG, CC BY 4.0 scne.es. The earlier [2009 surface grid](https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado) supplies additional comparisons. We checked plain, single-outline OSM buildings against their original geometry. A typical 2023 height uses the median of classified roof cells one metre inside the walls, minus the median of nearby classified ground. The scan must cover at least 70% of the interior cells with at least twelve roof cells and fifteen ground cells. Doubtful cases are withheld. Survey agreement cannot rule out later alterations.

[Dirección General del Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0, supplies checks and floor counts. New floor-only proxies require at least 96% coverage at one floor count. Each uses 3.4 m per floor plus 0.6 m rounded to half metres. Dates are used only where supplied. A record update date does not establish construction. The 2015 comparison uses IGN data via the [Flai Open LiDAR Hub mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). Attribution follows the original IGN CC BY 4.0 scne.es terms. For 1 stepped outline, cadastral parts match distinct roof levels. A fifth of the roof cells were withheld from fitting and the rounded sections were checked again.

Among 60,607 trees, 2,139 receive new heights. Inventory records support 0 of those heights. Inventory matches supply 1 new crown shape. Positions and existing authored shapes are preserved. 4 street bins from València’s municipal inventory pass the location and clearance checks. Existing bin coordinates are retained. Crown widths are diagnostics only. Joined canopies may mask shorter trees. See the individual dataset credits in [place.json](place.json).

The hall w1126711206 measured 9.5 m in 2009 and 10 m in 2015. The 2023 survey and six interior samples support 17.5 m. The 2025 orthophoto shows a longer hall. The comparison imagery was retrieved on December 30, 2026. Only the height of the existing outline changed. An adjacent office had a poorly supported wing and was left alone. Obra derivada de PNOA 2015 y PNOA Máxima Actualidad, CC BY 4.0 scne.es. Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025, CC BY 4.0 Generalitat.

The upstream fence generator read 1,966 barriers from the same regional OpenStreetMap extract. Known materials are sparse. Unspecified materials use the standard renderer defaults. © OpenStreetMap contributors, ODbL.

## 2023 roof survey tiles

The roof sample had 73 of 73 tiles that intersect the tested footprints’ bounding boxes with a 12 m buffer for nearby ground. These are inputs to the sampler. A listed tile may yield no accepted roof height.

Each filename is `PNOA_2023_VAL_X-Y_H30_NPC02.laz`. The table gives the northwest corner in kilometres in ETRS89 / UTM zone 30N (EPSG:25830). The easting ranges include both endpoints.

| Northing (Y) | Eastings (X) |
|---:|:---|
| 4378 | 724 |
| 4379 | 724–730 |
| 4380 | 724–731 |
| 4381 | 724–732 |
| 4382 | 724–732 |
| 4383 | 725–733 |
| 4384 | 724–725, 727–733 |
| 4385 | 727–733 |
| 4386 | 724, 726–733 |
| 4387 | 724–726, 729, 732 |

## Source access

The original regional LiDAR inputs shared with the València survey were downloaded on December 30, 2026. The expanded 2023 roof cache includes later tiles whose individual retrieval dates are unavailable. Supplementary INSPIRE Buildings WFS requests are logged on December 30, 2026 (UTC). The València municipal tree inventory was captured on December 30, 2026. The OpenStreetMap regional extract used for the survey comparisons is stamped `2026-12-29T21:22:51Z`.

## Barranc del Carraixet

The open bed of [intermittent stream 1496644182](https://www.openstreetmap.org/way/1496644182) follows [the northern bank outline](https://www.openstreetmap.org/way/31583928) and [the southern one](https://www.openstreetmap.org/way/31584182). © OpenStreetMap contributors, ODbL. The two polygons use the tall-grass shade to distinguish the channel from surrounding fields. Cover changes with the season and the year. Patches of standing water visible in recent imagery were dry in 2015.

Compared [PNOA 2015](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities), [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) and the [ICV 2025 orthophoto](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities). The Carraixet orthophoto views were retrieved on December 31, 2026. Obra derivada de PNOA 2015 y PNOA Máxima Actualidad, CC BY 4.0 scne.es. Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025, CC BY 4.0 Generalitat. The current IGN and ICV mosaics can share exposures.

## Belfry check

At the church tower (w757412612, ETRS89 / UTM 30N 729297, 4383466), PNOA 2015 and 2023 support an estimated peak of 45.5 m. The two flights give about 45.5 and 45.9 m. The 2023 check uses class 6 maxima above a 14.5 m median ground level within 10 m of the tower. The highest cell falls inside the upper stage. We kept the lower cornice, plan and nave. The cap profile remains approximate.


## Shared roof check

[OSM way 887921824](https://www.openstreetmap.org/way/887921824) had an estimated 6.5 m here. The 2023 survey gave 10.5 m across 312 samples, covering 98.4% of the interior. An inset check gave 10.9 m. The 2015 survey gave 11 m and the Catastro three-storey proxy is 10.8 m. The cadastral proxy rounds to 11 m. The direct measurement takes priority. Only this outline passed all four checks among the candidates without a matching survey row in every map.

For the dry-weather view the ledger removes only the generated water strips for [w1496644179](https://www.openstreetmap.org/way/1496644179), [w1496644181](https://www.openstreetmap.org/way/1496644181), [w1496644183](https://www.openstreetmap.org/way/1496644183). These OpenStreetMap ways have `intermittent=yes`. Each strip exactly matches the default 12 m builder geometry, including the margin outside the playable square. The tall-grass shade follows the mapped intermittent bank outlines [w31584405](https://www.openstreetmap.org/way/31584405), [r12013438](https://www.openstreetmap.org/relation/12013438), [w31584280](https://www.openstreetmap.org/way/31584280), [w31425465](https://www.openstreetmap.org/way/31425465), [w31425319](https://www.openstreetmap.org/way/31425319). This is a seasonal interpretation. It does not predict water levels after rain.

## Industrial roofs

[Catastro INSPIRE BuildingPart](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities) supplies the divisions inside these [OpenStreetMap](https://www.openstreetmap.org/copyright) outlines. The [2023 flight](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) supplies heights. The [2015 flight](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) checks them. The 2015 tiles came through the [Flai mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). The original credits in place.json apply to these sections.

| OSM way | Measured sections | Estimated sections | Measured heights | Reserved 2023 cells | Mean absolute difference in m, before → after |
|---|---:|---:|---:|---:|---:|
| [886994456](https://www.openstreetmap.org/way/886994456) | 19 | 4 | 6–9 m | 1,867 | 1.75 → 0.39 |
| [887989290](https://www.openstreetmap.org/way/887989290) | 3 | 1 | 8.5–10 m | 1,300 | 1.01 → 0.40 |
| [886994468](https://www.openstreetmap.org/way/886994468) | 7 | 1 | 5.5–12 m | 1,161 | 1.35 → 0.65 |
| [890245279](https://www.openstreetmap.org/way/890245279) | 11 | 7 | 5–11.5 m | 1,639 | 0.91 → 0.37 |

Each footprint keeps its original outside edge and map ID. Each section uses the median classified roof return above nearby ground, rounded to 0.5 m, or keeps the old estimate where the evidence is weak. The building stays in the estimated count if any section retains the original height. Local floors alone would make several tall sheds too low.

The comparison uses a fifth of the interior cell locations reserved during fitting. Each measured section had to pass checks against those returns and the earlier flight. The figures describe accepted roof sections and exclude unmeasured edges. They do not measure error across the whole map. The two shared outlines use identical measured heights in Alboraia and Massamagrell. Their remaining edge sections retain each map’s original estimate.

## Mapped agricultural plots

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [plot ledger](../../../site/scripts/art/massamagrell-plots.json) identifies 365 mapped fields and 116 orchard outlines in the same OSM extract. Only closed ways edited in 2020 or later were eligible. Edits do not establish the survey date. A small inward drawing margin separates plots. These are land-use boundaries, unsuitable for property decisions.

[PNOA third coverage](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3), 2023 VAL H30 NPC02, CC BY 4.0 scne.es. The ledger lists the grid tiles. Class 6 returns in the two-metre inset exclude a plot. For orchard shading, at least 10% of the screening cells have first-return class 5 vegetation. Ordinary fields need ground returns and a consistent shade across existing satellite-derived plots. [ESA WorldCover and Copernicus Sentinel](https://esa-worldcover.org/en/data-access) credits remain in place. No individual trees, crop species or cadastral divisions are inferred from the shading.

## Industrial roofs and ground

At these sites the coarse grid rose toward roof level. The [2023 PNOA survey](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) separates building returns from ground returns. The new half-metre heights use the difference between the median roof cell inside each outline and median ground cell outside it within its bounding box extended by 24 m. Overlapping scenes share one measurement per way. The single roof plane cannot capture every step, particularly on way 790339042.

| OSM way | Previous height | New height | 2023 roof / ground elevation | 1 m roof / ground cells used | Grid vertices lowered |
|---|---:|---:|---:|---:|---:|
| [532075259](https://www.openstreetmap.org/way/532075259) | 4 m floor proxy | 17 m | 19.9 / 2.8 m | 14,517 / 14,720 | 20 |
| [790339042](https://www.openstreetmap.org/way/790339042) | 7 m estimate | 15 m | 77.7 / 62.6 m | 40,340 / 40,636 | 49 |
| [94352428](https://www.openstreetmap.org/way/94352428) | 4 m estimate | 10.5 m | 21.1 / 10.7 m | 27,387 / 48,011 | 36 |

Ground beneath the roofs is interpolated. Eight-metre squares supply median ground elevations if they contain at least eight observed cells and differ by less than 2.5 m from the local median. Each estimate uses the eight closest such squares weighted by 1 / (distance² + 16) in metres. Only grid vertices inside the footprint or within 16 m of its edge and over a metre too high change. One in five squares was held out from both estimates. On those squares the median absolute error decreased for both roof elevation and affected exterior ground at each site.

Run `node site/scripts/art/massamagrell-ground.mjs` after the earlier map overlays on the reviewed input. The script checks the original rows and height counts before applying these changes.

## Small agricultural roof

The 2023 PNOA-LiDAR flight places the roof of [way 985549664](https://www.openstreetmap.org/way/985549664) at a median elevation of 14.2 m. All 15 one-metre cells centred inside its outline have class 6 returns. Class 2 cells outside it within 20 m give a median of 11.5 m, a difference of 2.7 m. The model uses the survey importer’s 3 m lower bound in place of an 8 m estimate. Confidence is moderate because of the small footprint. The 2015 flight lacks roof returns there. Current imagery and the 2025 orthophoto show a roof. The adjacent Catastro record is on a different footprint and supplies no height here.

## Swimming pools

Keep the roofs over the sports facilities. The [northern site](https://www.openstreetmap.org/way/1175562595) shows a roof and paving across the pool outline in all three flights. The 2015 and 2023 surveys also support a roof. It has no visible water surface outside. At the [southern site](https://www.openstreetmap.org/way/412940846) the mapped water extended over the deck and nearby buildings. Two separate basins are visible. The replay uses the inside edges of the rims in the PNOA image, rounded to the map’s half-metre grid.

Imagery credits for these checks include [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) and [PNOA 2015](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0 scne.es, and [Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0.
