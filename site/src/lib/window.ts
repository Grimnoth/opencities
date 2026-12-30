// The windows of time on /dev/metrics and how a number changed over one. Nothing here reads files, so the page's buttons can use it in the browser.

export const WINDOWS = ["1d", "7d", "30d", "all"] as const;
export type Window = (typeof WINDOWS)[number];
/** The window in the address, or a day when there is none. */
export const windowOf = (w: unknown): Window => (WINDOWS as readonly unknown[]).includes(w) ? (w as Window) : "1d";
export const DAYS_IN: Record<Window, number> = { "1d": 1, "7d": 7, "30d": 30, all: Infinity };
/** The window after this one, to offer when this one has nothing in it. */
export const wider = (w: Window): Window | null => WINDOWS[WINDOWS.indexOf(w) + 1] ?? null;

/** A measurement: when, as a day or a moment in UTC, and its value. A day counts from its start. */
export type Point = { day: string; value: number };
/** How a number changed over a window. `none`: nothing was measured before the window began. `same`: nothing was measured since `since`. */
export type Change = { kind: "none" } | { kind: "same"; since: string } | { kind: "diff"; since: string; from: number; diff: number; pct: number | null; better: boolean | null };

const DAY = 86_400_000;
export const dayOf = (iso: string) => iso.slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day.slice(0, 10)}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** A moment or a day as milliseconds, so that differently written times compare right. A day counts from its start. */
export const timeOf = (s: string) => Date.parse(s.length > 10 ? s : `${s}T00:00:00Z`);
/** When a window began. */
export const startOf = (w: Window, now: Date) => w === "all" ? "" : new Date(now.getTime() - DAYS_IN[w] * DAY).toISOString();

/**
 * The change of a series over a window: from the latest measurement made before the window began to the latest one.
 * `higher` says which way is better, or null when neither is.
 * `count` is for a count that grows with every place added: it was 0 before its first point, and with no new point it simply didn't change.
 * Other series are measurements, so without one before the window there is no change to show, and without a newer one nothing new was measured.
 * A measurement older than twice the window is too old to compare with: the change could have come any time since.
 */
export function change(series: Point[], w: Window, now: Date, higher: boolean | null, count = false): Change {
  if (!series.length) return { kind: "none" };
  const last = series.at(-1)!, until = w === "all" ? -Infinity : now.getTime() - DAYS_IN[w] * DAY;
  let base: Point | undefined = w === "all" ? (count ? undefined : series[0]) : series.findLast((p) => timeOf(p.day) <= until);
  if (!base && count) base = { day: series[0].day, value: 0 };
  if (!base) return { kind: "none" };
  if (base === last && !count) return series.length === 1 ? { kind: "none" } : { kind: "same", since: last.day };
  // A measurement long before the window can't say what changed within it: the change might have come any time since.
  if (!count && w !== "all" && timeOf(base.day) < until - DAYS_IN[w] * DAY) return { kind: "none" };
  const diff = last.value - base.value;
  return { kind: "diff", since: base.day, from: base.value, diff, pct: base.value > 0 ? (diff / base.value) * 100 : null, better: higher === null || diff === 0 ? null : diff > 0 === higher };
}

/** How far apart two readings of the same landmark can be from the judge alone. A smaller gain may be noise. */
export const NOISE = 15;
/** The limits in "Speed" in BUILDING.md that a timing is held to, in milliseconds. */
export const OPENS_WITHIN = 2000, FREEZES_UNDER = 200;

/** One bar of a histogram: the values from `from` up to, but not including, `to`. */
export type Bin = { from: number; to: number; values: number[] };
/** How wide the bars are on a scale from 0 to `most`: 1, 2 or 5 times a power of ten, so that at most 30 fit. */
export function binWidth(most: number): number {
  // When nothing took any time, such as places that never froze, any width will do.
  if (!(most > 0)) return 1;
  const ten = 10 ** Math.floor(Math.log10(most / 30));
  return [1, 2, 5, 10].map((n) => n * ten).find((w) => most / w <= 30)!;
}
/** Sorts values into bars of one width from zero, without the empty ones. The last bar takes `max` itself, where the scale ends there. */
export function binsOf(values: number[], width: number, max = Infinity): Bin[] {
  const by = Map.groupBy([...values].sort((a, b) => a - b), (v) => Math.floor((v === max ? v - width : v) / width));
  return [...by].map(([i, vs]) => ({ from: i * width, to: (i + 1) * width, values: vs }));
}
