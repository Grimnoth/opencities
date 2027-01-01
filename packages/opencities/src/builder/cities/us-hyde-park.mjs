// Hyde Park, Chicago, and the South Side around it. The ground differs by only 9 m, which counts as flat, and `npm run measure` needs real ground heights.
/** The map gives a low building 33 floors, and the scan of 2017 sees about 10 m. */
const MEASURED = { w210520894: 3 };
/** Solstice on the Park was still going up when the scan was flown, so it keeps the height from its 26 floors. */
const NEWER = ["w484610698"];

export default { box: [41.743, -87.659, 41.834, -87.538], hilly: true, trueFloors: MEASURED, underTrees: NEWER };
