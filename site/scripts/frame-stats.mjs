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

/**
 * Whether the second list is really slower: the middle pair took at least a tenth and `least` milliseconds longer, and four of five pairs agree.
 * Two copies of one version stayed far below that on the Mac mini.
 */
export function slower(base, head, least = 1) {
  const pairs = paired(base, head);
  return middle(pairs) >= 0.1 && middle(head.map((n, i) => n - base[i])) >= least && pairs.filter((n) => n > 0).length >= pairs.length * 0.8;
}
