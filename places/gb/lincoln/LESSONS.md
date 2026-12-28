# Lessons from Lincoln

## Build it again

```sh
npm run new -- "Lincoln, England" --at "53.2290,-0.5400" --reach 4500 --most 44200 --extract .cache/Lincoln.osm.pbf
```

1. The extract comes from [Slice OSM](https://slice.openstreetmap.us) and should reach about 1 km past the map's edge. The build takes about six minutes, and keeps the models.
2. That command sets `osm` in `place.json` to a point without a border. Put `relation/69144` back, then run `npm run border -- places/gb/lincoln`.
3. To change a landmark, edit its script in `site/scripts/art/` and run it with `places/gb/lincoln`, never the files in `models/`: `lincoln-cathedral.mjs`, `lincoln-castle.mjs` (walls, court, prison), `lincoln-gates.mjs` (six old gates and High Bridge), `lincoln-steep-hill.mjs` (the Jew's House and Jew's Court), `lincoln-churches.mjs` (four churches in the lower town) `lincoln-outskirts.mjs` (Ellis' Mill and the memorial spire) and `lincoln-footbridges.mjs` (four footbridges as simple shapes). They share `lincoln-kit.mjs`.
4. If High Bridge or a footbridge changes, run `npm run roads -- places/gb/lincoln --extract .cache/Lincoln.osm.pbf` and then the same with `trains`, so the High Street follows its deck.

## What we learned

- **OpenStreetMap lies about 3 m south of the laser scan around the castle and High Bridge,** and only half a meter off elsewhere. The finer ground is moved to match in `builder/cities/gb-lincoln.mjs`. Without that, the castle's banks stood beside its walls.
- **The National Grid is turned 1.2° from true north here.** Plans measured in grid meters came out turned against the map. Measure in meters east and north of a latitude and longitude instead.
- **The High Street dipped into the river under High Bridge.** The vault is so low between its banks that the map worked out no bridge at all. The bridge's model now brings the measured heights of the street, in `along`.
- **Footbridges with a name need a height.** Six come from the map, which knows nothing about how high they are. White Bridge and Black Bridge came out right by themselves, but Art Bridge crossed the railway on the ground, and the one on Hawthorn Road crossed the bypass. A simple model with measured heights in `along` lifts their paths. The line may go on down a ramp past the map's own path, and then the path isn't led back to where the map ends it.
- **A steep hill needs a height every 10 m,** and the castle's banks and the river's quays one every 2 m. The map uses `finer` for those two spots only.
- **The satellite's 10 m squares lay on the ground like tiles.** The photo service blends them only when it is asked with `reproject`, which `satellite` in `builder/ground.mjs` now does for every new photo. A rebuild keeps the photos it has, so delete `far.webp` first to get new ones.
- **OpenStreetMap draws St Peter at Gowts too long.** Its tower and walls follow the scan.
- **The scan is older than the memorial spire,** so its height is from the memorial's own page.
- **The hill's street fronts are a mix of stone, brick and render.** Historic England's list says where the old houses stand, but not what they are made of.

## Estimated

Which old house is stone, brick or render, and the share of each kind of roof. The north side of Stonebow, the backs of the smaller gates and of the Jew's House, the windows of the four churches, the sails and windows of Ellis' Mill, and the walls of names around the memorial spire, which is a simple shape. The railings, girders and posts of the footbridges, and the middle of the one on Hawthorn Road, which is newer than the scan. The cables of the West Gate Bridge are left out.
