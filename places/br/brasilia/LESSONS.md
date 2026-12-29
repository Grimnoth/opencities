# Brasília

## Build it again

Get the Center-West of Brazil from Geofabrik. The command writes over the landmarks, so run the script after it.

```sh
npm run new -- "Brasília, Distrito Federal, Brazil" --name "Brasília" --at="-15.7942,-47.8822" --reach 7000 --most 44200 --extract .cache/centro-oeste.osm.pbf
node site/scripts/art/brasilia.mjs places/br/brasilia
npm run ready -- br/brasilia
```

A second run of the script changes nothing. Its outlines are in `site/scripts/art/brasilia.json`, so an edit on OpenStreetMap doesn't reach them.

## What helped

- **The city is mostly lawn, and the map draws little of it.** Without a satellite the ground was bare and beige. `greenery` with `every: true` on the trees paints the green ground and keeps the measured trees.
- **Choose a day at the end of the rains.** From June to September the grass is dry and brown. May 8, 2026 was clear and still green.
- **The map already has the heights,** also for the houses around the lake. No other source of buildings was needed.
- **The ground is about 1,000 to 1,200 m above the sea,** so the ceiling is 1,400 m.
- **A long box is not the Congress.** Give its slab, dome, bowl and towers the outlines of the parts on the map. The dome of the Senate is on the north side.

## What could be better

- The Cathedral and the other buildings of the Esplanada have only what the map says.
- Where the arches of the bridge and the pedestal of the memorial stand is estimated from photos.
- Nobody has drawn the postboxes of these streets.
