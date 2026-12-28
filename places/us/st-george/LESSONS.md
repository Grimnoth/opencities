# What St. George taught us

- **Two temples 5.6 km apart.** The map is centered between them with `--at "37.0940, -113.5495" --reach 5000`, so both have more than 1,500 m of map around them. The two sharp photos lie on the temples.
- **OpenStreetMap still shows the St. George temple block before its rebuilding.** The model stands in for six old outlines, listed under `replaces`.
- **Look for the newest public aerial photo, not only the one that the map uses.** The map's photo is from September 2021 and shows building sites around both temples. The USDA flew again on June 25, 2024. That photo shows both gardens finished, and the west wing, which stood nowhere in 2021. It is in the [public catalog of the Planetary Computer](https://planetarycomputer.microsoft.com/dataset/naip).
- **A tall building leans in such a photo.** A roof 24 m up lies about 7 m to one side of its foot, so measure lengths between edges of the same height.
- **Two openly licensed photos and two published heights give the size of every step of a tower.** Work out where each camera stood, then solve for the steps. `red-cliffs-temple.mjs` has the results.
- **Both grounds cover their whole blocks,** because the map's photo shows bare soil there.
- **The website that lists temples gives 175 feet for the St. George temple.** The laser scan and a photo of 2023 both put the tip of the weather vane at about 48 m, so the model keeps that and no height is given as a fact.
- **Soft shade is kept only at corners, and flat pieces of one color are joined first.** On a large plain wall that leaves gray patches. `st-george-temple.mjs` lays its walls in small squares of two whites that nobody can tell apart, and the patches are gone.
- **Plain blocks need care too.** A corner hidden inside a neighboring block gets no light, so walls and roofs go dark around it. `site/scripts/art/plain-blocks.mjs` joins touching blocks into one shape without hidden corners. On very large walls `paint` looks best. `ashlar` and `stone` get streaks, and `metal` mirrors the sky up close.
- **Order after `npm run new` or `measure`:** the three landmarks, both grounds, then `node site/scripts/art/red-cliffs-floors.mjs`.
