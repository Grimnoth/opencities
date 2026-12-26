import type { SceneData } from "./build.ts";
import type { Rows, Spot } from "./squares.ts";

/** Lists of outlines and lines, and how many numbers each row has before its first corner. */
const LISTS = { green: 0, fields: 1, water: 0, roads: 1 } as const;
type Name = keyof typeof LISTS;
/** A map whose corners in these lists are written as changes from the one before. */
export type Packed<T> = T & { packed?: Name[] };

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
export function unpack<T extends Partial<Pick<SceneData, Name>>>(data: Packed<T>): T {
  if (!data?.packed) return data;
  const { packed, ...rest } = data, out = rest as unknown as T;
  for (const name of packed) if (name in LISTS) (out as Record<Name, unknown>)[name] = walk(data[name] as number[][], LISTS[name], true);
  return out;
}

/** A square whose outlines, and the corners of its landmarks' triangles, are written as changes from the one before. `packed` says which of its lists are. */
export type PackedRows = Rows & { packed?: ("b" | "t" | "m")[] };
/** How many numbers a building and a pitched roof have before their first corner. */
const OUTLINES = { b: 3, t: 10 } as const;
type Outlines = Record<"b" | "t", number[][]>;

/** Writes one square in less than two thirds of the space where it holds plain buildings or landmarks. The sections of detailed houses stay, because their windows repeat and already compress well. */
export function packRows(rows: Rows): PackedRows {
  const out: PackedRows = { ...rows }, done: NonNullable<PackedRows["packed"]> = [];
  for (const name of ["b", "t"] as const) {
    const list = (rows as unknown as Outlines)[name], from = OUTLINES[name];
    if (!list.length || !list.every((r) => r.slice(from).every(Number.isSafeInteger))) continue;
    (out as unknown as Outlines)[name] = walk(list, from, false);
    done.push(name);
  }
  if (rows.m?.length && rows.m.every(([, m]) => m.faces.every(([, , ...c]) => c.every(Number.isSafeInteger)))) {
    out.m = rows.m.map(([index, m]) => {
      let last = 0;
      return [index, { ...m, faces: m.faces.map(([color, kind, ...c]) => [color, kind, ...c.map((v) => { const step = v - last; last = v; return step; })]) as typeof m.faces }];
    });
    done.push("m");
  }
  if (done.length) out.packed = done;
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
      let x = 0, y = 0;
      for (const row of (rows as unknown as Outlines)[name]) for (let i = OUTLINES[name]; i + 1 < row.length; i += 2) { x = row[i] += x; y = row[i + 1] += y; }
    }
  }
  delete rows.packed;
  return rows;
}

/** Reads squares by name, each from its smaller file where it has one. */
export function squaresFrom(spots: Spot[], get: (name: string) => Promise<PackedRows>) {
  const small = new Set(spots.flatMap((s) => (s.packed ? [s.key] : [])));
  return (key: string): Promise<Rows> => get(small.has(key) ? `${key}-packed` : key).then(unpackRows);
}
