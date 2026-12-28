/** The four rows of palms along the way to the Museum of Islamic Art, each from its south end to its north end: OpenStreetMap ways 769723485, 769723484, 769723483 and 769723482. */
const ROWS = [[[13.2, -309.3], [15.1, -167.2]], [[18.7, -309.6], [20.7, -167.4]], [[36.3, -309.9], [38.3, -167.8]], [[41.9, -310], [43.9, -167.8]]];
/** The two rows of palms along the promenade around the bay: OpenStreetMap ways 1435199387, nearer the water, and 1435199386. */
export const PROMENADE = [
  [[178.4, -69.4], [197.0, -75.0], [215.8, -78.4], [240.2, -80.4], [270.2, -79.5], [289.5, -76.0], [309.7, -70.9], [331.0, -63.1], [351.4, -53.7], [364.3, -44.7], [381.1, -31.4], [398.6, -15.8], [413.6, 2.2], [424.5, 18.7], [435.5, 37.6], [444.4, 57.5], [450.3, 78.1], [454.1, 95.1], [455.8, 112.8], [455.8, 129.8], [455.8, 150.5], [454.8, 162.4], [451.9, 176.7], [448.5, 189.7], [445.1, 201.6], [440.6, 213.6], [434.9, 225.7], [429.4, 235.6], [422.4, 247.3], [416.2, 257.3], [407.1, 268.2], [399.3, 277.2], [391.3, 285.2], [382.1, 292.9], [373.3, 299.9], [362.4, 307.2], [350.3, 314.8], [334.0, 323.0], [323.0, 327.7], [309.7, 332.2], [292.5, 335.9], [274.5, 338.3], [256.5, 340.0], [247.8, 340.0], [234.7, 339.3], [214.1, 336.6], [191.0, 331.1], [173.0, 324.8], [164.5, 321.2], [156.5, 317.7], [147.9, 313.9], [140.8, 311.0], [133.2, 307.7], [125.9, 304.5]],
  [[123.6, 309.5], [132.7, 313.3], [140.1, 316.6], [148.0, 320.1], [158.2, 324.3], [163.9, 326.7], [170.5, 329.8], [187.6, 335.4], [199.6, 338.2], [211.6, 340.9], [233.8, 343.8], [248.5, 344.4], [256.7, 344.4], [274.7, 343.3], [293.3, 340.3], [309.8, 336.4], [324.2, 332.3], [336.1, 326.2], [352.3, 317.9], [364.8, 310.4], [376.6, 302.8], [386.0, 295.1], [395.2, 288.0], [402.9, 279.8], [409.7, 272.8], [416.7, 265.2], [421.1, 258.9], [426.6, 250.3], [433.5, 238.5], [439.2, 228.4], [445.7, 216.0], [450.0, 202.9], [453.9, 190.6], [457.1, 178.3], [459.7, 163.4], [460.5, 150.3], [461.1, 138.7], [461.2, 131.9], [461.3, 123.3], [461.0, 114.2], [460.3, 102.0], [458.9, 92.2], [457.1, 83.9], [456.5, 80.0], [455.4, 76.4], [452.7, 65.6], [448.4, 51.0], [444.8, 41.7], [440.7, 32.5], [437.8, 25.7], [422.3, 2.6], [411.7, -12.7], [403.7, -22.6], [392.9, -34.0], [385.2, -40.4], [372.7, -49.6], [358.8, -58.1], [350.6, -62.5], [342.0, -66.9], [332.9, -71.6], [321.7, -75.8], [299.2, -81.7], [275.1, -85.8], [265.1, -86.6], [256.0, -87.3], [247.0, -87.7], [235.4, -87.1], [220.8, -85.9], [203.3, -83.3], [191.3, -80.7], [178.2, -76.5]],
];
/** The map gives only the line of each row, so the space between palms and their height are estimates, in meters. */
const APART = 9, TALL = 9, PALM = 3, LAT = 25.29549, LON = 51.539029, KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);

/** Spots along a line, evenly apart, from one end to the other. */
function along(line) {
  const long = line.slice(1).map((b, i) => Math.hypot(b[0] - line[i][0], b[1] - line[i][1])), whole = long.reduce((n, l) => n + l, 0), steps = Math.round(whole / APART);
  return Array.from({ length: steps + 1 }, (_, k) => {
    let left = (whole * k) / steps, i = 0;
    while (i < long.length - 1 && left > long[i]) left -= long[i++];
    const [a, b] = [line[i], line[i + 1]], t = Math.min(1, left / long[i]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
}

const palms = () => [...ROWS, ...PROMENADE].flatMap(along).map(([x, y]) => ({ lat: LAT + y / KY, lon: LON + x / KX, tall: TALL, shape: PALM }));

// Doha's coast is low and nearly flat, much of it reclaimed from the sea. World ground heights hold part of its towers, which would leave false hills under West Bay.
export default {
  box: [25.15, 51.3, 25.5, 51.7], bare: true, flat: true,
  trees: { source: { name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/way/769723482", used: "Rows of palms at the Museum of Islamic Art and its park" }, read: async () => palms() },
};
