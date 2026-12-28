# What we learned building Sisaket

- **The tallest thing in town is missing.** Pages tell of the Sri Lamduan Tower, about 84 m high, on the island in the Huai Nam Kham reservoir. OpenStreetMap doesn't have it, and none of the outlines from Overture there is clearly the tower, so its exact spot isn't known. Adding it to OpenStreetMap would help this map the most.
- **All five landmarks are simple shapes.** The aquarium opened in 2011 and the city pillar shrine was built again in 1986. No page gives the year of the temple hall or the station building. The Khun Amphai Building is from 1925, but no open picture of it was found.
- **A landmark can stand on an outline from Overture.** OpenStreetMap has only a spot for the city pillar shrine. Overture has a cross-shaped outline about 10 m from it, which fits a shrine with porches.
- **The station and Wat Maha Phuttharam are only just far enough apart.** They are 204 m from each other. The temple's smaller hall is 189 m from the station, so arriving at one could have checked off both.
- **A smaller map didn't cut the freeze here.** At 1.85 km to each edge with 38,916 trees the page froze for 495, 189 and 186 ms. At 1.7 km with 33,022 trees it froze for 627, 182 and 190 ms, on a busy Mac. A coarser ground (`step` in the builder file) left the map exactly the same, because this town is flat.
