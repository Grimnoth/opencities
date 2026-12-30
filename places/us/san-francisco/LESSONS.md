# What we learned about San Francisco

- **The Golden Gate Bridge is three models, drawn by `site/scripts/art/golden-gate-bridge.mjs`.** A model can reach 500 m from its own spot, and the bridge is 2 km long. Run the script again after `npm run new` or `npm run roads`, because it also edits `scene.json`: it takes out the two cables that the laser scan left there, sets the road's height, removes the posts under the bridge and adds the two walkways.
- **A laser scan can't draw a bridge like this.** It gave the towers rows of office windows, made the cables wobble and missed the vertical ropes. Take the sizes from the bridge district's page, and only the line, the road's height and the cables' curve from the scan.
- **A part that hangs over water needs `terrainFit`.** Without it, the lowest corners of a model are drawn down to the ground, so the middle of the bridge grew two false piers.
- **Lane lines go 0.12 m above the map's road.** The builder also lowers a bridge's model by 0.2 m, so the script adds that back.
- **The Bay Bridge still has the old cables from the scan,** without vertical ropes.
- **Some landmarks are models inside `scene.json` with no file in `models/`.** They came with Slop San Francisco: `painted-ladies`, `oracle-park` and a dozen more. A new model with the same id takes the old one's place without a word. The old Painted Ladies held their neighbors too, so `painted-ladies.mjs` keeps those as `alamo-square-neighbors`. They also stood about 5 m northwest of OpenStreetMap's outlines. Look at `scene.models` before you choose an id.
- **A tall tree can be a roof.** The scan has no class for roofs here, so some roofs came back as trees. One stood 26 m tall inside the apartment block south of the Painted Ladies. Compare `trees.bin` with the outlines of buildings.
- **Highway 1 in the Presidio has a script of its own,** `site/scripts/art/san-francisco-highway-1.mjs`. The General Douglas MacArthur Tunnel was missing: the road climbed the hill and stopped on both sides, because the map's builder leaves tunnels out. The script cuts both ends open at the heights of the USGS scan of 2023, lays the road through and builds the two fronts. Run it again after `npm run roads`.
- **The coarse ground had the portals 7 m too high.** It has a height every 32 m, and the cutting is about 20 m wide. The scan has the road at 65.4 m at the south portal and 74.2 m at the north one.
- **The scan's bare ground takes bridges off,** so it only gives the height of roads that lie on the ground.
- **What is estimated:** the 17 m by 7 m opening, the plain concrete fronts and their color.
- **Without the National Map's own server,** its 1 m ground can be downloaded in squares of 10 km from the USGS store on Amazon S3, as the script does.
