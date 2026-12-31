# Lessons from Hiroshima

- **Measured heights can include antennas.** PLATEAU measures up to the highest point, so a 5-floor building stood 48 m tall and a small roof 90 m. Mappers copied those numbers too. `masts` in `builder/plateau.mjs` finds heights that give each floor over 7 m, or that are five times the building's width, and leaves them to the floors.
- **The Atomic Bomb Dome is hollow.** Its outline made a solid block, so it is a model with an open frame and broken walls. The 25 m comes from the Agency for Cultural Affairs.
- **The castle's 39 m counts from its stone base.** The base starts in the moat, lower than the map's ground beside it.
- **Fuchu is a gap inside the city.** The town has its own government, so the city's survey of the ground skips it. The world's heights fill the hole, or the builder would take it for water.
- **Mappers drew nearly every house.** With room for 44,200 buildings, `joins: true` turns the small ones into blocks.
- **Guesses:** the windows of the cathedral and the exact places of its tower and dome. The castle keep has been closed since March 2026 and is seen from outside.
- **Towers newer than the survey are drawn too low.** Two got their own file in `buildings/`. Compare floors with heights to find them, but look at the dates first: a low building from 1989 with 10 floors on the map more likely has a wrong floor count.
- **After `npm run new`,** run `node site/scripts/art/hiroshima.mjs FOLDER`, then `npm run check`.
