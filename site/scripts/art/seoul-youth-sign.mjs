// The sign over the Jongno end of the Avenue of Youth (젊음의 거리) in Seoul: a square steel pole with five round street lamps and the street's name in Korean, English, Chinese and Japanese.
//   BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-youth-sign.mjs
// Drawn by eye from a photo that andyszy took from Jongno on 2026-12-30. Sizes are worked out from that photo, except that the board's lower edge is 7 feet (2.13 m) up, as andyszy says from the spot. The letters are open fonts, not the sign's own.
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, round, shape } from "./tools.mjs";

const by = process.env.BY, { PI, sin, cos } = Math;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node --experimental-strip-types site/scripts/art/seoul-youth-sign.mjs");
const FONTS = JSON.parse(readFileSync(new URL("seoul-youth-sign.json", import.meta.url), "utf8"));
const STEEL = "metal #8d908e", DARK = "metal #3f4345", HEAD = "metal #4c5053";
// The colors by day. All letters glow a little after dark, because andyszy says that the sign lights up at night. The photo is from the daytime, so how bright and in which color is a guess.
// The gold is redder than on the sign, because blue skylight on this shaded side turns it green.
const GOLD = "neon #e98c4a", CREAM = "neon #e6d6b4", WHITE = "neon #e6e0d2", SIDE = "paint #4a4637", EDGE = "paint #5b5a50";

const s = shape(), far = shape();
const ringsOf = ([, rings]) => rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => new Vector2(r[i * 2] / 1000, r[i * 2 + 1] / 1000)));
const within = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i].y > p.y !== r[j].y > p.y && p.x < ((r[j].x - r[i].x) * (p.y - r[i].y)) / (r[j].y - r[i].y) + r[i].x) c = !c; return c; };

/** One line of raised letters that faces north, so it reads from east to west. `parts` are [font, text, size of an em, how far up]. `wide` is how long the whole line is. */
function line(parts, { wide, foot, back, deep, face, side }) {
  const list = parts.flatMap(([font, text, em, up = 0]) => [...text].map((c) => ({ glyph: FONTS[font][c], step: (c === " " ? 0.26 : FONTS[font][c][0] / 1000) * em, em, up })));
  const own = list.reduce((t, l) => t + l.step, 0), squeeze = wide / own;
  if (squeeze < 0.85 || squeeze > 1.15) throw new Error(`A line of the sign would be stretched by ${squeeze.toFixed(2)}`);
  let u = -wide / 2;
  for (const { glyph, step, em, up } of list) {
    if (glyph) {
      const start = u, put = (p, out) => [-(start + p.x * em * squeeze), foot + up + p.y * em, -(back + out)];
      const rings = ringsOf(glyph), depth = rings.map((r) => rings.filter((o) => o !== r && within(r[0], o)).length);
      rings.forEach((r, i) => {
        // Outer rings run counterclockwise and holes clockwise, so every side faces out.
        const hole = depth[i] % 2 === 1; if (ShapeUtils.area(r) > 0 === hole) r.reverse();
        r.forEach((p, k) => { const q = r[(k + 1) % r.length]; s.quad(side, put(p, 0), put(q, 0), put(q, deep), put(p, deep)); });
      });
      rings.forEach((r, i) => {
        if (depth[i] % 2) return;
        const holes = rings.filter((h, j) => depth[j] === depth[i] + 1 && within(h[0], r)), all = [r, ...holes].flat();
        for (const t of ShapeUtils.triangulateShape(r, holes)) s.tri(face, ...t.map((k) => put(all[k], deep)));
      });
    }
    u += step * squeeze;
  }
}

/** The pole with its lamps and the two boards, without the letters. `sides` is how round a lamp is. */
function frame(s, sides) {
  // The pole is thicker below the name, and its cap is lit.
  s.box(STEEL, 0, 0, 0.3, 0.3, -0.3, 3.53);
  s.box(STEEL, 0, 0, 0.23, 0.23, 3.53, 6.48);
  s.box("lamp #d8c68a", 0, 0, 0.23, 0.23, 6.48, 6.83);
  // Five arms with round lamps, a fifth of a circle apart. The photo shows one of them 22 degrees east of the camera.
  for (let i = 0; i < 5; i++) {
    const a = ((47 + i * 72) * PI) / 180, out = (r, y) => [sin(a) * r, y, -cos(a) * r], [x, , z] = out(1.12, 0);
    s.bar(DARK, out(0.1, 5.15), out(0.92, 5.33), 0.09, 0.15);
    s.skin(HEAD, [[0.24, 5.23], [0.25, 5.25], [0.25, 5.43], [0.2, 5.46]].map(([r, y]) => round(r, y, sides, x, z)));
    const ring = round(0.21, 5.24, sides, x, z); ring.forEach((p, k) => s.tri("lamp #b9b2a4", [x, 5.24, z], ring[(k + 1) % sides], p));
    s.skin(HEAD, [round(0.24, 5.23, sides, x, z), round(0.21, 5.24, sides, x, z)], { cap: false });
  }
  // A bar for the Korean name, and a board for the other three.
  s.box(DARK, 0, -0.2, 2.25, 0.1, 3.08, 3.25);
  s.box(DARK, 0, -0.24, 3.1, 0.18, 2.13, 2.75);
}
frame(s, 16);
// The Korean name has a smaller 의. The English letters rise over the edge of their board.
line([["korean", "젊음", 0.5], ["korean", "의", 0.4, 0.02], ["korean", " 거리", 0.5]], { wide: 2.25, foot: 3.02, back: 0.25, deep: 0.13, face: GOLD, side: SIDE });
line([["latin", "Avenue of Youth", 0.42]], { wide: 2.85, foot: 2.49, back: 0.33, deep: 0.11, face: CREAM, side: EDGE });
line([["chinese", "青春街(路摊街)/", 0.205], ["japanese", "青春の通り(屋台)", 0.205]], { wide: 2.8, foot: 2.22, back: 0.33, deep: 0.025, face: WHITE, side: EDGE });
// From far away the letters are three plain strips, because simplified letters turn into splinters.
frame(far, 8);
for (const [m, wide, z, low, high] of [[GOLD, 2.25, -0.32, 3.05, 3.39], [CREAM, 2.85, -0.38, 2.53, 2.75], [WHITE, 2.8, -0.35, 2.25, 2.37]]) far.box(m, 0, z, wide, 0.1, low, high);

const file = ".cache/seoul-youth-sign.glb", plain = ".cache/seoul-youth-sign-far.glb";
mkdirSync(".cache", { recursive: true });
writeFileSync(file, glb(s)); writeFileSync(plain, glb(far));
try {
  await addLandmark("places/kr/seoul", file, {
    plain, building: "r8063761", id: "avenue-of-youth-sign", name: "Avenue of Youth", at: [37.569964, 126.985753], by,
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/seoul-youth-sign.mjs", credit: "andyszy", license: "MIT",
    notes: "The street's name sign at its Jongno end, facing Jongno. Shape, wording and colors are from the author's own photo, taken there on 2026-12-30. The board's lower edge is 7 feet up, as the author says. All other sizes, about 6.8 m to the top, are estimated, and so is the spot. The letters are open fonts close to the real ones. It lights up at night, as the author says, in colors that are a guess. OpenStreetMap has no object for the sign, so it uses the id of its neighborhood, Gwancheol-dong. The roof and stalls behind it are left out.",
  }, console.log);
} finally { for (const f of [file, plain]) unlinkSync(f); }
