# How to credit OpenCities

You can use OpenCities for free, including in commercial work. **If you show our city data to other people, you must credit OpenCities where they can see it.** That covers websites, apps, games, videos, pictures and print.

This page explains the licenses in plain words and adds no terms of its own. The licenses are the [MIT License](LICENSE) for the code and the [ODbL](DATA-LICENSE.md) for the city data.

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
| The map from `opencities.js` | **Required:** keep the credit in the corner readable. It already names OpenCities and the place's sources, so you don't need to add another |
| City data in your own viewer, app or game | **Required:** show the credit on the map, or in a credits or about screen that is easy to find |
| Pictures or videos of the map | **Required:** put the credit in the picture, the caption, the description or the end credits |
| A copy or a changed version of the city data | **Required:** keep the credits and license notices, and share the changed data under the ODbL |
| A copy or a large part of the code | **Required:** keep the copyright and license text from [LICENSE](LICENSE) |
| Only the code, with none of our city data | **Please** also say "Built with [OpenCities](https://opencities.dev)" in your app or README. The MIT License doesn't require this, but it helps the people who build the map |

## What to avoid

- Don't remove, cover or hide the credit on the map.
- Don't suggest that OpenCities or its contributors made or endorse your project.
- Don't reuse the music or the avatars from opencities.dev. They aren't in this repository or covered by its licenses.

Not sure how to credit something? [Open an issue](https://github.com/william-wei-zhu/opencities/issues) and ask.
