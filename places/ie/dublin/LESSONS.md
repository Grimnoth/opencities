# What we learned building Dublin

## Heights

- **Dublin was scanned by a university.** New York University shares its survey of March 2015 under CC BY 4.0, with over 300 points per square meter for the center. `builder/dublin.mjs` reads it.
  - **Labels can be wrong.** This scan calls roofs, trees and cars ground too. `unsorted` ignores the labels, and `sort` keeps as ground only what isn't far above the lowest land around it.
  - **Read one file out of a huge archive.** Each piece is a zip of up to 12 GB, with the points in one small part. The list at the end of a zip says where, so only that part is downloaded.
  - **An old scan sees building sites.** Hotels finished after 2015 came out 3 m tall, the height of the fence around the site. For Dublin's scan, `measure` keeps the map's height when the scan found almost nothing, or less than half of a recorded height, and names those buildings. A newer building whose height was only a guess, on a site where something stood in 2015, still gets the old one's height.
  - **A checksum can pass on a broken file.** One of the photos breaks off after a tenth of it in the archive's own copy, so look at every piece.
  - **Turn a model by its outline, not by the scan's grid.** The Irish Grid's north is 1.4° away from true north in Dublin.

## Ground, photos and trees

- **A small sharp photo can sit inside a satellite's.** Dublin's covers only 1.5 km of the center. `dublinPhoto` lays it over a Sentinel-2 picture, matches the colors where both cover the same ground, and lets them melt together over 60 m. Ask the satellite service for its own 10 m a pixel and enlarge it yourself, or it comes back as hard squares. `--near` puts the sharpest photo where the good one is.
