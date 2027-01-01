import type { SceneData } from "./build.ts";
import type { Deck } from "./hills.ts";
import type { Rows, Spot, Squares } from "./squares.ts";

/** Lists of outlines and lines, and how many numbers each row has before its first corner. */
const LISTS = { green: 0, fields: 1, water: 0, roads: 1 } as const;
type Name = keyof typeof LISTS;
/** A map whose corners in these lists are written as changes from the one before. */
export type Packed<T> = T & { packed?: Name[]; floorSteps?: true };

/** Older viewers still read base-packed or base. Preload, main map and neighbors must ask for the same file. */
export const baseOf = (plan: Pick<Squares, "packed" | "floorSteps">) => plan.floorSteps ? "base-steps" : plan.packed ? "base-packed" : "base";

// Walkable strips start with a width, then triples of east, north and height.
// Subtract only integers. Five decimal places cover the finest Portland strips.
const SCALE = 100_000;
export function floorSteps(floors: Deck[]): Deck[] | undefined {
  if (!floors.length) return;
  const last = [0, 0, 0], steps: Deck[] = [];
  for (const row of floors) {
    if (row.length < 7 || (row.length - 1) % 3) return;
    const step: Deck = [row[0]];
    for (let i = 1; i < row.length; i++) {
      const axis = (i - 1) % 3, value = Math.round(row[i] * SCALE), change = value - last[axis];
      if (!Number.isSafeInteger(value) || !Number.isSafeInteger(change) || value / SCALE !== row[i]) return;
      step.push(change);
      last[axis] = value;
    }
    steps.push(step);
  }
  return steps;
}

const walk = (rows: number[][], from: number, back: boolean) => {
  let x = 0, y = 0;
  return rows.map((row) => {
    const out = row.slice();
    for (let i = from; i + 1 < row.length; i += 2) {
      if (back) { x = out[i] += x; y = out[i + 1] += y; } else { out[i] -= x; out[i + 1] -= y; x = row[i]; y = row[i + 1]; }
    }
    return out;
  });
};

/** Writes corners as changes from the one before, across the whole list. The numbers are the same after unpacking, and compress to about half. A list with anything but whole numbers stays as it is. */
export function pack<T extends Partial<Pick<SceneData, Name>>>(data: T): Packed<T> {
  const out: Packed<T> = { ...data }, done: Name[] = [];
  for (const name of Object.keys(LISTS) as Name[]) {
    const rows = data[name] as number[][] | undefined, from = LISTS[name];
    if (!rows?.length || !rows.every((r) => (r.length - from) % 2 === 0 && r.slice(from).every(Number.isSafeInteger))) continue;
    (out as Record<Name, unknown>)[name] = walk(rows, from, false);
    done.push(name);
  }
  if (done.length) out.packed = done;
  return out;
}

/** The map as it was before `pack`. */
export function unpack<T extends Partial<Pick<SceneData, Name | "floors">>>(data: Packed<T>): T {
  if (!data?.packed && !data?.floorSteps) return data;
  const { packed, floorSteps, ...rest } = data, out = rest as unknown as T;
  if (floorSteps && data.floors) {
    const last = [0, 0, 0];
    out.floors = data.floors.map(([width, ...steps]): Deck => {
      for (let i = 0; i < steps.length; i++) steps[i] = (last[i % 3] += steps[i]) / SCALE;
      return [width, ...steps];
    });
  }
  for (const name of packed ?? []) if (name in LISTS) (out as Record<Name, unknown>)[name] = walk(data[name] as number[][], LISTS[name], true);
  return out;
}

/** A square written as changes from the one before: outlines, the corners of its landmarks' triangles, and the numbers and ids of its buildings. `packed` says which of its lists are, and `fine` which of those count in hundredths. */
export type PackedRows = Rows & { packed?: ("b" | "p" | "t" | "m")[]; fine?: ("p" | "t")[] };
/** For a building, a section and a pitched roof: how many numbers come before its first corner, where its building's number is and where its id is. */
const OUTLINES = { b: [3, 0, 1], p: [10, 8, 9], t: [10, 8, 9] } as const;
type Shape = keyof typeof OUTLINES;
type Outlines = Record<Shape, (number | string | null)[][]>;
const WAY = /^w[1-9]\d{0,14}$/;

/** Writes one square in about two thirds of the space. The numbers are the same after unpacking. */
export function packRows(rows: Rows): PackedRows {
  const out: PackedRows = { ...rows }, done: NonNullable<PackedRows["packed"]> = [], fine: NonNullable<PackedRows["fine"]> = [];
  for (const name of ["b", "p", "t"] as const) {
    const list = (rows as unknown as Outlines)[name], [from, nth, id] = OUTLINES[name], corners = (test: (v: number) => boolean) => list.every((r) => r.length % 2 === from % 2 && (r.slice(from) as number[]).every(test));
    if (!list.length || !list.every((r) => Number.isSafeInteger(r[nth]))) continue;
    const whole = corners(Number.isSafeInteger), by = whole ? 1 : 100;
    // Detailed houses are drawn to the centimeter.
    if (!whole && (name === "b" || !corners((v) => Number.isFinite(v) && Math.abs(v) < 1e9 && Math.round(v * 100) / 100 === v))) continue;
    let x = 0, y = 0, number = 0, way = 0;
    (out as unknown as Outlines)[name] = list.map((row) => {
      const r = row.slice();
      r[nth] = (row[nth] as number) - number; number = row[nth] as number;
      // A number is a way, counted from the last one. 0 is that same way again, so a building without an id gets null.
      if (row[id] === 0) r[id] = null;
      else if (WAY.test(row[id] as string)) { const own = Number((row[id] as string).slice(1)); r[id] = own - way; way = own; }
      for (let i = from; i < row.length; i += 2) { const a = Math.round((row[i] as number) * by), b = Math.round((row[i + 1] as number) * by); r[i] = a - x; r[i + 1] = b - y; x = a; y = b; }
      return r;
    });
    done.push(name);
    if (!whole) fine.push(name as "p" | "t");
  }
  if (rows.m?.length && rows.m.every(([, m]) => m.faces.every(([, , ...c]) => c.every(Number.isSafeInteger)))) {
    out.m = rows.m.map(([index, m]) => {
      let last = 0;
      return [index, { ...m, faces: m.faces.map(([color, kind, ...c]) => [color, kind, ...c.map((v) => { const step = v - last; last = v; return step; })]) as typeof m.faces }];
    });
    done.push("m");
  }
  if (done.length) out.packed = done;
  if (fine.length) out.fine = fine;
  return out;
}

/** The square as it was before `packRows`. It changes the list it was given, which is quicker than a copy. */
export function unpackRows(rows: PackedRows): Rows {
  if (!rows?.packed) return rows;
  for (const name of rows.packed) {
    if (name === "m") for (const [, m] of rows.m ?? []) {
      let last = 0;
      for (const face of m.faces as unknown as number[][]) for (let i = 2; i < face.length; i++) last = face[i] += last;
    } else if (name in OUTLINES) {
      const [from, nth, id] = OUTLINES[name], fine = rows.fine?.includes(name as "p" | "t");
      let x = 0, y = 0, number = 0, way = 0, key = "";
      for (const row of (rows as unknown as Outlines)[name]) {
        number = row[nth] = (row[nth] as number) + number;
        const own = row[id];
        if (own === null) row[id] = 0; else if (typeof own === "number") { if (own || !key) key = `w${(way += own)}`; row[id] = key; }
        if (fine) for (let i = from; i < row.length; i += 2) { row[i] = (x += row[i] as number) / 100; row[i + 1] = (y += row[i + 1] as number) / 100; }
        else for (let i = from; i < row.length; i += 2) { x = row[i] = (row[i] as number) + x; y = row[i + 1] = (row[i + 1] as number) + y; }
      }
    }
  }
  delete rows.packed;
  delete rows.fine;
  return rows;
}

/** The smallest file of a square, without `.json`. Places made before `-steps` files have `-packed` ones. */
export const fileOf = (s: Spot) => `${s.key}${s.steps ? "-steps" : s.packed ? "-packed" : ""}`;
/** Reads squares by name, each from its smallest file. */
export function squaresFrom(spots: Spot[], get: (name: string) => Promise<PackedRows>) {
  const names = new Map(spots.map((s) => [s.key, fileOf(s)]));
  return (key: string): Promise<Rows> => get(names.get(key) ?? key).then(unpackRows);
}
