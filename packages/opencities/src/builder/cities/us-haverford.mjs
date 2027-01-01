// Haverford, Pennsylvania. The laser scan of 2015 to 2017 shows these roofs, but the map guesses their height.
// Each number is the measured height in floors of 3.43 m. Buildings newer than the scan keep the height that the map gives.
const MEASURED = {
  w27896227: 4, w762515034: 3.7, w988376608: 2.9, w427870461: 1, w672704112: 1,
};

export default {
  box: [40, -75.315, 40.018, -75.295],
  trueFloors: MEASURED, underTrees: Object.keys(MEASURED),
};
