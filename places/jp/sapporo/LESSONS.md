# Lessons from Sapporo

- **Measured heights can include antennas.** PLATEAU measures up to the highest point, so a telephone exchange with 7 floors stood 130 m tall. `masts` in `builder/plateau.mjs` leaves such heights to the floors on the map.
- **Trees over a shrine read as roofs.** Around Hokkaido Shrine the survey gave a one-floor office 16 m and sheds over 20 m. `under` in `builder/cities/jp-sapporo.mjs` caps the heights there.
- **The survey is from 2020.** Newer towers take their height from the map or from the city's own pages. Urbannet Sapporo Link Tower, finished in June 2026, still had the old building's height.
- **A mall and its tower can share one outline.** JR Tower's outline includes the department store, so the whole block rose to the top. Its own file splits it.
- **Compare floors with drawn heights.** The survey was far too low for some newer buildings, and for a few older ones. Ten have their own file now. The height is published for two of them and estimated from the floors for the rest. Buildings whose floors couldn't be confirmed stay as surveyed.
- **Gray-green roofs turn turquoise.** Roofs reflect the sky here, so the shrine's and the beer museum's slightly green colors came out bright turquoise. Pick a color with almost no tint, then compare it with a photo on the running site.
- **Look at the entrance side of a landmark on foot.** The Clock Tower was right from the air, but its porch, gable and windows were not, because the survey has only plain walls.
- **Odori Park is full of trees.** The first starting spot was in deep shade with the TV Tower hidden. The one now has no tree or building between it and the tower.
- **At 6,000 m the download was 10.9 MB,** over the 10 MB limit, so the map reaches 5,000 m. The ski jump at Okurayama is just past the edge.
- **Mappers drew nearly every house.** With room for 44,200 buildings, `joins: true` turns the small ones into blocks.
- **Guesses:** Urbannet Sapporo Link Tower is a plain block at the full 111 m. The heights of the Clock Tower and of Hokkaido Shrine come from the survey, not from a published page.
- **After `npm run new`,** run `node site/scripts/art/sapporo.mjs FOLDER`, then `npm run check`.
