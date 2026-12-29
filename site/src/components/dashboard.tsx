"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Down, Read } from "@/components/dev";
import { T, useText } from "@/components/text";
import { fullName, placeIn, REPO, type Listed } from "@/lib/brand";
import { addressIn, localeOf, type Key, type Language } from "@/lib/language";
import { type Change, change, type Point, type Window, DAYS_IN, NOISE, OPENS_WITHIN, FREEZES_UNDER, WINDOWS, wider, windowOf } from "@/lib/window";
import type { Measure } from "@/lib/dashboard";
import type { dashboard } from "@/lib/dev";
import type { Flow, Flows, Pulse } from "@/lib/metrics";

// /dev/metrics: three numbers that say how good the map is, coverage, speed and realism, each with how it changed over a chosen window,
// and below them what supports each one. Charts are drawn by hand: one accent color for what matters, grey for context, labels on the data instead of axes.

export type Board = Awaited<ReturnType<typeof dashboard>>;
export type PulseNow = { at: string; pulse: Pulse; flows: Record<Window, Flows>; from: string | null };

const ACCENT = "#0b5cad", GREY = "#8a9099", LINK = "font-medium text-link underline", NUM = "tabular-nums";
const number = (language: Language, n: number, digits = 0) => new Intl.NumberFormat(localeOf(language), { maximumFractionDigits: digits }).format(n);
const signed = (language: Language, n: number, digits = 0) => new Intl.NumberFormat(localeOf(language), { maximumFractionDigits: digits, signDisplay: "exceptZero" }).format(n);
const days = (language: Language) => new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric", timeZone: "UTC" });
const dayName = (language: Language, day: string) => days(language).format(new Date(`${day.slice(0, 10)}T12:00:00Z`));
const out = { target: "_blank", rel: "noopener noreferrer" } as const;
const user = (login: string) => <a className={LINK} href={`https://github.com/${login}`} {...out} dir="ltr">{login}</a>;
const pull = (n: number) => <a className={LINK} href={`${REPO}/pull/${n}`} {...out} dir="ltr">#{n}</a>;
/** Isolates a name or number inside a sentence, so right-to-left pages keep it whole. */
const iso = (s: string) => `\u2068${s}\u2069`;

function usePlace(slugs: Board["slugs"]) {
  const { language } = useText();
  return (id: string) => { const p = slugs[id]; return p ? { name: fullName(placeIn(p, language)), href: addressIn(language, `/${p.slug}`) } : { name: id.split("/")[1], href: null }; };
}

/** One switch for the whole page. Links, so the window is in the address, and every window is already in the page, so nothing loads. */
export function Switch({ w }: { w: Window }) {
  const { t } = useText();
  return (
    <nav aria-label={t("dev.window")} className="flex flex-wrap items-center gap-2 text-base">
      <span className="text-muted">{t("dev.window")}</span>
      {WINDOWS.map((x) => <Link key={x} href={`?w=${x}`} replace scroll={false} prefetch={false} aria-current={x === w ? "page" : undefined} className={`rounded-full border px-3 py-1 ${x === w ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>{t(`dev.window.${x}`)}</Link>)}
    </nav>
  );
}

/** How a number changed: the difference, a percentage where one makes sense, and whether that is better, or plainly that nothing earlier was measured. */
function Delta({ c, digits = 0, unit = "", percent = true, than }: { c: Change; digits?: number; unit?: string; percent?: boolean; /** The days it is compared with, when that is a stretch of time and not one measurement. */ than?: string }) {
  const { t, language } = useText();
  if (c.kind === "none") return <span className="text-muted">{t("dev.change.none")}</span>;
  if (c.kind === "same") return <span className="text-muted">{t("dev.change.same", { when: iso(dayName(language, c.since)) })}</span>;
  const tone = c.better === null ? "text-muted" : c.better ? "text-[#1d6b4c]" : "text-[#b42318]";
  return (
    <span>
      <span className={`${NUM} font-semibold ${tone}`} dir="ltr">{signed(language, c.diff, digits)}{unit}{percent && c.pct !== null && c.diff !== 0 && ` (${signed(language, c.pct, Math.abs(c.pct) < 10 ? 1 : 0)}%)`}</span>
      {c.better !== null && <span className={tone}> {t(c.better ? "dev.better" : "dev.worse")}</span>}
      <span className="text-muted"> {than ? t("dev.change.than", { when: iso(than) }) : t("dev.change.since", { when: iso(dayName(language, c.since)) })}</span>
    </span>
  );
}

/** A line over the days from `from` to `to`, labelled at its ends. Drawn only when there is more than one point, since one point has no direction. */
function Spark({ points, from, to, digits = 0, tall = 40 }: { points: Point[]; from: string; to: string; digits?: number; tall?: number }) {
  const { language } = useText();
  if (points.length < 2) return null;
  const t0 = Date.parse(`${from.slice(0, 10)}T00:00:00Z`), t1 = Math.max(Date.parse(to), t0 + 1), xs = points.map((p) => ((Math.min(Date.parse(p.day.length > 10 ? p.day : `${p.day}T23:59:59Z`), t1) - t0) / (t1 - t0)) * 100);
  const vs = points.map((p) => p.value), lo = Math.min(...vs), hi = Math.max(...vs), y = (v: number) => (hi === lo ? 50 : 92 - ((v - lo) / (hi - lo)) * 84);
  const d = points.map((p, i) => `${i ? "L" : "M"}${xs[i].toFixed(2)},${y(p.value).toFixed(2)}`).join("");
  return (
    <div dir="ltr" className="flex items-center gap-2 text-xs text-muted">
      <span className={NUM}>{number(language, vs[0], digits)}</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="min-w-0 flex-1" style={{ height: tall }} aria-hidden>
        <path d={d} fill="none" stroke={ACCENT} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <circle cx={xs.at(-1)} cy={y(vs.at(-1)!)} r={2.5} fill={ACCENT} vectorEffect="non-scaling-stroke" />
      </svg>
      <span className={`${NUM} font-semibold text-ink`}>{number(language, vs.at(-1)!, digits)}</span>
    </div>
  );
}

function Hero({ name, big, unit, of, c, spark, what, bar, caveat, digits = 0, unitChange = "", percent = true }: { name: Key; big: string; unit?: string; of: ReactNode; c: Change; spark: ReactNode; what: Key; bar: ReactNode; caveat: ReactNode; digits?: number; unitChange?: string; percent?: boolean }) {
  const { t } = useText();
  return (
    <section className="grid content-start gap-3 rounded-xl border border-line bg-surface p-5">
      <h2 className="text-sm font-semibold tracking-widest text-muted uppercase">{t(name)}</h2>
      <p className="leading-none"><span className={`${NUM} text-[clamp(3rem,9vw,4.5rem)] font-semibold`} dir="ltr">{big}</span>{unit && <span className="ms-1 text-2xl text-muted">{unit}</span>}</p>
      <p className="text-base">{of}</p>
      <p className="text-base"><Delta c={c} digits={digits} unit={unitChange} percent={percent} /></p>
      {spark}
      <p className="text-base">{t(what)}</p>
      <p className="border-s-2 ps-3 text-sm" style={{ borderColor: ACCENT }}>{bar}</p>
      <p className="text-sm text-muted">{caveat}</p>
    </section>
  );
}

export function Heroes({ d, w }: { d: Board; w: Window }) {
  const { t, language } = useText(), now = new Date(d.at), place = usePlace(d.slugs), cv = d.coverage, cities = cv.now.cities, sp = d.speed, r = d.realism;
  const slowest = sp.latest[0], snap = r.snapshot;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Hero name="dev.hero.coverage" big={number(language, cities.at(-1)?.value ?? 0)} unit={`/ ${number(language, cv.of)}`}
        of={t("dev.coverage.of", { of: number(language, cv.of) })} c={change(cities, w, now, true, true)}
        spark={<Spark points={cv.days.cities} from={cv.since} to={d.at} />} what="dev.coverage.what"
        bar={t("dev.bar", { bar: t("dev.bar.coverage", { n: number(language, Math.ceil(cv.of / 2)) }) })}
        caveat={t("dev.caveat.coverage")} percent />
      <Hero name="dev.hero.speed" big={slowest ? number(language, slowest.open / 1000, 2) : "–"} unit="s"
        of={slowest ? t("dev.speed.of", { place: iso(place(slowest.place).name), timed: number(language, sp.timed), all: number(language, d.all), within: number(language, sp.within) }) : t("dev.speed.none")}
        c={change(sp.slowest.map((p) => ({ ...p, value: p.value / 1000 })), w, now, false)} digits={2} unitChange=" s"
        spark={<Spark points={sp.slowest.map((p) => ({ ...p, value: p.value / 1000 }))} from={cv.since} to={d.at} digits={2} />} what="dev.speed.what"
        bar={t("dev.bar", { bar: t("dev.bar.speed") })}
        caveat={sp.date ? t("dev.caveat.speed", { machine: iso(sp.machine ?? ""), when: iso(dayName(language, sp.date)), runs: number(language, sp.runs ?? 0) }) : ""} />
      <Hero name="dev.hero.realism" big={r.median.length ? number(language, r.median.at(-1)!.value) : "–"} unit="/ 100"
        of={t("dev.realism.of", { n: number(language, snap?.landmarks.length ?? 0), places: number(language, r.places) })} c={change(r.median, w, now, true)} percent={false}
        spark={<Spark points={r.median} from={cv.since} to={d.at} />} what="dev.realism.what"
        bar={t("dev.bar", { bar: t("dev.bar.realism") })}
        caveat={snap ? t("dev.caveat.realism", { when: iso(dayName(language, snap.date)), judge: iso(snap.judge), noise: number(language, NOISE) }) : ""} />
    </div>
  );
}

/** When a window has nothing, say so and offer the next wider one. */
function Nothing({ w }: { w: Window }) {
  const { t } = useText(), next = wider(w);
  return <p className="text-base text-muted">{t("dev.nothing")}{next && <> <Link className={LINK} href={`?w=${next}`} replace scroll={false} prefetch={false}>{t("dev.wider", { window: t(`dev.window.${next}`) })}</Link></>}</p>;
}

const Cards = ({ children }: { children: ReactNode }) => <ul className="grid gap-4 sm:grid-cols-3">{children}</ul>;
const Card = ({ children }: { children: ReactNode }) => <li className="grid content-start gap-2 overflow-hidden rounded-xl border border-line bg-surface">{children}</li>;

export function Coverage({ d, w }: { d: Board; w: Window }) {
  const { t, language } = useText(), cv = d.coverage, place = usePlace(d.slugs), list = d.places[w] ?? [];
  const measures: [Measure, Key, number][] = [["cities", "dev.m.cities", 0], ["places", "dev.m.places", 0], ["parks", "dev.m.parks", 0], ["buildings", "dev.m.buildings", 0], ["km2", "dev.m.km2", 0]];
  return (
    <section className="grid gap-4">
      <h2 className="text-2xl font-semibold">{t("dev.hero.coverage")}</h2>
      <h3 className="text-lg font-semibold">{t("dev.highlights.coverage")}</h3>
      {list.length ? <Cards>{list.map((h) => {
        const p = place(h.id);
        return (
          <Card key={h.id}>
            {h.picture && <img src={h.picture} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />}
            <div className="grid gap-1 px-4 pb-4 text-base">
              {p.href ? <a className={LINK} href={p.href}>{p.name}</a> : <span className="font-medium">{p.name}</span>}
              <span>{h.big ? t("dev.highlight.big", { city: iso(h.big[0]), people: number(language, h.big[1], 1) }) : t("dev.highlight.place", { buildings: number(language, h.buildings), km2: number(language, h.km2, h.km2 < 10 ? 1 : 0) })}</span>
              <span className="text-sm text-muted">{h.by && user(h.by)}{h.by && h.pr && " · "}{h.pr && pull(h.pr)}</span>
            </div>
          </Card>
        );
      })}</Cards> : <Nothing w={w} />}
      <figure className="grid gap-2">
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-5">
          {measures.map(([m, k, digits]) => (
            <div key={m} className="grid gap-1">
              <span className="text-sm">{t(k)}</span>
              <Spark points={cv.days[m]} from={cv.since} to={d.at} digits={digits} tall={32} />
              <span className="text-xs"><Delta c={change(cv.now[m], w, new Date(d.at), true, true)} /></span>
            </div>
          ))}
        </div>
        <figcaption className="text-sm text-muted">{t("dev.since", { when: iso(dayName(language, cv.since)) })}</figcaption>
      </figure>
    </section>
  );
}

export function Speed({ d }: { d: Board }) {
  const { t, language } = useText(), place = usePlace(d.slugs), sp = d.speed, most = Math.max(OPENS_WITHIN, ...sp.latest.map((x) => x.open)) * 1.05;
  if (!sp.latest.length) return null;
  return (
    <section className="grid gap-3">
      <h2 className="text-2xl font-semibold">{t("dev.hero.speed")}</h2>
      <figure className="grid gap-2">
        <figcaption className="text-sm text-muted">{t("dev.speed.chart", { limit: number(language, OPENS_WITHIN / 1000), freeze: number(language, FREEZES_UNDER / 1000, 1) })}</figcaption>
        <ul className="grid gap-1.5">
          {sp.latest.map((x) => {
            const p = place(x.place);
            return (
              <li key={x.place} className="grid grid-cols-[minmax(6rem,10rem)_minmax(0,1fr)] items-center gap-3 text-base">
                {p.href ? <a className={LINK} href={p.href}>{p.name}</a> : <span>{p.name}</span>}
                <div dir="ltr" className="flex items-center gap-2">
                  <svg viewBox="0 0 100 10" preserveAspectRatio="none" className="h-4 min-w-0 flex-1" aria-hidden>
                    <rect x={0} y={1} width={(x.open / most) * 100} height={8} fill={ACCENT} />
                    <line x1={(OPENS_WITHIN / most) * 100} x2={(OPENS_WITHIN / most) * 100} y1={0} y2={10} stroke={GREY} strokeDasharray="1.5 1" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span className={`${NUM} w-28 text-sm`}>{number(language, x.open)} ms{x.freeze !== null && <span className="text-muted"> · {number(language, x.freeze)}</span>}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </figure>
      <p className="text-sm text-muted">{t("dev.speed.thin")}</p>
    </section>
  );
}

export function Realism({ d, w }: { d: Board; w: Window }) {
  const { t, language } = useText(), place = usePlace(d.slugs), r = d.realism, list = d.gains[w] ?? [], marks = r.snapshot?.landmarks ?? [], mid = r.median.at(-1)?.value;
  const mark = (m: { place: string; id: string; name: string }) => { const p = place(m.place); return p.href ? <a className={LINK} href={`${p.href}?building=${m.id}`} dir="auto">{m.name}</a> : <span dir="auto">{m.name}</span>; };
  return (
    <section className="grid gap-4">
      <h2 className="text-2xl font-semibold">{t("dev.hero.realism")}</h2>
      <h3 className="text-lg font-semibold">{t("dev.highlights.realism")}</h3>
      {list.length ? <Cards>{list.map((g) => {
        const pic = `/dev/realism/${g.place.replace("/", "-")}-${g.id}`;
        return (
          <Card key={`${g.pr}-${g.id}`}>
            <div dir="ltr" className="grid grid-cols-2 gap-px bg-line">
              {(["before", "after"] as const).map((s) => <figure key={s} className="relative bg-surface"><img src={`${pic}-${s}.webp`} alt="" loading="lazy" className="aspect-square w-full object-cover" /><figcaption className="absolute start-1 top-1 rounded bg-paper/85 px-1.5 text-xs">{t(`dev.${s}`)}</figcaption></figure>)}
            </div>
            <div className="grid gap-1 px-4 pb-4 text-base">
              {mark(g)}
              <span className="text-sm text-muted">{place(g.place).name}</span>
              <span className={NUM} dir="ltr">{number(language, g.before)} → <b>{number(language, g.after)}</b> <span className="text-[#1d6b4c]">({signed(language, g.after - g.before)})</span></span>
              {g.noise && <span className="text-sm text-[#9a6700]">{t("dev.noise", { noise: number(language, NOISE) })}</span>}
              <span className="text-sm text-muted">{g.by && user(g.by)}{g.by && " · "}{pull(g.pr)}</span>
            </div>
          </Card>
        );
      })}</Cards> : <Nothing w={w} />}
      {marks.length > 0 && (
        <figure className="grid gap-1">
          <figcaption className="text-sm">{t("dev.realism.strip", { n: number(language, marks.length) })}</figcaption>
          <svg viewBox="0 0 1000 70" className="w-full" style={{ direction: "ltr" }} role="img" aria-label={t("dev.realism.strip", { n: number(language, marks.length) })}>
            <line x1={0} x2={1000} y1={40} y2={40} stroke={GREY} strokeWidth={0.5} />
            {marks.map((m, i) => <circle key={`${m.place}-${m.id}`} cx={m.score * 10} cy={22 + ((i * 7) % 15)} r={4} fill={GREY} fillOpacity={0.55}><title>{`${m.name}: ${m.score}`}</title></circle>)}
            {mid !== undefined && <><line x1={mid * 10} x2={mid * 10} y1={8} y2={44} stroke={ACCENT} strokeWidth={2.5} /><text x={mid * 10} y={62} textAnchor="middle" fontSize={15} fill={ACCENT} fontWeight={600}>{t("dev.realism.median", { n: number(language, mid) })}</text></>}
            {[0, 50, 100].map((v) => <text key={v} x={v * 10} y={62} textAnchor={v ? (v === 100 ? "end" : "middle") : "start"} fontSize={13} fill={GREY}>{number(language, v)}</text>)}
          </svg>
        </figure>
      )}
      <div className="grid gap-6 sm:grid-cols-3">
        {([["dev.realism.lowest", r.lowest], ["dev.realism.highest", r.highest]] as const).map(([k, rows]) => (
          <div key={k} className="grid content-start gap-1">
            <h3 className="text-base font-semibold">{t(k)}</h3>
            <ol className="grid gap-0.5 text-base">{rows.map((x) => { const p = place(x.place); return <li key={x.place} className="flex justify-between gap-3">{p.href ? <a className={LINK} href={p.href}>{p.name}</a> : p.name}<span className={`${NUM} text-muted`}>{number(language, x.score)} <span className="text-xs">({number(language, x.n)})</span></span></li>; })}</ol>
          </div>
        ))}
        <div className="grid content-start gap-1">
          <h3 className="text-base font-semibold">{t("dev.realism.worst")}</h3>
          <ol className="grid gap-0.5 text-base">{r.worst.map((m) => <li key={`${m.place}-${m.id}`} className="flex justify-between gap-3">{mark(m)}<span className={`${NUM} text-muted`}>{number(language, m.score)}</span></li>)}</ol>
        </div>
      </div>
      <p className="text-sm text-muted">{t("dev.realism.places")}</p>
    </section>
  );
}

/** Bars for each day since the project began, from zero, labelled at their tops. Days run left to right on every page, like the other charts. */
function Days({ days, of, title }: { days: { day: string }[]; of: (i: number) => number; title: Key }) {
  const { t, language } = useText(), most = Math.max(1, ...days.map((_, i) => of(i))), w = 100 / days.length;
  return (
    <figure className="grid gap-1">
      <figcaption className="text-sm">{t(title)}</figcaption>
      <div dir="ltr">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-24 w-full" aria-hidden>
          {days.map((d, i) => <rect key={d.day} x={i * w + w * 0.15} width={w * 0.7} y={40 - (of(i) / most) * 36} height={(of(i) / most) * 36} fill={i === days.length - 1 ? ACCENT : GREY} />)}
        </svg>
        <div className="flex text-xs text-muted">{days.map((d, i) => <span key={d.day} className={`flex-1 text-center ${NUM}`}>{of(i) > 0 ? number(language, of(i)) : ""}</span>)}</div>
        <div className="flex justify-between text-xs text-muted"><span>{dayName(language, days[0].day)}</span><span>{dayName(language, days.at(-1)!.day)}</span></div>
      </div>
    </figure>
  );
}

/** How fast contributions land: the pulse of pull requests in the window against the window before it. */
export function Landing({ p, w, since }: { p: PulseNow; w: Window; since: string }) {
  const { t, language } = useText(), f = p.flows[w], shown = p.pulse.days.filter((d) => d.day >= since.slice(0, 10)), labels: Key[] = ["dev.age.day", "dev.age.three", "dev.age.week", "dev.age.older"], most = Math.max(1, ...p.pulse.ages);
  // The window before this one: as long, and ending where this one begins. Node and browsers put different spaces around the dash, so they are made the same.
  const than = f.since ? days(language).formatRange(new Date(f.since), new Date(Date.parse(f.since) + DAYS_IN[w] * 86_400_000 - 1)).replace(/\s/g, " ") : undefined;
  const row = (k: Key, of: (x: Flow) => number | null, higher: boolean | null, digits = 0) => {
    const now = f.now && of(f.now), was = f.before && of(f.before);
    const c: Change = now === null || now === undefined ? { kind: "none" } : was === null || was === undefined || !f.since ? { kind: "none" } : { kind: "diff", since: f.since, from: was, diff: now - was, pct: was > 0 ? ((now - was) / was) * 100 : null, better: higher === null || now === was ? null : now > was === higher };
    return (
      <li key={k} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 border-b border-line py-1.5 last:border-0">
        <span>{t(k)}</span><span className={`${NUM} text-end text-xl font-semibold`}>{now === null || now === undefined ? "–" : number(language, now, digits)}</span>
        {now !== null && <span className="col-span-2 text-sm"><Delta c={c} digits={digits} than={than} /></span>}
      </li>
    );
  };
  return (
    <section className="grid gap-4">
      <h2 className="text-2xl font-semibold">{t("dev.landing")}</h2>
      {f.now ? (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {row("dev.flow.merged", (x) => x.merged, true)}
          {row("dev.flow.hours", (x) => x.hours, false, 1)}
          {row("dev.flow.opened", (x) => x.opened, true)}
          {row("dev.flow.people", (x) => x.people, true)}
        </ul>
      ) : null}
      {p.from ? <p className="text-base text-muted">{t("dev.flow.from", { when: iso(dayName(language, p.from)) })}</p> : (!f.now || f.now.opened === null) && <p className="text-base text-muted">{t("dev.flow.far", { days: number(language, p.pulse.days.length) })}</p>}
      {shown.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          <Days days={shown} of={(i) => shown[i].merged} title="dev.chart.merged" />
          <Days days={shown} of={(i) => shown[i].opened} title="dev.chart.opened" />
        </div>
      )}
      <div className="grid gap-2">
        <h3 className="text-base font-semibold">{t(p.pulse.openMore ? "dev.open.more" : "dev.open.now", { n: number(language, p.pulse.open) })}</h3>
        {!p.pulse.openMore && <ul className="grid gap-1">
          {p.pulse.ages.map((n, i) => (
            <li key={labels[i]} className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-base">
              <span>{t(labels[i])}</span>
              <span dir="ltr" className="h-3"><span className="block h-full" style={{ width: `${(n / most) * 100}%`, background: i === 3 ? ACCENT : GREY }} /></span>
              <span className={`${NUM} text-end`}>{number(language, n)}</span>
            </li>
          ))}
        </ul>}
        {p.pulse.oldest && <p className="text-sm"><T k="dev.oldest" values={{ number: p.pulse.oldest.number, when: iso(dayName(language, p.pulse.oldest.created)) }} links={{ a: `${REPO}/pull/${p.pulse.oldest.number}` }} /></p>}
      </div>
    </section>
  );
}

/** Everything under the page's title, for one window. */
/** Every picture on the page is one that we took of our own map, so it needs the map's credit from ATTRIBUTION.md. */
const CREDIT = { a: "https://opencities.dev", b: "https://www.openstreetmap.org/copyright", c: "https://opendatacommons.org/licenses/odbl/1-0/" };

export function Sections({ d, p, w }: { d: Board; p: (PulseNow & { at: string }) | null; w: Window }) {
  return (
    <>
      <Switch w={w} />
      <Heroes d={d} w={w} />
      <Coverage d={d} w={w} />
      <Speed d={d} />
      <Realism d={d} w={w} />
      <p className="text-sm text-muted"><T k="dev.credit" links={CREDIT} /></p>
      {p ? <div className="grid gap-2"><Landing p={p} w={w} since={d.coverage.since} /><Read at={p.at} /></div> : <Down k="dev.down" />}
    </>
  );
}

/** The window chosen in the address. The page itself is the same for everyone, so it can be kept and shared. */
export function Windowed({ d, p }: { d: Board; p: (PulseNow & { at: string }) | null }) {
  return <Sections d={d} p={p} w={windowOf(useSearchParams().get("w") ?? undefined)} />;
}
