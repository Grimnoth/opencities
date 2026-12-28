/** The sums behind frames.mjs. Nothing here touches a browser or a file. */
const sorted = (list) => [...list].sort((a, b) => a - b);
/** The value that `share` of the list stays under. With an even number of values the middle is the upper one. */
export const percentile = (list, share) => sorted(list)[Math.min(list.length - 1, Math.floor(list.length * share))];
export const middle = (list) => percentile(list, 0.5);
export const round = (n, d = 2) => +n.toFixed(d);
/** How far the runs of one number are apart, as a share of their middle. */
export const spread = (list) => { const mid = middle(list); return mid ? (Math.max(...list) - Math.min(...list)) / mid : 0; };

/** How much each run changed against its partner: -0.2 is 20% less time. */
export function paired(base, head) {
  if (!base.length || base.length !== head.length) throw Error("Both sides need the same number of runs.");
  if (![...base, ...head].every((n) => Number.isFinite(n) && n > 0)) throw Error("Every time must be a positive number.");
  return head.map((n, i) => n / base[i] - 1);
}

export const PAIRS = 7, BELIEVED = 0.2;
/**
 * What seven pairs, and seven more to confirm them, say about one part of the route. Each list holds one time for each run,
 * such as `visits.map((v) => v.parts.turn.middle)` from the file that frames.mjs writes.
 * "faster": the middle pair of the first test took at least 20% less time, or every pair was faster in both tests.
 * "hold": every pair was slower in both tests, however little. "noise": anything else.
 */
export function verdict(base, head, repeatBase, repeatHead) {
  if (![base, head, repeatBase, repeatHead].every((list) => Array.isArray(list) && list.length === PAIRS)) throw Error(`Each list needs ${PAIRS} runs.`);
  const first = paired(base, head), both = [...first, ...paired(repeatBase, repeatHead)];
  // The tiny allowance is for rounding: exactly 20% less must count.
  if (middle(first) <= -BELIEVED + 1e-9 || both.every((n) => n < 0)) return "faster";
  return both.every((n) => n > 0) ? "hold" : "noise";
}
