# What we learned building Cape Town

## By kind of place

- **A mountain in the middle of a city:** Cape Town was the first, and the first place in South Africa. What it taught us:
  - **The City's own heights can't be used.** Its height layers and contours say "All rights reserved", and the national aerial photos have no open license. We found no open heights for buildings, so most here are estimates.
  - **Use each world model of the ground where it is right.** The usual tiles hold part of the towers and lift Adderley Street by 10 m and more. GEDTM30 fixes downtown, but cuts up to 60 m off the edge of the cliffs. `builder/capetown.mjs` blends the two between 60 and 120 m, and `peaks: true` in `CITIES` raises the summits to their heights on the map.
  - **Show the satellite photo on the mountain and not on the streets.** One strength for both made the mountain brown or the streets blotchy. `open: 70` in the style shows all of the photo on open ground from about that height up, and `photo` sets the rest.
  - **Sentinel-2 can paint shaded cliffs pure black or white.** Its correction for steep slopes does that where the sun hardly reaches. `evenCliffs` in `builder/capetown.mjs` gives those spots the color around them, on the mountain only.
  - **A `shape` stops at 900 m,** and Table Mountain is 1,086 m. Its blocks lie along the cliffs above the city, which is the part that people see and click.
  - **Photos can match a row of houses to the map.** One house in the row had its number on the map, so counting along the street gave the colors of its neighbors. Hardly any house in Bo-Kaap has a color or number on the map, so the rest are still plain.
  - **There is no exception for 3D models of recent buildings** in the copyright law, so the stadium and Zeitz MOCAA are plain shapes. The Castle, City Hall, the Clock Tower and the Auwal Mosque are old enough for detailed ones.
  - **`site/scripts/pictures.mjs` uses a bundle made earlier.** After changing the engine or a style, run `npm run prepare-data -w site` first, or the pictures show the old look.
