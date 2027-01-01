# Puçol survey notes

## First survey pass, superseded totals and tile availability

The initial PNOA survey heights included 604 from 2009. Other heights use mapped values, floor counts or estimates. 468 of 604 survey readings lack a matching Catastro sample. Older surveys may predate construction. The ledger lists metres above local ground by survey year. OSM keys refer to ways. Keys beginning with `ign:` identify zero-based building rows in the checksummed scene. Use only a single unchanged outline without its own height or floor count. Exclude OSM ways with construction, part, ruin or shaped-roof tags. Keep explicit data and avoid changing roofs by over 12 m without two surveys within 2 m.

[IGN first coverage](https://pnoa.ign.es/pnoa-lidar/primera-cobertura), Obra derivada de PNOA-LiDAR MDSn Edificaciones 2009 CC BY 4.0 scne.es. Take the median of at least eight positive interior cells with at least 85% coverage and no more than 3 m between the 10th and 90th percentiles. Round to half metres. These readings may predate current construction. The 2.5 m grids in EPSG:25830 are [724-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4380000,730000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [730-4380.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=730000,4380000,736000,4387000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [724-4387.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=724000,4387000,730000,4394000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc), [730-4387.asc](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mdsn_e025&CRS=EPSG:25830&BBOX=730000,4387000,736000,4394000&WIDTH=2400&HEIGHT=2800&FORMAT=application/asc).

[DG Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0. Checked 142 proposals where one floor count covered at least 80% of a footprint in the sample. Withheld 6 discrepancies of more than 4 m against 3.4 m per floor plus 0.6 m without corroborating flights. These are sample checks.

[CV-32 over the A-7](https://www.openstreetmap.org/way/23321272) uses [IGN MDS05](https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=mds05&CRS=EPSG:25830&BBOX=725850,4385930,726350,4386230&WIDTH=100&HEIGHT=60&FORMAT=application/asc), CC BY 4.0 scne.es. The 5 m surface cells suggest about 62.6 m above sea level at the west end, 63.2 m near the middle and 63.0 m at the east end. Anchor only the ends. OpenCities estimates the span because the terrain grid smooths the motorway cutting, so fixing the middle at the measured elevation would leave insufficient clearance. The grid cannot resolve kerbs or individual lanes.

## Tour outlines

Exclude all tour stops from the automated height edits. Two stops have custom sections based on the OSM footprint, PNOA height grid and any additional sources listed on each model. The other three retain their base shapes. The model files list sources and approximations.

- [Església dels Sants Joans](https://www.openstreetmap.org/way/77707767)
- [la Torreta](https://www.openstreetmap.org/way/1175419894)
- [Monestir del Puig de Santa Maria](https://www.openstreetmap.org/way/23320647)
- [Església de Sant Antoni Abat](https://www.openstreetmap.org/way/1201528742)
- [Parròquia de Sant Josep](https://www.openstreetmap.org/way/667868474)

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. IGN outlines and floors via [Overture](https://docs.overturemaps.org/attribution/), release 2026-12-16.0.

## Supplementary survey pass

The additional survey pass replaces 468 estimates and refreshes 403 older measurements. Of 18,832 individual buildings, 1,062 have measured or recorded heights, 15,944 use floor counts and 1,826 (9.7%) still use estimates. New 2023 survey assignments include 603 high-confidence and 254 moderate-confidence measurements. The 2015 flight supplies cross-checks only in this pass.

PNOA laser surveys provide heights for 1061 buildings (860 from 2023, 201 from 2009). Catastro supplies 14 additional floor counts. Other heights use mapped values, floors or estimates. Older surveys may predate construction.

The additional pass uses [PNOA 2023](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) and [PNOA 2015](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA2) from IGN and CNIG, CC BY 4.0 scne.es. The earlier [2009 surface grid](https://pnoa.ign.es/pnoa-lidar/modelo-digital-de-superficie-normalizado) supplies additional comparisons. We checked plain, single-outline OSM buildings against their original geometry. A typical 2023 height uses the median of classified roof cells one metre inside the walls, minus the median of nearby classified ground. The scan must cover at least 70% of the interior cells with at least twelve roof cells and fifteen ground cells. Doubtful cases are withheld. Survey agreement cannot rule out later alterations.

[Dirección General del Catastro, INSPIRE Buildings](https://ovc.catastro.meh.es/INSPIRE/wfsBU.aspx?service=WFS&request=GetCapabilities), CC BY 4.0, supplies checks and floor counts. New floor-only proxies require at least 96% coverage at one floor count. Each uses 3.4 m per floor plus 0.6 m rounded to half metres. Dates are used only where supplied. A record update date does not establish construction. The 2015 comparison uses IGN data via the [Flai Open LiDAR Hub mirror](https://open-lidar-data.s3.eu-central-1.amazonaws.com/?list-type=2&prefix=data/ES/CNIG/Lidar_2015-2021_epsg25830/copc/PNOA_2015_VAL_). Attribution follows the original IGN CC BY 4.0 scne.es terms. For 1 stepped outline, cadastral parts match distinct roof levels. A fifth of the roof cells were withheld from fitting and the rounded sections were checked again.

Among 60,621 trees, 1,815 receive new heights. Inventory records support 0 of those heights. Positions and existing authored shapes are preserved. Crown widths are diagnostics only. Joined canopies may mask shorter trees. See the individual dataset credits in [place.json](place.json).

The upstream fence generator read 1,030 barriers from the same regional OpenStreetMap extract. Known materials are sparse. Unspecified materials use the standard renderer defaults. © OpenStreetMap contributors, ODbL.

## 2023 roof survey tiles

The roof sample had 75 of 75 tiles that intersect the tested footprints’ bounding boxes with a 12 m buffer for nearby ground. These are inputs to the sampler. A listed tile may yield no accepted roof height.

Each filename is `PNOA_2023_VAL_X-Y_H30_NPC02.laz`. The table gives the northwest corner in kilometres in ETRS89 / UTM zone 30N (EPSG:25830). The easting ranges include both endpoints.

| Northing (Y) | Eastings (X) |
|---:|:---|
| 4382 | 726–727, 729–731 |
| 4383 | 725–733 |
| 4384 | 724–725, 727–733 |
| 4385 | 727–734 |
| 4386 | 726–734 |
| 4387 | 724–726, 729, 732 |
| 4388 | 728, 730, 734 |
| 4389 | 729–733, 735 |
| 4390 | 726–731 |
| 4391 | 726, 728–734 |
| 4392 | 724, 729–730, 735 |
| 4393 | 725, 730–731 |

## Source access

The original regional LiDAR inputs shared with the València survey were downloaded on December 30, 2026. The expanded 2023 roof cache includes later tiles whose individual retrieval dates are unavailable. Supplementary INSPIRE Buildings WFS requests are logged on December 30, 2026 (UTC). The OpenStreetMap regional extract used for the survey comparisons is stamped `2026-12-29T21:22:51Z`.

## Belfry check

At the church tower (w77707767, ETRS89 / UTM 30N 731708, 4388646), PNOA 2015 and 2023 support an estimated peak of 40.5 m. The two flights give about 40.3 and 40.5 m. The 2023 check uses class 6 maxima above a 8.3 m median ground level within 10 m of the tower. The highest cell falls inside the upper stage. We kept the lower cornice, plan and nave. The cap profile remains approximate.

## Mapped agricultural plots

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [plot ledger](../../../site/scripts/art/pucol-plots.json) identifies 38 mapped fields and 87 orchard outlines in the same OSM extract. Only closed ways edited in 2020 or later were eligible. Edits do not establish the survey date. A small inward drawing margin separates plots. These are land-use boundaries, unsuitable for property decisions.

[PNOA third coverage](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3), 2023 VAL H30 NPC02, CC BY 4.0 scne.es. The ledger lists the grid tiles. Class 6 returns in the two-metre inset exclude a plot. For orchard shading, at least 10% of the screening cells have first-return class 5 vegetation. Ordinary fields need ground returns and a consistent shade across existing satellite-derived plots. [ESA WorldCover and Copernicus Sentinel](https://esa-worldcover.org/en/data-access) credits remain in place. No individual trees, crop species or cadastral divisions are inferred from the shading.

## Industrial roofs and ground

At these sites the coarse grid rose toward roof level. The [2023 PNOA survey](https://centrodedescargas.cnig.es/CentroDescargas/catalogo.do?Serie=LIDA3) separates building returns from ground returns. The new half-metre heights use the difference between the median roof cell inside each outline and median ground cell outside it within its bounding box extended by 24 m. Overlapping scenes share one measurement per way. The single roof plane cannot capture every step, particularly on way 790339042.

| OSM way | Previous height | New height | 2023 roof / ground elevation | 1 m roof / ground cells used | Grid vertices lowered |
|---|---:|---:|---:|---:|---:|
| [790339042](https://www.openstreetmap.org/way/790339042) | 7 m estimate | 15 m | 77.7 / 62.6 m | 40,340 / 40,636 | 50 |
| [1180495257](https://www.openstreetmap.org/way/1180495257) | 7 m estimate | 15 m | 21.4 / 6.6 m | 22,793 / 40,398 | 29 |
| [94352428](https://www.openstreetmap.org/way/94352428) | 4 m estimate | 10.5 m | 21.1 / 10.7 m | 27,387 / 48,011 | 33 |

Ground beneath the roofs is interpolated. Eight-metre squares supply median ground elevations if they contain at least eight observed cells and differ by less than 2.5 m from the local median. Each estimate uses the eight closest such squares weighted by 1 / (distance² + 16) in metres. Only grid vertices inside the footprint or within 16 m of its edge and over a metre too high change. One in five squares was held out from both estimates. On those squares the median absolute error decreased for both roof elevation and affected exterior ground at each site.

Run `node site/scripts/art/pucol-ground.mjs` after the earlier map overlays on the reviewed input. The script checks the original rows and height counts before applying these changes.

## Swimming pools

Keep the roofs over the sports facilities. The [northern site](https://www.openstreetmap.org/way/1175562595) shows a roof and paving across the pool outline in all three flights. The 2015 and 2023 surveys also support a roof. It has no visible water surface outside. At the [southern site](https://www.openstreetmap.org/way/412940846) the mapped water extended over the deck and nearby buildings. Two separate basins are visible. The replay uses the inside edges of the rims in the PNOA image, rounded to the map’s half-metre grid. At the [coastal site](https://www.openstreetmap.org/way/1039280299), the water now follows the basin and its shallow end, clear of the lawn and the small roof to the southwest.

Imagery credits for these checks include [PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&REQUEST=GetCapabilities) and [PNOA 2015](https://www.ign.es/wms/pnoa-historico?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0 scne.es, and [Generalitat Valenciana, Institut Cartogràfic Valencià, Serie ODCV05, 2025](https://terramapas.icv.gva.es/0202_2025PVAL0015?SERVICE=WMS&REQUEST=GetCapabilities), CC BY 4.0.
