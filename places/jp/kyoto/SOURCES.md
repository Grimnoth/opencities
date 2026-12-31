# Sources for Kyoto

These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).

- **Heights and shapes:** ground heights, building heights and the sizes of landmarks come from [Project PLATEAU](https://www.mlit.go.jp/plateau/) by Japan's Ministry of Land, Infrastructure, Transport and Tourism, Kyoto City's model, under its [site policy](https://www.mlit.go.jp/plateau/site-policy/), which is compatible with [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and allows use under the ODbL. OpenCities averaged and simplified the data, and the ministry did not make or check the result. 出典：国土交通省 Project PLATEAU（https://www.mlit.go.jp/plateau/）を加工して作成。
- **Photo of the ground, color:** contains modified Copernicus Sentinel data 2024, from May 4 and May 14, 2024, free to use under the [Copernicus Sentinel data terms](https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice).
- **Photo of the ground, fine detail:** the seamless aerial photos of the [Geospatial Information Authority of Japan](https://maps.gsi.go.jp/development/ichiran.html), which anyone may use with this credit. 出典：国土地理院「全国最新写真（シームレス）」を加工して作成。
- **Farmland and wild trees:** ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Models of landmarks:** drawn in code by [site/scripts/art/kyoto.mjs](../../../site/scripts/art/kyoto.mjs) from OpenStreetMap outlines, PLATEAU sizes and published heights. Openly licensed photos on Wikimedia Commons were only looked at.

## The stones of Ninenzaka

`site/scripts/art/kyoto-ninenzaka.mjs` draws the slabs and the steps.

- **The line of the lane and where the steps are** come from OpenStreetMap.
- **The pattern of the slabs, the curbs and the colors** are from photos on Wikimedia Commons: [Ninen-zaka, 2018](https://commons.wikimedia.org/wiki/File:Ninen-zaka_2018-04-14.jpg) (CC0), and [two](https://commons.wikimedia.org/wiki/File:Desolation_of_Ninenzaka_by_Covid19_(1).jpg) [of 2020](https://commons.wikimedia.org/wiki/File:Desolation_of_Ninenzaka_by_Covid19_(2).jpg) (CC BY-SA 4.0). Nothing is copied from them.
- **The size of the slabs, the width of the lane and the number of steps** are estimated.
