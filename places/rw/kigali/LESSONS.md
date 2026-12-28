# Kigali

- **Google's satellite heights are weaker here than in Addis Ababa.** Against floors on the map, houses of one floor read 5.5 m, four floors 7.5 m, and six floors 14.5 m, so buildings of 3 to 6 floors come out low. The tallest come out high: Peace Plaza, with 15 floors, read 79 m. Floors on the map are used first, and the satellite fills in only the rest.
- **The outlines fit the satellite here.** We moved them up to 40 m each way, and they fit best within 4 m of where they are.
- **The files of UTM zone 35 cover the whole city,** although Kigali lies just inside zone 36, whose files cover only a corner. `south: true` in `builder/openbuildings.mjs` is for places south of the equator.
- **OpenStreetMap puts the name Kigali City Tower on the mall,** with the tower's 18 floors. The tower is the unnamed outline beside it, so each has a file in `buildings/`.
- **Compare floors with the satellite.** Three low buildings had 12 to 18 floors on the map since April 2026, and one house was 50 m tall. `trueFloors` corrects them.
- **BK Arena has a roof,** but tennis among its sports made it an open bowl. `roofed` fixes that.
- **Landmarks are simple shapes on purpose.** Wikimedia Commons lists no freedom of panorama for Rwanda.
