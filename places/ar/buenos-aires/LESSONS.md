# Lessons from Buenos Aires

- **The city's heights are mostly a count of floors.** In Tejido Urbano, 89% of the heights are a multiple of 2.8 m. Compared with 783 buildings that also have a height on OpenStreetMap, 3.05 m a floor fits better, so `buenos-aires.mjs` counts them that way and marks them as typical.
- **It has typing mistakes.** One home in Barracas is 830 m tall and another is 280 m. Anything above 240 m is left out.
- **Football is a sensitive subject here, so every ground gets the same.** A map with one club's stadium favors that club. `site/scripts/art/buenos-aires-grounds.mjs` draws all 29 grounds on the map in one plain gray way, without club colors or badges, and none is on the tour. Please keep it so: to add detail to one, add it to all, and if the map grows, add the grounds that come into view. A test checks this.
- **Check names from the map.** On December 28, 2026, OpenStreetMap had a joke as the name of Boca's stadium. The grounds carry their official names.
- **Fewer buildings of their own, not fewer houses.** The whole city took 273 MB of shapes, over the limit of 250. Leaving out houses under 45 m² made it 282 MB, because the rest joined into more blocks and left room for more trees. `--most 34000` made it 246 MB.
- **Puente de la Mujer opened in 2001,** and its designer's rights last. It stays a plain deck and one straight mast, without cables. Please don't add its detail back.
- **Draw the landmarks and the grounds after every build,** because `npm run new` writes over them: `node --max-old-space-size=4096 site/scripts/art/buenos-aires.mjs places/ar/buenos-aires`. Running it again on a finished map changes nothing.
