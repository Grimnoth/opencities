# Yerba Buena

To rebuild, run

    npm run new -- "Yerba Buena, Tucumán, Argentina" --at="-26.805,-65.315" --reach 7500

- **The center lies west of the town** so that the village of San Javier, on the ridge, fits in the same map.
- **The statue of the Cristo Bendicente isn't drawn, on purpose.** Its sculptor, Juan Carlos Iramain, died in 1973. Argentina protects a work for 70 years after that, and [Wikimedia Commons' summary](https://commons.wikimedia.org/wiki/Commons:Copyright_rules_by_territory/Argentina) finds no exception for sculptures in public places. So only its plain pedestal is on the map until the end of 2043. This is our careful reading, not legal advice.
- **The satellites took the statue for a house of 15 m.** `CRISTO` in `builder/cities/ar-san-miguel-de-tucuman.mjs` keeps that house away.
- **A `shape` can't be higher than 900 m above the map's zero.** The Cristo stands at 907 m, so its pedestal is a small 3D model.
- **The forest is thinner than in real life.** The slopes are dense cloud forest, but a map holds only about 60,000 trees.
- **The lake beside the Residencia Universitaria leans with the slope.** The ground there is a 30 m estimate.
- **`private` holds an entry that isn't a home.** It was a business with a person's name that looked like a joke.
- **Four huge "buildings" were citrus groves and a hockey pitch.** Satellite outlines of 5,000 to 49,000 m² stood 9 m tall on open land. Google's heights of 2023 found nothing there, so `bare` in the city's file leaves out every outline over 4,000 m² without a height. A real hall that is newer than those heights would be missing too, until someone maps it.
- **The ground has no false hills under the widest roofs.** `leveled` in the same file lays them on the slope around them.
