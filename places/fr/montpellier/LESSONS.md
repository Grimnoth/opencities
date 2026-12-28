# What we learned building Montpellier

- **The city shares every building as a 3D model.** [Bâtiments 3D](https://data.montpellier3m.fr/dataset/batiments-3d-de-la-ville-et-metropole-de-montpellier) has the roof planes, dormers and arches of about 161,000 buildings in all 31 towns, under the ODbL. It is 6 GB of text once unpacked. `site/scripts/art/montpellier-read.mjs` streams the batches four at a time in about 25 seconds and keeps only the buildings named in `montpellier-list.mjs`. Some batches end each building with `</core:cityObjectMember>` and others with `</cityObjectMember>`, so match both.
- **A list of trees without heights can borrow them.** IGN's height above the ground (LiDAR HD, MNH) gave one to 90% of the city's 60,000 listed trees.
- **Follow the real line before you say that a scan is missing something.** The aqueduct bends by about 100 m, and a straight line between its ends only met houses. Along its own line the scan has its level top to within 20 cm.
- **One map can't hold the whole urban area.** A square 10 km across already has 78,144 mapped buildings, and 44,200 are drawn. The other towns need maps of their own.
- **Four scripts make the monuments.** After `npm run new`, run `montpellier-read.mjs`, `montpellier-recent.mjs`, `montpellier.mjs`, `montpellier.mjs list` and `montpellier-statues.mjs`, one after another, because all but the first two write `scene.json`.
- **Recent landmarks stay simple.** The designers of L'Arbre Blanc, Le Corum, Antigone, the city hall and many others are living or died less than 70 years ago, so `montpellier-recent.mjs` gives them only the main roofs of the city's model, one color and one kind of window. Newer artworks, such as Alain Jacquet's "Hommage à Confucius", which people call the sausage and the donut, are left out.
- **The land registry finds the Haussmann-era houses.** IGN's BD TOPO has building dates for two thirds of the center. Those from 1850 to 1914 along rue Foch, rue de la Loge, rue de Maguelone and the other new streets of that time got tall windows, iron balconies and cornices. The fronts follow the usual pattern of the time and aren't surveys.
- **A map height can be wrong by half.** The Olympic pool is 23.6 m tall on the map. The city's model and the laser scan both say about 12 m.

## The ground

The city has 87 m of relief, so the engine paints streets, parks and squares into one picture of about 2.5 m a pixel, and it looks blurred up close. Two settings help without touching other cities. `closerPhoto` in `builder/cities/fr-montpellier.mjs` asks for a sharper photo of the middle, 0.65 m a pixel instead of 1. The `montpellier` style shows 75% of the photo where `bordeaux` shows 40%, so the gravel of the Peyrou no longer looks like a lawn. A photo of 3,584 pixels in the middle went over the 10 MB limit.
- **Sidewalks in the view from above.** `close: 1000` in the `montpellier` style paints the middle 2 km a second time at 1 m a pixel, with sidewalks as wide as those seen on foot. A sharper picture alone changed nothing, because the photo's shade hid where the asphalt ends.

## Real photos

- **Roofs:** `montpellier-roofs.mjs` gives each of 15,435 tiled roofs its own color from the aerial photo. Putting the photo itself on the roofs left yellow rims and stains of shade.
- **House fronts:** the city's own 360° street photos of 2021 are on Panoramax under the Licence Ouverte. The camera's direction is up to 35° wrong, but `montpellier-fronts.mjs` finds it by itself, because cornices and windows line up in rows and columns only when it is right. Of 118 walls, 25 gave a clean picture. Leave out a front with a mansard in the photo, or its slate shows twice. The others have palms, trams or glare, so look at each one before using it. The camera's height is off by up to 20%, so sky can show over the cornice. The script starts the picture below it.
