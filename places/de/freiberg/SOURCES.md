# Sources for Freiberg

## The survey

From the [Landesamt für Geobasisinformation Sachsen](https://www.landesvermessung.sachsen.de/allgemeine-nutzungsbedingungen-8954.html) (GeoSN), under the [Datenlizenz Deutschland Attribution 2.0](https://www.govdata.de/dl-de/by-2-0), read on December 30, 2026:

- **Heights and roofs of buildings:** 3D building models LoD2, simplified and combined with OpenStreetMap. `site/scripts/art/freiberg-temple-annex.json` holds the two buildings beside the Freiberg Temple.
- **Ground:** terrain model DGM1.
- **Trees and bridges:** surface model DOM1, with the ground taken off.
- **Aerial photos:** DOP20, cropped and recolored.

## Landmarks

The 3D models are drawn by the scripts in `site/scripts/art/`. Plans, heights and roofs come from the survey and OpenStreetMap. These photos on Wikimedia Commons gave details and colors:

| Used for | Photo | By | License |
| --- | --- | --- | --- |
| Freiberg Temple: the top of its tower, and colors. The buildings beside it: colors. The grounds: steps, flower beds and paving | [20090523335DR](https://commons.wikimedia.org/wiki/File:20090523335DR_Freiberg_Mormonentempel.jpg) | Jörg Blobelt | CC BY-SA 4.0 |
| The grounds: fence | [20090523330DR](https://commons.wikimedia.org/wiki/File:20090523330DR_Freiberg_Mormonentempel.jpg) | Jörg Blobelt | CC BY-SA 4.0 |
| The grounds: planters, hedges and benches | [Freiberg-Temple](https://commons.wikimedia.org/wiki/File:Freiberg-Temple.jpg) | WildO | CC BY-SA 4.0 |
| Freiberg Cathedral: choir, gable, clock and turret | [Freiberger Dom](https://commons.wikimedia.org/wiki/File:Freiberger_Dom.jpg) | Weners | CC BY-SA 3.0 |
| Freiberg Cathedral: north side | [20060803030MDR](https://commons.wikimedia.org/wiki/File:20060803030MDR_Freiberg_Untermarkt_Dom_St_Marien_u_a.jpg) | Jörg Blobelt | CC BY-SA 4.0 |
| Freiberg Cathedral: west front and towers | [20110723250DR](https://commons.wikimedia.org/wiki/File:20110723250DR_Freiberg_Dom_St_Marien.jpg) | Jörg Blobelt | CC BY-SA 4.0 |

## Heights

| Shape | Height | Height from |
| --- | --- | --- |
| Freiberg Cathedral | 52 m to the tip of the ridge turret, 42.6 m to the ridge | The survey's surface scan. The turret's last 2 m are estimated |
| Freiberg Temple | 18 m to the rod's tip, 15.7 m to the top of the tower's walls | The survey's surface scan |
| Freiberg Temple grounds | Land, walls and hedges | The survey's ground and surface scans |
| Freiberg Temple guest house and chapel | 10 m and 9 m | The survey's 3D building models |
