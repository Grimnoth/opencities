# Sources for San Francisco

The map's data sources are in `place.json`.

## Painted Ladies

`site/scripts/art/painted-ladies.mjs` and `painted-ladies.json`, by andyszy, MIT. They draw 710 to 722 Steiner Street.

| Used for | Source | License |
| --- | --- | --- |
| Roofs, gables, chimneys, stairs and the height of every floor | [USGS 3DEP](https://www.usgs.gov/3d-elevation-program), scan CA_SanFrancisco_1_B23, 2023 | Public domain |
| Outlines and map ids | [OpenStreetMap contributors](https://www.openstreetmap.org/way/261412900), by way of Overture Maps | ODbL 1.0 |
| Width of a lot, a bay and the front setback at number 714 | Plans filed with San Francisco Planning: [variance](https://commissions.sfplanning.org/hpcpackets/2020-011214VAR.pdf) and [presentation](https://commissions.sfplanning.org/hpcpackets/7.%20714%20Steiner%20-%20HPC_COA%20Variance%20presentation.pdf) | Sizes only, nothing copied |

Photos on Wikimedia Commons, for the fronts and their colors:

| Photo | Author | License |
| --- | --- | --- |
| [Painted Ladies, 2022](https://commons.wikimedia.org/wiki/File:San_Francisco_(CA,_USA),_Painted_Ladies_--_2022_--_3060-2.jpg) | XRay | CC BY-SA 4.0 |
| [Painted Ladies (1)](https://commons.wikimedia.org/wiki/File:Painted_Ladies_(1).jpg) and [from Alamo Square Park](https://commons.wikimedia.org/wiki/File:Painted_Ladies_from_Alamo_Square_Park.jpg), 2026 | Fundacja Nomos | CC BY 3.0 PL |
| [Painted Ladies, 2008](https://commons.wikimedia.org/wiki/File:Painted_Ladies,_San_Francisco_(3593376370)_(2).jpg) | Tobias Haase | CC BY 2.0 |
| [Panorama, 2013](https://commons.wikimedia.org/wiki/File:Painted_Ladies_San_Francisco_January_2013_panorama_1.jpg) | King of Hearts | CC BY-SA 3.0 |

The plain houses around them, `alamo-square-neighbors` in `scene.json`, are still from Slop San Francisco (`DATA-LICENSE.md`), moved to OpenStreetMap's outlines.

The backs, the carved patterns, the front doors and the garden of number 722 are estimated.

## The rainbow crosswalks in the Castro

`site/scripts/art/castro-rainbow-crosswalks.mjs` draws them.

- **What and where:** "modern rainbow stripes" on the four crosswalks at Castro and 18th Street, paid for by the neighborhood's Community Benefits District, says [San Francisco Public Works](https://sfpublicworks.org/node/34549).
- **The colors, their order and the number of stripes** are from photos on Wikimedia Commons: [2014](https://commons.wikimedia.org/wiki/File:Castro_Street_Crossing_in_Rainbow_Flag_Colour_Strips.JPG) (CC BY-SA 4.0), [2015](https://commons.wikimedia.org/wiki/File:Rainbow_intersection_(39613001104).jpg) (CC BY 2.0) and [2017](https://commons.wikimedia.org/wiki/File:San_Francisco_(40993493642).jpg) (CC BY-SA 2.0). [One of March 2026](https://commons.wikimedia.org/wiki/File:Castro_and_18th_at_night,_March_2026.jpg) (CC BY-SA 4.0) shows that they are still there. Nothing is copied from them.
- **Every size** is estimated from these photos. The crosswalks are as long as the map's streets are wide, 9 m, which is less than in reality.
