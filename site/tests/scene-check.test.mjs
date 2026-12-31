import assert from "node:assert/strict";
import test from "node:test";

import { findDistricts, findingsIn, placesToCheck, reportOf } from "../scripts/scene-check.mjs";

// Small maps on flat ground, in meters from the center. The map itself counts in half meters, and in decimeters for models.
const CENTER = [50, 10], M = 1 / 111320;
const square = (x, y, w, h = w) => [x, y, x + w, y, x + w, y + h, x, y + h];
const ring = (...a) => square(...a).map((v) => v * 2);
const block = (id, tall, ...at) => [id, tall * 2, ...ring(...at)];
const part = (id, base, top, ...at) => [top * 2, base * 2, 0, 0, 0, 0, 0, 0, 7, id, ...ring(...at)];
const outline = (...at) => { const s = square(...at); return [0, 2, 4, 6].map((i) => [CENTER[0] + s[i + 1] * M, CENTER[1] + (s[i] * M) / Math.cos((CENTER[0] * Math.PI) / 180)]); };
/** A box from `low` to `high` meters, as scene.json keeps a model. `high` can be a list, one for each corner. */
function model(name, id, low, high, ...at) {
  const s = square(...at), all = [low, high].flatMap((up) => [0, 2, 4, 6].map((i, n) => [s[i] * 10, (up[n] ?? up) * 10, s[i + 1] * 10])), last = [0, 0, 0];
  return { name, id, foot: 0, corners: all.flatMap((c) => c.map((v, j) => { const d = v - last[j]; last[j] = v; return d; })), faces: [["#cccccc", "plain", 4, 5, 6, 4, 6, 7, 0, 1, 2, 0, 2, 3, 0, 1, 5, 0, 5, 4]] };
}
const map = ({ scene, place, buildings = {}, files = {}, rails = null, bridges = [] } = {}) => ({ bridges: () => bridges, place: { center: CENTER, ...place }, scene: { buildings: [], parts: [], models: [], roads: [], ...scene }, buildings, models: Object.keys(files), model: (name) => files[name], rails: () => rails });
const found = async (head, main, base) => (await findingsIn({ head: map(head), main: main && map(main), base: base && map(base) })).map(({ kind, severity, id, name, row, numbers }) => ({ kind, severity, what: name ?? id ?? row, numbers }));
const brief = (list) => list.map((f) => `${f.severity} ${f.kind} ${f.what}`);

test("a building on main with nothing left in its place is an error, and one that was only drawn again is not", async () => {
  const main = { scene: { buildings: [block("w1", 8, 0, 0, 20), block("w2", 8, 40, 0, 20)] } };
  assert.deepEqual(brief(await found({ scene: { buildings: [block("w2", 12, 41, 0, 20)] } }, main)), ["error disappeared w1"]);
  assert.deepEqual(await found(main, main), []);
});

test("a model of one wing doesn't hide that the rest of the building is gone", async () => {
  const main = { scene: { buildings: [block("w1", 8, 0, 0, 100, 20)] } }, wing = (wide) => found({ scene: { models: [model("wing", "w1", 0, 9, 0, 0, wide, 20)] }, files: { wing: { building: "w1" } } }, main);
  assert.deepEqual(brief(await wing(5)), ["error disappeared w1"]);
  assert.deepEqual(brief(await wing(40)), ["info disappeared w1"]);
  assert.deepEqual(await wing(60), []);
});

test("a building that only newer main has is a reason to update the branch, not an error", async () => {
  const main = { scene: { buildings: [block("w1", 8, 0, 0, 20)] } };
  assert.deepEqual(brief(await found({}, main, {})), ["warning disappeared w1"]);
});

test("a building that place.json lists as unfinished was left out on purpose", async () => {
  const main = { scene: { buildings: [block("w1", 8, 0, 0, 20)] } };
  assert.deepEqual(brief(await found({ place: { unfinished: [{ id: "w1" }] } }, main)), ["info disappeared w1"]);
});

test("a model file that the map lacks names the model that took its place", async () => {
  const yard = { building: "w9", at: [50.001, 10] }, [f, ...rest] = await findingsIn({ head: map({ scene: { models: [model("yard-south", "w9", 0, 9, 0, 0, 20)] }, files: { "yard-south": { building: "w9" }, "yard-north": yard } }) });
  assert.equal(rest.length, 0);
  assert.deepEqual([f.kind, f.severity, f.name, f.at], ["missing-model", "error", "yard-north", [50.001, 10]]);
  assert.match(f.text, /yard-south has the same map id/);
});

test("a model that starts well above the ground, or lies under it, is an error", async () => {
  const list = await found({ scene: { models: [model("crane", 0, 4.5, 60, 0, 0, 20), model("fine", 0, 0.4, 60, 40, 0, 20), model("lost", 0, -9, -2, 80, 0, 20)] } });
  assert.deepEqual(brief(list), ["error floating crane", "error buried lost"]);
  assert.equal(list[0].numbers.clear, 4.5);
});

test("sections in the air need something under them", async () => {
  const tower = (more = []) => ({ buildings: { w1: { id: "w1", sections: [{ outline: outline(0, 0, 20), base: 8, top: 60 }, ...more] } } });
  const [f, ...rest] = await found(tower());
  assert.deepEqual([rest.length, f.kind, f.severity, f.what, f.numbers.gap], [0, "floating", "warning", "w1", 8]);
  assert.equal((await found(tower([{ outline: outline(0, 0, 20), top: 5.5 }])))[0].numbers.gap, 2.5);
  assert.deepEqual(await found(tower([{ outline: outline(0, 0, 20), top: 8 }])), []);
  assert.deepEqual(brief(await found({ scene: { parts: [part("w1", 8, 60, 0, 0, 20)] } })), ["info floating w1"]);
});

test("one building drawn twice is a warning, and a building and its own mapped part are information", async () => {
  assert.deepEqual(brief(await found({ scene: { buildings: [block("w1", 8, 0, 0, 20), block(0, 9, 0.5, 0, 20)] } })), ["warning twice w1"]);
  assert.deepEqual(brief(await found({ scene: { buildings: [block(0, 9, 0, 0, 20), block(0, 9, 0, 0, 20)] } })), ["warning twice 0"]);
  assert.deepEqual(brief(await found({ scene: { buildings: [block("w1", 8, 0, 0, 20), block("w2", 9, 0, 0, 20)] } })), ["info twice w1"]);
  assert.deepEqual(await found({ scene: { buildings: [block("w1", 8, 0, 0, 20), block(0, 9, 20, 0, 20)] } }), []);
});

test("a plain block under a model is a warning only where it shows", async () => {
  const under = async (tall) => brief(await found({ scene: { buildings: [block("w1", tall, 2, 2, 16)], models: [model("hall", "w1", 0, 9, 0, 0, 20)] }, files: { hall: { building: "w1" } } }));
  assert.deepEqual(await under(14), ["warning under-model w1"]);
  assert.deepEqual(await under(5), ["info under-model w1"]);
});

test("a contributed height has to be the one that is drawn", async () => {
  const said = (value) => ({ scene: { buildings: [block("w1", 20, 0, 0, 20)] }, buildings: { w1: { id: "w1", facts: { height: { value } } } } });
  assert.deepEqual((await found(said(30))).map((f) => [f.kind, f.severity, f.numbers.said, f.numbers.drawn]), [["height", "warning", 30, 20]]);
  assert.deepEqual(await found(said(22)), []);
  assert.deepEqual((await found({ buildings: said(30).buildings })).map((f) => f.numbers.drawn), [null]);
});

test("blocks in water and on roads are found, and those that main has already are left out", async () => {
  const water = [ring(0, 0, 100)], roads = [[8, 400, -200, 400, 200]], sea = [block(0, 5, 10, 10, 20)], way = [block(0, 5, 196.5, 0, 6)], both = { scene: { water, roads, buildings: [...sea, ...way] } };
  assert.deepEqual(brief(await found(both)), ["warning in-water 0", "info on-road 1"]);
  assert.deepEqual(brief(await found({ scene: { water, buildings: [block("w1", 5, 10, 10, 20)] } })), ["info in-water w1"]);
  assert.deepEqual(await found({ scene: { water, islands: water, buildings: sea } }), []);
  assert.deepEqual(await found(both, both), []);
});

test("a block that stays counts when the water or the ground under it changes, and a fault that main has already doesn't", async () => {
  const buildings = [block(0, 5, 10, 10, 20)], water = [ring(0, 0, 100)], hung = (up) => ({ scene: { models: [model("crane", 0, up, 60, 0, 0, 20)] } });
  assert.deepEqual(brief(await found({ scene: { buildings, water } }, { scene: { buildings } })), ["warning in-water 0"]);
  assert.deepEqual(await found(hung(2), hung(2)), []);
  assert.deepEqual(brief(await found(hung(6), hung(2))), ["error floating crane"]);
});

test("a branch that keeps what main replaced puts both on the map", async () => {
  const a = block("w1", 8, 0, 0, 20), b = block(0, 9, 0.5, 0, 20), of = (...buildings) => ({ scene: { buildings } });
  assert.deepEqual(brief(await found(of(a, b), of(b), of(a))), ["warning twice w1"]);
});

test("a building that main made taller and the branch removed is still an error", async () => {
  const of = (tall) => ({ scene: { buildings: [block("w1", tall, 0, 0, 20)] } });
  assert.deepEqual(brief(await found({}, of(9), of(8))), ["error disappeared w1"]);
});

test("a model that shrinks under its old name leaves bare ground", async () => {
  const hall = (wide) => ({ scene: { models: [model("hall", "w1", 0, 9, 0, 0, wide, 20)] }, files: { hall: { building: "w1" } } });
  assert.deepEqual(brief(await found(hall(5), hall(100))), ["error disappeared hall"]);
  assert.deepEqual(await found(hall(90), hall(100)), []);
});

test("the ground under stacked sections counts once", async () => {
  const wing = part("w1", 0, 8, 20, 0, 30), stack = Array.from({ length: 10 }, (_, i) => part("w1", i * 4, i * 4 + 4, 0, 0, 10));
  const [f] = await found({ scene: { parts: stack } }, { scene: { parts: [...stack, wing] } });
  assert.deepEqual([f.kind, f.numbers.share], ["disappeared", 0.9]);
});

test("a map with a new center is compared by where things really are", async () => {
  const north = 100 * M, main = { scene: { buildings: [block("w1", 8, 0, 0, 20), block("w2", 8, 60, 0, 20)] } }, head = { place: { center: [CENTER[0] + north, CENTER[1]] }, scene: { buildings: [block("w1", 8, 0, -100, 20)] } };
  const [f, ...rest] = await findingsIn({ head: map(head), main: map(main) });
  assert.deepEqual([rest.length, f.kind, f.id], [0, "disappeared", "w2"]);
  assert.ok(Math.abs(f.at[0] - (CENTER[0] + 10 * M)) < 2 * M);
});

test("a low model doesn't hold up a section far above it, and a gap is always a number", async () => {
  const buildings = { w1: { id: "w1", sections: [{ outline: outline(0, 0, 20), base: 20, top: 30 }] } };
  assert.equal((await found({ scene: { models: [model("low", 0, 0, 5, 0, 0, 20)] }, buildings }))[0].numbers.gap, 15);
  assert.equal((await found({ scene: { buildings: [block(0, 20, 0, 0, 4, 20)] }, buildings }))[0].numbers.gap, 20);
  assert.deepEqual(await found({ scene: { models: [model("high", 0, 0, 20, 0, 0, 20)] }, buildings }), []);
});

test("a model that stands on another model or on a block isn't in the air", async () => {
  const crane = model("crane", 0, 4.6, 60, 5, 5, 10), quay = (top) => model("quay", 0, 0, top, 0, 0, 20);
  assert.deepEqual(brief(await found({ scene: { models: [crane] } })), ["error floating crane"]);
  assert.deepEqual(await found({ scene: { models: [crane, quay(4.6)] } }), []);
  assert.deepEqual(await found({ scene: { models: [crane], buildings: [block(0, 4.5, 0, 0, 20)] } }), []);
  assert.deepEqual((await found({ scene: { models: [crane, quay(2)] } }))[0].numbers.clear, 2.6);
});

test("a block shows through the low side of a sloping roof", async () => {
  // The roof rises from 4 m in the west to 20 m in the east, so a block of 14 m is higher than more than half of it.
  const list = await found({ scene: { buildings: [block("w1", 14, 1, 1, 18)], models: [model("hall", "w1", 0, [4, 20, 20, 4], 0, 0, 20)] }, files: { hall: { building: "w1" } } });
  assert.deepEqual(brief(list), ["warning under-model w1"]);
  assert.ok(list[0].numbers.through > 0.5 && list[0].numbers.through < 0.75);
});

test("a road through the exact middle of a block is found", async () => {
  assert.deepEqual(brief(await found({ scene: { roads: [[8, 400, -200, 400, 200]], buildings: [block("w1", 5, 197, 0, 6)] } })), ["info on-road w1"]);
});

test("two models in the air don't hold each other up", async () => {
  const box = (name, low) => model(name, 0, low, low + 5, 0, 0, 10);
  assert.deepEqual(brief(await found({ scene: { models: [box("low", 5), box("high", 10)] } })), ["error floating low"]);
  assert.deepEqual(brief(await found({ scene: { models: [box("low", 5), model("lid", 0, 10, 10.5, 0, 0, 10)] } })), ["error floating low"]);
});

test("a model stands on another one's floor, under its roof or sunk into it", async () => {
  const flat = (up, first) => ({ corners: [0, up * 10, 0, 400, 0, 0, 0, 0, 400, -400, 0, 0], face: [0, 1, 2, 0, 2, 3].map((i) => i + first) });
  const levels = (...ups) => { const all = ups.map((up, n) => flat(up, n * 4)); let last = [0, 0, 0]; return { name: "hall", id: 0, foot: 0, corners: all.flatMap(({ corners }, n) => { const now = [0, ups[n] * 10, 0], [x, up, y] = now.map((v, i) => v - last[i]); last = [0, ups[n] * 10, 400]; return [x, up, y, ...corners.slice(3)]; }), faces: [["#cccccc", "plain", ...all.flatMap(({ face }) => face)]] }; };
  const on = async (low, ...ups) => brief(await found({ scene: { models: [levels(...ups), model("box", 0, low, low + 4, 10, 10, 10)] } }));
  assert.deepEqual(await on(5, 0, 5, 19, 20), []);
  assert.deepEqual(await on(9, 0, 5, 19, 20), ["error floating box"]);
  assert.deepEqual(await on(3, 0, 5), []);
  assert.deepEqual(await on(3, 0, 10), ["error floating box"]);
});

test("a flat bridge between two banks holds what stands on it", async () => {
  const hills = { half: 100, across: 3, steps: [100, -100, 100, 0, -100, 100, 0, -100, 100] }, deck = { ...model("deck", 0, 5, 9, -60, -5, 120, 10), faces: [["#cccccc", "plain", 0, 1, 2, 0, 2, 3]] };
  const on = async (scene, buildings) => brief(await found({ scene: { hills, models: [deck, ...(scene ?? [])] }, buildings })).filter((f) => /floating/.test(f));
  assert.deepEqual(await on([model("tram", 0, 5, 8, -2, -2, 4)]), []);
  assert.deepEqual(await on([model("tram", 0, 8, 11, -2, -2, 4)]), ["error floating tram"]);
  const kiosk = (base) => on([], { w1: { id: "w1", sections: [{ outline: outline(-2, -2, 4), base, top: base + 3 }] } });
  assert.deepEqual([await kiosk(5), await kiosk(8)], [[], ["warning floating w1"]]);
});

/** A model with a bottom, a top and all four walls. */
const solid = (...a) => ({ ...model(...a), faces: [["#cccccc", "plain", 4, 5, 6, 4, 6, 7, 0, 1, 2, 0, 2, 3, ...[0, 1, 2, 3].flatMap((i) => { const j = (i + 1) % 4; return [i, j, j + 4, i, j + 4, i + 4]; })]] });

test("what is fixed to the wall of a model tower isn't in the air", async () => {
  const on = async (thing, high = 100, more = {}) => brief(await found({ scene: { models: [solid("west", 0, 0, high, 0, 0, 20), solid("east", 0, 0, high, 50, 0, 20), ...(thing ? [solid(...thing)] : [])] }, ...more }));
  const bridge = (x, wide) => ["bridge", 0, 40, 44, x, 8, wide, 4], hangs = ["error floating bridge"];
  assert.deepEqual([await on(bridge(19, 32)), await on(bridge(20, 30)), await on(["clock", 0, 60, 64, 19.8, 8, 0.4, 4])], [[], [], []]);
  // Beside the towers, inside one without touching it, and over towers that end where it starts or lower.
  assert.deepEqual([await on(bridge(22, 26)), await on(bridge(2, 10)), await on(bridge(20.2, 29.6), 40), await on(bridge(20.2, 29.6), 30)], [hangs, hangs, hangs, hangs]);
  const section = (x, wide) => ({ buildings: { w1: { id: "w1", sections: [{ outline: outline(x, 8, wide, 4), base: 40, top: 44 }] } } });
  assert.deepEqual([await on(null, 100, section(20, 30)), await on(null, 100, section(22, 26)), await on(null, 40, section(20.2, 29.6))], [[], ["warning floating w1"], ["warning floating w1"]]);
});

test("a wall that leans holds what is beside it only where both are at the same height, and a roof doesn't", async () => {
  // It rises from the ground at x = 0 to its top at x = 20, so it is halfway up at x = 10. At 35 m it is just steep enough for a wall. The lamp is 0.2 m beside its edge.
  const lean = (top) => ({ name: "lean", id: 0, foot: 0, corners: [0, 0, 0, 0, 0, 200, 200, top * 10, 0, 0, 0, -200], faces: [["#cccccc", "plain", 0, 1, 2, 0, 2, 3]] }), at = async (x, top = 35) => brief(await found({ scene: { models: [lean(top), model("lamp", 0, top / 2, top / 2 + 2, x, 20.2, 1)] } }));
  assert.deepEqual([await at(10), await at(14), await at(6), await at(10, 34)], [[], ["error floating lamp"], ["error floating lamp"], ["error floating lamp"]]);
  // A strip along the sloping top of a wall, on its face and 3 m above it. Both reach the heights of the wall, and only one touches it.
  const strip = async (up) => brief(await found({ scene: { models: [solid("shed", 0, 0, [10, 10, 30, 30], -10, 0, 10, 20), solid("strip", 0, [up, up, up + 20, up + 20], [up + 0.5, up + 0.5, up + 20.5, up + 20.5], 0.1, 0, 0.2, 20)] } }));
  assert.deepEqual([await strip(9), await strip(13)], [[], ["error floating strip"]]);
});

test("a model in the air with a road or track through it is a warning, unless the model has to hold that", async () => {
  const truss = (scene, { file = {}, rails } = {}) => found({ scene: { models: [model("truss", 0, 8, 16, 100, 0, 8, 40)], ...scene }, files: { truss: file }, rails }).then(brief), error = ["error floating truss"], warning = ["warning floating truss"];
  const road = (up, x = 104) => ({ decks: [[6, x * 2, -200, up * 2, x * 2, 200, up * 2]] }), rails = (kind, up) => ({ rails: { tracks: [[kind, 900, 200, up * 10 - 10, 280, 0, 20]] } });
  assert.deepEqual([await truss(road(10)), await truss(road(7)), await truss(road(17)), await truss(road(10, 99))], [warning, error, error, error]);
  assert.deepEqual([await truss({}, rails(3, 10)), await truss({}, rails(4, 10)), await truss({}, rails(5, 10)), await truss({}, rails(3, 5))], [warning, error, error, error]);
  assert.deepEqual([await truss(road(10), { file: { road: { height: 10 } } }), await truss(road(10), { file: null }), await truss(road(NaN))], [error, error, error]);
});

test("a section that stands on something doesn't hide one that hangs elsewhere", async () => {
  const section = (base, top, ...at) => ({ outline: outline(...at), base, top }), buildings = { w1: { id: "w1", sections: [section(5, 9, 0, 0, 2), section(20, 30, 40, 0, 20)] } };
  const [f, ...rest] = await found({ scene: { buildings: [block(0, 5, 0, 0, 4)] }, buildings });
  assert.deepEqual([rest.length, f.kind, f.severity, f.numbers.gap, f.numbers.parts], [0, "floating", "warning", 20, 1]);
});

test("a section that only shares a box with one that stands is still in the air", async () => {
  const [a, b, , d] = outline(0, 0, 20), sections = [{ outline: [a, b, d], base: 5, top: 9 }, { outline: outline(14, 14, 5), base: 5, top: 9 }];
  const [f, ...rest] = await found({ scene: { buildings: [block(0, 5, 0, 0, 4), [0, 10, 0, 0, 40, 0, 0, 40]] }, buildings: { w1: { id: "w1", sections } } });
  assert.equal(rest.filter((x) => x.kind === "floating").length, 0);
  assert.deepEqual([f.kind, f.severity, f.numbers.gap, f.numbers.parts], ["floating", "warning", 5, 1]);
});

test("one fault on main accounts for only one in the pull request", async () => {
  const water = [ring(-50, -50, 200)], at = (x) => part("w1", 0, 5, x, 0, 10), of = (...parts) => ({ scene: { water, parts } });
  const list = await findingsIn({ head: map(of(at(0), at(20))), main: map(of(at(0))) });
  assert.deepEqual(list.map((f) => f.kind), ["in-water"]);
  assert.ok(Math.abs((list[0].at[1] - CENTER[1]) / M - 25 / Math.cos((CENTER[0] * Math.PI) / 180)) < 1);
});

test("a block that sinks further than on main counts", async () => {
  const hill = { half: 50, across: 3, steps: [0, 200, -200, 0, 200, -200, 0, 200, -200] }, of = (tall) => ({ scene: { hills: hill, buildings: [block("w1", tall, -50, -50, 100)] } });
  assert.deepEqual(brief(await found(of(2), of(4))), ["warning buried w1"]);
  assert.deepEqual(await found(of(4), of(4)), []);
});

test("a model that main put in a block's place and the branch removed is an error", async () => {
  const main = { scene: { models: [model("hall", "w1", 0, 9, 0, 0, 20)] }, files: { hall: { building: "w1" } } };
  assert.deepEqual(brief(await found({}, main, { scene: { buildings: [block("w1", 8, 0, 0, 20)] } })), ["error disappeared hall"]);
  assert.deepEqual(brief(await found({}, main, {})), ["warning disappeared hall"]);
  const row = { ...model("row", "w1", 0, 9, 40, 0, 20), houses: [["w1", 90, ...ring(40, 0, 10)], ["w2", 90, ...ring(0, 0, 20)]] };
  assert.deepEqual(brief(await found({ scene: { models: [row] } }, { scene: { models: [row, model("own", "w2", 0, 9, 0, 0, 20)] }, files: { own: {} } }, { scene: { models: [row] } })), ["error disappeared own"]);
});

test("a model that loses its walls and roof but keeps its corners leaves bare ground", async () => {
  const whole = model("hall", 0, 0, 9, 0, 0, 20), wall = { ...whole, faces: [["#cccccc", "plain", 0, 1, 5]] };
  assert.deepEqual(brief(await found({ scene: { models: [wall] } }, { scene: { models: [whole] } })), ["error disappeared hall"]);
});

test("the middle of a road is measured the same under a small and a large block", async () => {
  const run = async (wide) => (await found({ scene: { roads: [[16, 0, -200, 0, 200]], buildings: [block("w1", 5, -wide / 2, -wide / 2, wide)] } })).map((f) => f.numbers.middle);
  assert.deepEqual([await run(2), await run(6), await run(12)], [[], [6], [12]]);
  assert.equal((await found({ scene: { roads: [[16, -9, 0, 7, 4]], buildings: [["w1", 10, 0, 0, 6, 0, 6, 6, 0, 6]] } })).length, 1);
});

test("a map that can't be measured is refused, never called clean", async () => {
  await assert.rejects(found({ scene: { buildings: [["w1", 20, 0, 0, 10, 0]] } }), /too few corners/);
  await assert.rejects(found({ scene: { water: Array.from({ length: 9 }, () => ring(-40000, -40000, 80000)) } }), /far more ground/);
  for (const tall of [null, "x"]) await assert.rejects(found({ scene: { buildings: [["w1", tall, ...ring(0, 0, 9)]] } }), /can't be read/);
  const whole = model("hall", 0, 0, 9, 0, 0, 20);
  for (const broken of [{ foot: undefined }, { faces: [] }, { faces: [["#cccccc", "plain", 0, 0, 4]] }]) await assert.rejects(found({ scene: { models: [{ ...whole, ...broken }] } }), /can't be read/);
  await assert.rejects(found({ scene: { roads: [[1e9, 0, 0, 10, 10]] } }), /isn't on the map/);
  await assert.rejects(found({ scene: { roads: [[null, 0, 0, 10, 10]] } }), /can't be read/);
  await assert.rejects(found({ buildings: { w1: { id: "w1", sections: [{ outline: outline(0, 0, 9), top: null }] } } }), /can't be read/);
  await assert.rejects(found({ place: { center: null } }), /no center/);
  assert.doesNotMatch(reportOf({ pr: 5, head: "a", main: "b", places: [{ place: "places/fi/turku", new: true, findings: [], problem: "" }] }), /Nothing to look at/);
});

test("a model file that can no longer be read is new, though main left the model out too", async () => {
  assert.deepEqual(await found({ files: { hall: { building: "w1" } } }, { files: { hall: { building: "w1" } } }), []);
  assert.deepEqual(brief(await found({ files: { hall: null } }, { files: { hall: { building: "w1" } } })), ["error missing-model hall"]);
});

test("a corner far off the map stops the check instead of filling the memory", async () => {
  await assert.rejects(found({ scene: { buildings: [["w1", 10, 0, 0, 1e9, 0, 1e9, 1e9]] } }), /buildings row 0 has a corner that isn't on the map/);
});

const spot = (x, y) => [CENTER[0] + y * M, CENTER[1] + (x * M) / Math.cos((CENTER[0] * Math.PI) / 180)];

test("a landmark that can't be clicked, because its shape is under the ground, is an error", async () => {
  const shape = (low, high) => [{ ends: [spot(0, 0), spot(20, 0)], width: 10, low, high }], place = (...s) => ({ place: { landmarks: s.map((x, i) => ({ id: `w${i}`, name: `L${i}`, shape: x })) } });
  assert.deepEqual(brief(await found(place(shape(-30, -9), shape(-2, 12), undefined))), ["error landmark L0"]);
  assert.deepEqual(brief(await found(place([...shape(-30, -9), ...shape(-1, 5)]))), [], "one block that can be clicked is enough");
  assert.deepEqual(brief(await found(place([{ ends: "no" }]))), [], "check.mjs refuses a shape that can't be read");
});

test("a bridge stands over the middle of its roadways", async () => {
  const deck = (y) => [12, ...[-200, 0, 200].flatMap((x) => [x * 2, -y * 2, 40])], scene = { decks: [deck(8), deck(-8)] };
  const bridge = (y, more) => ({ scene, bridges: [{ id: "b", name: "Bridge", type: "stayed", width: 30, towers: [{ at: spot(-100, y) }, { at: spot(100, y) }], ...more }] });
  assert.deepEqual(brief(await found(bridge(0))), []);
  assert.deepEqual(brief(await found(bridge(6))), ["warning bridge Bridge"]);
  assert.deepEqual(brief(await found(bridge(-6, { towers: [], ends: [spot(-100, -6), spot(100, -6)] }))), ["warning bridge Bridge"]);
  assert.deepEqual(brief(await found({ ...bridge(6), scene: {} })), [], "a railway bridge has no road");
  assert.deepEqual(brief(await found(bridge(6), bridge(6))), [], "main has it already");
});

test("two tracks that meet at different heights are a warning, unless main has that step already", async () => {
  // In decimeters, each spot counted from the one before it.
  const tracks = (up) => ({ tracks: [[0, 0, 0, 212, 500, 0, 0], [0, 500, 0, up, 500, 0, 0]] }), stepped = { rails: tracks(200) };
  const [f, ...more] = await found(stepped);
  assert.deepEqual([f.severity, f.kind, f.numbers.step, more.length], ["warning", "track", 1.2, 0]);
  assert.deepEqual(await found({ rails: tracks(209) }), []);
  assert.deepEqual(await found(stepped, stepped), []);
  assert.equal((await found(stepped, { rails: tracks(212) })).length, 1);
  // A switch joins three.
  assert.deepEqual(await found({ rails: { tracks: [...tracks(200).tracks, [0, 500, 0, 230, 0, 500, 0]] } }), []);
});

test("the report keeps control characters in a name away from the terminal", () => {
  const f = { kind: "floating", severity: "error", id: "w1", name: "a\u001b[2Jb\nc", numbers: {}, text: "hangs", at: [1, 2] };
  const said = reportOf({ pr: 5, head: "a", main: "b", places: [{ place: "places/fi/turku", new: true, findings: [f], problem: null }] });
  assert.match(said, /floating {2}a\?\[2Jb\?c \(w1\) {2}1, 2 {2}hangs/);
});

test("a new town that is a whole district on the map is an error, and a busy map says nothing", async () => {
  const entries = new Map([["relation/1", { addresstype: "county", address: { country_code: "np" } }], ["node/2", { addresstype: "town" }], ["relation/3", { addresstype: "county", address: { country_code: "gb" } }], ["relation/4", { addresstype: "province", extratags: { linked_place: "city" } }]]);
  const cities = () => [...entries.keys(), "way/5", "nothing"].map((osm) => [{ findings: [] }, { kind: "city", name: osm, osm }]), look = async (l, ask) => { await findDistricts(l, ask); return l.flatMap(([about]) => about.findings); };
  const [one, ...more] = await look(cities(), async () => entries);
  assert.deepEqual([one.kind, one.severity, one.name, more.length], ["district", "error", "relation/1", 0]);
  assert.deepEqual(await look(cities(), async () => { throw new Error("busy"); }), []);
  assert.deepEqual(await look([[{ findings: [] }, { kind: "park", osm: "relation/1" }]], () => assert.fail("a park isn't asked about")), []);
});

test("a pull request that changes hundreds of places and adds one can be asked about the new one alone", () => {
  const changed = ["places/aa/old", "places/bb/new"], onMain = (p) => p.endsWith("old");
  assert.deepEqual(placesToCheck(changed, true, onMain), ["places/bb/new"]);
  assert.deepEqual(placesToCheck(changed, false, onMain), changed);
});
