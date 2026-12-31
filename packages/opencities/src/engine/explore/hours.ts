import type { Shop, ShopCard } from "./shops.ts";

/** Reads the common ways OpenStreetMap writes opening hours. Anything else gives null, so nothing is claimed that isn't certain. By zhou-boxuan. */
export type Span = [open: number, close: number];
/** Minutes after midnight for each day, Monday first. Closing after midnight goes past 1440. */
export type Week = Span[][];
/** Whether it is open now, and when that changes: the minute of the day, and how many days ahead. No minute means it is always open. */
export type State = { open: boolean; at?: number; days?: number };

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], DAY = 1440;
const D = "(?:Mo|Tu|We|Th|Fr|Sa|Su)", LIST = `${D}(?:\\s*-\\s*${D})?(?:\\s*,\\s*${D}(?:\\s*-\\s*${D})?)*`, T = "\\d{1,2}:\\d{2}", TIMES = `${T}\\s*-\\s*${T}(?:\\s*,\\s*${T}\\s*-\\s*${T})*`;
const RULE = new RegExp(`^(${LIST})?\\s*:?\\s*(${TIMES}|off|closed|24/7)$`, "i");

/** A comma can also start a new rule, as in "Mo-Fr 08:00-17:00, Sa 09:00-12:00". It adds to the hours before it, where one after a semicolon replaces them. */
const NEXT = new RegExp(`(${T})\\s*,\\s*(?=${D}|PH|SH)`, "g");

const minutes = (t: string) => { const [h, m] = t.split(":").map(Number); return h <= 28 && m < 60 ? h * 60 + m : NaN; };
/** More hours for a day. They take the place of any they overlap. */
const added = (day: Span[], more: Span[]) => [...day.filter(([a, b]) => !more.some(([c, d]) => a < d && c < b)), ...more].sort((x, y) => x[0] - y[0]);
export function readHours(text?: string): Week | null {
  if (!text) return null;
  const week: Week = DAYS.map(() => []);
  for (const raw of text.replace(/[–—]/g, "-").replace(NEXT, "$1;+").split(";")) {
    const more = raw[0] === "+", rule = raw.slice(more ? 1 : 0).trim();
    // Holidays are left out, because this can't know which days they are.
    if (!rule || /^(PH|SH)(,\s*(PH|SH))?\s+\S+$/i.test(rule)) continue;
    const m = rule.replace(/\s*,?\s*PH\b\s*,?/, (s) => (/,/.test(s) ? " " : s)).replace(/\s+/g, " ").trim().match(RULE);
    if (!m) return null;
    const on = new Set<number>();
    if (!m[1]) DAYS.forEach((_, i) => on.add(i));
    else for (const part of m[1].split(",")) {
      const [a, b = a] = part.split("-").map((d) => DAYS.findIndex((x) => x.toLowerCase() === d.trim().toLowerCase()));
      for (let i = a; ; i = (i + 1) % 7) { on.add(i); if (i === b) break; }
    }
    const spans: Span[] = [];
    if (m[2] === "24/7") spans.push([0, DAY]);
    else if (!/^(off|closed)$/i.test(m[2])) for (const s of m[2].split(",")) {
      const [open, shut] = s.split("-").map((t) => minutes(t.trim()));
      if (Number.isNaN(open) || Number.isNaN(shut)) return null;
      spans.push([open, shut <= open ? shut + DAY : shut]);
    }
    for (const d of on) week[d] = more && spans.length ? added(week[d], spans) : spans;
  }
  return week.some((d) => d.length) ? week : null;
}

/** The day, Monday first, and the minute there now. */
export function nowIn(zone: string, date = new Date()): [day: number, minute: number] {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date).map((x) => [x.type, x.value]));
  return [DAYS.findIndex((d) => p.weekday.startsWith(d)), Number(p.hour) * 60 + Number(p.minute)];
}
export function openNow(week: Week, [day, minute]: [number, number]): State {
  // Count from today's midnight, including yesterday's late hours and the next full week.
  const spans: Span[] = [];
  for (let days = -1; days <= 7; days++) for (const [a, b] of week[(day + days + 7) % 7]) {
    if (b + days * DAY > minute) spans.push([a + days * DAY, b + days * DAY]);
  }
  // Touching or overlapping spans keep the shop open until the first gap.
  let until = minute;
  for (const [a, b] of spans.sort((x, y) => x[0] - y[0])) {
    if (a > until) return until === minute ? { open: false, at: a % DAY, days: Math.floor(a / DAY) } : { open: true, at: until % DAY };
    until = Math.max(until, b);
  }
  return { open: until > minute };
}
/** What someone reads about a shop, with whether it is open there now. */
export function cardOf(shop: Shop, zone: string, week = readHours(shop.hours)): ShopCard {
  const now = nowIn(zone);
  return { ...shop, week, now: week && openNow(week, now), day: now[0] };
}
