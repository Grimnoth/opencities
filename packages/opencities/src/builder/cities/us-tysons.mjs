// Tysons, Virginia. The laser scan of 2022 shows these as far lower than the map's guess, mostly parking decks that were taken for ground.
// Each number is the measured height in floors of 3.43 m.
const MEASURED = {
  w776549161: 1.3, w227888633: 1.3, w171970941: 1, w227875173: 1.6, w142538024: 1, w227894331: 1, w239150111: 1.3, w294277182: 1, w645123268: 1,
  w310670491: 1, w391952753: 1, w219480322: 1, w836951101: 1, w577918824: 1.4, w295706318: 1, w1074883342: 1,
};

export default {
  box: [38.905, -77.23, 38.935, -77.19],
  trueFloors: MEASURED, underTrees: Object.keys(MEASURED),
};
