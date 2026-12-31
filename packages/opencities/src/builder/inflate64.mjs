// Unpacks "Deflate64", the way that Windows packs large zip files (method 9). Node only knows the older Deflate.
// The two differ in three places: a repeat can reach back 64 KB, two more distances exist, and the longest length says how long it is in 16 bits.
const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 3], LENGTH_MORE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 16];
const FAR = [1, 2], FAR_MORE = [0, 0];
for (let more = 0; more < 15; more++) for (let i = 0; i < 2; i++) { FAR.push(FAR.at(-1) + 2 ** FAR_MORE.at(-1)); FAR_MORE.push(more); }
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A table that gives the symbol and its length for the next `wide` bits, from the length of each symbol's code. */
function tableOf(lengths) {
  const wide = Math.max(1, ...lengths), table = new Uint32Array(1 << wide), count = new Uint16Array(17), next = new Uint16Array(17);
  for (const l of lengths) if (l) count[l]++;
  for (let l = 1, code = 0; l <= 16; l++) { code = (code + (l > 1 ? count[l - 1] : 0)) << 1; next[l] = code; }
  lengths.forEach((l, symbol) => {
    if (!l) return;
    // Codes stand in the file with their first bit lowest.
    let code = next[l]++, turned = 0;
    for (let i = 0; i < l; i++) { turned = (turned << 1) | (code & 1); code >>= 1; }
    for (let i = turned; i < table.length; i += 1 << l) table[i] = (symbol << 5) | l;
  });
  return { table, wide };
}
const PLAIN = tableOf(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))), PLAIN_FAR = tableOf(Array(32).fill(5));

/** The bytes inside a packed piece. `size` is how many there should be, as the zip's list says. */
export function inflate64(b, size) {
  const out = Buffer.allocUnsafe(size);
  let at = 0, held = 0, have = 0, n = 0;
  const bits = (k) => {
    if (!k) return 0;
    while (have < k) { held |= (b[at++] ?? 0) << have; have += 8; }
    const v = held & ((1 << k) - 1);
    held >>>= k; have -= k;
    return v;
  };
  /** Reading ahead goes past the end by a few bits. Using bits from there means that the end is missing. */
  const allThere = () => { if (at - (have >> 3) > b.length) throw new Error("The packed file arrived cut off"); };
  const symbol = ({ table, wide }) => {
    while (have < wide) { held |= (b[at++] ?? 0) << have; have += 8; }
    const v = table[held & ((1 << wide) - 1)], l = v & 31;
    if (!l) throw new Error("The packed file is damaged");
    held >>>= l; have -= l;
    return v >>> 5;
  };
  for (let last = 0; !last; ) {
    last = bits(1);
    const kind = bits(2);
    if (kind === 0) {
      // Whole bytes that were read ahead belong to what follows.
      bits(have % 8);
      const long = bits(16), turned = bits(16);
      at -= have / 8; held = 0; have = 0;
      // The length stands there twice, the second time with every bit turned around.
      if (at + long > b.length) throw new Error("The packed file arrived cut off");
      if ((long ^ turned) !== 0xffff) throw new Error("The packed file is damaged");
      if (n + long > size) throw new Error("The packed file is longer than its list says");
      b.copy(out, n, at, at + long); at += long; n += long;
      continue;
    }
    if (kind === 3) throw new Error("The packed file is damaged");
    let words = PLAIN, fars = PLAIN_FAR;
    if (kind === 2) {
      const a = bits(5) + 257, c = bits(5) + 1, few = bits(4) + 4, short = Array(19).fill(0), all = [];
      for (let i = 0; i < few; i++) short[ORDER[i]] = bits(3);
      const table = tableOf(short);
      while (all.length < a + c) { const v = symbol(table); if (v < 16) all.push(v); else { const same = v === 16 ? all.at(-1) : 0, many = v === 16 ? 3 + bits(2) : v === 17 ? 3 + bits(3) : 11 + bits(7); for (let i = 0; i < many; i++) all.push(same); } }
      words = tableOf(all.slice(0, a)); fars = tableOf(all.slice(a, a + c));
    }
    for (;;) {
      const v = symbol(words);
      if (v === 256) break;
      if (v < 256) { if (n >= size) throw new Error("The packed file is longer than its list says"); out[n++] = v; continue; }
      const long = LENGTH[v - 257] + bits(LENGTH_MORE[v - 257]), f = symbol(fars), from = n - FAR[f] - bits(FAR_MORE[f]);
      if (from < 0 || n + long > size) throw new Error("The packed file is damaged");
      for (let i = 0; i < long; i++) out[n + i] = out[from + i];
      n += long;
    }
    allThere();
  }
  if (n !== size) throw new Error("The packed file arrived cut off");
  return out;
}
