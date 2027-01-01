// Run from the repository root. See places/fr/rouen/SOURCES.md for the survey.
// Local north follows the ridge. The origin is midway between the stair pavilions.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, sides } from "./gothic.mjs";
import { box } from "./masonry.mjs";
import { portable, times } from "./rouen.mjs";

const name = "Seine Innopolis",
  both = [-1, 1];
const brick = "brick #956856",
  trim = "brick #80513f",
  stone = "stone #e6d6b8",
  tile = "paint #aa5b42",
  clay = "paint #894633",
  zinc = "metal #818589",
  iron = "metal #302e2c",
  glass = "glass #435562",
  rust = "paint #a94938",
  cream = "concrete #e6d8c4",
  green = "paint #89905e";
const bays = (count, pitch) => times(count, (i) => (i - (count - 1) / 2) * pitch);

function draw(near) {
  const k = gothic(),
    { s } = k;
  const block = (m, x0, x1, n0, n1, low, high) => s.box(m, (x0 + x1) / 2, -(n0 + n1) / 2, x1 - x0, n1 - n0, low, high);
  function roundel(f, y, r) {
    if (near)
      k.hoop(
        stone,
        f,
        [0, y],
        [
          [r, 0],
          [r, 0.1],
          [r * 0.87, 0.14],
          [r * 0.82, 0.07],
          [0, 0.07],
        ],
        32,
      );
  }

  // Recessed windows with dark metal glazing bars. Only the ground floor is arched.
  function windowBay(f, u, low, high, width, arch, door = false) {
    const r = width / 2,
      left = u - r,
      right = u + r,
      spring = arch ? high - r : high;
    if (arch) {
      const surround = door ? stone : trim;
      k.hoop(
        surround,
        f,
        [u, spring],
        [
          [r + 0.28, 0],
          [r + 0.28, 0.09],
          [r, 0.09],
          [r, 0],
        ],
        12,
        0,
        0.5,
      );
      if (door)
        for (const e of both)
          k.block(stone, f, u + e * (r + 0.14) - 0.14, u + e * (r + 0.14) + 0.14, low, spring, 0, 0.09);
    }
    if (!door) k.block(stone, f, left - 0.07, right + 0.07, low - 0.12, low, 0, 0.13);
    return {
      u0: left,
      u1: right,
      y0: low,
      y1: high,
      arch,
      deep: 0.25,
      side: trim,
      fill(_, d) {
        const pane = door ? iron : glass;
        if (arch) {
          k.face(pane, f, k.arched(u, width, low, high, r), d);
          for (const e of both)
            s.bar(iron, f.at(u, spring, d + 0.03), f.at(u + e * r * 0.71, spring + r * 0.71, d + 0.03), 0.045);
          k.pane(iron, f, left, right, spring - 0.05, spring + 0.05, d + 0.04);
        } else k.pane(pane, f, left, right, low, high, d);
        for (const offset of bays(3, width / 4))
          k.pane(iron, f, u + offset - 0.03, u + offset + 0.03, low, spring, d + 0.025);
        for (let i = 1; i < 5; i++) {
          const y = low + ((spring - low) * i) / 5;
          k.pane(iron, f, left, right, y - 0.025, y + 0.025, d + 0.035);
        }
      },
    };
  }

  function front(f, centers, door, pavilion = false) {
    const w = f.long / 2;
    const holes = [];
    for (const u of centers) {
      const entry = door && door(u);
      if (near) {
        holes.push(windowBay(f, u, entry ? 0 : 0.86, 4.23, entry ? 1.95 : 1.55, true, entry));
        for (const [level, y] of [5.26, 9.12, 12.98].entries()) {
          holes.push(windowBay(f, u, y, y + 2.53, 1.53, false));
          // A few of the yellow roller blinds are lowered on the sunny sides.
          if (f.out[0] < 0 || f.out[1] < 0) {
            const shade = Math.abs(Math.round(u * 7 + f.mid[1] + level * 17)) % 13;
            if (shade < 3) k.pane("paint #e8b63e", f, u - 0.75, u + 0.75, y + 0.22 + shade * 0.72, y + 2.53, -0.09);
          }
        }
      } else {
        for (const y of [0.8, 5.26, 9.12, 12.98])
          k.pane(glass, f, u - 0.76, u + 0.76, y, y + (y < 1 ? 3.4 : 2.53), 0.12);
      }
    }
    k.wall(brick, f, -w, w, 0, pavilion ? 20.86 : 17.3, 0, holes);
    if (!near) return;
    k.mould(trim, f, -w, w, [
      [0, 15.92],
      [0.12, 16],
      [0.12, 16.12],
      [0, 16.18],
    ]);
    k.row(brick, f, -w, w, 0.64, 0.33, 16.16, 16.88, 0, 0.31);
    k.mould(brick, f, -w, w, [
      [0, 16.71],
      [0.38, 16.87],
      [0.38, 17.04],
      [0.46, 17.12],
      [0.46, 17.31],
      [0, 17.31],
    ]);
    for (const u of centers) if (!(door && door(u))) k.block(trim, f, u - 1.42, u + 1.42, 0, 0.55, 0, 0.04);
  }

  function pediment(f, base, peak, radius, depth) {
    const w = f.long / 2;
    s.tri(brick, f.at(-w, base), f.at(w, base), f.at(0, peak));
    s.tri(brick, f.at(w, base, -depth), f.at(-w, base, -depth), f.at(0, peak, -depth));
    for (const e of both) {
      const a = f.at(e * w, base),
        b = f.at(0, peak),
        c = f.at(0, peak, -depth),
        d = f.at(e * w, base, -depth);
      s.quad(tile, ...(e > 0 ? [a, d, c, b] : [a, b, c, d]));
      if (near) {
        s.bar(trim, a, b, 0.3);
        s.bar(stone, f.at(e * w, base + 0.14), f.at(0, peak + 0.14), 0.17);
        const count = Math.floor(w / 0.64);
        for (let i = 1; i < count; i++) {
          const u = (e * w * i) / count,
            y = peak - ((peak - base) * i) / count;
          if (y > base + 0.6) k.block(trim, f, u - 0.15, u + 0.15, y - 0.54, y - 0.12, 0, 0.16);
        }
      }
    }
    roundel(f, base + (peak - base) * 0.4, radius);
  }

  // The ten middle bays step forward under the pediments.
  const middle = box(-8.34, 8.34, -15, 15);
  for (const [i, f] of sides(middle).entries()) {
    if (i % 2) {
      front(f, bays(10, 2.9));
      pediment(f, 17.3, 21.03, 0.89, 0.87);
    } else k.pane(brick, f, -8.34, 8.34, 0, 17.3, 0);
  }
  for (const sign of both) {
    const wing = box(-8.02, 8.02, ...(sign > 0 ? [15, 57.7] : [-57.7, -15]));
    for (const i of [1, 3]) front(sides(wing)[i], bays(15, 2.84));
    const n = sign * 61.55,
      end = box(-8.42, 8.42, n - 3.85, n + 3.85);
    for (const [i, f] of sides(end).entries()) {
      const w = f.long / 2;
      if (i === (sign > 0 ? 0 : 2)) {
        k.pane(brick, f, -w, w, 0, 20.86, 0);
      } else if (i === 1) front(f, [-1.28, 1.28], (u) => u * sign > 0, true);
      else if (i === 3) front(f, [0], () => true, true);
      else {
        front(f, bays(5, 2.9), (u) => u === 0, true);
        roundel(f, 19.04, 1.12);
      }
      for (const e of both) {
        const edge = e * w;
        const a = Math.min(edge, edge - e * 1.25),
          b = a + 1.25;
        k.block(stone, f, a, b, 0, 20.92, 0, 0.19);
        if (near) {
          k.block(cream, f, a + 0.16, b - 0.16, 0.78, 15.94, 0.19, 0.23);
          k.block(stone, f, a - 0.13, b + 0.13, 16.2, 17.36, 0, 0.49);
          k.block(stone, f, a - 0.1, b + 0.1, 20.76, 21.12, 0, 0.33);
        }
      }
    }
    block(zinc, -8.46, 8.46, n - 3.88, n + 3.88, 20.86, 21);
    pitched(-6.3, 6.3, n - 3.87, n + 3.87, 21, 22.94, tile);
    block(brick, -1.4, 1.4, n + sign * 2 - 1.6, n + sign * 2 + 1.6, 22.3, sign > 0 ? 24.05 : 23.65);
    block(zinc, -1.5, 1.5, n + sign * 2 - 1.65, n + sign * 2 + 1.65, sign > 0 ? 24.05 : 23.65, sign > 0 ? 24.2 : 23.8);
  }

  function pitched(left, right, start, end, eaves, peak, m) {
    const x = (left + right) / 2;
    for (const [i, f] of sides(box(left, right, start, end)).entries()) {
      if (i % 2)
        s.quad(
          m,
          f.at(-f.long / 2, eaves),
          f.at(f.long / 2, eaves),
          [x, peak, -(i === 1 ? end : start)],
          [x, peak, -(i === 1 ? start : end)],
        );
      else s.tri(brick, f.at(-f.long / 2, eaves), f.at(f.long / 2, eaves), f.at(0, peak));
    }
  }

  // Cut the sunken light wells out of the tiled slopes. Each lies between
  // two longitudinal strips, so the floor below stays visible from above.
  for (const sign of both) {
    const f = sides(box(-8.46, 8.46, -57.7, 57.7))[sign > 0 ? 1 : 3];
    const roof = (u, d) => f.at(u, 17.3 + (d * 3.8) / 8.46, -d);
    function strip(a, b, d0, d1) {
      s.quad(tile, roof(a, d0), roof(b, d0), roof(b, d1), roof(a, d1));
    }
    s.quad(trim, roof(-57.7, 0), f.at(-57.7, 17.3, -0.5), f.at(57.7, 17.3, -0.5), roof(57.7, 0));
    strip(-57.7, 57.7, 0, 1.1);
    strip(-57.7, 57.7, 3.15, 8.46);
    let start = -57.7;
    const wells = sign > 0 ? [-51, -39, -6, 6, 39, 51] : [-45, -33, -13, 13, 33, 45];
    for (const u of wells) {
      const a = u - 2.85,
        b = u + 2.85;
      strip(start, a, 1.1, 3.15);
      const rim = [roof(a, 1.1), roof(b, 1.1), roof(b, 3.15), roof(a, 3.15)];
      const floor = rim.map(([x, , z]) => [x, 16.05, z]);
      s.quad(zinc, ...floor);
      for (const i of [0, 1, 2, 3]) {
        const j = (i + 1) % 4;
        s.quad(iron, floor[i], floor[j], rim[j], rim[i]);
        if (near) s.bar(zinc, rim[i], rim[j], 0.1);
      }
      start = b;
    }
    strip(start, 57.7, 1.1, 3.15);
    if (near) {
      s.bar(zinc, roof(-57.7, 0), roof(57.7, 0), 0.17);
      for (let d = 0.36; d < 8.46; d += 0.36)
        if (d < 1.1 || d > 3.15) s.bar(clay, roof(-57.7, d), roof(57.7, d), 0.035);
    }
    const n = sign * 21.7;
    block(trim, 3.3, 6.9, n - 1.42, n + 1.42, 17.9, 20.44);
    block(zinc, 3.2, 7, n - 1.52, n + 1.52, 20.44, 20.56);
  }
  block(clay, -0.13, 0.13, -57.7, 57.7, 21, 21.19);

  // The engine house has two quite different gables and a glazed roof.
  const engine = box(8.34, 18.55, -14.85, 14.85);
  for (const [i, f] of sides(engine).entries()) {
    const w = f.long / 2;
    if (i === 3) continue;
    if (i === 1) {
      k.pane(brick, f, -w, w, 0, 8.65, 0);
      continue;
    }
    const openings = near ? bays(5, 1.84).map((u) => windowBay(f, u, 3.48, i === 2 ? 7.46 : 5.2, 1.32, i === 2)) : [];
    k.wall(i === 0 ? rust : brick, f, -w, w, 0, 8.65, 0, openings);
    k.block(trim, f, -w, w, 8.4, 8.65, 0, 0.17);
    pediment(f, 8.65, 11.98, 0.66, 1.7);
  }
  for (const i of [1, 3]) {
    const f = sides(engine)[i];
    const point = (u, t) => f.at(u, 8.65 + t * 3.33, -t * 5.105);
    const panel = (m, a, b) => s.quad(m, point(-13.15, a), point(13.15, a), point(13.15, b), point(-13.15, b));
    panel(tile, 0, 0.38);
    panel(glass, 0.38, 1);
    if (near) for (const u of bays(27, 1)) s.bar(zinc, point(u, 0.38), point(u, 1), 0.08);
  }
  // Glazed walkways return along the mill. Leave the two narrow courts open.
  function glazed(x0, x1, n0, n1, low, high) {
    block(glass, x0, x1, n0, n1, low, high);
    block(iron, x0 - 0.05, x1 + 0.05, n0 - 0.05, n1 + 0.05, high, high + 0.2);
    if (near)
      for (const f of sides(box(x0, x1, n0, n1))) {
        const w = f.long / 2;
        k.row(iron, f, -w, w, 1.45, 0.075, low, high, 0, 0.06);
      }
  }
  for (const e of both) {
    glazed(8.02, 18.55, ...(e > 0 ? [14.85, 17.55] : [-17.55, -14.85]), 0, 3.12);
    glazed(8.02, 10.48, ...(e > 0 ? [17.55, 23.1] : [-23.1, -17.55]), 0, 3.12);
  }
  block(rust, 17.35, 18.65, -14.82, 14.82, 0, 7.72);
  glazed(18.65, 22, -4.8, 4.8, 0, 8.05);
  // A low reception wing, with the red stair projecting over the forecourt.
  glazed(22, 36.76, -19.8, 19.8, 0, 2.52);
  block(cream, 21.95, 37, -17.8, 17.8, 2.72, 8.14);
  block(green, 22.26, 36.69, -17.5, 17.5, 8.14, 8.3);
  block(rust, 35.9, 41, -3.52, 3.52, 0, 9.74);
  block(zinc, 36.22, 40.68, -3.2, 3.2, 9.74, 9.8);
  for (const f of sides(box(35.9, 41, -3.52, 3.52))) {
    k.block(rust, f, -f.long / 2, f.long / 2, 9.74, 10.64, -0.2, 0);
    k.block(zinc, f, -f.long / 2, f.long / 2, 10.64, 10.72, -0.23, 0.03);
  }
  for (const e of both) {
    const n = e * 18.78;
    block(glass, 22.28, 36.62, n - 0.93, n + 0.93, 2.73, 7.96);
    block(iron, 22.14, 36.81, n - 1, n + 1, 7.96, 8.17);
    block(cream, 36.78, 37, ...(e > 0 ? [17.8, 20.4] : [-20.4, -17.8]), 2.72, 8.14);
    block(cream, 22, 36.7, ...(e > 0 ? [19.8, 20.8] : [-20.8, -19.8]), 0, 0.55);
    block(glass, 37, 37.12, e * 6 - 0.65, e * 6 + 0.65, 3.55, 6.78);
    for (const x of [25.7, 31.6]) block(zinc, x, x + 1.3, e * 3.6 - 0.65, e * 3.6 + 0.65, 8.3, 8.75);
  }
  k.turn(-7.72);
  return portable(k.save(), name, "MNS / MNT");
}

mkdirSync(".cache", { recursive: true });
const file = ".cache/seine-innopolis.glb",
  plain = ".cache/seine-innopolis-far.glb";
writeFileSync(file, draw(true));
writeFileSync(plain, draw(false));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name,
    building: "w238996287",
    by: "omartineau",
    at: [49.428589, 1.065521],
    plain,
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    credit: "IGN, LiDAR HD",
    license: "CC-BY-4.0",
    notes:
      "Exterior by omartineau, built with site/scripts/art/seine-innopolis.mjs. The long ridge, stair pavilions, engine house and reception wing follow IGN LiDAR HD. Openings, colours and mouldings are estimated. See SOURCES.md.",
  },
  console.log,
);
