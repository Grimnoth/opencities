# What we learned about Santa Cruz

## Building it again

The plain name finds Santa Cruz County, so the command uses a postcode. The center is north of the city, so that only about a tenth of the map is sea.

```sh
npm run new -- "Santa Cruz, 95060, California" --at "37.0,-122.015" --reach 6000 --most 44200 --near "36.9625,-122.0185" --mid "36.972,-122.028" --extract .cache/SantaCruz.osm.pbf
npm run measure -- places/us/santa-cruz
```

`SantaCruz.osm.pbf` is BBBike's extract. Measuring takes over an hour the first time, and a minute after that, because the scan is kept. Then run these in this order, because each of them reads the ground that `measure` found:

```sh
node site/scripts/art/santa-cruz-giant-dipper.mjs
node site/scripts/art/santa-cruz-casino.mjs
node site/scripts/art/santa-cruz-rides.mjs
node site/scripts/art/santa-cruz-landmarks.mjs
node site/scripts/art/santa-cruz-wharf.mjs
npm run roads -- places/us/santa-cruz --extract .cache/SantaCruz.osm.pbf
npm run trains -- places/us/santa-cruz --extract .cache/SantaCruz.osm.pbf
```

`GLB=/some/folder` before one of them only saves the models for a look, and leaves the map alone.

## Homes under redwoods

- **No scan here says what is a tree,** so the highest point over many homes was a redwood, and some came out 30 to 60 m tall. `wooded` in `builder/cities/us-santa-cruz.mjs` lets `measure` look for the even points of a roof under the branches. Where it finds none, a home keeps its estimated height.
- A roof that is even stays as tall as the scan says, so the towers and the university's halls aren't touched.
- Highway 1 crosses a few streets with little room below. The bridges are measured, but the dip of the street under them is narrower than the map's ground can show.

## The Boardwalk

- **The tracks come from the laser scan.** A track is narrow, but the survey of 2020 has enough points to follow the Giant Dipper and Logger's Revenge from hill to hill. The lines are in `santa-cruz-tracks.json`. Where a track crosses under itself, the lower one is estimated.
- The map has no paving there, so the model draws it from the walk to the street, a little above the ground, and `floors` let people walk on the higher deck.
- **The Beach Train passes 5 m behind the halls,** as in the scan. Look there again after changing the back of a hall.
- A click on the Giant Dipper opened the Boardwalk's page, because the Boardwalk's outline goes around it. `hollow` in its model leaves the rides inside to themselves.
- Rides change. Vertigo 360, new in 2026, isn't drawn, because we found no open source for where it stands.
- Colors, signs and booths are from openly licensed photos on Wikimedia Commons, and the smaller ones are estimated.

## The wharf

- The outer 45 meters or so broke off in December 2024. OpenStreetMap already shows the new end, and the scan of 2020 still shows the old one, so the outline is the map's and the height is the scan's.
- **The map doesn't call the wharf's road a bridge,** so it lay flat on the water. `"raised": true` in the model's `road` lifts it onto the deck, and cars drive on it.
- `floors` in `scene.json` lets people walk on the whole deck. `santa-cruz-wharf.mjs` writes them, so run it again after `npm run new`.
- Heights in `scene.json` count from the lowest ground, `hills.low`, which is below the sea here. A deck that ignores it ends up several meters too low.

## The footbridges

- `footbridges` in `builder/cities/us-santa-cruz.mjs` holds the decks of 15 named footbridges, read from the points of the 2020 scan, because the scan doesn't mark bridges. Without it, those over Hagemann Gulch and the ravines of the university lay at the bottom.
- The overcrossing of High Street and the Market-Lee Walkway start from stairs or buildings that the map doesn't have, so nobody can step onto them from the street.
- The overcrossing at Chanticleer Avenue opened in 2025, after the scan. Its height is estimated.

## Natural Bridges and the lighthouse

- One arch is left at Natural Bridges. The outer one fell around 1905, and the inner one in 1980. The rock's shape is from the scan.
- Some photos named Natural Bridges on Wikimedia Commons show the arch at Its Beach, beside the lighthouse. Check where a photo was taken.
- Photos of the mission and Holy Cross couldn't be downloaded, so their colors and windows are estimated. Their outlines and heights are from the map and the scan.
