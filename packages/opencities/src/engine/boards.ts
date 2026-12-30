import * as THREE from "three";
import type { Lights } from "./neon.ts";

/** What a board without a name shows. None of them may ever look like writing or like a logo: `soft` is a fade, blurred squares or a stripe, and never a disc, because a red disc on white is a flag. */
export const LOOKS = ["plain", "halves", "edge", "bulbs", "rows", "screen", "soft"] as const;
export type Look = (typeof LOOKS)[number];
/** A lit sign on a wall. One with a `name` shows the name of a business that OpenStreetMap maps on that floor, `id` is its spot there, and `floor` has the tags that say so. One without a name is only light and color. */
export type Board = {
  /** The spot on the wall, the compass direction the wall faces, and how high the board's bottom hangs above the ground. */
  at: [lat: number, lon: number]; out: number; up: number;
  /** Width and height in meters. A `blade` sticks out from the wall and is seen from both ways along the street. A `wall` board lies flat on it. */
  size: [wide: number, tall: number]; hang: "blade" | "wall"; round?: boolean;
  look: Look; /** The board, and what is drawn on it. */ colors: [ground: string, second: string];
  /** How brightly it shines, 1 for most. */ glow?: number;
  name?: string; id?: string; floor?: Record<string, string>;
};
/** A shop window that glows after dark, on a wall that runs from one spot to another. */
export type Front = { from: [lat: number, lon: number]; to: [lat: number, lon: number]; high: number; color: string; glow?: number };

type List = Record<string, [number[], number]>;
type Tools = {
  to: (p: [number, number]) => THREE.Vector2; ground: (x: number, z: number) => number; rgb: (c: string) => [number, number, number];
  head: string; place: string; daylight: Record<string, THREE.IUniform>; own: { dispose(): void }[]; small: boolean; storm: THREE.IUniform<number>;
  layer: (vertex: string, fragment: string, lists: List, more?: THREE.ShaderMaterialParameters) => THREE.Mesh | THREE.Points;
};

const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/, UPRIGHT = /[\u1100-\u11ff\u3000-\u30fb\u30fd-\u318f\u3400-\u9fff\uac00-\ud7af\uff01-\uffef]/;
/** The visitor's own fonts, with the right shapes for each script. */
const fontOf = (text: string) => HANGUL.test(text) ? '"Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", system-ui, sans-serif' : '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", Meiryo, "Noto Sans CJK JP", system-ui, sans-serif';

/** The parts of a name that stand under each other on an upright board: one letter each in Hangul, kana and kanji, and whole words in Latin, which lie on their side. */
export function stacked(name: string): { text: string; turned: boolean }[] {
  const parts: { text: string; turned: boolean }[] = [];
  let run = "";
  const flush = () => { if (run.trim()) parts.push({ text: run.trim(), turned: true }); run = ""; };
  for (const c of name) if (UPRIGHT.test(c) && c !== "\u3000") { flush(); parts.push({ text: c, turned: false }); } else if (c === "ー") { flush(); parts.push({ text: c, turned: true }); } else run += c;
  flush();
  return parts;
}

/** The sides of a board, beside the numbers of LOOKS. */
const SIDE = 9;
const PEN = 72;
const ACROSS = 1024;
/** Clear pixels around each name, so a small copy of the picture doesn't mix it with the next. */
const GAP = 8;
/** Where each name goes on one shared picture: rows of cells, the tallest first. Sizes are in pixels. */
export function cellsOf(sizes: [wide: number, tall: number][], across = ACROSS) {
  const order = sizes.map((s, i) => [i, ...s]).sort((a, b) => b[2] - a[2]), cells: [x: number, y: number, w: number, h: number][] = [];
  let x = 0, y = 0, row = 0;
  for (const [i, w, h] of order) {
    if (x + w + GAP > across && x) { x = 0; y += row; row = 0; }
    cells[i] = [x + GAP / 2, y + GAP / 2, Math.min(w, across - GAP), h]; x += w + GAP; row = Math.max(row, h + GAP);
  }
  return { cells, across, down: 2 ** Math.ceil(Math.log2(Math.max(1, y + row))) };
}

/** Cells for boards of these sizes in meters, with a smaller hand when there are too many for one picture. */
export function sheetOf(sizes: [wide: number, tall: number][], small: boolean) {
  for (let pen = small ? PEN / 2 : PEN; ; pen *= 0.75) {
    const sheet = cellsOf(sizes.map(([w, h]) => { const k = Math.min(pen / Math.min(w, h), (ACROSS - GAP) / Math.max(w, h)); return [Math.ceil(w * k), Math.ceil(h * k)]; }));
    if (sheet.down <= (small ? 1024 : 4096)) return sheet;
  }
}

/** Writes every name once, white on clear, so each board can give it its own color. */
function written(named: Board[], small: boolean) {
  const { cells, across, down } = sheetOf(named.map((b) => b.size), small);
  if (typeof document === "undefined") return { cells, across, down, picture: new THREE.Texture() };
  const canvas = document.createElement("canvas"), p = canvas.getContext("2d")!;
  canvas.width = across; canvas.height = down; p.fillStyle = "#fff"; p.textAlign = "center"; p.textBaseline = "middle";
  named.forEach((b, i) => {
    const [x, y, w, h] = cells[i], name = b.name!, upright = h > w * 1.4, font = (n: number) => { p.font = `700 ${n}px ${fontOf(name)}`; };
    p.save(); p.beginPath(); p.rect(x, y, w, h); p.clip();
    if (upright) {
      const parts = stacked(name), step = (n: number) => parts.map(({ text, turned }) => turned ? p.measureText(text).width + n * 0.2 : n * 1.06);
      let n = w * 0.74; font(n);
      while (n > 8 && step(n).reduce((a, b) => a + b, 0) > h * 0.92) font(n -= 1);
      const steps = step(n);
      let top = y + (h - steps.reduce((a, b) => a + b, 0)) / 2;
      parts.forEach(({ text, turned }, k) => { p.save(); p.translate(x + w / 2, top + steps[k] / 2); if (turned) p.rotate(Math.PI / 2); p.fillText(text, 0, n * 0.04); p.restore(); top += steps[k]; });
    } else {
      let n = h * 0.66; font(n);
      while (n > 8 && p.measureText(name).width > w * 0.9) font(n -= 1);
      p.fillText(name, x + w / 2, y + h / 2 + n * 0.04, w * 0.94);
    }
    p.restore();
  });
  const picture = new THREE.CanvasTexture(canvas); picture.anisotropy = 4;
  return { cells, across, down, picture };
}

const vertex = (place: string) => /* glsl */ `
  attribute vec4 aAt; attribute vec3 aLook; attribute vec3 aColor; attribute vec3 aNext; attribute vec4 aCell;
  varying vec4 vAt; varying vec3 vLook; varying vec3 vColor; varying vec3 vNext; varying vec4 vCell; varying vec3 vOut; varying float vDist;
  void main() { vAt = aAt; vLook = aLook; vColor = aColor; vNext = aNext; vCell = aCell; vOut = normal; vec3 p = position; ${place} }
`;
const fragment = (head: string) => /* glsl */ `
  ${head}
  uniform vec3 uSun; uniform vec3 uBeam; uniform vec3 uShade; uniform sampler2D uNames;
  varying vec4 vAt; varying vec3 vLook; varying vec3 vColor; varying vec3 vNext; varying vec4 vCell; varying vec3 vOut;
  void main() {
    vec2 at = vAt.xy, size = vAt.zw; float px = max(fwidth(at.x), fwidth(at.y)) + 0.0005, look = floor(vLook.x + 0.5), seed = vLook.y;
    // Meters from the nearest edge of the board.
    vec2 off = size - abs(at); float rim = look == 9.0 ? 0.0 : min(off.x, off.y), second = 0.0, spark = 0.0;
    if (vLook.z < 0.0) rim = size.x - length(at);
    if (look == 1.0) second = smoothstep(-px, px, -at.y - size.y * 0.42);
    if (look == 2.0) second = 1.0 - smoothstep(-px, px, abs(rim - 0.10) - 0.045);
    if (look == 3.0) {
      // A border of round bulbs, an even number along each side.
      vec2 many = max(vec2(2.0), floor(size * 2.0 / 0.22)), cell = size * 2.0 / many, spot = (fract((at + size) / cell) - 0.5) * cell;
      float bulb = (1.0 - smoothstep(0.03, 0.075, length(spot))) * step(rim, min(cell.x, cell.y)), far = smoothstep(0.05, 0.12, px);
      spark = mix(bulb, 0.45 * step(rim, 0.22), far);
    }
    if (look == 4.0) { float n = max(2.0, floor(size.y * 2.0 / 0.55)), v = (at.y + size.y) / (size.y * 2.0) * n; second = mod(floor(v), 2.0) * (1.0 - smoothstep(0.3, 0.6, px)); vec2 gap = vec2(fract(v), 1.0 - fract(v)); spark = -0.6 * (1.0 - smoothstep(0.04, 0.08, min(gap.x, gap.y))) * (1.0 - smoothstep(0.02, 0.06, px)); }
    if (look == 6.0) {
      // Blurred shapes across the board's short side, as a lit sheet looks out of focus.
      bool lies = size.x > size.y; vec2 q = lies ? at.yx : at; float half_ = min(size.x, size.y), far = max(size.x, size.y) / half_, kind = floor(fract(seed * 7.31) * 3.0), soft = 0.14 + px / half_; q /= half_;
      if (kind == 0.0) second = 1.0 - smoothstep(-far * 0.95, -far * 0.2, q.y);
      else if (kind == 1.0) { float many = max(1.0, floor(far / 0.85)), v = (q.y + far) / (2.0 * far) * many, one = floor(v); vec2 box = vec2(q.x, (fract(v) - 0.5) * 2.0 * far / many), wide = vec2(0.34 + 0.24 * hash(vec2(one, seed)), 0.42); second = 1.0 - smoothstep(-soft, soft, length(max(abs(box) - wide + 0.2, 0.0)) - 0.2); }
      else second = (1.0 - smoothstep(0.34 - soft, 0.34 + soft, abs(q.x))) * smoothstep(0.1, 0.1 + 2.0 * soft, far - abs(q.y));
      second *= 0.85;
    }
    vec3 paint = mix(vColor, vNext, second);
    if (look == 5.0) { float t = uTime * 0.25 + seed * 20.0; paint = mix(vColor, vNext, 0.5 + 0.5 * sin(at.x * 0.9 + sin(at.y * 0.7 + t) * 1.6 + t)); paint *= 0.75 + 0.25 * sin(at.y * 1.3 - t * 0.8); }
    // From far away the letters turn into an even tint, before the picture gets so small that names next to each other mix.
    if (vCell.z > 0.0) { vec2 uv = vCell.xy + (at / size * 0.5 + 0.5) * vCell.zw; vec2 texels = uv * vec2(textureSize(uNames, 0)); float a = length(dFdx(texels)), b = length(dFdy(texels)), far = smoothstep(3.0, 5.0, max(min(a, b), max(a, b) * 0.5)); paint = mix(paint, vNext, mix(texture2D(uNames, uv).a, 0.2, far)); }
    paint = mix(paint, max(vNext, vec3(0.9, 0.7, 0.4)), max(spark, 0.0)) * (1.0 + min(spark, 0.0));
    vec3 light = uShade * (0.56 + 0.12 * vOut.y) + uBeam * max(dot(vOut, uSun), 0.0) * 0.62;
    float power = abs(vLook.z) * (0.78 + 0.22 * hash(vec2(seed, 3.0)));
    // Tubes behind the sheet: brightest in the middle, darker by the frame.
    float even = 0.80 + 0.26 * smoothstep(0.0, 0.35, rim);
    vec3 night = look == 9.0 ? paint * 0.12 : paint * power * even * 1.3 + vec3(0.07) * power + vec3(0.9, 0.75, 0.5) * max(spark, 0.0) * 0.5;
    // The metal frame around the sheet.
    float frame = look == 9.0 ? 0.0 : (1.0 - smoothstep(0.045 - px, 0.045 + px, rim)) * (1.0 - smoothstep(0.03, 0.08, px));
    vec3 day = look == 9.0 ? paint * light : paint * light * 0.96;
    gl_FragColor = vec4(mix(day, night, uNight) * (1.0 - 0.75 * frame), reach());
  }
`;
const airVertex = (place: string) => /* glsl */ `attribute vec2 aAt; attribute vec3 aColor; varying vec2 vAt; varying vec3 vColor; varying float vDist; void main() { vAt = aAt; vColor = aColor; vec3 p = position; ${place} }`;
/** The light of a board on what is around it. */
const airFragment = (head: string) => /* glsl */ `${head} varying vec2 vAt; varying vec3 vColor; void main() { float a = max(0.0, 1.0 - dot(vAt, vAt)); gl_FragColor = vec4(vColor * a * a * uNight * reach(), 1.0); }`;
const mistVertex = /* glsl */ `
  attribute vec2 aAt; attribute vec3 aColor; attribute vec2 aSize;
  varying vec2 vAt; varying vec3 vColor; varying float vDist;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; vAt = aAt;
    // Someone right beside a sign stands in its glow, and a sheet across the whole screen would only cost time.
    float away = smoothstep(5.0, 20.0, vDist); vColor = aColor * away;
    mv.xy += aAt * aSize * step(0.001, away); gl_Position = projectionMatrix * mv;
    // Compared as if it hung in front of its wall, or the wall would cut it off along a hard edge.
    vec4 front = projectionMatrix * vec4(mv.xy, mv.z + min(max(aSize.x, aSize.y), vDist * 0.5), 1.0);
    gl_Position.z = front.z / front.w * gl_Position.w;
  }
`;
const mistFragment = (head: string) => /* glsl */ `
  ${head}
  uniform float uStorm; varying vec2 vAt; varying vec3 vColor;
  void main() { float a = max(0.0, 1.0 - dot(vAt, vAt)); gl_FragColor = vec4(vColor * a * a * uNight * mix(0.2, 1.0, uStorm) * reach() * 0.3, 1.0); }
`;
/** A shop window: bright under its ceiling, with posts between the panes and dark counters and shelves below. It only adds light to the wall or the room that is drawn there. */
const frontFragment = (head: string) => /* glsl */ `
  ${head} varying vec2 vAt; varying vec3 vColor;
  void main() {
    float w = fwidth(vAt.x), pane = floor(vAt.x / 1.4), post = band(vAt.x / 1.4 + 0.5, 0.46, 0.54, w / 1.4), lamp = 0.65 + 0.35 * hash(vec2(pane, 7.0));
    float v = clamp(vAt.y, 0.0, 1.0), even = mix(0.55, 1.0, smoothstep(0.0, 0.9, v)) * smoothstep(0.0, 0.03, v) * (1.0 - smoothstep(0.97, 1.0, v));
    float high = 0.14 + 0.26 * hash(vec2(floor(vAt.x / 0.9), 3.0)), soft = max(0.02, fwidth(v)); even *= 0.3 + 0.7 * smoothstep(high - soft, high + soft, v);
    gl_FragColor = vec4(vColor * lamp * even * (1.0 - 0.8 * post) * uNight * reach(), 1.0);
  }
`;

const ROUND = 20;
/** Draws the boards and shop windows of `lights.json`. The boards are there by day too, and their light after dark. */
export function hung(boards: Board[], fronts: Front[], { to, ground, rgb, head, place, daylight, own, small, layer, storm }: Tools) {
  const spots = boards.map((b) => {
    const p = to(b.at), a = (b.out * Math.PI) / 180, out = new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), foot = ground(p.x + out.x, -p.y + out.z) + b.up, [w, h] = b.size, blade = b.hang === "blade";
    return { p, out, w, h, blade, middle: new THREE.Vector3(p.x, foot + h / 2, -p.y).addScaledVector(out, blade ? 0.12 + w / 2 : 0.14) };
  });
  return {
    /** The boards themselves, in one piece. */
    day() {
      if (!boards.length) return null;
      const named = boards.filter((b) => b.name), names = named.length ? written(named, small) : null, g: List = { position: [[], 3], normal: [[], 3], aAt: [[], 4], aLook: [[], 3], aColor: [[], 3], aNext: [[], 3], aCell: [[], 4] };
      if (names) own.push(names.picture);
      boards.forEach((b, i) => {
        const { out, w, h, blade, middle } = spots[i], one = rgb(b.colors[0]), two = rgb(b.colors[1]), face = blade ? new THREE.Vector3(-out.z, 0, out.x) : out, thick = blade ? (b.round ? 0.18 : 0.26) : 0.16;
        const ring = b.round ? Array.from({ length: ROUND }, (_, k) => [Math.cos((k / ROUND) * Math.PI * 2) * w / 2, Math.sin((k / ROUND) * Math.PI * 2) * h / 2]) : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
        const c = b.name && names ? names.cells[named.indexOf(b)] : null, cell = c && names ? [c[0] / names.across, 1 - (c[1] + c[3]) / names.down, c[2] / names.across, c[3] / names.down] : [0, 0, 0, 0], seed = (i * 0.618) % 1, power = (b.glow ?? 1) * (b.round ? -1 : 1);
        const put = (u: number, v: number, deep: number, right: THREE.Vector3, n: THREE.Vector3, ahead: THREE.Vector3, look: number) => {
          const q = middle.clone().addScaledVector(right, u).addScaledVector(ahead, deep); g.position[0].push(q.x, q.y + v, q.z); g.normal[0].push(n.x, n.y, n.z);
          g.aAt[0].push(u, v, w / 2, h / 2); g.aLook[0].push(look, seed, power); g.aColor[0].push(...(look === SIDE ? [0.2, 0.2, 0.21] : one)); g.aNext[0].push(...two); g.aCell[0].push(...(look === SIDE ? [0, 0, 0, 0] : cell));
        };
        for (const side of blade ? [1, -1] : [1]) {
          const n = face.clone().multiplyScalar(side), right = new THREE.Vector3(n.z, 0, -n.x);
          for (let k = 1; k + 1 < ring.length; k++) for (const [u, v] of [ring[0], ring[k], ring[k + 1]]) put(u, v, thick / 2, right, n, n, LOOKS.indexOf(b.look));
        }
        const right = new THREE.Vector3(face.z, 0, -face.x);
        ring.forEach(([u, v], k) => { const [s, t] = ring[(k + 1) % ring.length], l = Math.hypot(s - u, t - v), n = right.clone().multiplyScalar((t - v) / l).setY(-(s - u) / l); for (const [x, y, d] of [[u, v, -1], [s, t, -1], [s, t, 1], [u, v, -1], [s, t, 1], [u, v, 1]]) put(x, y, (d * thick) / 2, right, n, face, SIDE); });
      });
      const made = layer(vertex(place), fragment(head), g, { blending: THREE.NormalBlending, depthWrite: true, side: THREE.DoubleSide, uniforms: { ...daylight, uNames: { value: names?.picture ?? null } } });
      made.name = "boards"; made.renderOrder = 16;
      return made;
    },
    /** Their light on the wall and the pavement, and the shop windows. */
    dark() {
      const air: List = { position: [[], 3], aAt: [[], 2], aColor: [[], 3] }, glass: List = structuredClone(air), mist: List = { ...structuredClone(air), aSize: [[], 2] }, up = new THREE.Vector3(0, 1, 0);
      const halo = (at: THREE.Vector3, wide: number, tall: number, color: number[]) => {
        if (small) return;
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
          mist.position[0].push(at.x, at.y, at.z); mist.aAt[0].push(u, v); mist.aColor[0].push(...color); mist.aSize[0].push(wide, tall);
        }
      };
      const sheet = (at: THREE.Vector3, right: THREE.Vector3, rise: THREE.Vector3, color: number[]) => { for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const q = at.clone().addScaledVector(right, u).addScaledVector(rise, v); air.position[0].push(q.x, q.y, q.z); air.aAt[0].push(u, v); air.aColor[0].push(...color); } };
      const floor = (x: number, z: number, wide: number, color: number[]) => sheet(new THREE.Vector3(x, ground(x, z) + 0.3, z), new THREE.Vector3(wide, 0, 0), new THREE.Vector3(0, 0, wide), color);
      boards.forEach((b, i) => {
        const { p, out, w, h, blade, middle } = spots[i], c = rgb(b.colors[b.look === "edge" ? 1 : 0]).map((v) => v * (b.glow ?? 1)), right = new THREE.Vector3(out.z, 0, -out.x);
        halo(middle, Math.min(5, w / 2 + 1.5), Math.min(5, h / 2 + 1.5), c);
        // On the wall behind it.
        sheet(new THREE.Vector3(p.x, middle.y, -p.y).addScaledVector(out, 0.07), right.clone().multiplyScalar(blade ? 1.5 : w / 2 + 0.8), up.clone().multiplyScalar(h / 2 + 0.9), c.map((v) => v * 0.30));
        // In the air around it.
        if (blade) sheet(middle, new THREE.Vector3(out.x, 0, out.z).multiplyScalar(w / 2 + 0.7), up.clone().multiplyScalar(h / 2 + 0.7), c.map((v) => v * 0.45));
        // On the ground, weaker the higher it hangs.
        const much = Math.min(1, (w * h) / 3) * 0.34 / (1 + b.up / 5); if (!small || i % 2) floor(p.x + out.x * 2.4, -p.y + out.z * 2.4, 4.5, c.map((v) => v * much * (small ? 2 : 1)));
      });
      for (const f of fronts) {
        const a = to(f.from), b = to(f.to), long = a.distanceTo(b) || 1, out = new THREE.Vector3(-(b.y - a.y) / long, 0, -(b.x - a.x) / long), c = rgb(f.color).map((v) => v * (f.glow ?? 1));
        const x = (a.x + b.x) / 2, z = -(a.y + b.y) / 2;
        halo(new THREE.Vector3(x + out.x * 0.1, ground(x, z) + f.high / 2, z + out.z * 0.1), Math.min(5, long / 2 + 0.8), f.high / 2 + 0.8, c);
        for (const [q, u, v] of [[a, 0, 0], [b, 1, 0], [b, 1, 1], [a, 0, 0], [b, 1, 1], [a, 0, 1]] as const) { glass.position[0].push(q.x + out.x * 0.06, ground(q.x, -q.y) + 0.25 + v * (f.high - 0.25), -q.y + out.z * 0.06); glass.aAt[0].push(u * long, v); glass.aColor[0].push(...c.map((k) => k * 0.62)); }
        for (let i = 0, many = Math.max(1, Math.round(long / 4)); i < many; i++) { const q = a.clone().lerp(b, (i + 0.5) / many); floor(q.x + out.x * 1.4, -q.y + out.z * 1.4, 3.6, c.map((v) => v * 0.2)); }
      }
      const made: (THREE.Mesh | THREE.Points)[] = [], over = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
      if (air.position[0].length) made.push(layer(airVertex(place), airFragment(head), air, over));
      if (glass.position[0].length) made.push(layer(airVertex(place), frontFragment(head), glass, over));
      if (mist.position[0].length) made.push(layer(mistVertex, mistFragment(head), mist, { uniforms: { uStorm: storm }, side: THREE.DoubleSide }));
      made.forEach((m) => { m.renderOrder = 19; });
      return made;
    },
  };
}
