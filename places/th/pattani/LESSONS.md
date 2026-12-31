# What we learned building Pattani

- **Rank the satellite days by the clouds over the town, not over the whole square.** The two days with the fewest clouds in the square both had clouds over Pattani. Each Sentinel-2 day comes with a small map of its clouds (`SCL`), so a short script can read only the town's part of it for every day of three years. The best day turned out to be one that the list for the whole square put far down.
- **A brick terrace looks like a house from above.** The computer that found the houses drew one on the terrace of Krue Se Mosque. A model takes away the houses under its higher parts only, so the city's file leaves this one out by hand.
- **A raised walkway can be a model with `road`.** The Pattani Skywalk is a footbridge on the map. Its model has the legs, the railings and the roofs, and `along` keeps the map's own path at 12 m, so people can walk on it.
- **Keep thin panels at least 0.1 m in front of a wall.** Models round to decimeters, so a window 4 cm in front of a wall falls into it and flickers.
- **What would help most:** openly licensed photos of the city pillar shrine and of the skywalk, and photos of Lim Ko Niao Shrine from above, because how far back its halls go is a guess.
