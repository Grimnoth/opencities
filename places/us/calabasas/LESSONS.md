# What we learned about Calabasas

## Building it again

The center is south of the city, so that the Malibu Hindu Temple, King Gillette Ranch and Malibu Creek State Park are on the map. Most of that middle is empty hills, so the two sharper photos lie elsewhere: over the temple and the ranch, and over Old Town and the civic center.

```sh
npm run new -- "Calabasas, California" --at "34.130,-118.675" --reach 6000 --most 44200 --near "34.0975,-118.7070" --mid "34.1530,-118.6450" --extract .cache/Calabasas.osm.pbf
npm run measure -- places/us/calabasas --extract .cache/Calabasas.osm.pbf
node site/scripts/art/calabasas-malibu-hindu-temple.mjs places/us/calabasas
npm run roads -- places/us/calabasas --extract .cache/Calabasas.osm.pbf
```

`measure` removes nothing from `buildings/` or `models/`, but draw the temple again after it, because the model stands on the measured ground.

## Heights

- **The map already has a height for 97% of the buildings,** from Los Angeles County. It is the highest point of the roof. The scan step takes a middle height, so a typical house comes out 1.4 m lower here. That isn't a mistake in either. 87% agree within 2.5 m.
- **Neither scan (2023 and 2019) says what is a tree.** `wooded` handles most homes. In 59 cases, mostly in the oak woods of Monte Nido and Woodland Hills, the scan still read branches, and homes came out 7 to 14 m tall. The lowest or most even points under the leaves agree with the map's lower height in nearly all of them, so the map is right there. They are in `UNDER_TREES` in `builder/cities/us-calabasas.mjs`.
- **For small sheds, the map is often wrong.** Nearly 100 outlines of under 60 square meters came out 6 to 16 m tall, mostly because the map's height is that of a tree. The scan reads about 3 m, or only leaves. They get one floor, under `SHEDS` in the same file. `npm run measure` still puts branches over that floor, so ten of them are in `SHEDS_UNDER_TREES` too.
- **Where the map is much higher and the building is large, the scan is right about the main roof.** The map counts a small tower or the downhill side. City Hall, the shops at The Commons and the hillside homes are like that.
- **Homes on steep slopes can look tall.** Around 34.16, -118.614 they stand 12 m above the middle of their ground on the downhill side, and the map and the scan agree on it.
- The car dealer at 34.1504, -118.6580 is dug into the hill and has parking on its roof. The scan calls half of that roof ground, so it is drawn too low, at about 5 m.
- No published height was found for any building here.

## The Commons at Calabasas

[Work began in January 2026](https://www.shopcommons.com/?p=7189) to rebuild part of the center, without the cinema, until the fall of 2027. The map, the scan and the photo all still show the old buildings, and the map still names the cinema, so they are drawn as they were. Look at the map again when the work is finished. It isn't a landmark for that reason.

## Privacy

Many homes here are behind gates. Some have jokes or names on the map that point to who may live there, tagged as shops. Their ids are in `private` in `place.json`. Look for new ones after every rebuild: an art shop alone among houses is a sign. The opening view, the walk and the five landmarks are all public places.

## The landmarks

- City Hall and the visitor center are plain shapes on purpose. City Hall is from 2008. No open photo was found of either, so their windows and colors are estimates.
- The Malibu Hindu Temple was compared with a photo of its east front, and the Leonis Adobe with one of its southeast side. The other sides of the adobe, and the sizes of its doors and windows, are estimates.
- The lower half of the Malibu Hindu Temple is plain blocks on purpose, because its hall was built after November 1989. A temple can grow for decades, so date each part before drawing it in detail. `SOURCES.md` has the pages.
- The figures of gods on the temple are plain posts, also the two dark ones in the niches beside the gate. The photo shows a few steps in front of the gate. They are left out, because the scan has the ground there level with the courtyard.
- King Gillette Ranch House was compared with one photo, taken from a hill to the southwest and far away. The tower had a tiled roof and rows of windows here. It is really a plain white block with a low arched top and one small window, and the scan agrees about the arch. The other sides of the tower, the windows of the low wings and the doors are estimates. The white arches near the north wing and the chimneys are left out, because they are too small in the photo to place.
- The state park's visitor center was not compared with a photo.
- A tree of 9 m really stands in front of the temple's gate, so the walk starts northeast of it, where the view is open.
