# What we learned about Long Beach

## Building it again

```sh
npm run new -- "Long Beach, California" --at "33.772,-118.194" --reach 4500 --most 44200 --extract .cache/LongBeach.osm.pbf
npm run measure -- places/us/long-beach --extract .cache/LongBeach.osm.pbf
node site/scripts/art/long-beach-queen-mary.mjs places/us/long-beach
node site/scripts/art/long-beach-villa-riviera.mjs places/us/long-beach
node site/scripts/art/long-beach-port.mjs places/us/long-beach
node site/scripts/art/long-beach-plain.mjs places/us/long-beach
npm run roads -- places/us/long-beach --extract .cache/LongBeach.osm.pbf
npm run trains -- places/us/long-beach --extract .cache/LongBeach.osm.pbf
```

- A rebuild drops the aquarium's name from `facts.json`, because the map gives its building (`w687590204`) none. Add it again: the check asks for it.
- The bridge is drawn by `npm run new`, so its file in `bridges/` must be there first.

## Heights

- **The 2023 scan and the county agree.** Half of the 39,600 small buildings with a height on the map are within 0.5 m of the scan, and 90% within 2 m. The scan marks only ground and everything else, so `wooded` keeps palms and street trees from counting as roofs. Without it, 334 small buildings came out 3 m or more too tall, and with it 89.
- **`wooded` also shrinks refinery columns.** They are taller than they are wide, like a tree over a house, so they went back to the county's older, lower heights. The 23 that were far off have files in `buildings/`, read from the scan.
- **The county gave some small buildings the tower next door.** A shed was 85 m, a building of 16 floors 83 m and a floor of the convention center 50 m. `trueFloors` in the city's file drops those heights, and the scan decides. The 53 m drilling tower on Island Grissom wasn't there in 2023.
- **`npm run measure` stops at the main roof.** Towers here have a smaller crown 5 to 12 m higher. Ten towers and the convention center have sections read from the scan, one for each step.
- **Published heights don't all hold.** Landmark Square is published as 95.1 m, but the scan and the county both say 106. Shoreline Gateway is still listed with its planned 417 ft, and the scan sees 122.6 m.
- **40 larger buildings are gone.** The scan shows bare ground where the map still has them. They are listed in `unfinished` in `place.json`. About 100 small sheds like that are still drawn.
- **`npm run measure` moves a contributed bridge.** It took this map's zero, 5 m, off the towers and cables of the Long Beach International Gateway, whose heights already count from the sea. So all of them were 5 m too low, and the cables ended under the road. After measuring, compare `beams` in `scene.json` with the heights in `bridges/`.
- **Look at a model's foot on every side.** The ground beside the Villa Riviera falls 3 m toward the beach, so one corner hung in the air until its foundation went deeper.

## The port

- **Cranes can be mapped as buildings.** Four on Pier J were, and came out as solid blocks 47 to 63 m tall. They are a model now. About 40 others are only points on the map, so they aren't drawn.
- **Tanks and columns got windows.** The viewer gives every building some, so a refinery looked like a housing estate. `long-beach-plain.mjs` takes them off 339 tanks, silos and columns.
- **The arena was missing.** The map has it only as a `building:part`, so it is a model.

## Compared with photos

- **Three landmarks were compared with a photo:** the Queen Mary, the Villa Riviera and the Aquarium of the Pacific. The photos are listed in `SOURCES.md`. All other landmarks were not.
- **A scan can't tell a wall from a roof.** The Villa Riviera's top floor and parapet were drawn as the start of the copper roof. The photo shows white walls there, and the scan's heights fit them.
- **Queen Mary:** the hull is white above a line that dips toward the middle, and the bridge's front is almost as wide as the ship. The black paint, the funnels' black tops and the small windows are still estimated.
- **The ship has changed since the photo of 2011.** It shows a row of lifeboats and a mast near the stern about 16 m taller. The scan of 2023 sees neither, so they aren't drawn.
- **Villa Riviera:** the photo shows the side toward Ocean Boulevard and the west end. The other sides repeat it and are estimated. Statues and carved panels are left out.
- **Aquarium:** the photo is from before the 2019 wing, which now stands in front of that side. Only the colors follow it, and the shape stays plain.
