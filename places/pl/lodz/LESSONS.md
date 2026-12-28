# Building Łódź

## Heights

Run the builder with the Łódź city county file (TERYT 1061) enabled. In this extract the Polish survey reduced the number of estimated building heights from 21,282 to 7,085. A LoD1 height describes the main roof. It can miss a tower or a chimney, or assign a taller neighbor's height to a small structure. Check those before changing a map height by hand.

## Models and opening view

Keep the eight model files in place when rebuilding. The builder writes them into `scene.json`. Check the eight building IDs there as well as running the place checker. Copying the model files into an existing map alone leaves plain blocks on screen.

At Łódź Fabryczna the station relation identifies the tour stop near the west end. The model extends east over all three halls. The White Factory includes its side wings. At Manufaktura only the old spinning mill is replaced.

The block on the corner of Ogrodowa and Zachodnia is low compared with the default camera target. A low `view.lookUp` and a target near the street corner keep both the palace and the mill visible.

## Rebuilding the same area

```sh
npm run new -- 'Łódź, Łódzkie, Poland' --name Lodz --at '51.7639,19.4606' --reach 3800 --most 39000 --extract /path/to/lodz.osm.pbf
```

The ASCII name keeps the folder at `pl/lodz`. Restore the display name Łódź, the statistical office's population figure and the additional source credits afterwards. Review the diff before accepting new map data. Rebuild the site data and take the tour again.
