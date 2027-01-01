# What Kahala taught us

- **Trees from a laser scan without tree labels.** The 2020 scan of Oahu marks only ground, water and "everything else", so houses and trees look the same. A beam that hits a tree comes back several times, and one that hits a roof comes back once. `treetops.mjs` turns that into the picture of treetops that the builder usually makes from an aerial photo. It needs no photo.
- **OpenStreetMap lies about 2.5 m west of the scan here.** The hotel is measured in the scan and then moved by that much, so it fits the map's lagoon and paths.
- **One outline, five buildings.** OpenStreetMap has the tower, the lobby, the restaurant and the beach wing as one shape. The scan shows their roofs apart.
- **Water under a building.** The lagoon runs under the tower's east half, which stands on columns. The model has `gates` there, so people can walk through.
- **Left out:** the white wedding gazebo on older photos isn't in the scan.
- **A building that the map lacks.** The parking deck beside the drive isn't on OpenStreetMap. The scan shows two levels under a trellis of thin beams, which first looked like rows of parked cars. Look at the heights before you name a thing.
