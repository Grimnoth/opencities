# How to credit OpenCities

You can use OpenCities for free, including in commercial work. **If you show our city data to other people, you must credit OpenCities where they can see it.** That covers websites, apps, games, videos, pictures and print.

This page explains the licenses in plain words and adds no terms of its own. The licenses are the [MIT License](LICENSE) for the code and the [ODbL](DATA-LICENSE.md) for the city data. For questions a company may have, see [Using OpenCities at a company](https://github.com/william-wei-zhu/opencities/blob/main/docs/companies.md).

## Building textures

The viewer's optional [surfaces.webp](packages/opencities/src/engine/surfaces.webp) uses four ambientCG color maps, released under CC0 1.0. No credit is required for these textures. The links below point to the exact files in the Zuujis CC0 collection. The collection's licenses and SHA-256 manifests were checked on 2026-12-27.

| Channel | Source | Estimated repeat in meters |
| --- | --- | --- |
| Red | [Bricks001](https://github.com/zuujis-cc0/ambientcg-materials-bricks/blob/a5bb36915503b5c6656a1e9131c101b70493b43f/Bricks001/1K-JPG/Bricks001_1K-JPG_Color.jpg) | 1.2 by 0.825 |
| Green | [PaintedPlaster001](https://github.com/zuujis-cc0/ambientcg-materials-painted-plaster/blob/bb2de33f7c1f1c6ef99db3403e956233f9176754/PaintedPlaster001/1K-JPG/PaintedPlaster001_1K-JPG_Color.jpg) | 2 by 2 |
| Blue | [Concrete001](https://github.com/zuujis-cc0/ambientcg-materials-concrete/blob/d1ceaaa85373c38fa812616db114e285edd8365a/Concrete001/1K-JPG/Concrete001_1K-JPG_Color.jpg) | 3 by 2.1 |
| Alpha | [RoofingTiles001](https://github.com/zuujis-cc0/ambientcg-materials-roofing-tiles/blob/ba81f654dd32b1537b5f3c6263ce1d081c9b9ea5/RoofingTiles001/1K-JPG/RoofingTiles001_1K-JPG_Color.jpg) | 2 by 2 |

Each map was resized to 256 by 256 and converted to grayscale. To keep the mortar lines without repeating broad patches of light and shade, we subtracted a Gaussian blur (sigma 10 pixels, radius 30) that wraps across both edges. In channel order, we multiplied the remaining detail by 1.65, 2, 2/3 and 0.5, rounded to steps of 4 and limited it to 48, 20, 24 and 32 either side of 128. Each channel was centered to average 128 so the city's colors stay the same.

The four channels share one lossless WebP so they can repeat and filter independently without seams. If you host the maps yourself, put it at the root of `places/`, beside `index.json`. Without it, the viewer uses procedural surfaces.

## The credit to copy

For a web page:

```html
Map: <a href="https://opencities.dev">OpenCities</a>, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, data under the <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>
```

For Markdown, such as a README:

```md
Map: [OpenCities](https://opencities.dev), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), data under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)
```

Where links don't work, such as a video or print:

```text
Map: OpenCities (opencities.dev), © OpenStreetMap contributors (openstreetmap.org/copyright), data under the ODbL (opendatacommons.org/licenses/odbl)
```

**Add the place's other sources too.** Many places also use data from a city or a mapping agency. They are listed in `sources` in the place's `place.json`, and in its `SOURCES.md` where there is one.

## What you need to do

| What you use | What to do |
| --- | --- |
| The map from `opencities.js`, or `mountCity` in the npm package | **Required:** keep the credit in the corner readable. It already names OpenCities and the place's sources, so you don't need to add another |
| A city from `loadCity` or `loadCityData` in the npm package | **Required:** show `city.credit` where people can see it. `city.credit.html` is ready for a web page, and `city.credit.text` for everything else |
| City data in your own viewer, app or game | **Required:** show the credit on the map, or in a credits or about screen that is easy to find |
| Pictures or videos of the map | **Required:** put the credit in the picture, the caption, the description or the end credits |
| Something people see that is made from city data you changed | **Required:** show the credit, and offer the changed data, or a file with your changes, for free under the ODbL |
| A copy or a changed version of the city data | **Required:** keep the credits and license notices, and share the changed data under the ODbL |
| A copy or a large part of the code | **Required:** keep the copyright and license text from [LICENSE](LICENSE) |
| Only the code, with none of our city data | **Please** also say "Built with [OpenCities](https://opencities.dev)" in your app or README. The MIT License doesn't require this, but it helps the people who build the map |

## Live weather

"Live" in the weather menu of opencities.dev shows data from [MET Norway](https://api.met.no/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The credit stands in that menu. It isn't part of the city data, and the npm package doesn't load it.

## What to avoid

- Don't remove, cover or hide the credit on the map.
- Don't suggest that OpenCities or its contributors made or endorse your project.
- Don't reuse the avatars from opencities.dev. They aren't in this repository or covered by its licenses.
- Don't reuse the portraits of the core builders and reviewers in `site/public/brand/builders`. They belong to the people in them and aren't covered by this repository's licenses.

Not sure how to credit something? [Open an issue](https://github.com/william-wei-zhu/opencities/issues) and ask.
