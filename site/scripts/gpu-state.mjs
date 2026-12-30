/** Notices when the M2's graphics chip was busy but stayed in a low power state while a visit was being timed, so its times may be slow. */
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const STATS = "/sys/devices/platform/soc/206400000.gpu/agx_stats";
/** Milliseconds between two readings, and how long without one is too long: anywhere in a visit, and in a timed part. */
const EVERY = 10, MOST = 2000, MOST_TIMED = 100;
/** In a timed part, this long without a reading, about one frame, could hide a low moment that matters. So it counts as low. */
const UNSEEN = 25;
/** The chip draws every frame of a flight. Totals that stand still this long there, or for all of a shorter one, can't tell work from rest. */
const STILL = 1000;
/**
 * How much low time spoils a timed part. In a flight it is any at all: one slower frame can move its p50 or p95, wherever it falls, and one visit can
 * turn a verdict that needs every pair to agree. In the opening it is only measured and logged, because the chip wakes from its rest there.
 * The rule for the opening is provisional. It rests on one run on Butter, on December 30, 2026, which stopped after 4 min 52 s: two warm-ups and three
 * tries of one side, all five low for about half of the opening or more. Look at it again once an identical pair has been compared.
 */
const spoils = ({ name, low }) => name !== "opens" && low > 0;

/** Low or unseen time, readings that only looked low or that nothing explained, or totals that told little: each may explain a number later, also when the visit is kept. */
const worthLogging = ({ low, doubt, still }) => low > 0 || doubt || still >= MOST_TIMED;
/** The chip may rest anywhere but in a flight, so elsewhere a reading is only low with new work of its own. */
const isLow = (reading, part) => part && part.name !== "opens" ? reading.lowIfDrawing : reading.low;

/** Reads lines such as "util1 99". Throws unless each is there exactly once. `busy` and `jobs` are running totals. */
export function parseStats(text) {
  const read = (name) => {
    const found = [...text.matchAll(new RegExp(`^[ \\t]*${name}[ \\t]+(\\d+)[ \\t]*$`, "gm"))];
    if (found.length !== 1) throw Error(`No single ${name} in agx_stats`);
    return Number(found[0][1]);
  };
  const util = read("util1"), pstate = read("pstate");
  if (util > 100) throw Error(`Impossible util1 in agx_stats: ${util}`);
  return { util, pstate, busy: read("busy_ns"), jobs: read("jobs") };
}

/** What the readings looked like in each part with a low one or with unseen time, and when the low ones came, for the log. */
function describe(readings, parts, began) {
  const seconds = (ms) => Math.round(ms - began) / 1000;
  const span = (list, read) => {
    const all = list.map(read), from = Math.min(...all), to = Math.max(...all);
    return from === to ? `${from}` : `${from} to ${to}`;
  };
  const whereIs = ({ from, to }) => {
    const before = parts.findLast((part) => part.from <= to);
    return !before ? "loading" : from <= (before.to ?? Infinity) ? before.name : `after ${before.name}`;
  };
  return [...Map.groupBy(readings, whereIs)].flatMap(([where, all]) => {
    const part = parts.find((p) => p.name === where), low = all.filter((r) => isLow(r, part)), late = low.filter((r) => !r.low).length;
    const looked = all.filter((r) => r.looksLow && !isLow(r, part)), rest = all.filter((r) => !r.looksLow && !isLow(r, part)), open = all.filter((r) => r.open);
    if (!low.length && !(part && worthLogging(part))) return [];
    const times = [];
    all.forEach((r, i) => { if (isLow(r, part)) i && isLow(all[i - 1], part) ? times.at(-1).push(r) : times.push([r]); });
    // Every time in a timed part, because those can change a number. The others may come by the hundred.
    const shown = part ? times : times.slice(0, 8), states = (list) => `util1 ${span(list, (r) => r.util)}, pstate ${span(list, (r) => r.pstate)}`;
    return `\n  ${where}: ${low.length} of ${all.length} readings low${late ? ` (${late} without new work yet)` : ""}${low.length ? `, ${states(low)}` : ""}`
      + (looked.length ? `; ${looked.length} looked low without new work, ${states(looked)}` : "")
      + (rest.length ? `; the others ${states(rest)}` : "")
      + (open.length ? `; ${open.length} of them slow, and no util1 came to say how busy` : "")
      + `; new work in ${all.filter((r) => r.worked).length}, ${Math.round(all.reduce((sum, r) => sum + r.newBusy, 0) / 1e6)} ms and ${all.reduce((sum, r) => sum + r.newJobs, 0)} jobs`
      + (low.length ? `; low at ${shown.map((t) => span(t, (r) => seconds(r.to))).join(", ")} s${times.length > shown.length ? ` and ${times.length - shown.length} more times` : ""}` : "");
  }).join("");
}

/**
 * Reads the chip's state during a visit and says whether it was low in a flight, which spoils the visit. In the opening that is normal, so it is only logged.
 * At rest agx_stats keeps its last values, which can look busy and low, so a reading is only low if the chip worked since the one before.
 * In a flight it draws every frame, and there the next util1 says whether a reading without new work was low, also when that comes after the flight.
 * The visit gets a function to call with a part's name when its clock starts, and with "" when it stops. It can hear about them late, so it also takes
 * when that was, on the clock of `now`. A time still to come is refused. Low readings anywhere else are only logged.
 * It returns at the first start or end after a part turns out to be spoiled, and the caller closes the whole browser before another attempt.
 * With `timed` false, as for a warm-up whose numbers nobody keeps, nothing is spoiled. Missing readings always throw.
 */
export async function watchGpu(visit, { read = () => readFileSync(STATS, "utf8"), now = () => performance.now(), name = "a visit", timed = true } = {}) {
  const began = now(), readings = [], waiting = [], parts = [], stop = Promise.withResolvers();
  let part, spoiled = false, over = false, problem;
  const fail = (e) => { problem ??= e; stop.resolve(); };
  const missing = (ms, where) => Error(`No GPU reading for ${Math.round(ms)} ms${where}`);
  const sample = () => {
    // A slow read could have seen the chip at any moment between these two.
    const from = now();
    try {
      const is = parseStats(read()), to = now(), before = readings.at(-1) ?? { ...is, from }, gap = to - before.from;
      const newBusy = is.busy - before.busy, newJobs = is.jobs - before.jobs, worked = newBusy > 0 || newJobs > 0, looksLow = is.util >= 95 && is.pstate <= 3;
      const reading = { ...is, from, to, newBusy, newJobs, worked, looksLow, low: looksLow && worked, lowIfDrawing: looksLow, open: false };
      readings.push(reading);
      if (gap >= MOST) fail(missing(gap, ""));
      // The driver sets util1 and then adds to busy_ns, or adds nothing if no queue was busy. Both are about the time since it last did, so also about the
      // readings in between. The time that it adds to busy_ns tells less: after a rest that holds the whole rest.
      if (newBusy > 0 || is.util !== before.util) {
        for (const r of waiting.splice(0)) {
          r.lowIfDrawing = r.low || is.util >= 95 && r.pstate <= 3;
          r.open = false;
        }
      } else {
        reading.open = is.pstate <= 3 && !looksLow;
        waiting.push(reading);
      }
    } catch (e) { fail(e); }
  };
  /** Nobody knows the state between two readings. It counts as low when either of them was low during this part, or when they are far apart. */
  const judge = (part) => {
    Object.assign(part, { low: 0, doubt: false, gap: 0, still: 0 });
    const wasLow = (r) => isLow(r, part) && r.to >= part.from && r.from <= part.to;
    let counted = part.from, moved = part.from;
    for (let i = 1; i < readings.length; i++) {
      const a = readings[i - 1], b = readings[i], from = Math.max(a.from, part.from), to = Math.min(b.to, part.to), inside = to - from;
      if (inside < 0) continue;
      if (inside > part.gap) [part.gap, part.gapAt] = [inside, from];
      if ((b.looksLow || b.open) && b.from <= part.to) part.doubt = true;
      // An opening may well rest, but a flight never does.
      if (part.name !== "opens" && (b.worked || b.to >= part.to)) part.still = Math.max(part.still, to - moved);
      if (b.worked) moved = Math.max(b.from, part.from);
      if (inside < UNSEEN && !wasLow(a) && !wasLow(b)) continue;
      part.low += to - Math.max(a.from, counted);
      counted = to;
    }
    if (!timed) return;
    if (part.gap >= MOST_TIMED) fail(missing(part.gap, ` (${part.name})`));
    else if (part.still >= Math.min(STILL, part.to - part.from)) fail(Error(`busy_ns and jobs stood still for ${Math.round(part.still)} ms (${part.name})`));
    else if (spoils(part)) stop.resolve(spoiled = true);
  };
  /**
   * A util1 can explain the last readings of a part long after its end, so every part that has ended is judged again. Only marks and a good end of the
   * visit lead here, never the timer: after an error on the page there are none, so a low chip can't turn that error into another attempt.
   */
  const judgeAll = () => { for (const p of parts) if (p.to !== undefined) judge(p); };
  const mark = (next, at = now()) => {
    if (over || spoiled || problem) return;
    sample();
    if (problem) return;
    const edge = part ? part.from : parts.at(-1)?.to ?? began;
    if (Boolean(next) === Boolean(part) || !(at >= edge && at <= readings.at(-1).to)) return fail(Error(`Timed parts out of order: "${next}" after "${part?.name ?? ""}", ${at - edge} ms later`));
    if (next) parts.push(part = { name: next, from: at, low: 0, doubt: false, gap: 0, still: 0 });
    else {
      part.to = at;
      part = undefined;
    }
    judgeAll();
  };
  const tenths = (ms) => Math.floor(ms * 10) / 10;
  const log = (state) => console.error(`GPU in ${name}: ${state}${parts.map((p) => (p.low ? `, low or unseen for about ${tenths(p.low)} of the ${tenths(p.to - p.from)} ms of ${p.name}` : "")
    + (p.low && p.gap >= UNSEEN ? ` with up to ${tenths(p.gap)} ms between readings, at ${Math.round(p.gapAt - began) / 1000} s` : "")
    + (p.still >= MOST_TIMED ? `, no new work for up to ${tenths(p.still)} ms of ${p.name}` : "")).join("")}${describe(readings, parts, began)}`);
  sample();
  const timer = setInterval(sample, EVERY);
  let result;
  try { result = await Promise.race([stop.promise, visit(mark)]); }
  catch (e) { log("the visit failed"); throw e; }
  finally { over = true; clearInterval(timer); }
  if (!spoiled && !problem) {
    sample();
    if (part || !parts.length) fail(Error(part ? `The end of ${part.name} is missing` : "No timed part was seen"));
    judgeAll();
  }
  if (problem) {
    log(problem.message);
    throw Error("Incomplete GPU sampling", { cause: problem });
  }
  if (spoiled) log("discarded");
  else if (readings.some((r) => r.low) || parts.some(worthLogging)) log(timed ? "kept" : "a warm-up, so not judged");
  return spoiled ? { lowState: true } : { ...result, lowState: false };
}

/** Retry only a GPU interruption, never a slow time. Stay in the same slot in the alternating pair. */
export async function pacedVisit(attempt, rest = sleep) {
  for (let i = 0; i < 3; i++) {
    await rest(10_000);
    const result = await attempt(watchGpu);
    if (result.lowState === false) return result;
    if (result.lowState !== true) throw Error("A visit has no GPU samples");
    console.error("GPU low or unseen while timing; discarded attempt", i + 1);
  }
  throw Error("GPU stayed low or unseen after two retries");
}

/** Was any of these visits flagged? Throws if one wasn't sampled. */
export function anyLowState(visits) {
  if (!visits.length || visits.some((v) => typeof v.lowState !== "boolean")) throw Error("A visit has no GPU samples");
  return visits.some((v) => v.lowState);
}
