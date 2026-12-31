# What Guangzhou taught us

- **An open license isn't enough for outlines.** OpenStreetMap has about 24,000 buildings here, and much of the old town is empty. The East Asian buildings of Shi et al. (2023) would add 77,000 and are CC BY 4.0, but [the paper](https://spj.science.org/doi/pdf/10.34133/remotesensing.0138) says they were extracted from Google Earth images. We [left them out](https://github.com/william-wei-zhu/opencities/pull/1046), and the same holds for every other place. Drawing the missing houses on OpenStreetMap is the way to fill the gaps.
- **The usual world heights hold rooftops.** They put bare hills between the houses around the cathedral. `townGround` from GEDTM30 took them out and kept Yuexiu Hill.
- **Few ordinary towers have a height.** 115 buildings have a recorded one and 5,123 have floors. Most of the tallest have one, so the skyline of Zhujiang New Town looks right, while a housing estate of 30 floors may stand too low.
- **City pages disagree about the Sun Yat-sen Memorial Hall:** 48.63, 49 and 52 m. We took the most exact.
- **The Canton Tower is a plain shape on purpose.** Its designers are living, so the model has the two ovals, the straight lines and the mast, without the lattice.
- **Yuexiu Hill Stadium comes out as a ring of offices.** It would be a good next thing to draw.
- **Look at open photos before drawing, not after.** The first models came from general knowledge and were wrong in color: the cathedral is tan granite with red-brown shutters, not pale stone, and the Flower Pagoda is mostly dark red, not white. `SOURCES.md` lists the photos.
- **Open photos after dark show only the Canton Tower.** Its lights change color every night, so the model glows in one warm white. For the other five we found no photo of their lighting, so they have no floodlight.
- **For a map file of Guangdong,** OpenStreetMap France has one of 198 MB. BBBike has none for Guangzhou.
