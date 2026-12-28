# Sources for Leeds

- **Heights:** the ground, the roofs, the trees and the shapes below are measured from the 1 m LIDAR Composite of the [Environment Agency's survey store](https://environment.data.gov.uk/survey). Over the center it was flown on 30 December 2019. The tops of the Civic Hall and the Town Hall also use the 50 cm survey of 2005 from the same store. © Environment Agency copyright and/or database right. All rights reserved. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- **Towers finished after the scan** (Tribeka, Triangle Yard and Threadworks) take their heights from Wikipedia's [list of tallest buildings and structures in Leeds](https://en.wikipedia.org/wiki/List_of_tallest_buildings_and_structures_in_Leeds).

## Models drawn for OpenCities

Each is drawn by a script in `site/scripts/art/`. Plans and heights are from the laser scan. The photos were only looked at, to see what the fronts are like, and nothing was copied from them. They are all on [Wikimedia Commons](https://commons.wikimedia.org).

| Model | Script | Photos |
| --- | --- | --- |
| Leeds Town Hall | `leeds-town-hall.mjs` | `Leeds_Town_Hall_(Back).jpg`, `Leeds_Town_Hall_(11th_March_2022).jpg`, `Leeds_Town_Hall_-_geograph.org.uk_-_7030418.jpg`, `View_of_Leeds_Town_Hall_from_Great_George_Street_-_geograph.org.uk_-_2572286.jpg` |
| Leeds Corn Exchange | `leeds-corn-exchange.mjs` | `Leeds_Corn_Exchange.jpg`, `Leeds_Corn_Exchange_01.jpg`, `Rear_of_the_Leeds_Corn_Exchange,_Leeds_(12th_April_2014).JPG`, `Corn_Exchange_Exterior_2010.jpg`, `Entrance_to_the_Leeds_Corn_Exchange_(12th_April_2014)_001.JPG` |
| Kirkstall Abbey | `leeds-kirkstall-abbey.mjs` | `Kirkstall_Abbey_-_geograph.org.uk_-_2832584.jpg`, `Abbey_airevalley.jpg`, `Kirkstall_Abbey_(8139634559).jpg` |

## Plain sections

Elland Road, the roof of the station, the Civic Hall and the Parkinson Building are plain sections, because their designs may still be protected. `site/scripts/art/leeds-plain.mjs` makes them from the laser scan and OpenStreetMap's outlines, and their shapes don't follow any photo. The Royal Armouries, the station's hall and the towers in `buildings/` are simple sections too, because they are recent buildings.
