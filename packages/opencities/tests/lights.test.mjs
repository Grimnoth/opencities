import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { solidsOf } from "../src/engine/pick.ts";
import { checkLights, storeyOf } from "../src/check.mjs";
import { onBlade } from "../../../site/scripts/art/signs.mjs";
import { FACES, facesShader } from "../src/engine/faces.ts";
import { cellsOf, hung, sheetOf, stacked } from "../src/engine/boards.ts";
import { draped, neon } from "../src/engine/neon.ts";
import { player } from "../src/engine/player.ts";
import { SHOWS, showsShader } from "../src/engine/shows.ts";

const about = { center: [36.13, -115.163], reach: 5000 };
const lights = {
  by: "someone", sources: ["https://example.org/photo"], notes: "Typical.",
  washes: [{ outline: [[36.13, -115.163], [36.13, -115.1625], [36.1304, -115.1625], [36.1304, -115.163]], top: 60, color: "#ffa52a", crown: "#fff0cf" }],
  screens: [{ from: [36.1299, -115.163], to: [36.1299, -115.1628], low: 4, high: 14, colors: ["#ff2f9e", "#5a2bff"] }],
  streets: [{ line: [[36.129, -115.163], [36.132, -115.162]], wide: 60, colors: ["#6a4634"] }],
  beams: [{ at: [36.13, -115.163], base: 100, high: 2000, wide: 9, color: "#8fb2ff" }],
  balls: [{ at: [36.131, -115.163], middle: 33, radius: 79, colors: ["#1f3bff"] }],
  bulbs: [{ at: [[36.13, -115.163, 10]], colors: ["#ffffff"], size: 2 }], jets: [{ at: [36.1295, -115.163], high: 30 }],
};

test("lights are checked for their place, size and source", () => {
  assert.deepEqual(checkLights(lights, about), []);
  const says = (change, what) => assert.match(checkLights({ ...lights, ...change }, about).join(" "), what);
  says({ sources: [] }, /sources/);
  says({ notes: "" }, /notes/);
  says({ screens: [{ ...lights.screens[0], high: 2 }] }, /screens 1/);
  says({ jets: [{ at: [40, -100], high: 30 }] }, /jets 1/);
  says({ washes: [{ ...lights.washes[0], color: "gold" }] }, /washes 1/);
});

test("walls light up just outside themselves, whichever way their outline runs", () => {
  const value = (v) => ({ value: v }), shared = { uNight: value(1), uFar: value(6000), uTime: value(0), uScale: value(1) };
  for (const outline of [lights.washes[0].outline, [...lights.washes[0].outline].reverse()]) {
    const made = neon({ washes: [{ ...lights.washes[0], outline }] }, about.center, () => 0, shared, false), at = made.group.children[0].geometry;
    at.computeBoundingBox();
    const size = at.boundingBox.getSize(new THREE.Vector3());
    assert.ok(size.x > 45.2 && size.x < 46.2 && size.y === 60, `${size.x} by ${size.y}`);
    made.dispose();
  }
  const all = neon(lights, about.center, () => 0, shared, false), traffic = all.group.children.find((o) => o.name === "traffic");
  assert.ok(traffic.visible);
  all.close(true);
  assert.ok(!traffic.visible);
  all.dispose();
});

test("the Strip's lights are all on its map", () => {
  const strip = JSON.parse(readFileSync(new URL("../../../places/us/las-vegas/lights.json", import.meta.url), "utf8"));
  assert.deepEqual(checkLights(strip, about), []);
});

test("names and pictures in lights come from the place's own files", () => {
  const sign = { from: [36.13, -115.163], to: [36.13, -115.1625], low: 40, high: 48, cell: [0, 0, 0.5, 0.1] };
  assert.deepEqual(checkLights({ ...lights, board: "lights-signs.webp", signs: [sign], balls: [{ ...lights.balls[0], faces: ["smile", "jackpot"] }] }, about), []);
  assert.match(checkLights({ ...lights, board: "https://example.org/logo.png", signs: [sign] }, about).join(" "), /signs 1/);
  assert.match(checkLights({ ...lights, balls: [{ ...lights.balls[0], faces: ["frown"] }] }, about).join(" "), /balls 1/);
});

test("the check knows every face that the engine draws", () => {
  assert.deepEqual(checkLights({ ...lights, balls: [{ ...lights.balls[0], faces: [...FACES] }] }, about), []);
});

test("marquees, balloons, water and glitter are checked, and stay up by day", () => {
  const more = { pylons: [{ at: [36.13, -115.163], turn: 10, boxes: [{ w: 10, d: 4, low: 0, high: 40, color: "#101014", glow: 0.3 }] }], balloons: [{ at: [36.13, -115.162], middle: 42, radius: 11, skin: "#1c3fb8", seams: "#ffd65a" }], lakes: [{ outline: lights.washes[0].outline, colors: ["#ffb347"] }], glitter: { colors: ["#ffb866"], most: 500 } };
  assert.deepEqual(checkLights({ ...lights, ...more }, about), []);
  assert.match(checkLights({ ...lights, ...more, pylons: [{ ...more.pylons[0], boxes: [] }] }, about).join(" "), /pylons 1/);
  assert.match(checkLights({ ...lights, glitter: { colors: ["#ffb866"], most: 1e6 } }, about).join(" "), /glitter/);
  const value = (v) => ({ value: v }), shown = (o) => o.group.children.filter((c) => c.visible).length;
  const made = neon({ ...lights, ...more }, about.center, () => 0, { uNight: value(1), uFar: value(6000), uTime: value(0), uScale: value(1) }, false, "", { roads: [[0, -2000, 0, 2000, 0]] });
  made.night(false);
  assert.equal(shown(made), 3, "the marquee, the balloon and the round screen");
  made.night(true);
  assert.ok(shown(made) > 10);
  made.dispose();
});

test("a covered street has its screen and floor, and the check knows every show", () => {
  const at = (x, y, up) => [36.13 + y / 111320, -115.163 + x / 89914, up], screen = { points: [...[0, 40, 80].map((x) => at(x, 10, 20)), ...[0, 40, 80].map((x) => at(x, -10, 20))], cols: 3, wide: 80, high: 20, shows: SHOWS.slice(0, 12) };
  const mall = { from: at(0, 0).slice(0, 2), to: at(80, 0).slice(0, 2), half: 10, high: 20, panel: 0, left: ["#ff0000"], right: ["#00ff00"] }, street = { ...lights, panels: [screen], mall, strings: [{ line: [at(0, 5, 4), at(80, 5, 4)], step: 0.5, size: 0.15, colors: ["#ffd98a"] }] };
  assert.deepEqual(checkLights(street, about), []);
  assert.deepEqual(checkLights({ ...street, panels: [{ ...screen, shows: SHOWS.slice(-12), add: true, night: true }] }, about), []);
  assert.match(checkLights({ ...street, panels: [{ ...screen, night: true }] }, about).join(" "), /panels 1/);
  assert.match(checkLights({ ...street, panels: [{ ...screen, shows: ["a film"] }] }, about).join(" "), /panels 1/);
  assert.match(checkLights({ ...street, mall: { ...mall, panel: 3 } }, about).join(" "), /mall/);
  const value = (v) => ({ value: v }), made = neon(street, about.center, () => 0, { uNight: value(1), uFar: value(6000), uTime: value(0), uScale: value(1) }, false);
  assert.ok(!made.group.children.some((o) => o.geometry.isInstancedBufferGeometry), "nobody is made up on the street");
  made.dispose();
});

test("strings of lights chase in their colors or show a film together, as one layer for each", () => {
  const at = (x, up) => [36.13, -115.163 + x / 89914, up], string = (x, more) => ({ line: [at(x, 10), at(x, 30)], step: 0.5, size: 0.2, colors: ["#ffd98a", "#ff0000"], ...more });
  const film = { from: at(0).slice(0, 2), to: at(100).slice(0, 2), low: 10, high: 30, shows: ["tides"] }, bridge = { ...lights, strings: [string(0), string(10), string(20, { film: 0 }), string(80, { film: 0 })], films: [film] };
  assert.deepEqual(checkLights(bridge, about), []);
  assert.match(checkLights({ ...bridge, films: [] }, about).join(" "), /strings 3/);
  assert.match(checkLights({ ...bridge, films: [{ ...film, high: 5 }] }, about).join(" "), /films 1/);
  const value = (v) => ({ value: v }), made = neon({ strings: bridge.strings, films: bridge.films }, about.center, () => 0, { uNight: value(1), uFar: value(6000), uTime: value(0), uScale: value(1) }, false), layers = made.group.children.filter((o) => o.geometry.attributes.aOn);
  assert.deepEqual(layers.map((o) => o.material.defines), [{ MANY: 2 }, { FILM: 1 }]);
  // 20 m with a light every 50 cm.
  const { aOn, aAt } = layers[1].geometry.attributes; assert.equal(Math.max(...aOn.array.filter((_, i) => i % 2 === 0)), 40);
  // The film's middle is halfway along it, so these two strings are 30 m to each side.
  assert.ok(Math.abs(aAt.getX(0) + 30) < 0.2 && Math.abs(aAt.getX(6) - 30) < 0.2 && aAt.getY(0) === -10);
  made.dispose();
});

test("the lights of San Francisco are all on its map", () => {
  const folder = new URL("../../../places/us/san-francisco/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8"));
  assert.deepEqual(checkLights(read("lights.json"), { center: read("place.json").center, reach: 15000 }), []);
});

test("people walk under a model that is open, and not through one that isn't", () => {
  const model = (open) => ({ name: "roof", id: "w1", ...(open && { open: true }), foot: 0, corners: [0, 200, 0, 100, 0, 0, 0, 0, 100], faces: [["#ffffff", "plain", 0, 1, 2]] }), walls = (open) => solidsOf({ buildings: [], models: [model(open)] }, () => 0, true);
  assert.equal(walls(false).length, 1); assert.equal(walls(true).length, 0);
});

// This reads how fast each part repeats by itself. One spot can blink more often than that, because a part may pass it several times in a round, so the limits are well below three.
// After changing a picture, also count on a screen how often single spots turn light and dark.
test("each moving part of a screen repeats slowly", () => {
  for (const [name, shader] of Object.entries({ facesShader, showsShader })) {
    let found = 0;
    for (const [all, how, speed] of shader.matchAll(/(abs\((?:sin|cos)|sin|cos|floor|fract)\((?:[^()]*[+-] ?)?t \* (\d+\.\d+)/g)) {
      // A wave turns once in 2π, and twice as often when only its size counts.
      const often = how.startsWith("abs") ? speed / Math.PI : /sin|cos/.test(how) ? speed / (2 * Math.PI) : Number(speed);
      assert.ok(often <= (how === "floor" || how === "fract" ? 2.5 : 1.5), `${name}: ${all} repeats ${often.toFixed(1)} times a second`); found += 1;
    }
    assert.ok(found > 5, `${name} has moving parts to look at`);
  }
  // The reels: how many pictures go by in a second when they start.
  const [, first, more] = facesShader.match(/\(stop2 - t\) \* (\d\.\d+) \+ (\d\.\d+) \* \(stop2 - t\) \* \(stop2 - t\)/).map(Number);
  assert.ok(first + 2 * more * 3 < 1);
  // The jackpot's coins cross each other's way, so at most one may leave the mouth in a second. The whole face may shake only once in two seconds, and its rays stand still, because many of them meet in one spot.
  const jackpot = facesShader.slice(facesShader.indexOf("vec3 jackpotFace("), facesShader.indexOf("vec3 cowboyFace("));
  const [, coins, speed] = jackpot.match(/i < (\d+); i\+\+\) \{ float n = float\(i\), k = fract\(t \* (\d\.\d+)/).map(Number), [, shake] = jackpot.match(/sin\(t \* (\d\.\d+)\), 0\.0\) \* won/).map(Number);
  assert.ok(coins * speed <= 1); assert.ok(shake / (2 * Math.PI) <= 0.5);
  assert.match(jackpot, /fract\(atan\(p\.y - 0\.2, p\.x\) \* \d\.\d+\)/);
});

test("a map that stands still gets a new picture for every part of the lights", async () => {
  const value = (v) => ({ value: v }), seen = (o) => o.group.children.filter((c) => c.visible).length;
  const renderer = { compileAsync: async () => {}, getRenderTarget: () => null, setRenderTarget() {}, render() {}, autoClear: true };
  let asked = 0, pictures = 0;
  const made = neon(lights, about.center, () => 0, { uNight: value(0), uFar: value(6000), uTime: value(0), uScale: value(1) }, false, "", {}, true, () => { asked += 1; });
  new THREE.Scene().add(made.group);
  // One picture, and then another only when the lights ask for it.
  const draw = async (night) => { do { asked = 0; pictures += 1; made.night(night); made.finish(renderer); await new Promise((r) => setTimeout(r, 1)); } while (asked && pictures < 500); };
  await draw(false);
  assert.equal(seen(made), 1, "the round screen, by day");
  await draw(true);
  assert.equal(seen(made), made.group.children.length, "everything at night");
  assert.ok(seen(made) > 5 && pictures < 500);
  made.dispose();
});

test("a screen that stands still is drawn again when its signs arrive late", async () => {
  const renderer = { compileAsync: async () => {}, getRenderTarget: () => null, setRenderTarget() {}, render() {}, autoClear: true }, board = new THREE.Texture();
  let asked = 0;
  const films = player(board, { value: 0 }, () => { asked += 1; }), screen = films.add({ shows: [SHOWS[0]], wide: 10, high: 5, hold: 8 }, true);
  const draw = async () => { asked = 0; screen.saw(); films.play(renderer); await new Promise((r) => setTimeout(r, 1)); return asked; };
  await draw();
  assert.equal(await draw(), 1, "its first picture"); assert.equal(await draw(), 0);
  board.needsUpdate = true;
  assert.equal(await draw(), 1, "the signs arrived"); assert.equal(await draw(), 0);
  films.dispose();
});

test("a lake's lights lie on ground that slopes, not over it", () => {
  const ground = (x) => x / 40, made = neon({ ...lights, lakes: [{ outline: [[36.13, -115.163], [36.13, -115.16], [36.132, -115.16], [36.132, -115.163]], colors: ["#ffb066"] }] }, about.center, ground, { uNight: { value: 1 }, uFar: { value: 2000 }, uTime: { value: 0 }, uScale: { value: 1 } }, false);
  let found = 0;
  made.group.traverse((o) => {
    if (!o.geometry?.attributes.aLit) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { found++; assert.ok(Math.hypot(p.getX(i + a) - p.getX(i + b), p.getZ(i + a) - p.getZ(i + b)) <= 16.01); }
    for (let i = 0; i < p.count; i++) assert.ok(Math.abs(p.getY(i) - ground(p.getX(i)) - 0.4) < 0.01);
  });
  assert.ok(found > 100);
  const [a, b, c, d] = [[0, 0], [8000, 0], [8000, 8000], [0, 8000]].map((p) => new THREE.Vector2(...p));
  assert.ok(draped([[a, b, c], [a, c, d]]).length <= 8001);
  const thin = Array.from({ length: 100 }, (_, i) => [[0, i * 5], [8000, i * 5], [0, i * 5 + 5]].map((p) => new THREE.Vector2(...p)));
  assert.ok(draped(thin).length <= 8001);
});

const plate = { at: [36.13, -115.163], out: 90, up: 8, size: [0.9, 2.8], hang: "blade", look: "plain", colors: ["#a8382a", "#fff6e4"] };
const verticals = [{ name: "Example", box: [36.129, -115.164, 36.131, -115.162], source: "https://example.org/photo" }];
test("a board's name must come from the map", () => {
  const says = (board, what) => { const bad = checkLights({ ...lights, verticals, boards: [{ ...plate, ...board }] }, about).join(" "); if (what) assert.match(bad, what); else assert.equal(bad, ""); };
  says({});
  const floor = { "addr:floor": "2" };
  says({ name: "왕비집", id: "n12070973559", floor });
  says({ name: "왕비집", id: "n12070973559" }, /boards 1/);
  says({ name: "왕비집", id: "n12070973559", floor: { level: "1" } }, /boards 1/);
  says({ name: "왕비집", id: "n12070973559", floor: { ...floor, note: "Sale" } }, /boards 1/);
  says({ floor }, /boards 1/);
  for (const wrong of [{ glow: "1" }, { up: "8" }, { colors: [["#a8382a"], "#fff6e4"] }, { size: ["0.9", 2.8] }]) says(wrong, /boards 1/);
  says({ name: "Made up" }, /boards 1/);
  says({ name: "Sale", id: "sale", floor }, /boards 1/);
  says({ name: "Sale", id: "n0", floor }, /boards 1/);
  says({ name: "Sale", id: ["n1"], floor }, /boards 1/);
  says({ out: null }, /boards 1/);
  says({ round: "false" }, /boards 1/);
  assert.match(checkLights({ ...lights, boards: [1, 2].map((up) => ({ ...plate, up, name: "Example", id: "n1", floor })) }, about).join(" "), /n1 on two boards/);
  says({ text: "50% off" }, /boards 1/);
  says({ look: "logo" }, /boards 1/);
  says({ size: [0.9, 200] }, /boards 1/);
  const window = { from: plate.at, to: [36.13, -115.1629], high: 3, color: "#ffc983" }, wrong = (more) => checkLights({ ...lights, ...more }, about).length;
  assert.equal(wrong({ fronts: [window] }), 0);
  for (const change of [{ to: window.from }, { high: "3" }, { color: ["#ffc983"] }, { from: "36.13" }]) assert.equal(wrong({ fronts: [{ ...window, ...change }] }), 1);
  for (const bad of [{ up: 0 }, { up: 2.4 }, { at: [...plate.at, 5] }]) assert.equal(wrong({ boards: [{ ...plate, ...bad }] }), 1, JSON.stringify(bad));
  for (const boards of [{}, "none", [null]]) assert.equal(wrong({ boards }), 1);
  assert.match(checkLights({ ...lights, boards: Array(1501).fill(plate) }, about).join(" "), /limit/);
});

test("names hang only in the neighborhoods that a place lists, and once each", () => {
  const sign = { ...plate, name: "Example", id: "n1", floor: { level: "2" } }, says = (more) => checkLights({ ...lights, verticals, boards: [sign], ...more }, about).join(" ");
  assert.equal(says({}), "");
  assert.match(says({ verticals: undefined }), /Example outside/);
  assert.match(says({ verticals: [{ ...verticals[0], box: [36.131, -115.164, 36.133, -115.162] }] }), /Example outside/);
  assert.equal(says({ verticals: undefined, boards: [plate] }), "", "a board without a name may hang anywhere");
  for (const wrong of [{ source: undefined }, { name: "" }, { box: [36.131, -115.164, 36.129, -115.162] }, { box: [36.12, -115.17, 36.14, -115.15] }, { box: [36.129, -115.164] }]) assert.match(says({ verticals: [{ ...verticals[0], ...wrong }], boards: [plate] }), /verticals 1/, JSON.stringify(wrong));
  assert.match(says({ boards: [sign, { ...sign, id: "n2", up: 12 }] }), /Example twice/);
  assert.equal(says({ boards: [sign, { ...sign, id: "n2", at: [36.1306, -115.163] }] }), "", "two branches of a chain");
});

test("a name hangs on a blade when it is short enough, in any letters, and flat only when it is long", () => {
  for (const name of ["Koa", "tiara", "Bar Piment", "왕비집", "송계옥 블랙"]) assert.ok(onBlade(name) > 0, name);
  for (const name of ["MusicKorea 2nd Store", "オリエンタルトラフィック"]) assert.equal(onBlade(name), 0, name);
  // A flat sign stays in the strip below the windows, which is about 1 m high.
  for (const place of ["kr/seoul", "jp/osaka"]) {
    const { boards } = JSON.parse(readFileSync(new URL(`../../../places/${place}/lights.json`, import.meta.url), "utf8"));
    for (const b of boards.filter((b) => b.name)) assert.ok(b.up >= 4.7 && (b.hang === "blade") === (onBlade(b.name) > 0) && (b.hang === "blade" || b.size[1] <= 0.95), b.name);
  }
});

test("a business has a floor only where its tags say one clearly", () => {
  const cases = [[{ "addr:floor": "2" }, 2], [{ level: "2" }, 3], [{ level: "0" }, 1], [{ level: "1", "addr:floor": "2" }, 2], [{ level: "1", "level:ref": "2F" }, 2], [{ "addr:floor": "2층" }, 2],
    [{ level: "1" }, null], [{ level: "2", "addr:floor": "2" }, null], [{ level: "1;2" }, null], [{ level: "2", "addr:floor": "2-3" }, null], [{ level: "1.5", "addr:floor": "2" }, null], [{ "addr:floor": "B1" }, null], [{}, null],
    [{ level: "01" }, null], [{ level: "2", "addr:floor": "03" }, null], [{ "addr:floor": "9".repeat(400) }, null]];
  for (const [tags, storey] of cases) assert.equal(storeyOf(tags), storey, JSON.stringify(tags));
});

test("an upright name stands letter by letter, and Latin words lie on their side", () => {
  assert.deepEqual(stacked("왕비집").map((p) => p.text), ["왕", "비", "집"]);
  assert.deepEqual(stacked("バー Moxy 2"), [{ text: "バ", turned: false }, { text: "ー", turned: true }, { text: "Moxy 2", turned: true }]);
});

test("names never share a spot on their picture", () => {
  const sizes = Array.from({ length: 80 }, (_, i) => i % 3 ? [72, 150 + i] : [300 + i * 9, 72]), { cells, across, down } = cellsOf(sizes);
  cells.forEach(([x, y, w, h], i) => {
    assert.ok(x >= 4 && y >= 4 && x + w <= across - 4 && y + h <= down);
    // Clear pixels between them, for the small copies of the picture.
    for (const [a, b, c, d] of cells.slice(i + 1)) assert.ok(x + w + 8 <= a || a + c + 8 <= x || y + h + 8 <= b || b + d + 8 <= y);
  });
  // The most names that a place may have, as big as they may be.
  for (const small of [false, true]) assert.ok(sheetOf(Array(1500).fill([0.3, 30]), small).down <= (small ? 1024 : 4096));
});

test("boards hang by day too, on the side of the wall they face, and their light waits for the night", () => {
  const value = (v) => ({ value: v }), shared = (night) => ({ uNight: value(night), uFar: value(6000), uTime: value(0), uScale: value(1) });
  const file = { boards: [plate, { ...plate, up: 12, size: [1.1, 1.1], round: true, look: "edge" }, { ...plate, size: [5, 1], hang: "wall", name: "Example", id: "n1" }], fronts: [{ from: [36.1299, -115.163], to: [36.13, -115.163], high: 3, color: "#ffe2b4" }] };
  const storm = value(1), made = neon(file, about.center, () => 0, shared(1), false, "", { hung, storm }), [boards, ...light] = made.group.children, box = new THREE.Box3().setFromObject(boards);
  assert.equal(boards.name, "boards");
  assert.ok(box.min.x > 0 && box.max.x < 1.4, `from ${box.min.x} to ${box.max.x} meters east of the wall`);
  assert.ok(Math.abs(box.min.y - 8) < 0.01 && Math.abs(box.max.y - 13.1) < 0.01);
  assert.equal(light.length, 3);
  assert.equal(light[2].material.uniforms.uStorm, storm);
  assert.match(light[2].material.fragmentShader, /uNight \* mix\(0\.2, 1\.0, uStorm\)/);
  made.night(false);
  assert.deepEqual([boards, ...light].map((m) => m.visible), [true, false, false, false], "by day again");
  made.night(true);
  assert.ok(light.every((m) => m.visible));
  made.dispose();
  const phone = neon(file, about.center, () => 0, shared(1), true, "", { hung, storm });
  assert.equal(phone.group.children.length, 3);
  phone.dispose();
  assert.equal(neon({ boards: [], fronts: [] }, about.center, () => 0, shared(1), false, "", { hung }).group.children.length, 0);
});

test("both maps that draw the Bay Bridge hang the same picture on its cables", () => {
  const read = (path) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"));
  const [city, joining] = ["places/us/san-francisco", "examples/bay/bridge"].map((path) => ({ place: read(`${path}/place.json`), lights: read(`${path}/lights.json`) }));
  for (const { place, lights } of [city, joining]) assert.deepEqual(checkLights(lights, place), []);
  assert.deepEqual(joining.lights.films, city.lights.films);
  assert.ok(joining.lights.strings.length > 200);
});

test("floodlight only adds to a wall, and a sparkle follows the clock", () => {
  const value = (v) => ({ value: v }), shared = { uNight: value(1), uFar: value(6000), uTime: value(0), uScale: value(1) }, tower = { washes: [{ ...lights.washes[0], crown: undefined, base: 20, look: "light" }], bulbs: [{ ...lights.bulbs[0], flash: 5 }] };
  assert.deepEqual(checkLights({ ...lights, ...tower }, about), []);
  assert.match(checkLights({ ...lights, bulbs: [{ ...lights.bulbs[0], flash: 90 }] }, about).join(" "), /bulbs 1/);
  const made = neon(tower, about.center, () => 0, shared, false), wall = made.group.children[0], spark = made.group.children.find((o) => o.isPoints), now = Date.now;
  assert.equal(wall.material.blending, THREE.CustomBlending);
  assert.ok(!wall.material.depthWrite, "the wall behind it still shows");
  try {
    for (const [minute, shown] of [[0, true], [4.9, true], [5, false], [59, false], [60, true]]) { Date.now = () => minute * 60_000; made.night(true); assert.equal(spark.visible, shown, `${minute} minutes past`); assert.ok(wall.visible); }
  } finally { Date.now = now; }
  made.dispose();
});

test("New York's lights are all on its map", () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/us/new-york/${f}`, import.meta.url), "utf8"));
  assert.deepEqual(checkLights(read("lights.json"), { center: read("place.json").center, reach: 6000 }), []);
});
