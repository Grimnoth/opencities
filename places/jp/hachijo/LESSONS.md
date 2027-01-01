# Lessons from Hachijō

- **How to build it again.** Run `npm run new` with the numbers in `place.json`. Afterward, look at `facts.json`: the names of the shrine and the lighthouse go missing, because OpenStreetMap has them on a point beside the building. Put them back.
- **A summit's marker can stand in the crater.** OpenStreetMap has the 854 m of Hachijō-Fuji on a point in the middle of its crater, not on the rim. With `peaks: true` the ground there rose until the crater was almost full, and the rim came out 28 m too high. Without it the survey's own ground is right: 846 m on the rim, more than 100 m above the floor.
- **An island needs no `mountains`.** That setting draws the country past the edge of the map. Here it drew gray land where the Pacific is. Without it, the sea goes on to the horizon.
- **The aerial photo lies under a haze.** It is sharp, but bluish, and each strip of sea has another color. `builder/hachijo.mjs` measures the haze on the airport's runway, whose asphalt and paint have no color of their own, and takes it out. The broad colors come from one clear day of a satellite. That blend has to be about 40 m wide: closer to the satellite's own 10 m, white roofs left milky patches in the gardens around them.
- **Clear days are rare.** Only two showed both islands without a cloud: May 4, 2022 and May 3, 2025. The second is used.
- **The 3D model has no roofs, only heights.** The color of each roof comes from the aerial photo. Its shape is a guess: a low hip or gable on a small house, because typhoons cross the island every year, and a flat roof on a large or pale gray building.
- **Mappers traced their outlines from the same model.** So the two fit without moving anything, and some heights on OpenStreetMap are the model's, rounded. `wrong` swaps those for the model's own, so these houses get their roofs too.
- **`groves` can hide what it is for.** Full woods around the lighthouse buried it under trees of 13 m, where the photo shows low scrub.
