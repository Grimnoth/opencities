# What we learned building Vienna

- **Vienna:** the first city in Austria. What it taught us:
  - **Austria's survey office (BEV) shares a laser scan of the whole country,** at 1 m and under CC BY 4.0. `builder/austria.mjs` reads only the squares it needs from the large files. The files dated September 15, 2025 hold a flight of 2023 over Vienna, and the older ones lack the newest towers. For another place in Austria, check the date of the flight in BEV's own list first.
  - **Vienna's own building model stops near the gutter.** In a sheet in the center, the scan's roofs stood a median 5.3 m higher. The city's own surface model is from 2015 and has false spikes, so neither is used.
  - **The city's photo is a little green.** Gray roofs and paving read 7 to 9% more green than red, so most of the old town first got copper roofs. `CAST` in `builder/austria.mjs` takes that out. Compare a few streets and gray roofs with their real color before trusting roof colors from a photo.
  - **The map's antennas can be wrong.** OpenStreetMap gives DC Tower 1 an antenna tip of 82 m on top of 220 m, which drew a tower of 302 m. Look at the tallest 30 buildings after the first build.
  - **The landmarks come from `site/scripts/art/vienna.mjs`.** `npm run new` takes them off the map, so run `node site/scripts/art/vienna.mjs OUT_FOLDER --place` after it.
  - **A palace with many courts is a flat lid on the map.** The Hofburg is one outline with 25 courts, and its mapped parts covered them. Roofs taken straight from a scan look crumpled. One height per wall for the eaves, one per wing for the ridge and clean slopes between them look right. `vienna-hofburg.mjs` reads those heights, and `vienna.mjs` draws them.
  - **One model can keep several pages.** With `houses`, the Collection of Arms and Armour keeps its own page inside the Hofburg's model.
  - **The Giant Ferris Wheel isn't a building on the map.** Its old shape hung on the ticket hall below, w97979333, so the model replaces that one too.
