// Two kinds of shade at the Museum of Islamic Art in Doha: the curved roof over the footbridge, and the canopies over the car park.
// Their lines are from OpenStreetMap. Heights, posts and colors are estimates. The bridge's roof follows the openly licensed photos "Islamic Museum Doha - panoramio" (13) and (27), CC BY 3.0.
// People walk under both, so they are open models. Run with: node site/scripts/art/doha-canopies.mjs, after doha-bridges.mjs.
import { beside, map, sheet, spots } from "./doha-kit.mjs";

const ROOF = "#bdb8b0", STEEL = "#6d7072", CONCRETE = "#cfc6b4", CANVAS = "#e2dccd";

// ---------------------------------------------------------------- The roof over the footbridge
{
  const s = sheet(), line = [[135.4, -65.9], [110.2, -1.2]], HALF = 2.6, LOW = 3.7, RISE = 1.1, CUTS = 8;
  // The arch from one side to the other: how far from the middle, and how high.
  const arch = Array.from({ length: CUTS + 1 }, (_, i) => { const t = (i / CUTS) * 2 - 1; return [t * HALF, LOW + RISE * (1 - t * t)]; });
  for (let i = 0; i < CUTS; i++) {
    const [[a, low], [b, high]] = [arch[i], arch[i + 1]], one = beside(line, a), two = beside(line, b);
    s.tri(ROOF, [...one[0], low], [...two[0], high], [...two[1], high], true);
    s.tri(ROOF, [...one[0], low], [...two[1], high], [...one[1], low], true);
  }
  // One row of posts holds the roof, on the side away from the bay, and round piers stand under the deck.
  for (const { at, on } of spots(line, 8.6)) {
    const side = [-on[1], on[0]], foot = [at[0] + side[0] * 2.2, at[1] + side[1] * 2.2];
    s.post(foot, 0.2, STEEL, 0.6, LOW + 0.3);
    s.block([...beside([foot, [at[0] - side[0] * 2.2, at[1] - side[1] * 2.2]], 0.08), ...beside([foot, [at[0] - side[0] * 2.2, at[1] - side[1] * 2.2]], -0.08).reverse()], STEEL, LOW + 0.1, LOW + 0.25);
  }
  for (const { at } of spots(line, 17)) s.post(at, 0.9, CONCRETE, 0, 0.7);
  s.save({ id: "museum-of-islamic-art-footbridge-roof", name: "Museum of Islamic Art footbridge", way: 769768752, spot: [122.8, -33.5], open: true, used: "Line of the roof over the Museum of Islamic Art footbridge", notes: "Drawn in code by site/scripts/art/doha-canopies.mjs. The line is from OpenStreetMap. The height, the curve, the posts and the colors are estimated from openly licensed photos." });
}

// ---------------------------------------------------------------- The canopies over the car park
{
  const s = sheet(), UNDER = 2.6, TOP = 2.8;
  for (const [a, b, c, d] of Object.values(map.carports)) {
    s.block([a, b, c, d], CANVAS, UNDER, TOP);
    s.area([a, b, c, d], CANVAS, UNDER);
    // One row of posts runs along the middle of the longer way.
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], long = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(c[0] - b[0], c[1] - b[1]);
    for (const { at } of spots(long ? [mid(a, d), mid(b, c)] : [mid(a, b), mid(d, c)], 6)) s.post(at, 0.2, STEEL, 0, UNDER);
  }
  s.save({ id: "museum-of-islamic-art-parking-canopies", name: "Museum of Islamic Art Parking Lot", way: 149997794, spot: [195, -265], open: true, replaces: Object.keys(map.carports).map((id) => `w${id}`), used: "Canopies over the Museum of Islamic Art Parking Lot", notes: "Drawn in code by site/scripts/art/doha-canopies.mjs. The outlines are from OpenStreetMap. The height, the posts and the colors are estimated." });
}
