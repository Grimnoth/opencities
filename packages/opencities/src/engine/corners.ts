import * as THREE from "three";

/**
 * Collects the triangles of a whole city, storing each repeated corner once.
 * Use it for any shape drawn for every building: it takes about a quarter less memory than loose triangles, and looks the same.
 * `layout` names what a corner holds and how many numbers each takes, such as `{ position: 3, normal: 3 }`, and `back` is how many earlier corners to compare with.
 */
export function cornersOf(layout: Record<string, number>, back = 4) {
  const parts = Object.entries(layout), wide = parts.reduce((n, [, size]) => n + size, 0);
  let list = new Float32Array(wide * 4096), order = new Uint32Array(8192), corners = 0, used = 0;
  /** Where the next corner's numbers go. */
  let to = 0, k = 0;
  const room = () => {
    if ((corners + 1) * wide > list.length) { const more = new Float32Array(list.length * 2); more.set(list); list = more; }
    if (used === order.length) { const more = new Uint32Array(order.length * 2); more.set(order); order = more; }
  };
  /** Keeps the corner just written, or points at the same one among the last `far`. */
  const keep = (far: number) => {
    const own = list, at = corners * wide, x = own[at], y = own[at + 1], z = own[at + 2], last = Math.max(0, corners - far) * wide;
    for (let from = at - wide; from >= last; from -= wide) {
      if (own[from] !== x || own[from + 2] !== z || own[from + 1] !== y) continue;
      let j = 3;
      while (j < wide && own[from + j] === own[at + j]) j++;
      if (j === wide) return (order[used++] = from / wide);
    }
    return (order[used++] = corners++);
  };
  return {
    /** How many corners the triangles have so far. */
    used: () => used,
    /** Check only positions, discarding a bad shape without losing its neighbors in the batch. */
    checkpoint() {
      const first = corners, start = used;
      return function keepIfFinite() {
        for (let i = first * wide; i < corners * wide; i += wide) {
          if (Number.isFinite(list[i]) && Number.isFinite(list[i + 1]) && Number.isFinite(list[i + 2])) continue;
          corners = first;
          used = start;
          return false;
        }
        return true;
      };
    },
    start() {
      room();
      to = corners * wide;
      k = to;
    },
    /** A whole corner of a building at once: position, normal, wall, what it is about and its paint. Gives the corner's number. The same as `start`, `add` and `end`, and much faster. */
    put(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, about: readonly number[], paint?: readonly number[], far = back) {
      if ((corners + 1) * wide > list.length || used === order.length) room();
      const own = list, at = corners * wide;
      own[at] = x; own[at + 1] = y; own[at + 2] = z;
      own[at + 3] = nx; own[at + 4] = ny; own[at + 5] = nz;
      own[at + 6] = u; own[at + 7] = v;
      own[at + 8] = about[0]; own[at + 9] = about[1]; own[at + 10] = about[2]; own[at + 11] = about[3];
      if (paint) { own[at + 12] = paint[0]; own[at + 13] = paint[1]; own[at + 14] = paint[2]; }
      return keep(far);
    },
    /** A flat roof. `corner` puts one corner of its outline, and each is put only once. */
    cover(triangles: number[][], corner: (i: number) => number) {
      const seen: number[] = [];
      for (const triangle of triangles) for (const i of triangle) { if (seen[i] === undefined) seen[i] = corner(i); else this.again(seen[i]); }
    },
    /** Points at a corner that `put` gave, without looking for it. */
    again(corner: number) {
      if (used === order.length) room();
      order[used++] = corner;
    },
    add(a: number, b: number, c?: number, d?: number) {
      list[k++] = a;
      list[k++] = b;
      if (c !== undefined) list[k++] = c;
      if (d !== undefined) list[k++] = d;
    },
    /** Keeps the corner, or points at the same one if it was among the last few. A flat roof has as many corners as its outline, so it needs a longer look back. */
    end(far = back) { keep(far); },
    /** For the viewer, write the layout of `put` straight into the buffers that `compact` would make. */
    done(packed = false) {
      const g = new THREE.BufferGeometry();
      if (packed) {
        const position = new Float32Array(corners * 3), wall = new Float32Array(corners * 2);
        const turn = new Int16Array(corners * 4), low = new Float32Array(corners * 2);
        const paint = layout.aPaint ? new Uint8Array(corners * 4) : null;
        for (let i = 0, j = 0; i < corners; i++, j += wide) {
          position[3 * i] = list[j]; position[3 * i + 1] = list[j + 1]; position[3 * i + 2] = list[j + 2];
          wall[2 * i] = list[j + 6]; wall[2 * i + 1] = list[j + 7];
          turn[4 * i] = Math.round(list[j + 3] * 32767);
          turn[4 * i + 1] = Math.round(list[j + 4] * 32767);
          turn[4 * i + 2] = Math.round(list[j + 5] * 32767);
          turn[4 * i + 3] = list[j + 9] * 8 + list[j + 10];
          low[2 * i] = list[j + 8]; low[2 * i + 1] = list[j + 11];
          if (paint && list[j + 12] >= 0) {
            paint[4 * i] = Math.round(list[j + 12] * 255);
            paint[4 * i + 1] = Math.round(list[j + 13] * 255);
            paint[4 * i + 2] = Math.round(list[j + 14] * 255);
            paint[4 * i + 3] = 255;
          }
        }
        g.setAttribute("position", new THREE.BufferAttribute(position, 3));
        g.setAttribute("aWall", new THREE.BufferAttribute(wall, 2));
        if (paint) g.setAttribute("aPaint", new THREE.BufferAttribute(paint, 4, true));
        g.setAttribute("aTurn", new THREE.BufferAttribute(turn, 4, true));
        g.setAttribute("aLow", new THREE.BufferAttribute(low, 2));
        return g.setIndex(new THREE.BufferAttribute(corners < 65536 ? new Uint16Array(order.subarray(0, used)) : order.slice(0, used), 1));
      }
      let at = 0;
      for (const [name, size] of parts) {
        const own = new Float32Array(corners * size);
        for (let j = 0; j < size; j++) for (let i = j, from = at + j; i < own.length; i += size, from += wide) own[i] = list[from];
        g.setAttribute(name, new THREE.BufferAttribute(own, size));
        at += size;
      }
      return g.setIndex(new THREE.BufferAttribute(order.slice(0, used), 1));
    },
  };
}

/** The same shape in smaller numbers: 36 bytes a corner instead of 48, or 40 instead of 60 with paint. Positions, and what picks a wall's colors and windows, stay exact. `buildingVertex` in `shaders.ts` reads it. */
export function compact(g: THREE.BufferGeometry) {
  if (g.attributes.aTurn) return g;
  const count = g.attributes.position.count, normal = g.attributes.normal.array, about = g.attributes.aBuild.array, paint = g.attributes.aPaint?.array, order = g.index!.array;
  // Which way a wall faces, with its kind of wall and how much is known about it in the fourth number.
  const turn = new Int16Array(count * 4), low = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) turn[i * 4 + k] = Math.round(normal[i * 3 + k] * 32767);
    turn[i * 4 + 3] = about[i * 4 + 1] * 8 + about[i * 4 + 2];
    low[i * 2] = about[i * 4];
    low[i * 2 + 1] = about[i * 4 + 3];
  }
  g.deleteAttribute("normal");
  g.deleteAttribute("aBuild");
  g.setAttribute("aTurn", new THREE.BufferAttribute(turn, 4, true));
  g.setAttribute("aLow", new THREE.BufferAttribute(low, 2));
  if (paint) {
    const own = new Uint8Array(count * 4);
    for (let i = 0; i < count; i++) if (paint[i * 3] >= 0) { for (let k = 0; k < 3; k++) own[i * 4 + k] = Math.round(paint[i * 3 + k] * 255); own[i * 4 + 3] = 255; }
    g.setAttribute("aPaint", new THREE.BufferAttribute(own, 4, true));
  }
  if (count < 65536) g.setIndex(new THREE.BufferAttribute(new Uint16Array(order), 1));
  return g;
}

/** The box and the ball around a shape, as three.js works them out, but straight from the numbers. */
export function bounds(g: THREE.BufferGeometry) {
  const p = g.attributes.position.array, box = (g.boundingBox ??= new THREE.Box3()), ball = (g.boundingSphere ??= new THREE.Sphere());
  let [ax, ay, az, bx, by, bz] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], far = 0;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (x < ax) ax = x; if (x > bx) bx = x;
    if (y < ay) ay = y; if (y > by) by = y;
    if (z < az) az = z; if (z > bz) bz = z;
  }
  box.min.set(ax, ay, az);
  box.max.set(bx, by, bz);
  const { x: cx, y: cy, z: cz } = box.getCenter(ball.center);
  for (let i = 0; i < p.length; i += 3) { const dx = cx - p[i], dy = cy - p[i + 1], dz = cz - p[i + 2], d = dx * dx + dy * dy + dz * dz; if (d > far) far = d; }
  ball.radius = Math.sqrt(far);
  return g;
}

/** The same shape for another group of copies, which can add numbers of its own. The graphics chip keeps the corners only once. */
export function sameShape(shape: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry().setIndex(shape.index);
  for (const [name, a] of Object.entries(shape.attributes)) g.setAttribute(name, a);
  if (!shape.boundingSphere) shape.computeBoundingSphere();
  g.boundingSphere = shape.boundingSphere!.clone();
  return g;
}

/** Lets go of the page's copy of a shape once the graphics chip has its own. Whoever needs the corners later makes the shape again. */
export function letGo(g: THREE.BufferGeometry) {
  if (!g.boundingSphere) bounds(g);
  for (const a of [...Object.values(g.attributes), g.index] as (THREE.BufferAttribute | null)[]) a?.onUpload(function (this: THREE.BufferAttribute) { (this as { array: unknown }).array = null; });
  return g;
}
