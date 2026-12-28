"use client";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type Listed, NAME } from "@/lib/brand";
import type { OpenCity, Part } from "@/lib/cities";
import type { Columns } from "@/lib/columns";
import type { Models as Helpers } from "@/lib/helpers";
import { localeOf, pathOf } from "@/lib/language";
import { type Leader, type Ranking, RANKINGS, ranked } from "@/lib/leaders";
import type { Makers } from "@/lib/makers";
import { EACH, pagesIn } from "@/lib/paging";
import type { News } from "@/lib/contributors";
import { BuildWith, IDEAS, StillOpen } from "./board-tabs";
import { Landed } from "./landed";
import { Pages } from "./pages";
import { Models } from "./models";
import { People, type Tab, TABS } from "./people";
import { usePlaces, useText } from "./text";

/** How many places one person's row shows. Their own page has them all. */
const MOST = 12;
/** How long the guided tour stays with each ranking, in milliseconds. */
const STAY = 5500;
const EASE = "cubic-bezier(.16,1,.3,1)", GLASS = "rounded-lg border border-white/20 bg-black/70 font-semibold text-white hover:bg-neutral-800";
const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const faceOf = (user: string, size: number) => getImageProps({ src: `https://github.com/${user}.png`, alt: "", width: size, height: size }).props.src;

type Props = { /** The tab that the address asks for. */ tab: Tab; open: OpenCity[]; parts: Part[]; news: News[]; /** The AI models that signed merged work. */ models: Helpers; leaders: Leader[]; places: Listed[]; /** What each place counts for in every ranking. */ heights: Record<string, Record<Ranking, number>> };

/** Everyone who built the map, ranked in several ways, beside a globe where their places stand as columns of light. */
export function Leaderboard({ tab: asked, open: free, parts, news, models, leaders, places: listed, heights }: Props) {
  const { t, count, language } = useText(), places = usePlaces(listed), box = useRef<HTMLDivElement>(null), globe = useRef<Columns | null>(null), top = useRef<HTMLDivElement>(null), rows = useRef<HTMLOListElement>(null);
  const [by, setBy] = useState<Ranking>("land"), [page, setPage] = useState(0), [open, setOpen] = useState<string | null>(null), [inside, setInside] = useState<Listed | null>(null), [touring, setTouring] = useState(false), [ready, setReady] = useState(false), [day, setDay] = useState<number | null>(null), [growing, setGrowing] = useState(false);
  const [tab, setTab] = useState<Tab>(asked), [part, setPart] = useState<number | null>(null), [dream, setDream] = useState<number | null>(null), board = tab === TABS[0][1], choosing = tab === TABS[1][1];
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]), of = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const first = useMemo(() => Object.fromEntries(RANKINGS.map((r) => [r, ranked(leaders, r)[0]])) as Partial<Record<Ranking, Leader>>, [leaders]), list = useMemo(() => ranked(leaders, by), [leaders, by]);
  const adder = useMemo(() => new Map(leaders.flatMap((l) => l.places.places.map((id) => [id, l.user] as const))), [leaders]);
  // The days on which places were added, for the slider that shows the map grow.
  const span = useMemo(() => { const all = places.flatMap((p) => (p.added ? [Date.parse(p.added) / 864e5] : [])); return { from: Math.min(...all), to: Math.max(...all) }; }, [places]);
  // The AI models are one more ranking, of helpers instead of people.
  const [ai, setAi] = useState(false), [company, setCompany] = useState<string | null>(null), [model, setModel] = useState<string | null>(null), helped = useMemo(() => new Set(models.list.filter((m) => (model ? m.name === model : !company || m.company === company)).flatMap((m) => m.places)), [models, model, company]);
  const chosen = ai ? undefined : list.find((l) => l.user === open);

  useEffect(() => { const r = new URLSearchParams(location.search).get("by"); if (RANKINGS.includes(r as Ranking)) setBy(r as Ranking); else if (r === "models" && models.list.length) setAi(true); }, []);
  useEffect(() => { document.title = `${t(TABS.find(([, href]) => href === tab)![0])} | ${NAME}`; }, [tab, t]);
  // The tabs change in the page, so the globe stays, and the back button works.
  useEffect(() => { const back = () => { const at = TABS.find(([, href]) => location.pathname.endsWith(href))?.[1]; if (at) { setTab(at); setInside(null); } }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, []);
  const turn = (to: Tab) => { if (to === tab) return; setTouring(false); setGrowing(false); setDay(null); setInside(null); setOpen(null); setDream(null); setPart(null); setBy(RANKINGS[0]); setAi(false); setPage(0); setTab(to); history.pushState(null, "", to); };
  const [sought, setSought] = useState<string | null>(null);
  /** Shows somebody in the ranking, or among all contributors when they aren't in it. */
  const visit = (user: string) => {
    const at = ranked(leaders, board ? by : RANKINGS[0]).findIndex((l) => l.user === user);
    if (at < 0) { location.href = `/contributors#${user}`; return; }
    turn(TABS[0][1]); setInside(null); setAi(false); setPage(Math.floor(at / EACH)); setOpen(user); setSought(user);
  };
  // Their row can be far below on a phone.
  useEffect(() => { if (!sought || tab !== TABS[0][1]) return; rows.current?.querySelector(`[data-user="${CSS.escape(sought)}"]`)?.scrollIntoView(); setSought(null); }, [sought, tab]);
  // The list shows first, and the globe follows. Without WebGL 2 there is none, and the list still works.
  useEffect(() => {
    let here = true;
    void import("@/lib/columns").then(({ makeColumns }) => {
      if (!here || !box.current) return;
      globe.current = makeColumns(box.current, places, { still: isStill(), face: (id) => { const user = adder.get(id); return user ? faceOf(user, 20) : null; }, open: free, onOpen: (i) => setDream(i), onPick: (p) => { setTouring(false); setInside(p); } });
      setReady(true);
    }).catch(() => {});
    return () => { here = false; globe.current?.gone(); globe.current = null; setReady(false); };
  }, [places, adder, free]);
  const number = useMemo(() => new Intl.NumberFormat(localeOf(language), { maximumFractionDigits: 0 }), [language]);
  const says = useCallback((n: number) => (by === "places" ? count("leaders.places", n) : by === "land" ? `${number.format(n)} km²` : by === "reach" ? `${number.format(n)} km` : by === "density" ? t("leaders.dense", { count: number.format(n) }) : number.format(n)), [by, number, count, t]);
  useEffect(() => {
    if (!choosing) globe.current?.ground(null);
    if (choosing) { globe.current?.show(new Map()); return globe.current?.ground(free.flatMap((c, i) => (part === null || c.part === part ? [i] : [])).slice(0, 24)); }
    if (!board) return globe.current?.show(new Map(IDEAS.map(([, id]) => [id, 1])));
    const there = (id: string) => { const added = byId.get(id)?.added; return day === null || (added != null && Date.parse(added) / 864e5 <= day); };
    if (ai) return globe.current?.show(new Map([...helped].filter(there).map((id) => [id, 1])), undefined, null, there);
    const ids = (chosen ? chosen.places[by] : Object.keys(heights)).filter(there), ends = by === "reach" && day === null ? (chosen ?? list[0])?.places.reach : null;
    const values = new Map(ids.flatMap((id) => { const x = chosen && by === "custom" ? chosen.made[id] : heights[id]?.[by]; return x ? [[id, x] as const] : []; }));
    // For these two, one place alone has no number to tell.
    globe.current?.show(values, by === "places" || by === "reach" ? undefined : (id) => says(values.get(id)!), ends && ends.length > 1 ? [ends[0], ends[1]] : null, there);
  }, [by, chosen, heights, list, ready, day, byId, board, choosing, free, part, says, ai, helped]);
  useEffect(() => {
    if (!growing) return;
    const step = setInterval(() => setDay((d) => { const next = (d ?? span.from - 1) + 0.25; if (next < span.to) return next; setGrowing(false); return null; }), Math.max(40, 12_000 / ((span.to - span.from + 1) * 4)));
    return () => clearInterval(step);
  }, [growing, span]);
  useEffect(() => { if (choosing && !inside) { if (dream !== null) globe.current?.dream(dream); else if (part !== null) { globe.current?.dream(null); globe.current?.face(...parts[part].at, parts[part].far); } else { globe.current?.dream(null); globe.current?.rest(); } return; } if (inside) globe.current?.fall(inside.id); else if (chosen) globe.current?.look(by === "reach" ? chosen.places.reach.slice(0, 2) : chosen.places[by]); else if (ai && model && helped.size) globe.current?.look([...helped]); else globe.current?.rest(); }, [inside, chosen, by, ready, choosing, dream, part, parts, ai, model, helped]);
  // The tour goes from one ranking to the next, and shows who leads each.
  useEffect(() => {
    if (!touring) return;
    const next = setTimeout(() => { const r = RANKINGS[(RANKINGS.indexOf(by) + 1) % RANKINGS.length]; if (r === RANKINGS[0]) { setTouring(false); setOpen(null); } else setOpen(first[r]?.user ?? null); setBy(r); setPage(0); }, STAY);
    return () => clearTimeout(next);
  }, [touring, by, first]);
  // Rows glide to their new spots when the ranking changes.
  const tops = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const now = new Map<string, number>(), still = isStill();
    for (const row of rows.current?.children ?? []) {
      const user = (row as HTMLElement).dataset.user!, y = (row as HTMLElement).offsetTop, was = tops.current.get(user);
      now.set(user, y);
      if (!still && was !== y) row.animate(was === undefined ? [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }] : [{ transform: `translateY(${was - y}px)` }, { transform: "none" }], { duration: 550, easing: EASE });
    }
    tops.current = now;
  }, [by, page]);

  const choose = (r: Ranking) => { setTouring(false); setInside(null); setAi(false); setBy(r); setPage(0); setOpen(null); history.replaceState(null, "", r === RANKINGS[0] ? location.pathname : `${location.pathname}?by=${r}`); };
  const chooseAi = () => { setTouring(false); setInside(null); setOpen(null); setModel(null); setCompany(null); setAi(true); history.replaceState(null, "", `${location.pathname}?by=models`); };
  const tour = () => { if (touring) return setTouring(false); setInside(null); setAi(false); setBy(RANKINGS[0]); setPage(0); setOpen(first[RANKINGS[0]]?.user ?? null); setTouring(true); };

  const stage = (
    <>
      <div ref={box} className="absolute inset-0 isolate overflow-hidden bg-[#03070c] select-none" dir="ltr" />
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#03070c]/85 to-transparent px-4 pt-3.5 pb-14 min-[900px]:px-7 min-[900px]:pt-7">
        <h2 key={`${tab} ${ai || by}`} className="font-serif text-[clamp(1.6rem,3.3vw,2.9rem)] leading-[1.06] text-balance motion-safe:animate-[rise_.6s_cubic-bezier(.16,1,.3,1)]">{board ? t(ai ? "models.ask" : `leaders.ask.${by}`) : choosing ? t("open.title") : t("with.title")}</h2>
        <p className="mt-1.5 max-w-[56ch] text-[15px] text-[#d3dbe2]">{board ? t(ai ? "models.about" : `leaders.about.${by}`) : choosing ? t("open.about", { count: number.format(free.length) }) : t("with.about")}</p>
        {board && !ai && <p className="mt-1.5 flex max-w-[52ch] items-center gap-2 text-[13px] text-[#d3dbe2] max-sm:hidden"><span aria-hidden className="flex h-4 shrink-0 items-end gap-[3px]"><i className="h-1 w-1 rounded-full bg-[#ffd68c]" /><i className="h-2 w-[3px] bg-[#ffd68c]" /><i className="h-4 w-[3px] bg-[#ffd68c]" /></span>{t("leaders.pins")}</p>}
      </div>
      {!inside && ready && board && <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5 min-[900px]:inset-x-5 min-[900px]:bottom-5">
        <button aria-pressed={growing} onClick={() => { setTouring(false); setOpen(null); if (!growing && day === null) setDay(span.from); setGrowing(!growing); }} className={`${GLASS} flex min-h-11 shrink-0 items-center gap-2 px-3.5 text-[15px]`}><svg viewBox="0 0 14 14" className="size-3.5" fill="currentColor" aria-hidden><path d={growing ? "M2 1h3.5v12H2zM8.5 1H12v12H8.5z" : "M2 1l11 6-11 6z"} /></svg><span className="max-sm:sr-only">{t("leaders.grow")}</span></button>
        <input type="range" aria-label={t("leaders.grow")} min={span.from} max={span.to} step="any" value={day ?? span.to} onChange={(e) => { const to = +e.target.value; setGrowing(false); setDay(to >= span.to ? null : to); }} className="h-11 min-w-0 flex-1 cursor-pointer accent-[#f3c56b]" />
        <span className="shrink-0 text-end text-sm tabular-nums [text-shadow:0_1px_8px_#03070c]">{new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric", timeZone: "UTC" }).format((day ?? span.to) * 864e5)}<br />{count("leaders.places", day === null ? places.length : places.filter((p) => p.added && Date.parse(p.added) / 864e5 <= day).length)}</span>
      </div>}
      {!inside && <div className="absolute end-5 bottom-24 hidden gap-1.5 min-[900px]:grid">
        <button aria-label={t("leaders.closer")} onClick={() => globe.current?.zoom(0.7)} className={`${GLASS} size-11 text-xl`}>+</button>
        <button aria-label={t("leaders.farther")} onClick={() => globe.current?.zoom(1.4)} className={`${GLASS} size-11 text-xl`}>−</button>
      </div>}
      {inside && <Inside key={inside.id} place={inside} onClose={() => setInside(null)} onUser={visit} />}
    </>
  );
  return (
    <People tab={tab} onTab={turn} stage={stage}>
      {choosing ? <StillOpen open={free} parts={parts} part={part} onPart={setPart} chosen={dream} onChoose={setDream} /> : !board ? <BuildWith places={byId} onIdea={(id) => { setInside(null); globe.current?.look([id]); }} /> :
      <div ref={top} className="grid min-w-0 grid-cols-[minmax(0,1fr)] scroll-mt-[46svh] gap-4 pt-5 min-[900px]:scroll-mt-20">
        <Landed news={news} places={byId} onPlace={(p) => { setTouring(false); setInside(p); }} onNews={(id) => { if (id && !inside && !chosen && !touring && day === null) globe.current?.ping(id); else globe.current?.hint(null); }} />
        <button aria-pressed={touring} onClick={tour} className={`flex min-h-12 items-center justify-center gap-2.5 rounded-lg border px-4 text-base font-semibold ${touring ? "border-[#f3c56b] bg-[#f3c56b] text-black" : "border-line hover:bg-surface"}`}>
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><circle cx="10" cy="10" r="7.5" /><path d="M13 7l-1.8 4.2L7 13l1.8-4.2z" /></svg>{t("leaders.around")}
        </button>
        <div className="grid grid-cols-2 gap-2 sm:max-[899px]:grid-cols-4 xl:grid-cols-4">
          {RANKINGS.map((r, i) => {
            const leader = first[r], seen = leader ? of(leader.places[r]).filter((p) => p.picture).slice(0, r === "density" || r === "population" ? 1 : 8) : [], best = seen[i % seen.length];
            return (
              <button key={r} aria-pressed={!ai && r === by} onClick={() => choose(r)} className={`group relative isolate flex min-h-21 flex-col justify-between gap-2 overflow-hidden rounded-lg bg-[#15202b] p-2.5 text-start text-white ${i ? "" : "col-span-2"} ${!ai && r === by ? "outline-3 outline-offset-2 outline-[#f3c56b]" : ""}`}>
                {best && <img src={`/places/${best.id}/preview-small.webp`} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />}
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 to-black/45" />
                <span className="text-base leading-tight font-semibold">{t(`leaders.by.${r}`)}</span>
                {leader && <span className="flex min-w-0 items-center gap-1.5 text-sm"><Image src={`https://github.com/${leader.user}.png`} alt="" width={22} height={22} className="size-5.5 shrink-0 rounded-full" /><span className="truncate">{leader.user}</span></span>}
              </button>
            );
          })}
          {models.list.length > 0 && <button aria-pressed={ai} onClick={chooseAi} className={`col-span-2 flex min-h-14 flex-wrap items-center justify-between gap-x-3 rounded-lg bg-[#15202b] px-3 py-2 text-start text-white hover:bg-[#1d2c3a] sm:max-[899px]:col-span-4 xl:col-span-4 ${ai ? "outline-3 outline-offset-2 outline-[#f3c56b]" : ""}`}><span className="text-base font-semibold">{t("models.by")}</span><span className="text-sm">{models.list[0].name}</span></button>}
        </div>
        {ai && <Models data={models} of={of} company={company} onCompany={(c) => { setCompany(c); setModel(null); setInside(null); }} chosen={model} onChoose={(m) => { setModel(m); setInside(null); }} onPlace={setInside} onHint={(id) => globe.current?.hint(id)} />}
        <ol ref={rows} hidden={ai} className="grid gap-1">
          {list.slice(page * EACH, (page + 1) * EACH).map((l) => {
            const on = l.user === open;
            return (
              <li key={l.user} data-user={l.user} className={`scroll-mt-[46svh] rounded-lg min-[900px]:scroll-mt-20 ${on ? "bg-surface outline-2 outline-[#f3c56b]" : "hover:bg-surface"}`}>
                <button aria-expanded={on} onClick={() => { setTouring(false); setInside(null); setOpen(on ? null : l.user); }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-start sm:px-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold tabular-nums ${l.rank === 1 ? "bg-[#f3c56b] text-black" : ""}`}>{number.format(l.rank)}</span>
                  <Image src={`https://github.com/${l.user}.png`} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full bg-surface" />
                  <span className="grid min-w-0 flex-1 gap-1.5">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold"><span className="min-w-0 break-words">{l.user}</span><span className="tabular-nums">{says(l.scores[by])}</span></span>
                    <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-[#f3c56b] transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${Math.max(1, (100 * l.scores[by]) / list[0].scores[by])}%` }} /></span>
                  </span>
                </button>
                {on && <div className="grid gap-2 px-3 pb-3">
                  <ul className="flex flex-wrap gap-2">
                    {of(l.places[by]).slice(0, MOST).map((p) => <li key={p.id}><button onClick={() => { setTouring(false); setInside(p); }} onPointerEnter={() => globe.current?.hint(p.id)} onPointerLeave={() => globe.current?.hint(null)} className="flex min-h-11 items-center gap-2 overflow-hidden rounded-lg border border-line bg-page pe-3 text-base font-medium hover:border-ink">{p.picture && <img src={`/places/${p.id}/preview-small.webp`} alt="" loading="lazy" className="h-11 w-14 object-cover" />}<span className={p.picture ? "" : "ps-3"}>{p.name}</span></button></li>)}
                  </ul>
                  <Link href={`/contributors#${l.user}`} className="flex min-h-11 items-center justify-self-start text-base font-medium text-link underline">{t("leaders.work")}</Link>
                </div>}
              </li>
            );
          })}
        </ol>
        {!ai && <Pages page={page} count={pagesIn(list.length)} onPage={(to) => { setTouring(false); setPage(to); setOpen(null); top.current?.scrollIntoView(); }} />}
      </div>}
    </People>
  );
}

/** A place seen from close by: its picture, who built it, and the ways in. */
function Inside({ place, onClose, onUser }: { place: Listed; onClose: () => void; onUser: (user: string) => void }) {
  const { t, language } = useText(), panel = useRef<HTMLDivElement>(null), [makers, setMakers] = useState<string[]>([]), [marks, setMarks] = useState<{ id: string; name: string; names?: Record<string, string> }[]>([]), [shown, setShown] = useState(false);
  useEffect(() => {
    let here = true;
    const photo = new window.Image();
    photo.src = `/places/${place.id}/preview.jpg`;
    // The globe falls toward the place first.
    void Promise.all([place.picture && photo.decode().catch(() => {}), new Promise((r) => setTimeout(r, isStill() ? 0 : 1000))]).then(() => { if (here) setShown(true); });
    void fetch(`/api/makers/${place.id}`).then((r) => (r.ok ? r.json() : null)).then((m: Makers | null) => { if (here && m) setMakers(m.people.map((p) => p.user)); }).catch(() => {});
    void fetch(`/places/${place.id}/place.json`).then((r) => (r.ok ? r.json() : null)).then((p) => { if (here && p?.landmarks) setMarks(p.landmarks); }).catch(() => {});
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    return () => { here = false; removeEventListener("keydown", key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);
  useEffect(() => { if (!shown || !panel.current) return; panel.current.focus({ preventScroll: true }); if (!isStill()) panel.current.animate([{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }], { duration: 900, easing: EASE }); }, [shown]);
  if (!shown) return null;
  const path = pathOf(place.id);
  return (
    <div ref={panel} tabIndex={-1} aria-label={place.name} className={`absolute inset-0 overflow-hidden outline-none ${place.picture ? "bg-[#03070c]" : ""}`}>
      {place.picture && <img src={`/places/${place.id}/preview.jpg`} alt="" className="size-full object-cover motion-safe:animate-[drift_24s_ease-out_forwards]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
      <button aria-label={t("leaders.globe")} title={t("leaders.globe")} onClick={onClose} className={`${GLASS} absolute end-3 top-3 grid size-11 place-items-center min-[900px]:end-5 min-[900px]:top-5`}><svg viewBox="0 0 14 14" className="size-3.5" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M1 1l12 12M13 1L1 13" /></svg></button>
      <div className="absolute inset-x-0 bottom-0 grid gap-2.5 p-4 min-[900px]:gap-4 min-[900px]:p-7">
        <div><h2 className="font-serif text-[clamp(2rem,5vw,4rem)] leading-none">{place.name}</h2>{place.region && <p className="mt-1.5 text-base text-[#d3dbe2]">{place.region}</p>}</div>
        {makers.length > 0 && <div className="flex flex-wrap items-center gap-2 text-base">
          {makers.slice(0, 6).map((user) => <button key={user} onClick={() => onUser(user)} title={user} aria-label={user} className="flex min-h-11 items-center gap-2 rounded-full pe-1 font-semibold hover:underline"><Image src={`https://github.com/${user}.png`} alt="" width={34} height={34} className="size-8.5 rounded-full ring-2 ring-white/70" />{makers.length < 3 && user}</button>)}
        </div>}
        {marks.length > 0 && <ul className="flex flex-wrap gap-x-4 max-[899px]:hidden">{marks.map((m) => <li key={m.id}><Link href={`${path}?building=${m.id}`} className="flex min-h-11 items-center text-base underline decoration-white/50 underline-offset-4 hover:decoration-white">{m.names?.[language] ?? m.name}</Link></li>)}</ul>}
        <div className="flex flex-wrap gap-2">
          <Link href={path} className="flex min-h-11 items-center rounded-lg bg-[#f3c56b] px-4 text-base font-semibold text-black hover:brightness-105">{t("tour.fly", { name: place.name })}</Link>
          <Link href={`${path}?tour=1`} className={`${GLASS} flex min-h-11 items-center px-4 text-base max-sm:hidden`}>{t("tour.see.long")}</Link>
        </div>
      </div>
    </div>
  );
}
