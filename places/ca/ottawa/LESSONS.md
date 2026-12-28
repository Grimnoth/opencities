# Ottawa

- **Floors make a new tower too tall.** The survey is from 2020. For towers finished later the map often has only floors, and 3.4 m for each came out about 10% above the published heights. `NEWER` in `builder/cities/ca-ottawa.mjs` holds 13 published ones. Seven of them are only on Wikipedia's list, so look for a better source. The City's planning files are PDFs on webcast.ottawa.ca that a search engine finds, and a tower's drawings give the level of its roof. Others still use the map's floors or heights, among them Le W/E 3, 115 Champagne Avenue and 25 floors at 45.4200, -75.7190.
- **A survey can catch a tower half built.** Claridge Loop had a crane over it in 2020, which made it 111 m tall instead of 82.5 m. `newer` also caps the sections that were read from the survey.
- **Two surveys meet on this map.** The national mosaic has Ottawa's of May 2020 and, across the river, Quebec's of November 2020. Both line up with the map after the same move of 0.17 m west and 0.67 m north.
- **The City writes tree names in English, kind first,** as in "Maple Norway". `shapeIn` turns them into the Latin names of the plant catalog.
- **Parliament Hill is one stop with five buildings.** The Centre Block is closed for a long restoration and stands behind scaffolding, which isn't drawn. The other buildings on the Hill count for the stop too, through `also`.
- **The Alexandra Bridge** is to be replaced from 2028. Its road, two peaks and trusses are read from the survey. The two smaller trusses toward Gatineau are left out.
- **Most houses stay single.** Mappers drew about 50,500 buildings here and the map holds 44,200, so 6,310 small ones are joined into blocks.

To build the map again:

```sh
npm run new -- "Ottawa, Ontario" --at="45.422,-75.698" --reach 4000 --most 44200
npm run tree-shapes -- places/ca/ottawa
npm run dev
```

The map is a December 2026 snapshot. Colors, windows and the kinds of trees that the City doesn't list are estimated.
