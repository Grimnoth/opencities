# Bilingual street plates

Checked **2026-12-28**. The sources below identify inscriptions, not a complete
inventory of installed signs. `districtSign` matches the place ID, exact street
name and a small window around the indicated stretch. These windows are estimates
from OpenStreetMap corners, not district boundaries. London and New York use
`road-facts.json` and the other cities use `signs.json`.
An unlisted cross street keeps its usual sign, even on the same post.

| District | Streets and limits | Evidence checked 2026-12-28 |
| --- | --- | --- |
| San Francisco Chinatown | California to Broadway, Grant to Stockton: Grant Avenue 都板街, Stockton Street 市德頓街, Waverly Place 天后廟街, Clay Street 企李街, Washington Street 華盛頓街 and Pacific Avenue 柏思域街. | [Official and alternate Chinese names](https://en.wikipedia.org/wiki/List_of_streets_and_alleys_in_Chinatown,_San_Francisco). Omit streets with competing transcriptions such as Jackson. |
| New York Chinatown | Canal Street 堅尼街 from Baxter to Bowery; Mott Street 勿街 from Chatham Square to Canal. | [Canal sign](https://commons.wikimedia.org/wiki/File:Canalstreet.jpg), [official wording](https://zh.wikipedia.org/zh-hk/堅尼街_\(曼克頓\)) and [Mott sign and transcription](https://signs.starrery.com/city/new-york/). |
| Los Angeles Chinatown | West College Street 大學街 between Hill and Spring. The plate says College, with W on the block line. | [College at Broadway, 300 W](https://commons.wikimedia.org/wiki/File:College_Street_and_Broadway,_Chinatown,_LA.JPG). This photo does not establish a Chinese name for Broadway. |
| Honolulu Chinatown | Maunakea Street 摩那基亞街 from Nimitz to Beretania. | [900 block at Nimitz](https://commons.wikimedia.org/wiki/File:Honolulu_Chinatown_Street_sign.jpg). |
| Vancouver Chinatown | Shanghai Alley 上海巷 between West Pender and Taylor; Main Street 緬街 from East Georgia to East Pender; East Georgia Street 佐治東街 only at Main. | [Shanghai Alley inscription](https://paper.xinmin.cn/html/xmwb/2024-08-21/15/191162.html) and [Main and East Georgia signs and bilingual caption](https://commons.wikimedia.org/wiki/File:2010-08_Georgia_and_Main.jpg). |
| London Chinatown | Gerrard Street 爵祿街 between Wardour Street and Gerrard Place. | [Gerrard Street W1 plate](https://commons.wikimedia.org/wiki/File:Bilingual_StreetSign_in_LondonChinaTown.jpg). |
| London Banglatown | Brick Lane ব্রিক লেন from Hopetown Street to Woodseer Street, not north to Bethnal Green Road. | [Brick Lane plates](https://commons.wikimedia.org/wiki/File:Brick_Lane_street_signs.JPG) and [Bengali spelling](https://bn.wikipedia.org/wiki/ব্রিক_লেন). |
| Toronto Koreatown | Bloor Street West between Christie and Bathurst, not the Yonge Street district. | [Bloor plate](https://commons.wikimedia.org/wiki/File:Koreatown_Toronto_sign.jpg), [district legend](https://commons.wikimedia.org/wiki/File:Toronto_Korean_Town_4_\(8438445512\).jpg) and [caption and corridor](https://en.wikipedia.org/w/index.php?title=Koreatown,_Toronto&oldid=1265931580). |

`name2` always holds the non-English inscription. Honolulu and Vancouver draw
Chinese **above** English. The others draw it below, on separate panels in
San Francisco and Banglatown. Toronto's 한국마을 means “Korea Village”: it is
the district legend, not a translation of Bloor. No sign is inferred from a
neighbourhood name alone.

Dubai's [area colours](https://www.wam.ae/en/article/c2mg2z8-urban-planning-committee-rta-and-dubai)
vary. Limit the library's red Zaa'beel 1 plate to the mapped Al Majlis Street
and Street 49 crossing; other corners keep plain signs.

## Parks and historic districts

Checked **2026-12-30**. The drawings are in `historic.js`, from
[SheetMetalSigns 52e112a](https://github.com/andyszy/sheetmetalsigns/blob/52e112a/src/districts.ts)
under the same MIT license. Their sizes and exact colors are estimates, and so
are the areas, which say where a design is used and not where each sign stands.

| Area | Streets and limits | Evidence |
| --- | --- | --- |
| The Presidio, San Francisco | Every street more than about 22 m inside [its boundary](https://www.openstreetmap.org/relation/8346137), so Lyon Street and the city's other streets keep theirs. | [Presidio Trust sign standards, May 2026](https://wp.presidio.gov/wp-content/uploads/2026/08/Presidio-Sign-Standards-and-Guidelines-Accessible-Ver-2.pdf#page=28), sign ST01: black on white. Brown is for directions and parking. The Main Post's black signs are being phased out. |
| Olmsted boulevards, Seattle | Lake Washington Boulevard and Bigelow Avenue North. Cross streets stay green. | [SDOT](https://sdotblog.seattle.gov/2009/11/02/a-new-color-for-olmsted-boulevard-signs/) names these two and Ravenna Boulevard, which is off the map. It says that only many of the others have brown signs, so they are left out. |
| Lower Manhattan, New York | South of Fulton Street and east of West Street, without the South Street Seaport Historic District, which stays brown. Broadway has a second line, Canyon of Heroes. | [Wall Street](https://commons.wikimedia.org/wiki/File:Wall_Street_Sign_(1-9).jpg), [the Downtown Alliance](https://downtownny.com/news/adny-30-streetscape/) and [Forgotten New York](https://forgotten-ny.com/2011/10/the-best-signs/). No address numbers, and none of the landmark photographs. |
| Alphabet District, Portland | Lovejoy and Marshall Streets, 17th and 24th Avenues, north of Burnside Street. | [Bounds](https://en.wikipedia.org/wiki/National_Register_of_Historic_Places_listings_in_Northwest_Portland,_Oregon) |
| Irvington, Portland | Fremont Street to Broadway, 7th to 27th Avenues. | [Bounds](https://irvingtonpdx.com/boundaries) |
| East Portland, Portland | Martin Luther King Jr. Boulevard to 7th Avenue, Ankeny to Main Streets. | [Bounds](https://en.wikipedia.org/wiki/National_Register_of_Historic_Places_listings_in_Southeast_Portland,_Oregon) |
| Skidmore-Old Town, Portland | Everett to Oak Streets, 3rd Avenue to the river. The one photograph is toned, so its black is a guess from Yamhill's. | [Bounds](https://en.wikipedia.org/wiki/National_Register_of_Historic_Places_listings_in_Northwest_Portland,_Oregon) |
| Yamhill, Portland | Taylor to Morrison Streets, 2nd Avenue to the river. | [Bounds](https://en.wikipedia.org/wiki/Portland_Yamhill_Historic_District) |
| Mississippi, Multnomah Village and Sullivan's Gulch, Portland | Mississippi Avenue from Fremont to Skidmore Streets; the shops around Capitol Highway at 30th to 36th Avenues; Weidler Street to the freeway from 15th to 28th Avenues. We found no published limits for these signs, so the areas are estimates around the photographed ones. | Photographs below |
| Chinatown, Portland | Only 4th Avenue, 西北第四街, from Burnside to Glisan Streets. | [NW Fourth Avenue](https://commons.wikimedia.org/wiki/File:Chinatown_NW_4th_Av.JPG) |

Portland's designs are from [photographs on Wikimedia Commons](https://commons.wikimedia.org/w/index.php?title=Special:MediaSearch&type=image&search=Portland+Oregon+historic+district+street+sign).
Their ornaments are simplified, and no block numbers are inferred. New York's
other historic districts keep the brown signs in `plate-styles.ts`.

Left out, because no source shows a street sign of their own: Fort Mason,
Yosemite and Grand Canyon. Brookline's cast aluminum signs of 1937 are left out
because [only a few survive](https://highstreethill.org/?p=1393).

## City plates

### December 29 drawings

Checked **2026-12-30** against [SheetMetalSigns 09b7ddd](https://github.com/andyszy/sheetmetalsigns/tree/09b7ddd763b41df24544b73897f6fb962a305b02/src)
and [its photograph-based corrections](https://github.com/andyszy/sheetmetalsigns/commit/2df8b12).
These are estimates of local designs, not an inventory. OpenStreetMap supplies
the crossings and names, not the locations of the individual signs.

The drawings are from SheetMetalSigns, Copyright (c) 2026 andyszy, under the
[MIT license](https://github.com/andyszy/sheetmetalsigns/blob/09b7ddd763b41df24544b73897f6fb962a305b02/LICENSE).
Its notice is kept unchanged in [LICENSE](LICENSE).

- **Philadelphia:** `americas.ts` and [Signs of Change](https://hiddencityphila.org/2013/06/signs-of-change/).
  Six-sided green blades, without the bell or inferred block numbers.
- **Calgary and Montréal:** `northAmerica.ts` and `americas.ts`, with the
  street references below. Calgary's quadrant joins the uppercase line;
  Montréal separates the type and direction from the name.
- **Santiago:** the Ñuñoa example (`americas.ts`) is drawing only. The map
  keeps plain signs except at the two Centro crossings below.
- **Helsinki:** `europe.ts`, modern centred plate with `name:sv` when available.
- **Kuala Lumpur:** `cityPlates.ts`, rounded blue panel. Only a single valid
  Latin `old_name` on the mapped way gets a separate white panel. No postcode,
  translation or selection from a list of competing names.
- **Kraków and Gdańsk:** `poland.ts`. Kraków's split between given name
  and surname is estimated. No inferred street types, ranges or districts.
  Only Oliwa, Wrzeszcz, Jelitkowo, Złota Karczma and Główne Miasto have
  colours in the drawing. No district is supplied by these Gdańsk street
  records, so use the cream blade without a strip.
- **Kraków's sources:** the plate is a plain cream rectangle with rounded corners,
  a thin border and one or two lines of text in Cabin (OFL). The small line above
  the large name follows the [city's wayfinding design](https://krakow.pl/zalacznik/295049),
  which uses another typeface and centres its text. The library also used a
  reader's photograph, which it doesn't include. We found no open license for
  either, so they are references only. The code draws just rectangles and text:
  no artwork, emblem, font file or photograph from them is included or traced.
- **Drawings only:** Buenos Aires (`americas.ts`), Istanbul (`turkiye.ts`)
  and Bengaluru (`indianMetros.ts`). No new places or city emblems.

### Reader corrections

Checked **2026-12-31** against [SheetMetalSigns a417e9d and its references](https://github.com/andyszy/sheetmetalsigns/blob/a417e9d3f06838e6413065e252e8978a198160bf/README.md#L127-L141).
The drawings retain the [MIT notice](LICENSE). No photographs are bundled.

- **Santiago Centro:** both blades on Huérfanos at [Ahumada](https://media.biobiochile.cl/wp-content/uploads/2023/08/polemica-cambio-calles-santiago.jpg)
  and [Miraflores](https://http2.mlstatic.com/D_Q_NP_809807-MLC116679465022_092026-F-estacionamiento-en-miraflores-rebajado.webp).
  Use the mapped names and allow roughly 10 m for corner adjustments. Neither
  the photographed number ranges nor the advertising panel are added to the map.
- **El Golf:** the example at Isidora Goyenechea 3621 does not establish
  which crossing to use. Like Temuco, Talca and Kielce it is a drawing only.
- **Istanbul and İzmir:** TN is an identifier, not a house number. Only draw
  supplied numbers, neighbourhoods, districts and directions.

### Earlier references

Checked 2026-12-28. Savannah's [Bull Street at Bay Street](https://commons.wikimedia.org/wiki/File:Corner_of_Bull_Street_and_Bay_Street,_Savannah,_Georgia.jpg)
shows white mixed-case lettering and an abbreviated suffix on green. Montreal's
[Avenue Viger at Rue Saint-Urbain](https://commons.wikimedia.org/wiki/File:MTL_Rue_Saint-Urbain_Avenue_Viger_signage_2015.jpg)
shows the smaller street type above the name in black on white. Dimensions,
typefaces and colours are estimates; the viewer doesn't infer a borough.

## Regional plates and lettering

Checked **2026-12-29**. The layouts are from the MIT-licensed
[SheetMetalSigns source at 7acc16e](https://github.com/andyszy/sheetmetalsigns/tree/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src).
The evidence below is for the design, not for the position of each post.
The names and crossings come from OpenStreetMap. We don't infer house numbers,
postal codes, wards, biographies or translations from examples.

| Place | Evidence and limits |
| --- | --- |
| New York | [SheetMetalSigns blade](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/america.ts) on posts, including East 40th Street. Historic districts keep the brown background. Canal and Mott retain the inscriptions above. |
| Paris, London, Amsterdam | The same renderer draws wall plates. See [the existing street references and excluded areas](../plate-styles.ts). No inferred postal or arrondissement numbers. |
| Warsaw | [ZDM technical drawings, panel 6](https://zdm.waw.pl/wp-content/uploads/2020/10/2_Dokumentacja-techniczna-468.pdf). Blue over red. Only show a street type when the map supplies it. |
| Osaka | [119-B crossing-street blade](https://www.mlit.go.jp/road/sign/sign/douro/ichiran.pdf). Both ends point outwards. Keep the mapped Japanese and Latin lines; don't apply this to Tokyo's single-ended plates. |
| Seoul | [Road-name plate regulation](https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1024555011&chrClsCd=010202) for the layout; [Seoul lettering](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/world.ts) is an approximation using local fonts. |
| São Paulo | [CET IVL-1D](https://www.cetsp.com.br/media/1469459/PlacaIdentVLogradRev00.pdf). A short name above the full street name. |
| Brasília | [Agência Brasília on blue location signs and green directions](https://agenciabrasilia.df.gov.br/w/placas-de-brasilia-sao-reconhecidas-internacionalmente-voce-sabe-diferencia-las). Estimate the blue location panel only; no arrow or destination. This is an explanation, not a drawing. |
| Rio de Janeiro | [Rua César Pernetta](https://commons.wikimedia.org/wiki/File:2023-07-07_Placa_da_rua_C%C3%A9sar_Pernetta,_Ilha_do_Fund%C3%A3o,_Rio_de_Janeiro,_Brasil.jpg) shows the street type and name stacked on blue. The lower strip is the library's estimate. Do not apply the separate wall plaque to posts. |
| Calgary | [17 Avenue SW](https://commons.wikimedia.org/wiki/File:17th_Avenue_SW,_Calgary_\(7853825600\).jpg). Green with a quadrant from the name itself. |
| Ottawa | [Dorion and Lennox Park](https://commons.wikimedia.org/wiki/File:Bilingual_street_signs,_Ottawa.jpeg). White on blue. Unlike the library example we don't translate an English suffix into an extra French prefix. Across the municipal boundary use plain plates. |
| Toronto | [Lawrence Avenue East](https://commons.wikimedia.org/wiki/File:Lawrence_Avenue_East_Street_Sign,_October_3_2025.jpg) shows the blue name blade; [Queens Quay](https://commons.wikimedia.org/wiki/File:Queens_Quay_Street_Sign.jpg) shows the older version, not used by default. The Bloor rule above still takes precedence. |
| Mumbai | [Maharshi Karve Road](https://commons.wikimedia.org/wiki/File:Signage_of_Maharshi_Karve_Road_at_Churchgate,_Mumbai.jpg) shows local and Latin lettering on blue as well as another design. The chevron is the [library's interpretation](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/asia.ts), not evidence of a surveyed direction. |
| Dubai | Only the crossing above uses `dubai-zaabeel`. The library's black-on-white `dubai` is not a map-wide default. |

### Library examples, not map assignments

Checked **2026-12-29**. These are references for the code, **not** evidence
that those designs belong on our streets. `cityPlates` in the builder opts in
separately. A source link to a library module means no independent street
reference was established here.

- [Other Japanese cities and Tenjin](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/japan.ts): the same 119-B drawing above except for the [2006 trial](https://tenjin.keizai.biz/headline/801/). The [studio photos](https://www.gk-graphics.jp/archives/works/works-145) aren't an open photo source. Never select the trial by city or district.
- [Oceania](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/oceania.ts): [Brisbane BSD-3102](https://docs.brisbane.qld.gov.au/standard-drawings/v23-City-Plan/3000-series-Traffic-management/BSD-3102-C-Street-name-plate-setout-sign-code-G5-2.pdf), [Auckland 1009](https://at.govt.nz/media/165098/1009-street-name-blade-design-all-other-cbd.pdf), Melbourne, Adelaide, Perth, Christchurch, Hamilton and Tauranga.
- [North American blades](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/northAmerica.ts): [Edmonton guidelines](https://www.edmonton.ca/sites/default/files/public-files/documents/PDF/Guidelines_for_Street_Identification_Signs.pdf), Houston and Phoenix. [North Andover, Melrose and two unidentified blades](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/america.ts) don't determine the style of nearby towns.
- [Birmingham, Manchester, Glasgow, Leeds and Sheffield](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/britain.ts): [Fairfield Street](https://commons.wikimedia.org/wiki/File:Fairfield_Street,_Manchester,_September_2016.JPG) and [Arundel Gate](https://commons.wikimedia.org/wiki/File:Arundel_Gate_street_sign.jpg) differ from the examples. No city-wide assignment. [Szczecin and Moscow](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/europe.ts) also remain examples.
- [Fortaleza, Salvador and Belo Horizonte](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/brazil.ts); [Shanghai, Beijing and Dhaka](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/asia.ts); [Jakarta, Guangzhou and Manila](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/east.ts).
- [Delhi and Kolkata](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/india.ts) ([report on four languages](https://www.newindianexpress.com/cities/delhi/2024/Dec/20/delhi-diversity-signages-to-have-info-in-four-languages)), [Bengaluru, Hyderabad, Chennai and Ahmedabad](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/indianMetros.ts), [Karachi, Lahore and Cairo](https://github.com/andyszy/sheetmetalsigns/blob/7acc16e4e9492c4a385880b4fa08e48a42f102d2/src/urduArabic.ts). The Karachi layout here omits the crescent and star.
