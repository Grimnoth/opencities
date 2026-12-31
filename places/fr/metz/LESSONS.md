# What we learned building Metz

- **BD TOPO knows the roof material of a third of the houses here.** With its records alone, the old town got one typical lid on every house. `roofs` in `fr-metz.mjs` measures each roof in the laser scan, as in Charleville-Mézières, and keeps the color of a known material. It also took the estimated heights from 2,359 to 819.
- **A house that fits no simple roof isn't flat.** L-shaped houses and those around a yard came out as gray lids between red ones. If the scan still sees more than 1.2 m of rise and fall, the house keeps its typical pitched roof.
- **The scan sees only half of the cathedral's flying buttresses.** It has the thick ones beside the towers and loses the thin ones, where it reads about 24 m. The photos show one at every bay, so all follow the measured ones.
- **The spire of La Mutte is in the scan, up to 86.8 m** above the square. The map says 87 m.
- **The two front towers of the Temple Neuf have Rhenish helms.** A roof of four rhombs is four `slope` sections on the quarters of the tower, each facing a corner. The gables then come out by themselves.
- **The scan has gaps over the station's southern wings,** and fills them with false slopes. Their edges follow the map and the photos.
- **The Centre Pompidou-Metz stays a plain block.** It is from 2010, and France's exception for buildings in public places leaves out commercial use. See "A building can be protected by its architect's copyright" in `BUILDING.md`.
- **After a rebuild,** run `node site/scripts/art/metz.mjs`.
