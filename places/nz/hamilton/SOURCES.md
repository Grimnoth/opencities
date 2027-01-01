# Sources

- **Outlines, streets and names:** OpenStreetMap contributors, ODbL. https://www.openstreetmap.org/copyright
- **Bare ground:** [Hamilton LiDAR 1m DEM (2025)](https://github.com/linz/elevation/blob/master/stac/waikato/hamilton_2025/dem_1m/2193/collection.json), CC BY 4.0.
- **Roofs, trees and bridges:** [Hamilton LiDAR 1m DSM (2025)](https://github.com/linz/elevation/blob/master/stac/waikato/hamilton_2025/dsm_1m/2193/collection.json), CC BY 4.0.
- **Aerial photos:** [Hamilton 0.05m Urban Aerial Photos (2025)](https://github.com/linz/imagery/blob/master/stac/waikato/hamilton_2025_0.05m/rgb/2193/collection.json), CC BY 4.0.

All three surveys are by Hamilton City Council, Woolpert and Toitū Te Whenua Land Information New Zealand. Each of these three pages has a `license` field, which says `CC-BY-4.0`. OpenCities resampled, recolored and simplified them. The laser scan was flown in November 2025 and the photos in December 2025.

## Models

The scripts are in `site/scripts/art/`, and their names start with `hamilton`.

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
| Hamilton Gardens: the Italian Renaissance Garden and the Indian Char Bagh Garden | 7.7 m, the ridge of the Italian pavilion | Laser scan | OpenStreetMap, the aerial photo and "Italian Renaissance Garden - Hamilton Gardens - Hamilton, NZ - DSC06549" |
| Hamilton New Zealand Temple | 47.5 m | [churchofjesuschristtemples.org](https://churchofjesuschristtemples.org/hamilton-new-zealand-temple/) | Laser scan |
| Hamilton New Zealand Temple grounds | land | Laser scan | The aerial photo and "Hamilton Temple Front View" |
| Victoria Bridge | 17.3 m, the road over the river | Laser scan | [OpenStreetMap](https://www.openstreetmap.org/way/1169785229), the laser scan and "VictoriaBridgeHamilton2" |
| St Peter's Cathedral | 20.6 m, the top of the tower. The mast above it is estimated | Laser scan | [OpenStreetMap](https://www.openstreetmap.org/way/240336773), the laser scan, "StPetersHamilton" and "St Peters Hamilton" |

FMG Stadium Waikato keeps the map's own shape, with its height from the laser scan.

## Photos on Wikimedia Commons

- [Hamilton Temple Front View](https://commons.wikimedia.org/wiki/File:Hamilton_Temple_Front_View.jpg) by Qwertyxp2000, CC BY 4.0
- [Italian Renaissance Garden - Hamilton Gardens - Hamilton, NZ - DSC06549](https://commons.wikimedia.org/wiki/File:Italian_Renaissance_Garden_-_Hamilton_Gardens_-_Hamilton,_NZ_-_DSC06549.jpg) by Daderot, CC0
- [VictoriaBridgeHamilton2](https://commons.wikimedia.org/wiki/File:VictoriaBridgeHamilton2.jpg) by Nzwj, CC BY 3.0
- [StPetersHamilton](https://commons.wikimedia.org/wiki/File:StPetersHamilton.jpg) by Nzwj, CC BY 3.0
- [St Peters Hamilton](https://commons.wikimedia.org/wiki/File:St_Peters_Hamilton.jpg) by Coekon, CC BY-SA 4.0
