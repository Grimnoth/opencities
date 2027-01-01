export default {
  // Westchase and Citrus Park, whose maps overlap. Their few meters of relief would count as flat, so the two would lie at different heights, and `npm run measure` needs ground heights to use the laser scan.
  box: [28.02, -82.645, 28.11, -82.53], hilly: true,
};
