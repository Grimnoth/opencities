# Sources for Yokohama

These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

- **Heights and shapes:** ground heights, building heights, and the shapes of the Landmark Tower and the Red Brick Warehouses come from Yokohama City's model of 2024 in [Project PLATEAU](https://www.mlit.go.jp/plateau/) by Japan's Ministry of Land, Infrastructure, Transport and Tourism. Its own metadata says CC BY 4.0. The [site policy](https://www.mlit.go.jp/plateau/site-policy/) is compatible with [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and allows use under the ODbL. The heights were measured in aerial photos of 2019, 2021, 2022 and 2024. OpenCities averaged and simplified the data, and the ministry did not make or check the result. 出典：国土交通省 Project PLATEAU（https://www.mlit.go.jp/plateau/）を加工して作成。
- **Photo of the ground, color:** contains modified Copernicus Sentinel data 2023, from May 17, 2023, free to use under the [Copernicus Sentinel data terms](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice).
- **Photo of the ground, fine detail:** the seamless aerial photos of the [Geospatial Information Authority of Japan](https://maps.gsi.go.jp/development/ichiran.html), which anyone may use with this credit. 出典：国土地理院「全国最新写真（シームレス）」を加工して作成。
- **Farmland and wild trees:** ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Models of landmarks:** drawn in code by [site/scripts/art/yokohama.mjs](../../../site/scripts/art/yokohama.mjs) from PLATEAU, OpenStreetMap outlines and published heights. No photo is copied or traced. These openly licensed photos on Wikimedia Commons were only looked at:
  - [20250101 Cosmo Clock 21, Landmark Tower 122120.jpg](https://commons.wikimedia.org/wiki/File:20250101_Cosmo_Clock_21,_Landmark_Tower_122120.jpg), CC0
  - [Yokohama Landmark Tower 202207.jpg](https://commons.wikimedia.org/wiki/File:Yokohama_Landmark_Tower_202207.jpg), CC BY-SA 4.0
  - [February 2024 Yokohama Red Brick Warehouse 2.jpg](https://commons.wikimedia.org/wiki/File:February_2024_Yokohama_Red_Brick_Warehouse_2.jpg) and [Yokohama Red Brick Warehouse 2.jpg](https://commons.wikimedia.org/wiki/File:Yokohama_Red_Brick_Warehouse_2.jpg), CC0
  - [Yokohama Marine Tower - from yamashita-park - jan3 - 2012.jpg](https://commons.wikimedia.org/wiki/File:Yokohama_Marine_Tower_-_from_yamashita-park_-_jan3_-_2012.jpg), CC BY 3.0
  - [Sankeien sanjuunotou.jpg](https://commons.wikimedia.org/wiki/File:Sankeien_sanjuunotou.jpg), CC BY-SA 3.0

The Landmark Tower was designed by Hugh Stubbins and Associates with Mitsubishi Estate. Japan's law lets people use buildings in public places in any way except building them again. Artworks and advertising signs are left out, and the clock on Cosmo Clock 21 is a plain dark panel.

## Looks odd, and is right

- **Three buildings stand in water:** the museum ships Hikawa Maru and Nippon Maru, and a pavilion in a pond of Sankeien.
- **Thirteen streets cross water** for 10 to 35 m. The aerial photo shows a bridge or a covered channel at each, which the map doesn't mark as a bridge.
- **Some sections start in the air:** two glass walkways at 16 m, and upper floors that OpenStreetMap maps without what is under them.

## Not right yet

- **Ground comes up through 18 roofs,** by 11.3 m at worst. Most are buildings that step down a hillside, drawn as one flat block.
- **Four raised roads dip into the ground** by 0.7 to 1.7 m.
