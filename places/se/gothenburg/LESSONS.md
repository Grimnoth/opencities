# What Gothenburg taught us

- **The city has no border on OpenStreetMap.** The builder uses the point in the middle and the population written there.
- **Most of the city is green, but little of it is mapped as woods.** Bare rock hills, gardens and streets stood empty, so `site/scripts/art/gothenburg-trees.mjs` plants a tree for each treetop in an open map of tree heights. After a rebuild, run the landmark scripts first and the trees last.
- **An amusement park on a hill needs its tracks counted from the ground.** `path` in `site/scripts/art/rides.mjs` has `ground` for that, and `peaks` for a lift hill, because OpenStreetMap only says which part passes over which.
- **A coaster can be on the map twice.** Balder's track is one closed loop of five ways. Two more ways repeat a part of it, so they are left out.
- **Recent landmarks stay plain here.** Sweden's law lets people depict buildings, but it is unclear whether that covers 3D models. Karlatornet, Lilla Bommen, the opera and Universeum keep the map's simple shapes, and Liseberg's rides are drawn simply.
- **Masthugg Church and the Museum of Art are plain volumes on purpose.** Their architect Sigfrid Ericson died in 1958, so they may be protected by copyright until the end of 2028. Don't add details from their fronts before 2029. Poseidon has his detail, because Carl Milles died in 1955.
