# Lessons from Birmingham

- **How to build it again.** Get the extract from [BBBike](https://download.bbbike.org/osm/bbbike/Birmingham/) into `.cache/`, then:

  ```sh
  npm run new -- "Birmingham, England" --at "52.4755,-1.9070" --reach 5500 --most 44200 --extract .cache/Birmingham.osm.pbf
  ```

  This resets `osm` in `place.json`. Set it back to `relation/162378` and run `npm run border -- places/gb/birmingham`. Then run these in `site/scripts/art/`, each with `places/gb/birmingham`: `villa-park.mjs`, `aston-webb.mjs`, `birmingham-civic.mjs`, `st-philips.mjs`, `st-martins.mjs` and `birmingham-sections.mjs`. The last one writes `buildings/*.json`, except the one of Spaghetti Junction, so change the script and not those files.
- **Spaghetti Junction needs measured roads.** With usual heights its highest road was 5 to 10 m too low, and the levels were too close together to tell apart. `bridges` in `builder/cities/gb-birmingham.mjs` reads every raised road from the laser scan. Across the whole city, 79% of the spots on bridges are now within 1.5 m of the scan, and 30% before. Most of the rest pass under another road, where the scan can't see them.
- **A scan can see the wrong road.** Where a slip road runs under another, the scan has only the upper one, and between two bridges it sees through the gap. That gave 44 pieces of road steeper than 30%, some of them at Spaghetti Junction. `doubt` in `builder/roads.mjs` now leaves out a measured height that no road could reach from its neighbors. Look for steep pieces in `decks` after reading the roads again.
- **46 named footbridges,** most of them over canals. `npm run roads` used to drop them all. 41 stand at the height of the scan. The other five lie on the ground: Link Street runs inside the Bullring, trees hide the LHS Basin Bridge, and Mason Way, Merritts Brook Greenway and Winson Green Prison Bridge are no higher than the map's ground. The stairs past the ends of Centenary Way and The Birdcage Walk aren't real: the streets there are level with the bridge, and the map's ground is lower. Blue Gates Crossing Bridge and Birmingham Road Foot Bridge got theirs at one end each, where only the bridge itself is read from the map.
- **Railways have measured heights too.** `rails: true` reads the railway bridges with the roads, and `npm run trains` lays its tracks on them. So run it after `npm run roads`.
- **Recent buildings are plain on purpose.** The exception for drawing buildings in the United Kingdom doesn't mention 3D models, so Selfridges (2003), the Library of Birmingham (2013), New Street station (2015) and Villa Park keep their real outline and height, and leave out their designers' patterns. Selfridges has no discs, the Library has no rings, the station has no steel waves or big screens, and each stand at Villa Park is one block. Please don't add them.
- **Selfridges is a big plain wall up close,** so the opening view looks over St Martin's Church instead, with Selfridges and the Rotunda behind it.
- **Two scans.** The 2022 composite shows the center as it was in about 2020. The Environment Agency flew the square SP0585 again in March 2024, so roofs, roads and trees there come from that point cloud. Many towers around Broad Street are newer than both.
- **Heights on the map that are wrong.** Thousands were estimated from old aerial photos or from an older scan, and OpenStreetMap says so in `source` and `source:height`. `builder/cities/gb-birmingham.mjs` leaves those out before it reads the scan. Six more, in `WRONG`, were half or twice the real height.
- **A tower beside its outline.** The Mercian, Snow Hill Wharf and Exchange Square stand several meters away from where the map draws them. Their sections follow the scan.
- **The map can be 2 m off.** St Martin's Church stands about 2 m northeast of its outline, which was drawn from an old aerial photo. Its model follows the scan.
- **New Street station is two buildings on the map,** one inside the other: the station (`w371625591`) and Grand Central above it (`r5536524`). A shape for only one of them stays hidden behind the other.
- **Villa Park is a model and not sections,** because the map draws its stands without a building of their own.
- **Estimated:** the fronts of the Bullring, and colors come from photos by eye. Villa Park is drawn with the North Stand that was there before its rebuilding began in 2026.
- **Ideas left:** the Cube, the seats at Edgbaston and St Andrew's, and the canals' locks and bridges at Gas Street.
