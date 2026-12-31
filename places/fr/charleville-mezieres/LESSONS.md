# What we learned building Charleville-Mézières

- **BD TOPO can lack roofs.** In the Ardennes the national map has heights and no roof materials or years, so the first map had 116 pitched roofs among 23,784 buildings, in a town of slate. `roofs` in `fr-charleville-mezieres.mjs` measures each roof in the laser scan with `roofParts` instead. If another French town comes out flat, count `materiaux_de_la_toiture` in its records first.
- **A pavilion isn't a house.** The pavilions of Place Ducale were split since, so a property often ends in the middle of a steep roof. `site/scripts/art/charleville-mezieres.mjs` draws each pavilion once and cuts it along the houses' limits (`only`), so every house still opens its own page.
- **A square can be on the tour.** Place Ducale isn't a building, so it has a flat `shape` over its paving, as Durbar Square has in Kathmandu.
- **The scan misses steep slate.** The spires on the corner towers of the town hall in Mézières aren't in it, and the ground shows through. Their height is estimated from a photo.
- **The town hall in Mézières stays simple.** It is from 1933, and one of its architects, Marie-Eugène Chifflot, [died in 1956](https://fr.wikipedia.org/wiki/H%C3%B4tel_de_ville_de_Charleville-M%C3%A9zi%C3%A8res).
- **After a rebuild,** run `node site/scripts/art/charleville-mezieres.mjs`.
