// Grass, chalk lines and sports equipment only. The stands and roofs are sections.
// Run with node site/scripts/art/brisbane-southbank-pitches.mjs after brisbane-southbank-grounds.mjs.
import { put, structure } from "./brisbane-southbank-kit.mjs";
const oval = [-27.485886, 153.03814], park = [-27.464833, 153.009559];
const chalk = "neon #e6e7df", turf = ["neon #406131", "neon #4a6d36"];

// The turf follows the flat centre of each field. Only the edges rise where
// the terrain grid picks up the streets running behind the stands.
const wicket = 0.48, field = 0.43;
function patch(s, m, x0, x1, n0, n1, h) {
  s.quad(m, [x0,h,-n0], [x1,h,-n0], [x1,h,-n1], [x0,h,-n1]);
}
// Clockwise round OpenStreetMap w1057499619 inside w447974670.
const boundary = [[15.89, -68.54], [7.15, -69.9], [-1.7, -70.13], [-10.5, -69.21], [-19.1, -67.16], [-27.37, -64.02], [-35.17, -59.85], [-42.36, -54.69], [-48.83, -48.66], [-54.46, -41.83], [-59.17, -34.34], [-62.86, -26.3], [-65.5, -17.87], [-67.02, -9.15], [-67.4, -0.31], [-66.64, 8.5], [-64.75, 17.14], [-61.76, 25.47], [-57.72, 33.34], [-52.69, 40.62], [-46.78, 47.19], [-40.05, 52.94], [-32.65, 57.79], [-24.68, 61.63], [-16.29, 64.41], [-7.6, 66.08], [1.23, 66.63], [10.06, 66.02], [18.14, 64.44], [25.98, 61.89], [33.45, 58.43], [40.45, 54.1], [46.88, 48.95], [52.65, 43.07], [57.67, 36.54], [61.86, 29.44], [65.18, 21.91], [67.56, 14.02], [68.97, 5.91], [69.4, -2.32], [68.82, -10.64], [67.24, -18.85], [64.66, -26.78], [61.15, -34.35], [56.73, -41.44], [51.48, -47.93], [45.48, -53.73], [38.81, -58.78], [31.59, -62.95], [23.91, -66.22]];
function cricket(far) {
  const s = structure(), z = wicket;
  const n = far ? 18 : 26;
  const end = (i, side) => {
    const a = Math.PI * i / n;
    return [-80.6 * Math.cos(a), z, -side * 72 * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    const outer = (j, side) => {
      const a = Math.PI * j / n;
      return [-88.75 * Math.cos(a), 0.88, -side * 79.25 * Math.sin(a)];
    };
    for (const side of [-1, 1]) {
      const rim = [end(i,side), end(i+1,side), outer(i+1,side), outer(i,side)];
      s.quad("neon #3e612d", ...(side < 0 ? rim.reverse() : rim));
    }
    const a = end(i,-1), b = end(i+1,-1), c = end(i+1,1), d = end(i,1);
    if (i === 0) s.tri(turf[0], a, b, c);
    else if (i === n-1) s.tri(turf[0], a, b, d);
    else s.quad(turf[i%2], a, b, c, d);
  }
  for (let i = 0; i < boundary.length; i++) {
    const edge = (j, k) => {
      const [x,y] = boundary[j % boundary.length];
      return [x*k, z + 0.075, -y*k];
    };
    s.quad(chalk, edge(i,0.997), edge(i+1,0.997), edge(i+1,1.004), edge(i,1.004));
  }
  // The cut square and the strip being used today.
  patch(s, "neon #807547", -9.1, 9.1, -13.24, 13.24, z + 0.07);
  patch(s, "neon #a48d5c", -1.525, 1.525, -11.9, 11.9, z + 0.14);
  if (!far) {
    for (const side of [-1,1]) {
      for (const offset of [8.84,10.06]) patch(s, chalk, -1.86, 1.86, side*offset-0.062, side*offset+0.062, z+0.19);
      for (const x of [-1.32,1.32]) patch(s, chalk, x-0.055, x+0.055, 10.1*side-1.26, 10.1*side+1.26, z+0.2);
      for (const x of [-0.096,0,0.096]) s.box(chalk, x, side*10.06, 0.046, 0.046, z+0.12, z+0.87);
      s.box("paint #a58053", 0, side*10.06, 0.24, 0.042, z+0.87, z+0.91);
      for (const x of [3.05,6.1]) patch(s, "neon #8c7853", side*x-1.35, side*x+1.35,-12.1,12.1,z+0.13);
    }
  }
  return s;
}

function rugby(far) {
  const s = structure(), z = field;
  // A shallow bank beside the eastern touchline, steeper at the south.
  const sideRise = (n) => Math.max(0.47, 1.5 - 0.044 * Math.max(n, 0));
  const lift = (x, n) => Math.max(x - 23, 0) * sideRise(n) / 17
    + Math.max(0, n - 60) * 0.18 + Math.max(0, -n - 60) * 0.07;
  function strip(m, a, b, low, high, up = 0) {
    const p = (x, n) => [x, z + up + lift(x, n), -n];
    const split = (x0, x1) => s.quad(m, p(x0,low), p(x1,low), p(x1,high), p(x0,high));
    if (a < 23 && b > 23) { split(a, 23); split(23, b); }
    else split(a, b);
  }
  for (let i = 0; i < 12; i++) strip(turf[i % 2], -40, 40, -60 + i*10, -50 + i*10);
  strip(turf[0], -40, 40, -65, -60);
  strip(turf[0], -40, 40, 60, 65);
  for (let i=-5;i<=5;i++) {
    const ink = Math.abs(i) % 2 === 1 && Math.abs(i) < 5 ? "neon #d8a38c" : chalk;
    strip(ink, -34, 34, 10*i-0.16, 10*i+0.16, 0.09);
  }
  for (const side of [-1,1]) {
    for (let n = -60; n < 60; n += 10) {
      strip(chalk, side*34-0.16, side*34+0.16, Math.max(-58, n), Math.min(58, n+10), 0.14);
    }
    strip(chalk, -34, 34, side*58-0.16, side*58+0.16, 0.09);
    for (const x of [-2.75,2.75]) {
      s.bar(chalk,[x,z,50*side],[x,z+16,50*side],0.24);
      if (!far) s.box("paint #386d94",x,50*side,0.57,0.54,z,z+1.86);
    }
    s.bar(chalk,[-2.75,z+3,50*side],[2.75,z+3,50*side],0.21);
    if (!far) for (let i=-4;i<=4;i++) {
      for (const x of [14,24]) strip(chalk, side*x-0.13, side*x+0.13, 10*i-0.85, 10*i+0.85, 0.12);
    }
  }
  return s.turn(-9.6);
}
const add = (draw, data) => put("brisbane-southbank-pitches", draw, { land:true, hollow:true, open:true, terrainFit:true, ...data });
await add(cricket, { at:oval, building:"w1057499619", id:"gabba-cricket-field", name:"Gabba cricket field",
  notes:"The oval and boundary follow OpenStreetMap and the pitch follows the Laws of Cricket. The mowing patterns and position of the wicket are estimates." });
await add(rugby, { at:park, building:"w28683232", id:"lang-park-field", name:"Lang Park playing field",
  notes:"The field follows OpenStreetMap and the markings and posts follow rugby league dimensions. Mowing patterns and colors are estimates." });
