# Omaha

- **Two laser scans cover the map.** The 2020 one from Iowa has only the Council Bluffs side, and is blank over Omaha itself. Omaha's own is from 2016, so it misses the Mutual of Omaha tower, the east pavilion of the Joslyn and most of the buildings that OpenStreetMap has gained since 2024.
- **The Mutual of Omaha tower is on OpenStreetMap twice,** as `w1550470503` and `w1315233225`, over its podium `w1550470401`. The model stands in for all three.
- **The map gives the Center for Nursing Science 32 floors,** which made it 110 m tall. The scan has its roof 14 m over the street, so `buildings/w186841960.json` corrects it.
- **The Kerrey bridge bends in an S,** and each of its masts stands beside the deck, one on either side. A file in `bridges/` can only draw straight cables between towers, so it is a model. Its deck heights are read from the scan, with OpenStreetMap's line moved 1 m to the south.
- **After `npm run new` or `npm run measure`,** run `node site/scripts/art/omaha-landmarks.mjs places/us/omaha` and then `npm run roads -- places/us/omaha`.
- **Not right yet:** two benches that stand on the bridge are drawn on the river under it, because the viewer puts street furniture on the ground.
