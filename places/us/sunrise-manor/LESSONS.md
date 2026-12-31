# What Sunrise Manor taught us

- **Put the mountain on the map.** Frenchman Mountain rises 2 km east of the temple. With the middle in the center of town, the map ended at its foot. `--at "36.1455, -115.050" --reach 5600` holds the summit, and still overlaps Las Vegas and Henderson.
- **Smooth walls that stand in light after dark:** `flood` draws joints between small stone blocks, which is wrong for large smooth panels. `neon` in a dull color has no joints and glows evenly in that color. By day it is drawn about 1.65 times as bright, so pick a darker color than the wall has.
- **The middle height of a scan is not the height of the map at the building.** On this slope they differ by 2.15 m, and the first model floated by that much. Compare the scan's bare ground with `groundOf` around the building before setting its zero.
- **Small letters get lost in a model that is 250 m wide.** The name sign is a model of its own for that reason.
- **Order after `npm run new` or `measure`:** the temple, its grounds, the sign, then `node site/scripts/art/las-vegas-temple-floors.mjs`.
