# Lessons from Kobe

- **The prefecture's scan is open and sharp.** `builder/hyogo.mjs` reads its 1 m heights, in 17 squares for this map, and could serve any place in Hyogo.
- **One of its files is a zip inside a zip.** The ground of square 05OF98 came out empty, and 21,680 buildings in the southwest had guessed heights until the reader opened both.
- **Whole neighborhoods were missing.** Hyogo and Nada wards had streets and trees on the map but few houses, while the opening view looked complete. Overture had about 27,600 more outlines, found by Microsoft in photos. One is drawn only where the scan has something standing.
- **Tiny shrines took the height of the trees over them,** up to 21 m on a base of 1.6 m. `grounded` in `builder/cities/jp-kobe.mjs` drops a height far beyond a small building's width.
- **The scan ended in 2018.** Newer buildings, such as GLION Arena, take their height from the map's floors, or a guess. Where the scan measured what stood there before, the tower came out far too low. Five of those, and two older ones, have their own file in `buildings/`.
- **Port Tower is a bundle of straight pipes.** 32 of them lean around the axis and make the curve. It is drawn that way, without the letters on its roof.
- **The five landmarks climb a mountain.** Nunobiki Herb Gardens stands far above the harbor, so its ground rises steeply under it. That is real.
- **After `npm run new`,** run `node site/scripts/art/kobe.mjs FOLDER`, then `npm run check`.
