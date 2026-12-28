// The Chaussée du Bazacle, the weir across the Garonne in Toulouse. garonne.mjs cuts its step into the ground, and toulouse-monuments.mjs draws it.
// The lines are read off IGN's aerial photo (BD ORTHO, Licence Ouverte 2.0), in pixels, 6 to a meter. Each one gives an x for every y, from the right bank down to the left bank.
// Levels are from IGN's laser scan: the river above, the basin halfway, and the river below.
export const UP = 132.4, BASIN = 131, DOWN = 127.5, NORTH = -39, SOUTH = 1478;
export const CREST = [[242, -39], [189.6, 2], [99.6, 60], [189.6, 105], [165, 300], [150, 520], [133, 700], [120, 870], [100, 1080], [85, 1230], [65, 1440], [61, 1478]];
export const FOOT = [[243, -39], [190.6, 2], [238, 66], [272, 74], [280, 180], [310, 250], [325, 300], [342, 380], [325, 424], [250, 427], [240, 520], [228, 676], [185, 679], [186, 729], [221, 732], [207, 850], [192, 980], [172, 1150], [152, 1300], [135, 1440], [131, 1478]];
export const EDGE = [[250, -39], [302, -1.5], [332, 62], [377, 133], [418, 260], [443, 420], [400, 485], [330, 570], [278, 650], [262, 780], [240, 1000], [225, 1130], [212, 1290], [203, 1440], [200, 1478]];
export const across = (line, y) => { for (let i = 1; i < line.length; i++) if (y <= line[i][1]) { const [a, b] = [line[i - 1], line[i]]; return a[0] + ((b[0] - a[0]) * Math.max(0, y - a[1])) / (b[1] - a[1]); } return line.at(-1)[0]; };
const O = [43.6028, 1.4326], C = [270, 720], PER = 6;
export const fromPixel = (scan, [x, y]) => { const o = scan.local(...O); return scan.earth([o[0] + (x - C[0]) / PER, o[1] + (C[1] - y) / PER]); };
export const toPixel = (scan, spot) => { const o = scan.local(...O), q = scan.local(...spot); return [C[0] + (q[0] - o[0]) * PER, C[1] - (q[1] - o[1]) * PER]; };
/** How high the ground lies by the weir: low as far as the upper edge, where the slab hides the step. Null means it stays as it is. */
export const bed = (scan, spot, v) => { const [x, y] = toPixel(scan, spot); if (y < NORTH || y > SOUTH + 6 || v > UP + 0.7) return null; const e = across(EDGE, y); return x < across(CREST, y) - 200 || x > e + 150 ? null : x < e ? DOWN : UP; };
