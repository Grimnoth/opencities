# What we learned in Liverpool

- **Build it with a downloaded map:** `npm run new -- "Liverpool, UK" --at "53.4113, -2.9955" --reach 5500 --extract .cache/Liverpool.osm.pbf`, with the file from [BBBike](https://download.bbbike.org/osm/bbbike/Liverpool/). It needs about 9 GB of memory (`NODE_OPTIONS=--max-old-space-size=9000`) and takes three minutes once the scan is downloaded.
- **The search finds the city's point and not its border.** After building again, set `osm` in `place.json` back to `relation/172987` and run `npm run border -- places/gb/liverpool`.
- **The scan is older than some buildings.** Anfield Road's upper tier, Hill Dickinson Stadium and a few towers are newer than 2022, so their heights come from the club or from OpenStreetMap. Hill Dickinson Stadium is still a plain bowl.
- **Masts are not trees.** A tall ship at the quay of the Royal Albert Dock gave four "trees" of 22 m, and the Victoria Tower at Salisbury Dock one. `builder/cities/gb-liverpool.mjs` leaves out those spots.
- **Look at the docks north of the city too.** All of them were dry land at first, because OpenStreetMap maps them as `waterway=dock` and not as water.
- **The crown of the Metropolitan Cathedral is too thin for a 1 m scan.** The scan ends at the lantern's roof, 66 m up, and the points above it reach 84.86 m.
- **After building again,** put the name "Royal Albert Dock" back for `w157514651` in `facts.json`, because it is a building of its own here and has no name on OpenStreetMap.
