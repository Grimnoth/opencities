// Bristol's landmarks in simple sections, except the Suspension Bridge and Cabot Tower, which clifton-bridge.mjs and cabot-tower.mjs draw.
// Positions, widths and most heights were measured in the Environment Agency's laser scan (Open Government Licence), and colors and details come from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/bristol.mjs places/gb/bristol
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";

const [folder] = process.argv.slice(2), { PI, cos, sin, hypot } = Math, CHECKED = "2026-12-26", BY = "jasoncartwright", SURVEY = "https://environment.data.gov.uk/survey";
const commons = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_")).replaceAll("%2C", ",")}`;

/** Draws in meters along a building's own walls: x to its right and y ahead, `turn` degrees counterclockwise from east and north. */
function frame([lat, lon], turn) {
  const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), kx = METERS * cos((lat * PI) / 180), sections = [], r7 = (v) => Math.round(v * 1e7) / 1e7;
  const add = (points, base, top, more = {}) => sections.push({ outline: points.map(([x, y]) => [r7(lat + (x * s + y * c) / METERS), r7(lon + (x * c - y * s) / kx)]), ...(base ? { base: +base.toFixed(2) } : {}), top: +top.toFixed(2), windows: "none", ...more, ...(more.roofHeight ? { roofHeight: +(Math.floor(more.roofHeight * 50) / 50 - 0.02).toFixed(2) } : {}) });
  const box = (x0, x1, y0, y1, base, top, more) => add([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], base, top, more);
  const ring = (x, y, r, n = 8, from = PI / n) => Array.from({ length: n }, (_, i) => [x + r * cos(from + (i * 2 * PI) / n), y + r * sin(from + (i * 2 * PI) / n)]);
  const round = (x, y, r, base, top, more, n) => add(ring(x, y, r, n), base, top, more);
  /** A slim post with a sharp point, as on a parapet's corners. */
  const pinnacle = (x, y, r, base, top, wall) => { const mid = base + (top - base) * 0.45; box(x - r, x + r, y - r, y + r, base, mid, { wall }); add(ring(x, y, r * 1.2, 4), mid, top, { roof: "pointed", roofHeight: top - mid, wall, roofColor: wall }); };
  /** A beam or a rope's worth of wood between two spots at one height. */
  const beam = ([x0, y0], [x1, y1], wide, base, top, more) => { const l = hypot(x1 - x0, y1 - y0), a = (-(y1 - y0) / l) * (wide / 2), b = ((x1 - x0) / l) * (wide / 2); add([[x0 + a, y0 + b], [x0 - a, y0 - b], [x1 - a, y1 - b], [x1 + a, y1 + b]], base, top, more); };
  return { sections, add, box, round, pinnacle, beam };
}
/** Tall windows along a wall that faces north or south (`y`) or east or west (`x`), as thin dark panels with a pale head. */
function windows(f, axis, at, out, from, to, count, wide, base, top, pane = "#4b4f52") {
  for (let i = 0; i < count; i++) { const m = from + ((to - from) * (i + 0.5)) / count, a = Math.min(at, at + out), b = Math.max(at, at + out); axis === "y" ? f.box(m - wide / 2, m + wide / 2, a, b, base, top, { wall: pane, roofColor: pane }) : f.box(a, b, m - wide / 2, m + wide / 2, base, top, { wall: pane, roofColor: pane }); }
}

const MAKE = {
  /** Only their heights, because clifton-bridge.mjs and cabot-tower.mjs draw them. */
  w511802239: () => ({ name: "Clifton Suspension Bridge", height: 101, source: "https://en.wikipedia.org/wiki/Clifton_Suspension_Bridge", notes: "331 ft (101 m) from high water to the top of the towers, which stand 26 m above the road." }),
  w22751075: () => ({ name: "Cabot Tower", height: 32, source: "https://en.wikipedia.org/wiki/Cabot_Tower,_Bristol" }),
  /** Bristol's tallest church: a long clerestory between lower aisles, a cross-shaped middle, and a tower with a stone spire on its northwest corner. */
  w15718953() {
    const f = frame([51.44832057, -2.58953883], -9.2 + 0.47), STONE = "#c4b596", PALE = "#cfc2a5", LEAD = "#7f8583", DARK = "#4b4d4c", SPIRE = "#b9ab8d", rf = { wall: STONE, roofColor: LEAD };
    f.box(-36, 26.5, -4.6, 4.6, 0, 19.3, rf);
    f.box(-26, 26.5, -10.2, -4.6, 0, 10.6, rf); f.box(-26, 26.5, 4.6, 9.3, 0, 10.6, rf); f.box(-36, -26, -10.2, -4.6, 0, 10.6, rf);
    f.box(-4, 2.6, -19.6, 19.6, 0, 19.3, rf); f.box(-8.6, -4, -19, 18.6, 0, 10.6, rf); f.box(2.6, 7.4, -19, 18.6, 0, 10.6, rf);
    f.box(26.5, 38.5, -4, 4, 0, 12.2, rf);
    // Low gables over the roofs, then the pierced parapets with their pinnacles.
    for (const [x0, x1, y, h] of [[-36, 26.5, 4.6, 19.3], [-26, -8.6, 9.3, 10.6], [7.4, 26.5, 9.3, 10.6], [26.5, 38.5, 4, 12.2]]) for (const s of [-1, 1]) {
      const w = s < 0 && y === 9.3 ? 10.2 : y;
      f.box(x0, x1, Math.min(s * w, s * (w - 0.35)), Math.max(s * w, s * (w - 0.35)), h, h + 1, { wall: PALE, roofColor: PALE });
      const n = Math.round((x1 - x0) / 5.2);
      for (let i = 0; i <= n; i++) f.pinnacle(x0 + 0.3 + ((x1 - x0 - 0.6) * i) / n, s * (w - 0.1), 0.28, h - 0.5, h + 3, PALE);
      if (y === 9.3) for (let i = 0; i < n; i++) f.box(x0 + 0.1 + ((x1 - x0 - 0.9) * i) / n, x0 + 0.8 + ((x1 - x0 - 0.9) * i) / n, s < 0 ? -w - 1 : w, s < 0 ? -w : w + 1, 0, 8.6, { wall: STONE, roofColor: PALE });
      windows(f, "y", s * w, s * 0.12, x0 + 1, x1 - 1, n, h > 15 ? 3.1 : 2.9, h > 15 ? 12.2 : 3, h > 15 ? 18.2 : 9, DARK);
      if (h > 15) for (let i = 1; i < n; i++) { const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / n; if (x > -26 && (x < -8 || x > 7)) { f.box(x - 0.2, x + 0.2, s > 0 ? w : -w - 2.4, s > 0 ? w + 2.4 : -w, 14.2, 15, { wall: PALE, roofColor: PALE }); f.box(x - 0.2, x + 0.2, s > 0 ? w + 2.4 : -w - 5, s > 0 ? w + 4.6 : -w - 2.4, 11.6, 12.6, { wall: PALE, roofColor: PALE }); } }
    }
    for (const s of [-1, 1]) { windows(f, "y", s * 19.6, s * 0.12, -4, 2.6, 1, 4.2, 5, 16.5, DARK); for (const x of [-4, 2.6]) f.pinnacle(x, s * 19.3, 0.4, 18, 24, PALE); for (const [x, e] of [[-4, -1], [2.6, 1]]) windows(f, "x", x, e * 0.12, s > 0 ? 5 : -19, s > 0 ? 19 : -5, 3, 2.9, 12.2, 18.2, DARK); }
    windows(f, "x", -36, -0.12, -3.4, 3.4, 1, 5, 6, 16.5, DARK); windows(f, "x", 38.5, 0.12, -3.4, 3.4, 1, 4.4, 4, 10.5, DARK); windows(f, "x", 26.5, 0.12, -3.6, 3.6, 1, 4.6, 13.2, 18.4, DARK);
    // The six-sided north porch, and the south porch.
    f.box(-27.5, -20.5, 9.3, 12, 0, 10, rf); f.round(-24, 15.6, 5, 0, 14, rf, 6); for (let i = 0; i < 6; i++) f.pinnacle(-24 + 4.8 * cos(PI / 6 + (i * PI) / 3), 15.6 + 4.8 * sin(PI / 6 + (i * PI) / 3), 0.3, 13.6, 17, PALE);
    f.box(-27, -20.5, -15, -10.2, 0, 10.2, rf);
    // The tower: 34 m to its parapet, 42 m to the corner pinnacles, 80 m to the capstone and 84 m to the weathervane.
    const [x, y] = [-31.2, 7.4], T = 5.1;
    f.box(x - T, x + T, y - T, y + T, 0, 34, { wall: STONE, roofColor: LEAD });
    for (const h of [10.4, 20.4]) f.box(x - T - 0.35, x + T + 0.35, y - T - 0.35, y + T + 0.35, h, h + 0.5, { wall: PALE, roofColor: PALE });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = x + a * T, v = y + b * T; f.round(u, v, 1.35, 0, 33, { wall: PALE, roofColor: PALE }); f.round(u, v, 1.1, 33, 42, { wall: PALE, roofColor: PALE, roof: "pointed", roofHeight: 6 }); }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const axis = a ? "x" : "y", at = a ? x + a * T : y + b * T, mid = a ? y : x;
      windows(f, axis, at, (a + b) * 0.14, mid - 3.9, mid + 3.9, 3, 1.75, 22.2, 31.6, DARK); windows(f, axis, at, (a + b) * 0.14, mid - 3.9, mid + 3.9, 3, 1.3, 12.6, 18.8, "#6d675a"); windows(f, axis, at, (a + b) * 0.14, mid - 3.6, mid + 3.6, 1, 2.6, 3, 9, DARK);
      windows(f, axis, at, (a + b) * -0.35, mid - T, mid + T, 1, 2 * T, 34, 35.3, PALE);
    }
    f.round(x, y, 4.6, 34, 80, { wall: SPIRE, roofColor: SPIRE, roof: "pointed", roofHeight: 45.6 });
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, p = [x + 3.6 * cos(a), y + 3.6 * sin(a)]; f.box(p[0] - 0.7, p[0] + 0.7, p[1] - 0.7, p[1] + 0.7, 34.4, 41, { wall: PALE, roofColor: PALE, roof: "pointed", roofHeight: 2.6 }); }
    f.round(x, y, 0.16, 79, 84, { wall: "#8a7a45", roofColor: "#8a7a45" }, 4);
    f.beam([x - 0.8, y], [x + 0.8, y], 0.1, 82.9, 83.4, { wall: "#8a7a45", roofColor: "#8a7a45" });
    return { name: "St Mary Redcliffe", height: 84, source: "https://en.wikipedia.org/wiki/St_Mary_Redcliffe", sections: f.sections, shapeSources: [SURVEY, "https://en.wikipedia.org/wiki/St_Mary_Redcliffe", commons("Redcliffe Church Bristol.jpg")], notes: "84 m includes the weathervane, and the capstone is at 80 m. The 89 m that is often given counts the foundations. The heights of the tower's stages are published, and the rest is from the laser scan. Windows and pinnacles are simplified." };
  },
  /** A hall church, whose nave and aisles are equally high, with a central tower and two at the west front. */
  w48937931() {
    const f = frame([51.45165711, -2.60066913], 4.2 + 0.47), STONE = "#c9b68e", PALE = "#d3c4a1", GREY = "#b5a88c", LEAD = "#7d8482", DARK = "#4a4b49", rf = { wall: STONE, roofColor: LEAD };
    f.box(-44, 38, -12.8, 10.6, 0, 17.6, rf); f.box(-43, 38, -11.6, 9.6, 17.6, 19.4, { ...rf, roof: "gable", roofHeight: 1.6 }); f.box(38, 47.4, -6.4, 6.4, 0, 18.6, { wall: GREY, roofColor: LEAD });
    f.box(-8.4, 4, 10.6, 18, 0, 19.2, { ...rf, wall: GREY }); f.box(-8.4, 3.6, -21, -12.8, 0, 18.4, { ...rf, wall: GREY });
    f.box(4, 18, 10.6, 17, 0, 10.6, { ...rf, wall: GREY }); f.box(5, 13, -20, -12.8, 0, 16.2, { ...rf, wall: GREY }); f.box(-8.4, 13, -23, -20, 0, 8.4, { ...rf, wall: GREY }); f.box(29, 38, -23, -12.8, 0, 9.2, { ...rf, wall: GREY }); f.box(-38, -30.5, 10.6, 16.6, 0, 10, rf);
    f.box(-37, -9, -15, -12.8, 0, 9, rf);
    // Buttresses, windows and pinnacles between the bays.
    for (const [x0, x1, n] of [[-37, -9, 5], [6, 37, 5]]) for (const [y, s] of [[10.6, 1], [-12.8, -1]]) {
      windows(f, "y", y, s * 0.14, x0, x1, n, 3, 4.5, 15.6, DARK);
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; f.box(x - 0.55, x + 0.55, s > 0 ? y : y - 1.5, s > 0 ? y + 1.5 : y, 0, 14.5, { wall: PALE, roofColor: PALE }); f.pinnacle(x, y + s * 0.3, 0.4, 14.5, 22, PALE); }
      f.box(x0, x1, s > 0 ? y - 0.35 : y, s > 0 ? y : y + 0.35, 17.6, 18.8, { wall: PALE, roofColor: PALE });
    }
    windows(f, "y", 18, 0.14, -7, 3, 1, 5, 6, 16, DARK); windows(f, "x", 47.4, 0.14, -5, 5, 1, 7, 5, 16.6, DARK);
    for (const y of [-6.4, 6.4]) f.pinnacle(47, y, 0.6, 17, 25, PALE);
    /** A tower with belfry openings, a parapet and four corner pinnacles. */
    const tower = (x0, x1, y0, y1, foot, belfry, roof, tip, wall) => {
      f.box(x0, x1, y0, y1, foot, roof, { wall, roofColor: LEAD });
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, w = (x1 - x0) / 2 - 1.3, d = (y1 - y0) / 2 - 1.3;
      for (const [x, e] of [[x0, -1], [x1, 1]]) { windows(f, "x", x, e * 0.14, my - d, my + d, 2, 1.6, belfry, roof - 2.2, DARK); f.box(...(e < 0 ? [x, x + 0.35] : [x - 0.35, x]), y0, y1, roof, roof + 1.2, { wall: PALE, roofColor: PALE }); }
      for (const [y, e] of [[y0, -1], [y1, 1]]) { windows(f, "y", y, e * 0.14, mx - w, mx + w, 2, 1.6, belfry, roof - 2.2, DARK); f.box(x0, x1, ...(e < 0 ? [y, y + 0.35] : [y - 0.35, y]), roof, roof + 1.2, { wall: PALE, roofColor: PALE }); }
      f.box(x0 - 0.25, x1 + 0.25, y0 - 0.25, y1 + 0.25, belfry - 1.2, belfry - 0.7, { wall: PALE, roofColor: PALE });
      for (const x of [x0, x1]) for (const y of [y0, y1]) { f.box(x - 0.9, x + 0.9, y - 0.9, y + 0.9, foot, roof, { wall: PALE, roofColor: PALE }); f.pinnacle(x, y, 0.75, roof, tip, PALE); }
    };
    tower(-7.9, 3.7, -7.4, 3.8, 17, 24, 35, 41.3, GREY);
    tower(-46.4, -38.6, 4.2, 12.4, 0, 21.5, 32, 39.5, STONE); tower(-46.4, -38.6, -13.4, -5.4, 0, 21.5, 32, 39.5, STONE);
    // The gable between the two, with its round window over the west door.
    f.box(-46, -43, -5.4, 4.2, 0, 20.2, { wall: STONE, roofColor: LEAD }); f.box(-46, -45.4, -5.4, 4.2, 20.2, 23, { wall: PALE, roofColor: PALE });
    windows(f, "x", -46, -0.14, -3.4, 2.2, 1, 4.6, 12, 16.6, DARK); windows(f, "x", -46, -0.2, -3.4, 2.2, 1, 4, 0, 7.4, "#3a342c");
    for (const [a, b] of [[4.2, 12.4], [-13.4, -5.4]]) windows(f, "x", -46.4, -0.14, a + 1.5, b - 1.5, 1, 3.2, 4.6, 12.4, DARK);
    return { name: "Bristol Cathedral", height: 41.3, source: SURVEY, sections: f.sections, shapeSources: [SURVEY, commons("West front of Bristol Cathedral.jpg"), commons("A classic view from Cabot Tower - geograph.org.uk - 7696970.jpg")], notes: "The height is the top of the central tower's pinnacles in the laser scan. The plan and the heights of the roofs and towers are from the same scan. The west towers' pinnacles, windows and buttresses are estimated from photos." };
  },
  /** Brunel's iron ship in the dry dock where she was built, with her six masts. Her bow points northwest. The glass at her waterline is level with the quay, so only what is above it is drawn. */
  w48859354() {
    const f = frame([51.44915395, -2.60839117], -25.5 + 0.47), BLACK = "#24272b", WHITE = "#d9d5c8", DECK = "#a98f6b", CREAM = "#dccb9d", GOLD = "#c2a04e";
    const HULL = [[-47.8, 0.3], [-44.6, 3.4], [-40, 5.2], [-34.7, 6.2], [-24.8, 7], [-8, 7.3], [13, 7.3], [23.5, 7], [34.6, 6], [41.9, 4.9], [45.6, 3.4], [47, 0.4], [45.6, -2.7], [41.7, -4.4], [34.3, -5.4], [23.5, -6.4], [12, -6.7], [-8, -6.7], [-24.8, -6.4], [-34.7, -5.6], [-40, -4.6], [-44.6, -2.8]], inset = (k, dx = 0) => HULL.map(([x, y]) => [x * (1 - (1 - k) * 0.35) + dx, 0.3 + (y - 0.3) * k]);
    f.add(inset(0.82), 0, 1.4, { wall: BLACK, roofColor: BLACK }); f.add(inset(0.93), 1.4, 2.6, { wall: BLACK, roofColor: BLACK }); f.add(inset(0.985), 2.6, 3.3, { wall: BLACK, roofColor: BLACK });
    f.add(HULL, 3.3, 4.5, { wall: WHITE, roofColor: DECK });
    HULL.forEach((p, i) => {
      const q = HULL[(i + 1) % HULL.length], l = hypot(q[0] - p[0], q[1] - p[1]);
      f.beam(p, q, 0.28, 4.5, 5.7, { wall: BLACK, roofColor: WHITE });
      // Painted gunports along the white band.
      const n = l > 5 ? Math.round(l / 3.6) : 0;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, h = 0.5 / l, on = (u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; f.beam(on(t - h), on(t + h), 0.14, 3.55, 4.25, { wall: BLACK, roofColor: BLACK }); }
    });
    // Deck houses, skylights and the funnel.
    for (const [x0, x1, w, h] of [[-40, -37, 1.6, 6.4], [-28, -24, 1.8, 6.5], [-9.5, -2.5, 2, 6.7], [4, 9, 1.7, 6.4], [19, 23, 1.6, 6.4], [32, 36, 1.6, 6.4]]) f.box(x0, x1, 0.3 - w, 0.3 + w, 4.5, h, { wall: WHITE, roofColor: "#8c7555" });
    f.round(-13.2, 0.3, 1.25, 4.5, 14.8, { wall: "#2b2c2e", roofColor: "#1d1e20" }, 14);
    // Bowsprit, rising forward in steps, with gold at its root.
    for (let i = 0; i < 7; i++) f.beam([-46 - i * 1.9, 0.4 + i * 0.12], [-48 - i * 1.9, 0.52 + i * 0.12], 0.6 - i * 0.05, 5.2 + i * 0.5, 5.75 + i * 0.5, { wall: i < 6 ? CREAM : WHITE, roofColor: CREAM });
    f.beam([-48.1, 0.4], [-45.4, 2.6], 0.35, 3.4, 4.4, { wall: GOLD, roofColor: GOLD }); f.beam([-48.1, 0.3], [-45.4, -2], 0.35, 3.4, 4.4, { wall: GOLD, roofColor: GOLD });
    for (const [x, top, r] of [[-33, 37, 0.36], [-19.3, 40, 0.5], [1.5, 37, 0.36], [14, 35, 0.34], [26.5, 33, 0.32], [38.5, 30, 0.3]]) {
      const low = 4.5 + (top - 4.5) * 0.52, mid = low + (top - 4.5) * 0.12;
      f.round(x, 0.3, r, 4.5, low, { wall: CREAM, roofColor: CREAM }); f.round(x, 0.3, r * 1.15, low, mid, { wall: BLACK, roofColor: BLACK }); f.round(x, 0.3, r * 2.2, low - 0.25, low, { wall: BLACK, roofColor: BLACK }); f.round(x, 0.3, r * 0.62, mid, top, { wall: CREAM, roofColor: CREAM });
      if (x !== -19.3) f.beam([x, 0.3], [x + 8.5, 0.3], 0.28, 8, 8.3, { wall: CREAM, roofColor: CREAM });
    }
    f.beam([-19.9, -14.3], [-19.9, 14.9], 0.5, 19.8, 20.3, { wall: CREAM, roofColor: CREAM }); f.beam([-19.9, -11], [-19.9, 11.6], 0.36, 29.2, 29.6, { wall: CREAM, roofColor: CREAM });
    return { name: "SS Great Britain", sections: f.sections, shapeSources: [SURVEY, commons("Bow view of the SS Great Britain in dry dock in Bristol.jpg"), commons("All flags flying - geograph.org.uk - 2706092.jpg"), commons("A view across the River Avon towards the S.S. Great Britain from Mardyke Wharf, Bristol - geograph.org.uk - 8278680.jpg")], notes: "The hull's outline is OpenStreetMap's. The deck, the bowsprit and the main yard at 20.3 m above the quay were measured in the laser scan. The masts are too thin for it, so their heights, and the funnel's, are estimated from photos against that yard." };
  },
  /** The university's tower at the top of Park Street, with its hall and library behind it. */
  w175488942() {
    const f = frame([51.45635456, -2.60405798], -19 + 0.47), STONE = "#c2ab82", PALE = "#cdb98f", LEAD = "#7f8482", SLATE = "#6b6f71", DARK = "#4a4b49", low = { wall: STONE, roofColor: LEAD, windows: "separate" };
    f.box(-37, -21, -30, -11.5, 0, 33, { wall: STONE, roofColor: SLATE, roof: "gable", ridge: "long", roofHeight: 4 }); f.box(-38, -20.5, -11.5, 27.5, 0, 28, { wall: STONE, roofColor: SLATE, roof: "gable", ridge: "long", roofHeight: 7, windows: "separate" });
    f.box(-21, 11, -26.5, -8, 0, 21.5, low); f.box(11, 23, -47.5, -6, 0, 20.4, low); f.box(8.5, 23, -6, 6, 0, 22, low); f.box(23, 60, -4.5, 6, 0, 25, { ...low, roofColor: SLATE, roof: "gable", ridge: "long", roofHeight: 4 });
    f.box(-51, -37, -42, -14, 0, 22.5, low); f.box(-51, -38, -14, -3, 0, 11.5, low); f.box(-51, -16, 27.5, 38, 0, 19.8, low);
    windows(f, "x", -37, -0.14, -29, -12.5, 4, 2.6, 10, 25, DARK); windows(f, "x", -21, 0.14, -29, -26.7, 1, 1.6, 10, 25, DARK);
    const [x, y] = [-28.6, -38.8], T = 6.6;
    f.box(x - T, x + T, y - T, y + T, 0, 46, { wall: PALE, roofColor: LEAD });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { f.round(x + a * T, y + b * T, 1.9, 0, 48.5, { wall: PALE, roofColor: LEAD }); f.pinnacle(x + a * T, y + b * T, 0.8, 48.5, 54.5, PALE); }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const axis = a ? "x" : "y", at = a ? x + a * T : y + b * T, mid = a ? y : x;
      windows(f, axis, at, (a + b) * 0.16, mid - 4.4, mid + 4.4, 2, 2.4, 27, 42.5, DARK); windows(f, axis, at, (a + b) * 0.16, mid - 4, mid + 4, 1, 5, 11, 22, DARK); windows(f, axis, at, (a + b) * -0.4, mid - T, mid + T, 1, 2 * T, 46, 47.6, PALE);
    }
    windows(f, "y", y - T, -0.2, x - 3, x + 3, 1, 4.4, 0, 7.5, "#33302b");
    f.round(x, y, 6.6, 46, 61, { wall: PALE, roofColor: LEAD });
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, c = cos(a), s = sin(a), d = 6.6 * cos(PI / 8) + 0.1, u = [x + c * d, y + s * d]; f.beam([u[0] + s * 1.3, u[1] - c * 1.3], [u[0] - s * 1.3, u[1] + c * 1.3], 0.2, 49, 58.2, { wall: DARK, roofColor: DARK }); f.beam([u[0] + s * 2.6, u[1] - c * 2.6], [u[0] - s * 2.6, u[1] + c * 2.6], 0.4, 61, 62.6, { wall: PALE, roofColor: PALE }); f.pinnacle(x + 6.6 * cos(a + PI / 8), y + 6.6 * sin(a + PI / 8), 0.55, 58, 65.5, PALE); }
    return { name: "Wills Memorial Building", height: 65.5, source: SURVEY, sections: f.sections, shapeSources: [SURVEY], notes: "The plan, the roofs and the tower's height are from the laser scan, which agrees with the 215 ft (65.5 m) usually given. Windows and pinnacles are estimated." };
  },
};

mkdirSync(join(folder, "buildings"), { recursive: true });
for (const [id, make] of Object.entries(MAKE)) {
  const { name, height, source, sections, shapeSources, notes } = make();
  writeFileSync(join(folder, "buildings", `${id}.json`), JSON.stringify({ id, name, by: BY, ...(height ? { facts: { height: { value: height, source, checked: CHECKED } } } : {}), shapeSources, notes, sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]") + "\n");
  console.log(sections ? `${name}: ${sections.length} sections, ${Math.max(...sections.map((s) => s.top))} m` : `${name}: ${height} m, drawn by its own script`);
}
