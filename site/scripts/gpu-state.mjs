/** Notices when the M2's graphics chip was busy but stayed in a low power state during a visit, so its times may be slow. */
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const STATS = "/sys/devices/platform/soc/206400000.gpu/agx_stats";
const EVERY = 1000, ENOUGH = 6;

/** Reads "util1 99" and "pstate 3". Throws unless each is there exactly once. */
export function parseStats(text) {
  const read = (name) => {
    const found = [...text.matchAll(new RegExp(`^[ \\t]*${name}[ \\t]+(\\d+)[ \\t]*$`, "gm"))];
    if (found.length !== 1) throw Error(`No single ${name} in agx_stats`);
    return Number(found[0][1]);
  };
  const util = read("util1"), pstate = read("pstate");
  if (util > 100) throw Error(`Impossible util1 in agx_stats: ${util}`);
  return { util, pstate };
}

/** Return early on a sustained low state. The caller closes the whole browser before another attempt. */
export async function watchGpu(visit, { read = () => readFileSync(STATS, "utf8"), now = () => performance.now() } = {}) {
  let low = 0, last = now(), problem;
  const stop = Promise.withResolvers();
  const onTime = () => {
    const at = now();
    if (at - last >= 2 * EVERY) problem ??= Error(`No GPU sample for ${Math.round(at - last)} ms`);
    last = at;
  };
  const sample = () => {
    onTime();
    try {
      const { util, pstate } = parseStats(read());
      if (util >= 95 && pstate <= 3 && ++low === ENOUGH) stop.resolve({ lowState: true });
    } catch (e) { problem ??= e; }
    if (problem) stop.resolve();
  };
  sample();
  const timer = setInterval(sample, EVERY);
  let result;
  try { result = await Promise.race([stop.promise, visit()]); } finally { clearInterval(timer); }
  onTime();
  if (problem) throw Error("Incomplete GPU sampling", { cause: problem });
  return { ...result, lowState: low >= ENOUGH };
}

/** Retry only a GPU interruption, never a slow time. Stay in the same slot in the alternating pair. */
export async function pacedVisit(attempt, rest = sleep) {
  for (let i = 0; i < 3; i++) {
    await rest(10_000);
    const result = await attempt(watchGpu);
    if (result.lowState === false) return result;
    if (result.lowState !== true) throw Error("A visit has no GPU samples");
    console.error("Sustained low GPU state; discarded attempt", i + 1);
  }
  throw Error("GPU stayed low after two retries");
}

/** Was any of these visits flagged? Throws if one wasn't sampled. */
export function anyLowState(visits) {
  if (!visits.length || visits.some((v) => typeof v.lowState !== "boolean")) throw Error("A visit has no GPU samples");
  return visits.some((v) => v.lowState);
}
