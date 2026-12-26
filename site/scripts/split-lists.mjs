// Takes apart the lists that every new city used to add to, so each city can keep its own lines in its own file. Used by `npm run split`.

const START = "export const CITIES = [", END = "];";
/** `builder/records.mjs` as it was before each city had its own file: the lines above the list, its entries with the comments over them, and the lines below. Null if the list isn't there. */
export function readRecords(text) {
  const lines = text.split("\n"), from = lines.indexOf(START), to = lines.indexOf(END, from);
  if (from < 0 || to < 0) return null;
  const entries = [];
  let now = [];
  for (const line of lines.slice(from + 1, to)) {
    now.push(line);
    if (line === "  }," || /^  \{ .*\},$/.test(line)) { entries.push(now.join("\n")); now = []; }
  }
  if (now.some((l) => l.trim())) throw new Error(`The end of the list of cities can't be read: ${now[0]}`);
  return { head: lines.slice(0, from), entries, tail: lines.slice(to + 1) };
}
export const writeRecords = ({ head, entries, tail }) => [...head, START, ...entries, END, ...tail].join("\n");

/** Each name that the import lines bring in, and the file it comes from. */
export const importsOf = (lines) => new Map(lines.flatMap((l) => { const m = /^import \{ (.+) \} from "(.+)";$/.exec(l); return m ? m[1].split(", ").map((name) => [name, m[2]]) : []; }));
const code = (text) => text.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n").replace(/"(?:[^"\\\n]|\\.)*"/g, '""');
/** Whether code uses a name. The same word in a comment, a string or a field's own name doesn't count. */
export const uses = (text, name) => new RegExp(`(?<![\\w$])(?<!(?<!\\.\\.)\\.)${name.replace("$", "\\$")}(?![\\w$:])`).test(code(text));

/** One city's own file, from its entry in the old list. */
export function cityFile(entry, imports) {
  const lines = entry.split("\n").map((l) => l.replace(/^  /, "")), at = lines.findIndex((l) => l.startsWith("{")), needed = new Map();
  for (const [name, file] of imports) if (uses(entry, name)) needed.set(file, [...(needed.get(file) ?? []), name]);
  const top = [...needed].sort(([a], [b]) => (a < b ? -1 : 1)).map(([file, names]) => `import { ${names.join(", ")} } from "${file.replace(/^\.\//, "../")}";`);
  const body = [...lines.slice(0, at), `export default ${lines[at]}`, ...lines.slice(at + 1)].join("\n").replace(/,$/, ";");
  return `${top.length ? `${top.join("\n")}\n\n` : ""}${body}\n`;
}

/** The box of an entry, or null when it is a name that only running the code would tell. */
export const boxIn = (entry) => { const m = /\bbox: \[([^\]]+)\]/.exec(entry), box = m?.[1].split(",").map(Number); return box?.length === 4 && box.every(Number.isFinite) ? box : null; };
/** The place an entry is about: the one in its box that is closest to the middle, or the one its comment starts with. */
export function placeOf(entry, places) {
  const box = boxIn(entry);
  if (!box) return places.find((p) => entry.includes(p.name)) ?? null;
  const [s, w, n, e] = box, off = ({ center: [lat, lon] }) => Math.hypot(lat - (s + n) / 2, lon - (w + e) / 2);
  return places.filter(({ center: [lat, lon] }) => lat > s && lat < n && lon > w && lon < e).sort((a, b) => off(a) - off(b))[0] ?? null;
}

/** A Markdown list as blocks: each top bullet with the lines that belong to it. Lines before the first bullet, and any other text, are blocks of their own. */
export function blocksOf(lines) {
  const out = [];
  for (const l of lines) if (/^\s+\S/.test(l) && out.at(-1)?.startsWith("- ")) out[out.length - 1] += `\n${l}`; else out.push(l);
  return out;
}
const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/, [a-z]{2}$/, "").trim();
/** The place whose name a credit starts with. */
export const creditedIn = (block, places) => { const name = /^- \*\*([^*]+?):?\*\*/.exec(block)?.[1]; return (name && places.find((p) => plain(p.name) === plain(name.replace(/:$/, "")).replace(/ national park$/, "") || plain(p.name) === plain(name.replace(/:$/, "")))) || null; };

/** What a list gained: blocks that weren't there, and which old block each one replaces, if it starts with the same words. */
export function gained(before, after) {
  const had = new Set(before), has = new Set(after), start = (b) => /^- \*\*[^*]+\*\*/.exec(b)?.[0], gone = before.filter((b) => !has.has(b));
  return after.filter((b) => b.trim() && !had.has(b)).map((b) => ({ block: b, instead: gone.find((g) => start(g) && start(g) === start(b)) ?? null }));
}
