# What Cambridge taught us

- **The flight of 2023 is better than the usual one here.** `flight(2023)` in `builder/england.mjs` reads the newer national survey. It has Eddington and most of the Biomedical Campus, which the older one lacks. No tall building had a hole in it.
- **The town is drawn as one level.** Between the river and the first rises the ground differs by only a few meters. `evened` in `builder/cities/gb-cambridge.mjs` makes it flat, so that lawns, courts and paths have sharp edges. Castle Hill, the ridge in the west and the chalk hills keep their height.
- **The satellite adds no green inside the old town.** Mappers drew the lawns and paths of the courts there, and a satellite's pixels of 10 m blur them. `mapped` is the outline where it stays out. `lawns` has two that the map lacks: the Front Court of King's and Nevile's Court.
- **The map draws the river as high as its banks.** So the arches of the bridges start at the water, and are about 2 m lower over it than in reality. The path over each one follows the curve of its model.
- **A college is a ring of narrow ranges with small towers.** `site/scripts/art/cambridge-colleges.mjs` builds them from outlines on the map, with roofs, chimneys and dormers read from the laser scan. Gates, chapels and halls are added by hand on top. The shared parts are in `college-kit.mjs`, made with Oxford.
- **The colors of old houses are guesses.** The national list of old buildings says where one stands, but not what it is made of in a form that a script may read. `cities/gb-cambridge-listed.json` sorts them by where they are and what they were, and `builder/listed.mjs` paints them.
- **A laser takes a fountain for a tree.** That spot is in `NOT_TREES`, with two on the edges of roofs.
- **Recent buildings are kept simple.** The University Library and buildings such as the Judge Business School are plain sections or blocks, because their designs may still be protected.

To build the place again, use the extract of Cambridge from [BBBike](https://download.bbbike.org/osm/bbbike/):

```sh
npm run new -- "Cambridge, England" --at "52.2010,0.1250" --reach 5000 --most 44200 --extract .cache/Cambridge.osm.pbf
```

Then set `osm` in `place.json` back to `relation/295355` and run `npm run border -- places/gb/cambridge`.

`npm run roads` works here too, and keeps the footbridges. Give it the same `--extract`.
