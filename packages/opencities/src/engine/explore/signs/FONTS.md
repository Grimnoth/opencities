# Fonts

The viewer serves these local WOFF2 files alongside its scripts. Sizes are in bytes.
The street plates use [SheetMetalSigns](https://github.com/andyszy/sheetmetalsigns/tree/7acc16e4e9492c4a385880b4fa08e48a42f102d2)
layouts and fonts alongside the existing city and station faces. Sydney uses
local Gill Sans Regular when available and Cabin Regular otherwise. Warsaw uses local
Humanist 777 or Frutiger Condensed on blades without Polish letters, and Encode Sans
Condensed otherwise. Bengali, Chinese and Japanese
street lettering uses device fonts. Seoul prefers local Seoul Namsan and other
Korean plates prefer local Hangil, with Gothic A1 for Hangul when unavailable.

Chicago's platform names use `chicago-platform.js` and its declaration from
SheetMetalSigns revision `348cbdd392f66e3b60c81f877e6f8f304962a17b` (MIT, see
[LICENSE](LICENSE)). The drawing uses the same local Helvetica/Arial stack as
the station entrances. Platform placement and service lists stay in OpenCities.

Oakland, Redwood City and Bandung use the [a884461 layouts](https://github.com/andyszy/sheetmetalsigns/tree/a88446177fbd2036d17bba072ed59fdc7e84c9c9/src)
with the existing Overpass, Barlow Condensed and DINish faces respectively.
Bandung's mapped names have no Sundanese line; no translation is inferred.

[09b7ddd](https://github.com/andyszy/sheetmetalsigns/tree/09b7ddd763b41df24544b73897f6fb962a305b02/fonts)
adds Archivo Narrow Regular for Gdańsk and the drawing-only Ñuñoa example
(the two Centro crossings use Barlow Condensed), and Arimo for Montréal and Helsinki
(Latin covers both maps). Kraków uses the existing Cabin Regular. As with the other
faces, only the files needed by the lettering on a visible plate load.

| Family / weight | Version | Source | License | Reserved font name | Changes | Size |
| --- | --- | --- | --- | --- | --- | ---: |
| Archivo Narrow 400 | Version 3.002 | [@fontsource/archivo-narrow 5.3.1](https://www.npmjs.com/package/@fontsource/archivo-narrow/v/5.3.1) | [OFL 1.1](fonts/archivo-narrow-OFL.txt) | None | latin, unchanged | 11,796 |
| Archivo Narrow 400 | Version 3.002 | [@fontsource/archivo-narrow 5.3.1](https://www.npmjs.com/package/@fontsource/archivo-narrow/v/5.3.1) | [OFL 1.1](fonts/archivo-narrow-OFL.txt) | None | latin-ext, unchanged | 10,756 |
| Arimo 400 | Version 1.341 | [@fontsource/arimo 5.3.1](https://www.npmjs.com/package/@fontsource/arimo/v/5.3.1) | [OFL 1.1](fonts/arimo-OFL.txt) | None | latin, unchanged | 11,456 |
| Arimo 700 | Version 1.341 | [@fontsource/arimo 5.3.1](https://www.npmjs.com/package/@fontsource/arimo/v/5.3.1) | [OFL 1.1](fonts/arimo-OFL.txt) | None | latin, unchanged | 11,484 |
| Archivo Narrow 700 | Version 3.002 | [@fontsource/archivo-narrow 5.3.1](https://www.npmjs.com/package/@fontsource/archivo-narrow/v/5.3.1) | [OFL 1.1](fonts/archivo-narrow-OFL.txt) | None | latin, unchanged | 11,776 |
| Archivo Narrow 700 | Version 3.002 | [@fontsource/archivo-narrow 5.3.1](https://www.npmjs.com/package/@fontsource/archivo-narrow/v/5.3.1) | [OFL 1.1](fonts/archivo-narrow-OFL.txt) | None | latin-ext, unchanged | 10,852 |
| Barlow 600 | Version 1.408 | [@fontsource/barlow 5.3.1](https://www.npmjs.com/package/@fontsource/barlow/v/5.3.1) | [OFL 1.1](fonts/barlow-OFL.txt) | None | latin, unchanged | 22,772 |
| Barlow 600 | Version 1.408 | [@fontsource/barlow 5.3.1](https://www.npmjs.com/package/@fontsource/barlow/v/5.3.1) | [OFL 1.1](fonts/barlow-OFL.txt) | None | latin-ext, unchanged | 14,968 |
| Barlow Condensed 600 | Version 1.408 | [@fontsource/barlow-condensed 5.3.1](https://www.npmjs.com/package/@fontsource/barlow-condensed/v/5.3.1) | [OFL 1.1](fonts/barlow-condensed-OFL.txt) | None | latin, unchanged | 22,308 |
| Barlow Condensed 600 | Version 1.408 | [@fontsource/barlow-condensed 5.3.1](https://www.npmjs.com/package/@fontsource/barlow-condensed/v/5.3.1) | [OFL 1.1](fonts/barlow-condensed-OFL.txt) | None | latin-ext, unchanged | 14,516 |
| Cabin 400 | Version 3.001 | [@fontsource/cabin 5.3.1](https://www.npmjs.com/package/@fontsource/cabin/v/5.3.1) | [OFL 1.1](fonts/cabin-OFL.txt) | None | latin, unchanged | 16,776 |
| Cabin 400 | Version 3.001 | [@fontsource/cabin 5.3.1](https://www.npmjs.com/package/@fontsource/cabin/v/5.3.1) | [OFL 1.1](fonts/cabin-OFL.txt) | None | latin-ext, unchanged | 10,220 |
| Cinzel 600 | Version 2.000 | [@fontsource/cinzel 5.3.1](https://www.npmjs.com/package/@fontsource/cinzel/v/5.3.1) | [OFL 1.1](fonts/cinzel-OFL.txt) | None | latin, unchanged | 15,204 |
| Cinzel 600 | Version 2.000 | [@fontsource/cinzel 5.3.1](https://www.npmjs.com/package/@fontsource/cinzel/v/5.3.1) | [OFL 1.1](fonts/cinzel-OFL.txt) | None | latin-ext, unchanged | 8,352 |
| DINish 600 | Version 4.007 | [@fontsource/dinish 5.2.1](https://www.npmjs.com/package/@fontsource/dinish/v/5.2.1) | [OFL 1.1](fonts/dinish-OFL.txt) | None | latin, unchanged | 28,704 |
| Encode Sans Condensed 500 | Version 2.000 | [@fontsource/encode-sans-condensed 5.3.1](https://www.npmjs.com/package/@fontsource/encode-sans-condensed/v/5.3.1) | [OFL 1.1](fonts/encode-sans-condensed-OFL.txt) | Encode Sans | latin, unchanged | 23,180 |
| Encode Sans Condensed 500 | Version 2.000 | [@fontsource/encode-sans-condensed 5.3.1](https://www.npmjs.com/package/@fontsource/encode-sans-condensed/v/5.3.1) | [OFL 1.1](fonts/encode-sans-condensed-OFL.txt) | Encode Sans | latin-ext, unchanged | 21,084 |
| Gothic A1 700 | Version 2.50 | [@fontsource/gothic-a1 5.3.1](https://www.npmjs.com/package/@fontsource/gothic-a1/v/5.3.1) | [OFL 1.1](fonts/gothic-a1-OFL.txt) | None | KS X 1001 syllables, ASCII digits, space and punctuation; unhinted | 108,376 |
| Libre Baskerville 700 | Version 2.005 | [@fontsource/libre-baskerville 5.3.1](https://www.npmjs.com/package/@fontsource/libre-baskerville/v/5.3.1) | [OFL 1.1](fonts/libre-baskerville-OFL.txt) | None | latin, unchanged | 20,436 |
| Libre Baskerville 700 | Version 2.005 | [@fontsource/libre-baskerville 5.3.1](https://www.npmjs.com/package/@fontsource/libre-baskerville/v/5.3.1) | [OFL 1.1](fonts/libre-baskerville-OFL.txt) | None | latin-ext, unchanged | 21,708 |
| Overpass 600 | Version 4.000 | [@fontsource/overpass 5.3.1](https://www.npmjs.com/package/@fontsource/overpass/v/5.3.1) | [OFL 1.1](fonts/overpass-OFL.txt) | None | latin, unchanged | 17,536 |
| Overpass 600 | Version 4.000 | [@fontsource/overpass 5.3.1](https://www.npmjs.com/package/@fontsource/overpass/v/5.3.1) | [OFL 1.1](fonts/overpass-OFL.txt) | None | latin-ext, unchanged | 20,672 |
| Overpass 600 | Version 4.000 | [@fontsource/overpass 5.3.1](https://www.npmjs.com/package/@fontsource/overpass/v/5.3.1) | [OFL 1.1](fonts/overpass-OFL.txt) | None | cyrillic, unchanged | 11,068 |
| Overpass 600 | Version 4.000 | [@fontsource/overpass 5.3.1](https://www.npmjs.com/package/@fontsource/overpass/v/5.3.1) | [OFL 1.1](fonts/overpass-OFL.txt) | None | cyrillic-ext, unchanged | 6,940 |
| Roboto Slab 600 | Version 2.002 | [@fontsource/roboto-slab 5.3.1](https://www.npmjs.com/package/@fontsource/roboto-slab/v/5.3.1) | [Apache 2.0](fonts/roboto-slab-Apache.txt) | None | latin, unchanged | 14,352 |
| Roboto Slab 600 | Version 2.002 | [@fontsource/roboto-slab 5.3.1](https://www.npmjs.com/package/@fontsource/roboto-slab/v/5.3.1) | [Apache 2.0](fonts/roboto-slab-Apache.txt) | None | latin-ext, unchanged | 9,400 |
| Stardos Stencil 400 | Version 1.001 | [@fontsource/stardos-stencil 5.3.1](https://www.npmjs.com/package/@fontsource/stardos-stencil/v/5.3.1) | [OFL 1.1](fonts/stardos-stencil-OFL.txt) | Stardos | latin, unchanged | 14,840 |
| Tinos 400 | Version 1.340 | [@fontsource/tinos 5.3.1](https://www.npmjs.com/package/@fontsource/tinos/v/5.3.1) | [OFL 1.1](fonts/tinos-OFL.txt) | None | latin, unchanged | 17,848 |
| Tinos 400 | Version 1.340 | [@fontsource/tinos 5.3.1](https://www.npmjs.com/package/@fontsource/tinos/v/5.3.1) | [OFL 1.1](fonts/tinos-OFL.txt) | None | latin-ext, unchanged | 76,348 |
| Daikonic Transit Sans 250–600 | Release 1.5.12 | [Daikonic](https://github.com/daikonic-org/transit-typeface/tree/e6b207f7d5293cecdfa1f0994ee2da0b1b779454/releases/1.5.12/sans/WOFF2) | [OFL 1.1](fonts/DaikonicTransitSans-OFL.txt), [NOTICE](fonts/DaikonicTransitSans-NOTICE.txt) | Railway | upright variable, unchanged | 70,416 |
| MetroSong TC 600 | 2.003-H1 | [MetroSong](https://github.com/hekuo5310/MetroSong/blob/557149fe6073bdefd5ac8997a66ca115c5635016/fonts/MetroSongTC-Medium.ttf) | [OFL 1.1](fonts/MetroSong-OFL.txt) | None | Han characters in Hong Kong station names, WOFF2 | 18,896 |
