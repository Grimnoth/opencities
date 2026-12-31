# Johannesburg

- **Few buildings have a height on the map.** Google's satellite heights of 2023 (`1f_EPSG_32735`) fill in about 27,000. They stop at 100 m, so the tallest towers need their own file.
- **Overture has about 20,000 houses here that the map lacks,** mostly in the older suburbs.
- **The city stands 1,700 m above the sea,** so `ceiling` in `townGround` has to be higher than any street. Otherwise the ground keeps the towers of Hillbrow.
- **A bridge's heights count from the map's lowest ground,** not from the land under it. The railway yard under the Nelson Mandela Bridge is about 162 m up, so with ordinary heights the whole bridge was underground.
- **A satellite photo from May** shows the trees best: the grass has dried, and the leaves are still on.
- **There is no exception for 3D models of recent buildings** in the copyright law, as in Cape Town, so newer landmarks are simple shapes.
- **The ridge in Parktown drops 10 m within one garden.** `johannesburg.mjs` lays a terrace under the temple, and `johannesburg-floors.mjs` lets people walk on it. Run the second one again after every `npm run new` or `npm run landmark`.
