# Lessons from Durham

## Build it again

```sh
npm run new -- "Durham, England" --at "54.7768,-1.5745" --reach 4000 --extract .cache/Durham.osm.pbf
```

1. That command sets `osm` in `place.json` to another border. Put `relation/8332101` back, then run `npm run border -- places/gb/durham`.
2. Run the four scripts in `site/scripts/art/` with `places/gb/durham`: `durham-castle.mjs`, `durham-cathedral.mjs`, `durham-bridges.mjs` and `durham-churches.mjs`. The last also draws the Town Hall and Crook Hall, and takes about three minutes. Edit those scripts, never the files in `models/`.
3. Run `npm run roads -- places/gb/durham --extract .cache/Durham.osm.pbf`, so the streets take the heights of the bridges.
4. Run `node site/scripts/art/durham-rails.mjs places/gb/durham .cache/Durham.osm.pbf` for the railway.

## What we learned

- **The two scans have different holes.** The composite of 2022 has a hole in the middle of the cathedral's central tower, and the scan of 2017 misses the spires of St Nicholas and Christchurch. Each scan has what the other lacks, so check every tower in both.
- **The peninsula is steep.** The banks of the Wear climb about 25 m in 60 m. With a height every 10 m they look right, and the castle's walls run down the slope as far as the scan shows.
- **Framwellgate Bridge lay in the river.** The map worked out that the street ran at ground level there, which is the river bed. The street now takes the height of the deck that the bridge's model measured, also where the map thinks there is no bridge.
- **The map's road has low walls of its own.** They stood inside the stone walls of the three old bridges. `across` in the models widens the road until they hide in the stone, and moves it to the bridge's middle, because OpenStreetMap's line ran up to 1.4 m to one side.
- **Look 30 m past both ends of a bridge.** The middle of Elvet Bridge was right while the street east of it ended in a block up to chest height. New Elvet Bridge beside it was guessed 2 m too high and held the street up where the two meet. `bridges` in the city's file now gives every raised road its height from the laser scan. At the west end the map's ground is up to 1 m too low, because it has one height every 10 m, so `along` starts 20 m before the bridge there.
- **The walls of a bridge need closed ends,** or the map's own gray wall shows inside them.
- **Trains ran through the viaduct's arches.** The map doesn't say how high a viaduct is, so `npm run trains` lays the tracks 4 m too low. OpenStreetMap's two tracks also run up to 2.5 m to one side of the measured deck. `durham-rails.mjs` runs the command and moves the tracks, wires and trains onto the deck. Its `rails.json` has no `made`, so the command leaves it alone afterward.
- **England has no open aerial photo that a browser can read as it is.** The ground's color comes from Sentinel-2, at 10 m in a pixel.

## Estimated

The sides of the castle toward the river, the cathedral's south side, and the windows of the churches that no open photo shows: St Cuthbert's, the Catholic church, North Road, Waddington Street and Christchurch.
- **Footbridges need their own heights.** `npm run roads` used to drop every named bridge closed to cars, so Kingsgate Bridge was missing. It keeps them now. They are only 2 or 3 m wide, and the reader for raised roads saw the ground beside them, so `footbridges` in the city's file has the decks as the scan shows them. Each line goes on until the map's ground is as high. Without that the banks, which are drawn less steep than they are, left a step of up to 3 m that nobody could climb. Paths such as Baths Bridge and Pennyferry Bridge are still missing, because the builder leaves out bridges that the map calls a `path`.
