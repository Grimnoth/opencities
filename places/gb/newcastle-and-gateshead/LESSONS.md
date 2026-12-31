# Lessons from Newcastle and Gateshead

## Build it again

```sh
npm run new -- "Newcastle upon Tyne, England" --name "Newcastle and Gateshead" --at "54.9585,-1.6070" --reach 5500 --most 44200 --extract .cache/Newcastle.osm.pbf
node site/scripts/art/st-james-park.mjs places/gb/newcastle-and-gateshead
```

1. The extract is BBBike's `Newcastle`. Give Node more memory: `NODE_OPTIONS=--max-old-space-size=11000`.
2. `new` draws the football ground as a plain block again, so its script has to run after every rebuild. The other models stay.
3. `new` also knows only Newcastle. Take `names`, `qualifies` and `region` in `place.json`, and Gateshead's ring in `border.json`, from git again. Gateshead is `relation/140462`.
4. After a change to a railway bridge, run `npm run trains -- places/gb/newcastle-and-gateshead --extract .cache/Newcastle.osm.pbf`.
5. To change a landmark, edit its script in `site/scripts/art/` and run it with `places/gb/newcastle-and-gateshead`, never the files in `models/` or `buildings/`:
   - `tyne-bridges.mjs`: the six bridges. Add `tyne`, `high-level`, `swing`, `king-edward`, `metro` or `millennium` for one of them.
   - `newcastle-castle.mjs`: the keep, the Black Gate and Grey's Monument.
   - `newcastle-cathedral.mjs`, `newcastle-all-saints.mjs`, `newcastle-station.mjs` and `st-james-park.mjs`.
   - `newcastle-recent.mjs`: the Glasshouse and the files in `buildings/`.
   - `newcastle-listed.mjs`: the list of old buildings to paint. Run `new` afterward.

## What we learned

- **A building under a bridge got the height of the bridge.** The scan sees only the deck, so Aspire on Pipewellgate and the Bridge Tavern on Akenside Hill came out taller than the road over them, and stopped people who walked across. Both have their own height in `buildings/` now. Look for this in every city with high bridges.
- **The railway runs onto a cliff.** East of the station the ground drops 8 m along a stone wall. The map's ground only slopes there, so both viaducts ended in the air. The model of the High Level Bridge carries the tracks on a stone block as far as the station.
- **Trains run on the upper deck of the High Level Bridge.** Without the scan they shared the road's deck below. The bridges' models have no rails, because `rails.json` draws them.
- **Run the bridge scripts one after another.** They share a temporary file, so two at once save the same shape twice.
- **A tower and the shops beside it had swapped heights** at Cruddas Park. Comparing the drawn height with the scan for every building over 20 m found it.
- **The football ground's field is a little too high,** at 65.8 m above the sea. The map's ground reaches that height there, and would cover a lower field.
- **The strips of sand in the river by the Swing Bridge are real.** They are the long timber jetties that protect its piers.
- **The Angel of the North is left out.** It is a recent work of art, and even a simple shape would copy it. The map still reaches the hill where it stands, 5 km south of the bridges.

## Estimated

- Colors of all plain buildings, and which of the 757 old ones are stone: 324 by street and kind, the rest brick.
- The tips of the spires of the cathedral and All Saints', where the scan has only a few points.
- The size of the ribs, columns and lamps of the bridges.
- The Millennium Bridge, the Glasshouse and St James' Park are plain shapes on purpose, because their designs are recent. The football ground is one block for each stand, at the height that the scan shows.
- The ground's color, because England has no open aerial photo that the builder can read.
- Cars drive on the Swing Bridge, and it is never open.
- What the trains look like, and how often they run.
- **Two spots of road are still too steep:** the small roundabout at the foot of Cuthbert Street (54.9576, -1.6177), over 12 m, and Jesmond Road beside the motorway (54.9826, -1.6049). They aren't bridges. The map's ground is too coarse for the walls that hold them up, so it slopes there, and the roads follow it.
- **The Millennium Bridge's deck is the map's own path.** The model holds its line and its width, and the paving under it lies 0.35 m lower, so the two don't show through each other.
