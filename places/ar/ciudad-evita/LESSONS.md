# Ciudad Evita

- **The map lacks most houses here,** about 200,000 inside the square. They come from Overture. The town itself is known for white houses under red tile, so `ar-ciudad-evita.mjs` marks every outline inside its border as `own`, and those keep their own shape and roof. The rest are joined into blocks.
- **The world's heights put false hills of up to 5 m on this flat plain,** under trees and wide roofs. `flatter` in the city's file takes the lower quarter of the heights around each spot and smooths it. North of 34.7° south it leaves the ground as it is, so that it meets the map of Buenos Aires.
- **Google's satellite heights** cover the town with the list `95_EPSG_32721_2023_06_30.json`, zone 21.
- **A satellite saw a house in the round pool of the temple's court,** one among parked cars and one around the old water tower. `NO_HOUSE` leaves them out.
- **The copyright law has no exception for models of recent buildings,** so the temple, enlarged in 2009 to 2012, is a simple shape, and so are its wall and pools. The old farmhouse Chacra de los Tapiales may have detail.
- **Football is a sensitive subject here.** Every ground keeps the map's own plain look, and none is on the tour.
- **Run the landmark scripts again after every build,** because `npm run new` puts the map's own trees back into the gardens.
