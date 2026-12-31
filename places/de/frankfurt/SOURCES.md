# Sources for Frankfurt

Besides [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), this map uses open data of [Hessische Verwaltung für Bodenmanagement und Geoinformation](https://hvbg.hessen.de/geoinformation/open-data) (HVBG), the survey office of Hesse, under the [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0), read on December 29, 2026:

- **Heights and roofs of buildings:** 3D building models LoD2, simplified and combined with OpenStreetMap.
- **Ground:** terrain model DGM1. `site/scripts/art/frankfurt-temple-land.json` holds the part around the Frankfurt Temple.
- **Trees and bridges:** surface model DOM1, with the ground taken off.
- **Aerial photos:** DOP20, cropped and recolored.

## Landmarks

The 3D models are drawn by the scripts in `site/scripts/art/`. Shapes come from the survey and OpenStreetMap. These photos on Wikimedia Commons gave colors and details:

| Used for | Photo | By | License |
| --- | --- | --- | --- |
| Frankfurt Temple: colors. Its grounds: steps, paving, walls and planting. The annex: colors | [1463-0845](https://commons.wikimedia.org/wiki/File:Frankfurt-Germany-Temple-msu-1463-0845.jpg), [1463-0853](https://commons.wikimedia.org/wiki/File:Frankfurt-Germany-Temple-msu-1463-0853.jpg), [1463-0859](https://commons.wikimedia.org/wiki/File:Frankfurt-Germany-Temple-msu-1463-0859.jpg), [1463-0871](https://commons.wikimedia.org/wiki/File:Frankfurt-Germany-Temple-msu-1463-0871.jpg), [1463-0876](https://commons.wikimedia.org/wiki/File:Frankfurt-Germany-Temple-msu-1463-0876.jpg) | Matthias Süßen | CC BY-SA 4.0 |
| Römer: windows, steps, balcony, clock and colors | [Frankfurter Römer 2019](https://commons.wikimedia.org/wiki/File:Frankfurter_R%C3%B6mer_2019.jpg) | Thomas Wolf, www.foto-tw.de | CC BY-SA 3.0 de |
| Frankfurt Cathedral: windows, buttresses, gables, pinnacles and clock | [Tower of Frankfurt Cathedral illuminated at night (2025)](https://commons.wikimedia.org/wiki/File:Tower_of_Frankfurt_Cathedral_illuminated_at_night_(2025).jpg) | Paul Colin Hennig | CC BY-SA 4.0 |

Heights: Frankfurt Temple 25 m, [churchofjesuschristtemples.org](https://churchofjesuschristtemples.org/frankfurt-germany-temple), read on December 29, 2026.
