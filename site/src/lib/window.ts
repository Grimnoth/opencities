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
 * The change of a series over a window. `higher` says which way is better, or null when neither is.
 * `count` is for a count that grows with every place added. It is known at every moment, so its window ends now. It was 0 before its first point, and with no new point it simply didn't change.
 * Other series are measured in rounds. Their window ends at the latest round, so a day compares it with the round of the day before at any hour, also before today's.
 * Without a round before the window there is no change to show, and one from more than twice the window ago is too old: the change could have come any time since.
 * When the latest round is itself that old, nothing new was measured.
 */
export function change(series: Point[], w: Window, now: Date, higher: boolean | null, count = false): Change {
  if (!series.length || (!count && series.length === 1)) return { kind: "none" };
  const last = series.at(-1)!, span = DAYS_IN[w] * DAY;
  if (!count && timeOf(last.day) < now.getTime() - 2 * span) return { kind: "same", since: last.day };
  const until = (count ? now.getTime() : timeOf(last.day)) - span, base = w === "all" ? (count ? undefined : series[0]) : series.findLast((p) => timeOf(p.day) <= until);
  if (!count && (!base || (w !== "all" && timeOf(base.day) < until - span))) return { kind: "none" };
  const { day: since, value: from } = base ?? { day: series[0].day, value: 0 }, diff = last.value - from;
  return { kind: "diff", since, from, diff, pct: from > 0 ? (diff / from) * 100 : null, better: higher === null || diff === 0 ? null : diff > 0 === higher };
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
