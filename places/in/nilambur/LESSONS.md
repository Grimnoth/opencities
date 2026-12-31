# What Nilambur taught us

- **The ground photo is from November 2018, on purpose.** In August 2019 floods and a landslide at nearby Kavalappara took many lives. The older photo doesn't show the scars, and the map ends south of Kavalappara. Please don't swap in a newer photo.
- **The hanging bridge at Conolly's Plot is left out.** The flood of 2019 took it away, and it was not rebuilt in 2026, though OpenStreetMap may still have it.
- **Older Sentinel-2 pictures need another range.** Since 2022 their values start at 1000. In a scene processed the old way they start at 0, so `range` is "0,2600".
- **Millions of treetops must become 100,000.** The canopy map has far more trees than a page can hold. The city's file keeps the tallest in each square of 11 m, all of them near the landmarks, and fewer the farther away.
- **Heights 30 m apart hide a waterfall.** `finer` in the city's file gives the ground a height every 2.5 m around Adyanpara Falls, with the slide and the banks in it. The rock is a thin model that lies on that ground. Run `site/scripts/art/nilambur.mjs` after every build.
- **Never hang a landscape over the ground.** The first rock was a sheet above a lowered valley, marked `open`, and people walked underneath it. Now it isn't `open`, so people stand on it, and its rim goes into the grass on every side.
- **People walk on the light shape, not on the detailed one.** The script draws the falls twice, and the simple drawing keeps the same heights with fewer than 5,000 triangles, so nothing is dropped from it.
- **`calm` puts a whole river at one height.** The rivers here fall 10 m across the map, so that cut trenches up to 12 m deep. Without it, and with `bareGround` instead of `townGround`, the ground follows its source.
- **Some houses found by computer stand on streets.** Of the 51,149 outlines here that only Overture has, 707 stand on a street or in water. `data/in-nilambur-misplaced.json` beside the city's file lists them, and they are left out before the map is built. The list covers all outlines, not only the drawn ones, because each house that goes lets another one in.
- **`groundOf` counts from the lowest ground, not from the sea.** Add `hills.low` when a model's heights are from sea level.

## Estimated

- Nearly all building heights.
- Adyanpara Falls: the 6 m of the main slide, the other steps, the shape of the rock, and where each boulder lies. The river's line is from OpenStreetMap, and the drop of about 20 m from the ground heights.
- Teak Museum: its heights, and the roof, which no open photo shows from above. Its museum building is recent, so it stays a simple shape.
- Chaliyar Parakkadavu: how high the rock stands above the river, about 2 m at most.
- Trees: where they stand and their heights are the canopy map's own estimates, from pictures of 2016.
