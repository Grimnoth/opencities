# Sources for San Francisco

The map's data sources are in `place.json`.

## Bay Street and North Point Street

Checked January 1, 2027. The models use the photographs as visual references. The sections contain geometry and colors only.

| Building | Evidence | What it supports |
| --- | --- | --- |
| Galileo Gymnasium | [Bay Street photograph by Goodshoped35110s](https://commons.wikimedia.org/wiki/File:GalileoGymnasium1925AtVanNessAndBayStreet-1.jpg), public domain | Spelling on the wall, three groups of high windows, pale piers, dark sashes and the darker base |
| Chocolate and Cocoa Buildings | [North Point and Polk photograph by Sanfranman59](https://commons.wikimedia.org/wiki/File:Pioneer_Woolen_Mills_and_D._Ghirardelli_Company,_900_North_Point_St.,_San_Francisco,_CA_8-30-2011_2-41-33_PM.jpg), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Brick color, window spacing, light belt courses, stepped parapets and the entrance surround |
| All three footprints | © OpenStreetMap contributors, [Galileo](https://www.openstreetmap.org/way/32839512), [Chocolate](https://www.openstreetmap.org/way/939539794), [Cocoa](https://www.openstreetmap.org/way/288388853), ODbL 1.0 | Outlines, adjoining wall and the setback of the lower gym wing |
| All three roofs | [USGS 3DEP, CA_SanFrancisco_1_B23](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/ept.json), 2023, public domain | Relative roof levels, ridge directions and the estimated height of the gym above the map ground |

The gym's west hall reaches roughly 40.5 m above sea level and the long east wing reaches about 36 m. The map ground averages about 25 m at the footprint vertices. That puts the ridge of the hall about 15.5 m above the map ground. The Chocolate Building keeps the existing 23.5 m height. The Cocoa Building keeps 22 m for its main pitched roof. An isolated higher group of returns over part of that roof is unresolved. The small trim, windows and less visible sides are estimates.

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

## Four Seasons houses, Transamerica Pyramid, Castro Theatre and Sutro Tower

`site/scripts/art/four-seasons-houses.mjs`, `transamerica-pyramid.mjs`, `castro-theatre.mjs` and `sutro-tower.mjs`, by andyszy, MIT. Every size comes from the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) scan CA_SanFrancisco_1_B23 of 2023, public domain. Outlines and map ids are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, by way of Overture Maps.

Photos on Wikimedia Commons, for the fronts, the colors and the bands of paint:

| Landmark | Photo | Author | License |
| --- | --- | --- | --- |
| Four Seasons | [Waller Street Painted Ladies](https://commons.wikimedia.org/wiki/File:Waller_Street_Painted_Ladies,_San_Francisco.jpg), 2006 | Waterthedog | Public domain |
| Four Seasons | [Painted ladies 7](https://commons.wikimedia.org/wiki/File:Painted_ladies_7_(15415138608).jpg) and [8](https://commons.wikimedia.org/wiki/File:Painted_ladies_8_(15602077672).jpg), 2014 | Tony Hisgett | CC BY 2.0 |
| Transamerica | [The top](https://commons.wikimedia.org/wiki/File:SF_Transamerica_top_CA.jpg), 2006 | Daniel Schwen | CC BY-SA 2.5 |
| Transamerica | [The tower](https://commons.wikimedia.org/wiki/File:Transamerica_Pyramid,_San_Francisco4.jpg), 2022 | dconvertini | CC BY-SA 2.0 |
| Transamerica | [From below](https://commons.wikimedia.org/wiki/File:Transamerica_Pyramid_seen_from_below,_San_Francisco_-_October_2026.jpg), 2026 | Tetiana Stepanets | CC BY-SA 4.0 |
| Transamerica | [The foot](https://commons.wikimedia.org/wiki/File:Transamerica_Pyramid_base_architecture_1.JPG), five photos of 2008 | BrokenSphere | CC BY-SA 4.0 |
| Transamerica | [At night](https://commons.wikimedia.org/wiki/File:Transamerica_Pyramid_night.JPG), 2009 | Wing | CC BY-SA 3.0 |
| Castro | [The front, 2015](https://commons.wikimedia.org/wiki/File:The_Castro_Theatre_(49783151818).jpg) | Mike McBey | CC BY 2.0 |
| Castro | [The front, 2016](https://commons.wikimedia.org/wiki/File:Castro_Theatre_(San_Francisco)_(TK1).JPG) | Tobias Kleinlercher / Wikipedia | CC BY-SA 3.0 |
| Castro | [The street, 2023](https://commons.wikimedia.org/wiki/File:Castro_theatre,_San_Francisco_2023-02-19.jpg) | The wub | CC BY-SA 4.0 |
| Castro | [At night](https://commons.wikimedia.org/wiki/File:San_Francisco_Castro_Theatre_at_night.jpg), 2008 | Andreas Praefcke | CC BY 3.0 |
| Sutro Tower | [The tower](https://commons.wikimedia.org/wiki/File:Sutro_Tower_HiRes.jpg) | PrasadGondi | Public domain |
| Sutro Tower | [Close up](https://commons.wikimedia.org/wiki/File:Sutro_Tower_closeup.jpg), 2006 | Lars Plougmann | CC BY-SA 2.0 |
| Sutro Tower | [From below](https://commons.wikimedia.org/wiki/File:Laika_ac_Sutro_Tower_(7548093114).jpg), 2012 | Laika ac | CC BY-SA 2.0 |
| Sutro Tower | [From Twin Peaks](https://commons.wikimedia.org/wiki/File:View_from_Twin_Peaks,_San_Francisco_2023-02-19_16.jpg), 2023 | The wub | CC BY-SA 4.0 |
| Sutro Tower | [The tower, 2018](https://commons.wikimedia.org/wiki/File:Sutro-tower-20180503.jpg) | Matt Parlmer | CC BY-SA 4.0 |

For the Four Seasons houses also the [city's landmark report](https://commissions.sfplanning.org/hpcpackets/2019-006264DES.pdf), for facts only. The backs, small carvings and most antennas are estimated.

## De Young Museum and California Academy of Sciences

`site/scripts/art/san-francisco-new-museums.mjs`, by andyszy, MIT, writes both files in `buildings/`. They are simple blocks with plain colors, because both buildings are newer than December 1, 1990 (see "1990" in `BUILDING.md`). Shape and heights: the same USGS scan. Colors and roofs: photos of the [de Young's roof](https://commons.wikimedia.org/wiki/File:De_Young_Museum_roof_from_Hamon_Observation_Tower_01.jpg) and the [Academy's roof](https://commons.wikimedia.org/wiki/File:California_Academy_of_Sciences_from_Hamon_Observation_Tower_01.jpg) (Joe Mabel, 2017, CC BY 4.0), the [tower](https://commons.wikimedia.org/wiki/File:Hamon_Tower,_De_Young_Museum_2.JPG) (BrokenSphere, 2009, CC BY-SA 3.0), and the Academy [from the air](https://commons.wikimedia.org/wiki/File:California_Academy_of_Sciences_aerial_view.jpg) (Alfred Twu, 2021, CC0) and [from the front](https://commons.wikimedia.org/wiki/File:California_Academy_of_Sciences_pano.jpg) (WolfmanSF, 2010, CC BY-SA 3.0).

## The rainbow crosswalks in the Castro

`site/scripts/art/castro-rainbow-crosswalks.mjs` draws them.

- **What and where:** "modern rainbow stripes" on the four crosswalks at Castro and 18th Street, paid for by the neighborhood's Community Benefits District, says [San Francisco Public Works](https://sfpublicworks.org/node/34549).
- **The colors, their order and the number of stripes** are from photos on Wikimedia Commons: [2014](https://commons.wikimedia.org/wiki/File:Castro_Street_Crossing_in_Rainbow_Flag_Colour_Strips.JPG) (CC BY-SA 4.0), [2015](https://commons.wikimedia.org/wiki/File:Rainbow_intersection_(39613001104).jpg) (CC BY 2.0) and [2017](https://commons.wikimedia.org/wiki/File:San_Francisco_(40993493642).jpg) (CC BY-SA 2.0). [One of March 2026](https://commons.wikimedia.org/wiki/File:Castro_and_18th_at_night,_March_2026.jpg) (CC BY-SA 4.0) shows that they are still there. Nothing is copied from them.
- **Every size** is estimated from these photos. The crosswalks are as long as the map's streets are wide, 9 m, which is less than in reality.

## Twelve landmarks from Ride Around SF

[Ride Around SF](https://github.com/asadbekdev/ride-around-sf) by Asadbek Noyibjonov draws San Francisco's landmarks with code. These twelve shapes come from its version `f412948`, turned into models: 140 New Montgomery, the Asian Art Museum, the Cathedral of Saint Mary of the Assumption, the Flood Building, the Hallidie Building, the Hobart Building, the Old Mint, the Phelan Building, Saint Ignatius Church, Saints Peter and Paul Church, the War Memorial Opera House and the War Memorial Veterans Building.

- **What its author used:** outlines from OpenStreetMap, heights from public laser surveys (USGS 2023 and NOAA 2025) and photos on Wikimedia Commons. What the author guessed is in its `docs/landmarks.md`, mostly backs and courts.
- **What changed:** each window that its material painted is a real pane, stone and metal have our surfaces, and plants, water and flags are left out.
- **All twelve were finished before December 1990.**

> MIT License
>
> Copyright (c) 2026 Asadbek Noyibjonov
>
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## Mission High School

The model is drawn in code in [san-francisco-mission-high.mjs](../../../site/scripts/art/san-francisco-mission-high.mjs). It uses no third-party mesh or picture. Sources checked December 30, 2026.

**Measured.** The plan, roofs and heights come from the points of the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain. The block stands 4.5 degrees off the compass. The scan puts the top of the dome at 61.6 m above the sea and the flagpole at 70.9 m, with 18th Street at about 15 to 17 m. The [ordinance that made the school a city landmark](https://www.sfbos.org/ftp/uploadedfiles/bdsupvrs/ordinances07/o0027-07.pdf) gives the bell tower 127 ft (39 m), about 7 m less. The model follows the scan.

**Read by eye.** Windows, carved terra cotta, tiles and colors come from these photos on Wikimedia Commons. The model copies no pixels from them.

- [San Francisco Mission High School January 2026 1.jpg](https://commons.wikimedia.org/wiki/File:San_Francisco_Mission_High_School_January_2026_1.jpg), 4300streetcar, CC BY 4.0: the 18th Street front, the tower and the tiled roofs.
- [Mission High School.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School.jpg), Dale Cruse, CC BY 2.0: the carved entrance and the lettering.
- [Football field, Mission High School, San Francisco (July 2020).jpg](https://commons.wikimedia.org/wiki/File:Football_field,_Mission_High_School,_San_Francisco_(July_2020).jpg), Billie Grace Ward, CC BY 2.0: the side on the athletic field.
- [Mission High School - San Francisco (20316956190).jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_-_San_Francisco_(20316956190).jpg), trophygeek, CC BY 2.0: the tower and the dome.
- [Mission High School - San Francisco - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_-_San_Francisco_-_panoramio.jpg), David Broad, CC BY 3.0: the front from Dolores Park.
- [Mission Hight School Tower.jpg](https://commons.wikimedia.org/wiki/File:Mission_Hight_School_Tower.jpg), Kpts44, CC0: the belfry, the urns and the tile pattern of the dome.
- [Mission High School, The Architect and Engineer (1930) (14589906049).jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School,_The_Architect_and_Engineer_(1930)_(14589906049).jpg), Internet Archive Book Images, no known restrictions: the building when it was new.
- [Dolores Park, Mission District, San Francisco, with Mission High School.jpg](https://commons.wikimedia.org/wiki/File:Dolores_Park,_Mission_District,_San_Francisco,_with_Mission_High_School.jpg), Guerinf, CC BY-SA 4.0: the skyline of the roofs.
- [Mission High School San Francisco 1.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_San_Francisco_1.jpg), Ed9, CC BY-SA 2.5: the southeast wing.

**Estimated.** No open photo shows the Church Street and Dolores Street sides, the west hall, the courts or the small west tower up close. Their windows repeat those of the sides that photos show, and the small tower has the size from the scan with a plain look. The carving is a simplified drawing of the real ornament.

To build it again, for example after the map's ground has changed, run `node site/scripts/art/san-francisco-mission-high.mjs places/us/san-francisco andyszy` from the repository root.

## Mission Dolores: the basilica and the old mission

The model is drawn in code in [san-francisco-mission-dolores.mjs](../../../site/scripts/art/san-francisco-mission-dolores.mjs). It uses no third-party mesh or picture. Sources checked December 30, 2026.

**Measured.** The plan, roofs, towers and heights of both churches come from the points of the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain.

**Read by eye.** The model copies no pixels from these photos on Wikimedia Commons.

- [San Francisco Mission Dolores.jpg](https://commons.wikimedia.org/wiki/File:San_Francisco_Mission_Dolores.jpg), Anke Meskens, CC BY-SA 3.0: both fronts on Dolores Street.
- [Mission Dolores San Francisco California June 1987 - Exterior.jpg](https://commons.wikimedia.org/wiki/File:Mission_Dolores_San_Francisco_California_June_1987_-_Exterior.jpg), Family photos of Infrogmation, CC BY-SA 4.0: the front of the old mission.
- [Mission Dolores Basilica.JPG](https://commons.wikimedia.org/wiki/File:Mission_Dolores_Basilica.JPG), Marco Zanoli, CC BY-SA 3.0: the towers.
- [Mission Dolores Basilica, San Francisco.jpg](https://commons.wikimedia.org/wiki/File:Mission_Dolores_Basilica,_San_Francisco.jpg), Markhenrik, CC BY-SA 4.0: the front of the basilica.
- [San Francisco de Asis--Mission Dolores.JPG](https://commons.wikimedia.org/wiki/File:San_Francisco_de_Asis--Mission_Dolores.JPG), Robert A. Estremo, CC BY-SA 2.0: the old mission.
- [Mission Dolores, San Francisco (2013) - 01.JPG](https://commons.wikimedia.org/wiki/File:Mission_Dolores,_San_Francisco_(2013)_-_01.JPG), Another Believer, CC BY-SA 3.0: the old mission.
- [Mission Dolores-10.jpg](https://commons.wikimedia.org/wiki/File:Mission_Dolores-10.jpg), Almonroth, CC BY-SA 3.0: the balcony and columns.
- [Mission Dolores - Facade Closeup.jpg](https://commons.wikimedia.org/wiki/File:Mission_Dolores_-_Facade_Closeup.jpg), Brijhette Farmer, CC BY-SA 4.0: the bells.
- [The ornate Basilica - panoramio.jpg](https://commons.wikimedia.org/wiki/File:The_ornate_Basilica_-_panoramio.jpg), olekinderhook, CC BY 3.0: the carving.

**Estimated.** The south side of the basilica repeats the north side, and the back is a guess. The carving is a simplified drawing.

## The Light House

The model is drawn in code in [san-francisco-light-house.mjs](../../../site/scripts/art/san-francisco-light-house.mjs). It uses no third-party mesh or picture. Sources checked December 30, 2026.

**Measured.** The plan, roofs, dome and heights come from the points of the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain.

**Read by eye.** The model copies no pixels from these photos on Wikimedia Commons.

- [Second Church of Christ, Scientist, San Francisco, Cal. (1920?).jpg](https://commons.wikimedia.org/wiki/File:Second_Church_of_Christ,_Scientist,_San_Francisco,_Cal._(1920%3F).jpg), Erica Fischer, CC BY 2.0: the columns, the doors and the dome.
- [San Francisco under Quarantine - 49926770643.jpg](https://commons.wikimedia.org/wiki/File:San_Francisco_under_Quarantine_-_49926770643.jpg), Christopher Michel, CC BY 2.0: the roofs and the sides from the air.

**Estimated.** The south side repeats the north side, and the windows at the back are a guess.

## Mission High School's athletic field

The model is drawn in code in [san-francisco-mission-high-field.mjs](../../../site/scripts/art/san-francisco-mission-high-field.mjs). It uses no third-party mesh or picture. Sources checked December 30, 2026.

**Measured.** The edges of the field and the yard, and their heights, come from the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain. The [field](https://www.openstreetmap.org/way/25050341) and the [two](https://www.openstreetmap.org/way/1091296782) [courts](https://www.openstreetmap.org/way/1091296781) are on OpenStreetMap.

**Read by eye.** The model copies no pixels from these photos on Wikimedia Commons.

- [Football field, Mission High School, San Francisco (July 2020).jpg](https://commons.wikimedia.org/wiki/File:Football_field,_Mission_High_School,_San_Francisco_(July_2020).jpg), Billie Grace Ward, CC BY 2.0: the turf, the lines, the goals and the fences.

**Estimated.** The spacing of the lines and the fences on the north side. The bear in the middle is a simple drawing.

## Houses

[san-francisco-houses.mjs](../../../site/scripts/art/san-francisco-houses.mjs) adds the houses that the map leaves out. Checked December 30, 2026.

- **Outlines:** the [buildings of Overture Maps](https://docs.overturemaps.org/guides/buildings/), release 2026-12-16.0, under ODbL. Nearly all of them are OpenStreetMap's. A few hundred come from Microsoft's [building footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), also under ODbL.
- **Heights:** the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain. Where the scan saw nothing, the map's own height, or no house.

## To build it again

Run these from the repository root, in this order, after the map's ground or buildings have changed:

```sh
node site/scripts/art/san-francisco-mission-high.mjs places/us/san-francisco andyszy
node site/scripts/art/san-francisco-mission-high-field.mjs places/us/san-francisco andyszy
node site/scripts/art/san-francisco-light-house.mjs places/us/san-francisco andyszy
node site/scripts/art/san-francisco-mission-dolores.mjs places/us/san-francisco andyszy
node site/scripts/art/san-francisco-houses.mjs places/us/san-francisco
```
