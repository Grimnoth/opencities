# What Malmö taught us

- **A town inside a canal can turn green.** The canal runs all the way around the old town, so the map holds the town as an island, and the viewer paints islands in the color of parks. `site/scripts/art/malmo-ground.mjs` gives the water a real hole instead. A town with a moat may need the same.
- **Build it in this order:** `npm run new`, then `malmo-ground.mjs`, `malmo.mjs`, `malmo-boats.mjs` and `malmo-trees.mjs` in `site/scripts/art/`. The trees come last, because no tree may stand on a landmark, and only once, on the trees that the builder wrote.
- **Malmö Opera's website on OpenStreetMap is not the opera's.** On December 29, 2026 it was an address at webhook.site, a service that records its visitors. It was taken out of `facts.json` and `street.json` by hand, and a rebuild brings it back until the map is corrected. Look for `webhook` in the place's files after every rebuild.
- **A model needs something to show from far away.** The bathing piers are so thin that nothing was left of them, and `prepare.mjs` never finished with an empty shape. They have a simple plank as their light shape.
- **Typical roofs change the whole city.** Most houses have no roof on the map, so the center looked modern. `clay` in `builder/cities/se-malmo.mjs` gives ordinary houses in the old part tiles and slate. Which house has which is a guess.
- **The church's tower is 78 m on the map.** Swedish Wikipedia says 105 m, marked as lacking a source, so the drawing follows the map.
- **How much detail each landmark has** depends on when its architects died, because copyright on buildings lasts for 70 years after that:

| Landmark | Architects | So |
| --- | --- | --- |
| Turning Torso, 2005 | Santiago Calatrava, recent | Nine plain, turned blocks in one color |
| Malmö City Hall | Helgo Zettervall (front, 1860s), died [1907](https://snl.no/Helgo_Zettervall). Sture Kelfve (extension, 1959), recent | The front has detail, the wings behind are plain |
| St. Peter's Church | Medieval. Restored by Carl Georg Brunius in the 1850s and Theodor Wåhlin in 1904 to 1906, died [1948](https://digitaltmuseum.se/011034077611/wahlin-theodor-1864-1948). The designer of the spire of 1890 is unknown to us | Detail, but the top of the tower is plain |
| Malmöhus Castle | 1500s, restored by Erik Lundberg in 1928. Museum wings by Carl-Axel Stoltz, 1930s | Old parts by their historic shape, the museum wings plain without windows |
| Ribersborg Open-Air Bath | Harbor engineer Sune Engström, year of death not found. Rebuilt after storms | Plain volumes in one color |
- **People sank through the piers.** The ground there is the sea bed, about 2 m under the planks. `malmo.mjs` and `malmo-boats.mjs` write `floors` in `scene.json` for the bath, its pier, the bathing piers, the marina piers and the castle's bridge. `npm run new` leaves them out, so run both scripts again after it.
- **Walk all the way in, not only to the door.** The bath's pier stopped 3 m short of the deck, in front of a closed wall. A passage with a `gates` entry now goes through the entrance building, and the model isn't `open`, so its walls stop people. Where the real door is and how wide it is are estimates.
