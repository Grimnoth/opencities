import { REPO } from "./brand.ts";
import type { Machine, Snapshot, Timing } from "./dashboard.ts";

// The daily rounds of /dev/metrics. They are kept on the branch `measurements` of our repository, as `timings.json` and `realism.json` in the shape of the files in src/data,
// so that a new round shows within an hour and needs no pull request and no release. The files in src/data hold the rounds from before that, and all there is when the branch can't be read.

const BRANCH = `${REPO.replace("github.com", "raw.githubusercontent.com")}/measurements/`;
const DAY = /^\d{4}-\d{2}-\d{2}$/, text = (x: unknown): x is string => typeof x === "string" && x.length > 0, count = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x) && x >= 0;
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);

const isTiming = (x: unknown): x is Timing => { const t = (x ?? {}) as Timing; return text(t.place) && ["open", "frame", "freeze"].includes(t.metric) && count(t.value) && text(t.machine) && DAY.test(t.date) && text(t.commit) && count(t.runs) && (t.each === undefined || (Array.isArray(t.each) && t.each.every(count))); };
const isSnapshot = (x: unknown): x is Snapshot => { const s = (x ?? {}) as Snapshot; return DAY.test(s.date) && text(s.judge) && Array.isArray(s.landmarks) && s.landmarks.length > 0 && s.landmarks.every((m) => text(m?.place) && text(m.id) && text(m.name) && count(m.score) && m.score <= 100); };

/** The rounds of the build and the newer ones together. One that isn't whole is left out, so a mistake on the branch can't break the page. The branch wins over the build about the same day. */
export function join(built: { timings: Timing[]; machines: Record<string, Machine> }, snapshots: Snapshot[], newTimings: unknown, newRealism: unknown) {
  const timing = (t: Timing) => [t.place, t.metric, t.machine, t.date].join(" ");
  return {
    machines: built.machines,
    timings: [...new Map([...built.timings, ...list((newTimings as { timings?: unknown } | null)?.timings).filter(isTiming)].map((t) => [timing(t), t])).values()],
    snapshots: [...new Map([...snapshots, ...list((newRealism as { snapshots?: unknown } | null)?.snapshots).filter(isSnapshot)].map((s) => [s.date, s])).values()],
  };
}

const read = async (name: string): Promise<unknown> => {
  try {
    const r = await fetch(BRANCH + name, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    // Before the first round there is no such file.
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } catch (e) { console.warn(`/dev/metrics: ${name}: ${(e as Error).message}`); return null; }
};
export const measured = async (built: { timings: Timing[]; machines: Record<string, Machine> }, snapshots: Snapshot[]) => join(built, snapshots, ...(await Promise.all([read("timings.json"), read("realism.json")]) as [unknown, unknown]));
