import assert from "node:assert/strict";
import { test } from "node:test";
import { joinNear, levelsOf, readFeature, readHeader, wallsOnly } from "../src/builder/eubucco.mjs";

/** Writes one FlatBuffer table: its list of field positions, then the table, then what the fields point to. */
function table(fields) {
  const list = Buffer.alloc(4 + fields.length * 2), body = [Buffer.alloc(4)], tail = [];
  let at = 4;
  const later = [];
  fields.forEach((f, i) => {
    if (f === null) return;
    list.writeUInt16LE(at, 4 + i * 2);
    if (f.points) { later.push([at, f.points]); body.push(Buffer.alloc(4)); at += 4; } else { body.push(f); at += f.length; }
  });
  list.writeUInt16LE(list.length, 0);
  list.writeUInt16LE(at, 2);
  const out = Buffer.concat(body);
  out.writeInt32LE(list.length, 0);
  let end = at;
  for (const [from, { bytes, start }] of later) { out.writeUInt32LE(end + start - from, from); tail.push(bytes); end += bytes.length; }
  return { bytes: Buffer.concat([list, out, ...tail]), start: list.length };
}
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }, f64 = (n) => { const b = Buffer.alloc(8); b.writeDoubleLE(n); return b; };
const vector = (n, bytes) => ({ points: { bytes: Buffer.concat([u32(n), bytes]), start: 0 } });
const root = ({ bytes, start }) => Buffer.concat([u32(bytes.length + 4), u32(start + 4), bytes]);

test("a building gives its outer ring and its columns", () => {
  const corners = [8.1, 51.8, 8.2, 51.8, 8.2, 51.9, 8.1, 51.8], shape = table([null, vector(8, Buffer.concat(corners.map(f64)))]);
  const id = Buffer.from("DENW54"), values = Buffer.concat([Buffer.from([0, 0]), u32(6), id, Buffer.from([1, 0]), f64(4.61)]);
  const b = root(table([{ points: shape }, vector(values.length, values)]));
  const q = readFeature(b, 0, [{ name: "id_source", type: 11 }, { name: "height", type: 10 }]);
  assert.deepEqual(q, { ring: [[8.1, 51.8], [8.2, 51.8], [8.2, 51.9], [8.1, 51.8]], id_source: "DENW54", height: 4.61 });
});

test("the header says how many buildings there are and what is known of each", () => {
  const count = Buffer.alloc(8), text = (s) => vector(s.length, Buffer.from(s)), column = table([text("height"), Buffer.from([10])]);
  count.writeBigUInt64LE(43644887n);
  const columns = { bytes: Buffer.concat([u32(1), u32(4 + column.start), column.bytes]), start: 0 };
  const b = Buffer.concat([Buffer.alloc(8), root(table([null, null, null, null, null, null, null, { points: columns }, count, Buffer.from([16, 0])]))]);
  assert.deepEqual(readHeader(b), { count: 43644887, size: 16, columns: [{ name: "height", type: 10 }], end: b.length });
});

test("the index lists its root first and its leaves last", () => {
  assert.deepEqual(levelsOf(40, 16), [[4, 44], [1, 4], [0, 1]]);
  assert.deepEqual(levelsOf(1, 16), [[0, 1]]);
  assert.throws(() => levelsOf(40, 1), /another form/);
});

test("pieces that are close together are asked for at once", () => {
  assert.deepEqual(joinNear([[0, 10], [12, 20], [15, 18], [90, 95]], 5), [[0, 20], [90, 95]]);
});

test("the height of the walls never counts as the building's height", () => {
  assert.equal(wallsOnly({}, [], 4.6).eaves, 4.6);
  assert.equal(wallsOnly({}, [], 4.6).rise, undefined);
});
