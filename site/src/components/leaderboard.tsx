"use client";
import Image, { getImageProps } from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Listed, plain, textOf } from "@/lib/brand";
import type { Columns } from "@/lib/columns";
import type { Change } from "@/lib/contributors";
import { whole } from "@/lib/find";
import { localeOf, pathOf } from "@/lib/language";
import { type Leader, matches, onMap, type Ranking, RANKINGS, ranked, type Type, typeOf, TYPES } from "@/lib/leaders";
import { pagesIn } from "@/lib/paging";
import { useDid } from "./did";
import { Footer, Header } from "./header";
import { Pages } from "./pages";
import { Back, usePlaces, useText } from "./text";
import { Ticket } from "./ticket";
import { Tool } from "./tool";

/** How many rows a page shows, so it fits a screen beside the globe. */
const EACH = 8;
const TABS = ["recent", ...RANKINGS] as const;
type Tab = (typeof TABS)[number];
const faceOf = (user: string, size: number) => getImageProps({ src: `https://github.com/${user}.png`, alt: "", width: size, height: size }).props.src;

type Row = { key: string; user: string; rank?: number; /** What stands beside the name. */ side: string; about?: React.ReactNode; /** Its certificate. Only a change has one. */ path?: string; /** What it did in each place, by id. */ made: Record<string, number> };

/** Everyone who built the map, beside a globe that shows it grow. The newest change comes first, and each one leads to its certificate. */
export function Leaderboard({ changes, leaders, places: listed }: { changes: Change[]; leaders: Leader[]; places: Listed[] }) {
  const { t, count, language } = useText(), did = useDid(), router = useRouter(), places = usePlaces(listed), locale = localeOf(language);
  const box = useRef<HTMLDivElement>(null), globe = useRef<Columns | null>(null), top = useRef<HTMLDivElement>(null), /** The page of the list that someone left to see one person's work. */ left = useRef(0);
  const [tab, setTab] = useState<Tab>("recent"), [search, setSearch] = useState(""), [type, setType] = useState<Type | "all">("all"), [who, setWho] = useState(""), [page, setPage] = useState(0), [open, setOpen] = useState<string | null>(null), [ready, setReady] = useState(false), [day, setDay] = useState<number | null>(null), [growing, setGrowing] = useState(false), [now, setNow] = useState<number | null>(null);
  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]), adder = useMemo(() => new Map(leaders.flatMap((l) => Object.keys(l.made.places).map((id) => [id, l.user] as const))), [leaders]);
  // The days on which places were added, for the slider that shows the map grow.
  const span = useMemo(() => { const all = places.flatMap((p) => (p.added ? [Date.parse(p.added) / 864e5] : [])); return { from: Math.min(...all), to: Math.max(...all) }; }, [places]);

  // The names of the buildings load when someone goes to the search, so the page opens without them.
  const [names, setNames] = useState<Record<string, string> | null>(null), asked = useRef(false);
  const askNames = () => { if (asked.current) return; asked.current = true; void fetch("/api/contributors/names").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).then(setNames).catch(() => { asked.current = false; }); };
  /** What finds each change, by its path: its place, its title and its buildings. Made at the first search. */
  const searching = Boolean(search.trim()), texts = useMemo(() => new Map(!searching ? [] : changes.map((c) => { const place = c.place ? byId.get(c.place) : undefined; return [c.path, `${place ? textOf(place) : ""} ${plain(`${c.title ?? ""} ${names?.[c.path] ?? ""}`)}`] as const; })), [searching, changes, byId, names]);

  // The time now is only known in the browser.
  useEffect(() => { setNow(Date.now()); }, []);
  // A link such as /contributors#someone shows all their certificates, so they can share them, and links from before still work.
  useEffect(() => {
    const read = () => {
      const by = new URLSearchParams(location.search).get("by"), user = decodeURIComponent(location.hash.slice(1)).toLowerCase();
      setTab(RANKINGS.includes(by as Ranking) ? (by as Ranking) : "recent"); setPage(user ? 0 : left.current); setOpen(null); setWho(user);
    };
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  // The list shows first, and the globe follows. Without WebGL 2 there is none, and the list still works.
  useEffect(() => {
    let here = true;
    void import("@/lib/columns").then(({ makeColumns }) => {
      if (!here || !box.current) return;
      globe.current = makeColumns(box.current, places, { still: matchMedia("(prefers-reduced-motion: reduce)").matches, face: (id) => { const user = adder.get(id); return user ? faceOf(user, 20) : null; }, onPick: (p) => router.push(pathOf(p.id)) });
      setReady(true);
    }).catch(() => {});
    return () => { here = false; globe.current?.gone(); globe.current = null; setReady(false); };
  }, [places, adder, router]);

  const ago = (when: string) => {
    if (now === null) return "";
    const minutes = Math.max(1, Math.round((now - Date.parse(when)) / 60_000)), say = new Intl.RelativeTimeFormat(locale, { style: "short", numeric: "auto" });
    return minutes < 60 ? say.format(-minutes, "minute") : minutes < 1440 ? say.format(-Math.round(minutes / 60), "hour") : say.format(-Math.round(minutes / 1440), "day");
  };
  const theirs = who ? changes.filter((c) => c.user.toLowerCase() === who) : [], one = theirs[0]?.user;
  const builtBy = (l: Leader) => changes.filter((c) => c.did && c.user === l.user).map((c) => texts.get(c.path)).join(" "), placesOf = (l: Leader, by: Ranking) => Object.keys(l.made[by]).flatMap((id) => { const p = byId.get(id); return p ? [textOf(p)] : []; }).join(" ");
  const found = one ? theirs : tab === "recent" ? changes.filter((c) => (type === "all" || typeOf(c) === type) && (!searching || matches(c.user, texts.get(c.path)!, search))) : ranked(leaders, tab).filter((l) => !searching || matches(l.user, `${placesOf(l, tab)} ${tab === "custom" ? builtBy(l) : ""}`, search));
  const rows = found.slice(page * EACH, (page + 1) * EACH).map((x): Row => {
    if ("path" in x) {
      const place = x.place ? byId.get(x.place) : undefined;
      return { key: x.path, user: x.user, side: x.when ? ago(x.when) : "", about: place && x.did ? <><span className="text-ink">{place.name}</span>: {did(place, x.did)}</> : x.title || t("people.started"), path: x.path, made: place ? { [place.id]: 1 } : {} };
    }
    const by = tab as Ranking;
    return { key: x.user, user: x.user, rank: x.rank, side: by === "places" ? count("leaders.places", x.scores[by]) : count("buildings", x.scores[by]), made: x.made[by] };
  });
  // With one person's work open, the globe shows all their places.
  const chosen = rows.find((r) => r.key === open && Object.keys(r.made).length > 0), person = one ? leaders.find((l) => l.user === one) : undefined, made = chosen?.made ?? (person && day === null ? Object.fromEntries(Object.keys({ ...person.made.places, ...person.made.custom }).map((id) => [id, 1])) : undefined);
  const work = made && JSON.stringify(made);

  useEffect(() => {
    const own: Record<string, number> | null = work ? JSON.parse(work) : null, number = new Intl.NumberFormat(locale);
    const there = (id: string) => onMap(byId.get(id)?.added, day);
    // Only custom buildings differ from place to place, so only they stand up as pins.
    const values = new Map(Object.entries(tab === "custom" && !one ? own ?? leaders.reduce<Record<string, number>>((sum, l) => { for (const [id, n] of Object.entries(l.made.custom)) sum[id] = (sum[id] ?? 0) + n; return sum; }, {}) : own ?? {}).filter(([id]) => there(id)));
    globe.current?.show(values, tab === "custom" && !one ? (id) => number.format(values.get(id)!) : undefined, there, !!own);
    if (own) globe.current?.look(Object.entries(own).sort((a, b) => b[1] - a[1]).map(([id]) => id)); else globe.current?.rest();
  }, [work, tab, one, leaders, ready, day, byId, locale]);
  useEffect(() => {
    if (!growing) return;
    const step = setInterval(() => setDay((d) => { const next = (d ?? span.from - 1) + 0.25; if (next < span.to) return next; setGrowing(false); return null; }), Math.max(40, 12_000 / ((span.to - span.from + 1) * 4)));
    return () => clearInterval(step);
  }, [growing, span]);

  const address = (to: Tab) => history.replaceState(null, "", to === "recent" ? location.pathname : `${location.pathname}?by=${to}`);
  const choose = (to: Tab) => { setTab(to); setPage(0); setOpen(null); address(to); };
  const seek = (words: string) => { askNames(); setSearch(words); setPage(0); setOpen(null); };
  const narrow = (to: Type | "all") => { setType(to); setPage(0); setOpen(null); };
  /** Opens everything one person did, at an address they can share. */
  const visit = (user: string) => { history.pushState(null, "", `${location.pathname}${location.search}#${user}`); setWho(user.toLowerCase()); left.current = page; setPage(0); setOpen(null); setGrowing(false); setDay(null); top.current?.scrollIntoView(); };
  const leave = () => { address(tab); setWho(""); setPage(left.current); setOpen(null); };
  const pick = (r: Row) => { if (r.rank) return visit(r.user); setGrowing(false); setDay(null); setOpen(open === r.key ? null : r.key); };
  const shown = whole(places.filter((p) => onMap(p.added, day))).length;
  return (
    <>
      <div className="z-20 min-[900px]:sticky min-[900px]:top-0"><Header /></div>
      <div className="min-[900px]:grid min-[900px]:grid-cols-2">
        <div className="sticky top-0 z-10 h-[44svh] max-h-[25rem] overflow-hidden bg-[#03070c] text-white min-[900px]:top-16 min-[900px]:h-[calc(100svh-4rem)] min-[900px]:max-h-none">
          <div ref={box} className="absolute inset-0 isolate overflow-hidden bg-[#03070c] select-none" dir="ltr" />
          <p className="pointer-events-none absolute start-4 top-3 text-xl font-medium tabular-nums [text-shadow:0_1px_8px_#03070c] min-[900px]:start-6 min-[900px]:top-5">{count("leaders.places", shown)}</p>
          {/* The same two buttons as over a city. */}
          {ready && <div className="tips-end glass absolute end-3 top-3 grid rounded-lg">
            <Tool name={t("tool.in")} d="M12 5v14M5 12h14" onClick={() => globe.current?.zoom(0.7)} />
            <Tool name={t("tool.out")} d="M5 12h14" onClick={() => globe.current?.zoom(1.4)} />
          </div>}
          {ready && <div className="absolute inset-x-4 bottom-3 flex items-center gap-3 min-[900px]:inset-x-6 min-[900px]:bottom-5">
            <button aria-pressed={growing} aria-label={t("leaders.grow")} title={t("leaders.grow")} onClick={() => { setOpen(null); if (!growing && day === null) setDay(span.from); setGrowing(!growing); }} className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f3c56b] text-black hover:brightness-105"><svg viewBox="0 0 14 14" className="size-4" fill="currentColor" aria-hidden><path d={growing ? "M2 1h3.5v12H2zM8.5 1H12v12H8.5z" : "M3 1l10 6-10 6z"} /></svg></button>
            <input type="range" aria-label={t("leaders.grow")} min={span.from} max={span.to} step="any" value={day ?? span.to} onChange={(e) => { const to = +e.target.value; setGrowing(false); setOpen(null); setDay(to >= span.to ? null : to); }} className="h-11 min-w-0 flex-1 cursor-pointer accent-[#f3c56b]" />
            <span className="shrink-0 font-medium tabular-nums [text-shadow:0_1px_8px_#03070c]">{new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" }).format((day ?? span.to) * 864e5)}</span>
          </div>}
        </div>
        <main className="mx-auto grid w-full max-w-3xl min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4 px-5 py-7 text-lg min-[900px]:px-8 min-[900px]:py-9">
          <h1 className="text-[clamp(2.75rem,5vw,3.75rem)] leading-none">{t("contributors")}</h1>
          <div ref={top} className="grid scroll-mt-[46svh] grid-cols-[minmax(0,1fr)] gap-4 min-[900px]:scroll-mt-20">
            {one ? <>
              <button onClick={leave} className="-my-1 flex min-h-11 items-center gap-1.5 justify-self-start font-medium text-link"><Back /> {t("people.all")}</button>
              <h2 className="flex items-center gap-3 font-sans text-2xl font-semibold wrap-anywhere"><Image src={`https://github.com/${one}.png`} alt="" width={56} height={56} className="size-14 shrink-0 rounded-full bg-surface" /><a href={`https://github.com/${one}`} target="_blank" rel="noopener noreferrer" className="hover:underline">{one}</a></h2>
            </> : <>
          <div className="flex gap-x-4 sm:gap-x-6 overflow-x-auto border-b border-line [scrollbar-width:none]">
            {TABS.map((x) => <button key={x} aria-pressed={x === tab} onClick={() => choose(x)} className={`min-h-12 shrink-0 border-b-3 text-base font-semibold sm:text-lg whitespace-nowrap ${x === tab ? "border-[#f3c56b]" : "border-transparent text-muted hover:text-ink"}`}>{t(x === "recent" ? "people.recent" : `leaders.by.${x}`)}</button>)}
          </div>
          <div className="flex gap-2">
            <input type="search" aria-label={t("people.find")} placeholder={t("people.find")} value={search} onFocus={askNames} onChange={(e) => seek(e.target.value)} className="h-12 w-full min-w-0 flex-1 rounded-lg border border-line bg-page px-4 max-sm:px-3 max-sm:text-base" />
            {tab === "recent" && <select aria-label={t("fact.type")} value={type} onChange={(e) => narrow(e.target.value as Type | "all")} className="h-12 max-w-[60%] shrink-0 rounded-lg border border-line bg-page px-3 max-sm:field-sizing-content max-sm:text-base">
              <option value="all">{t("kind.all")}</option>
              {TYPES.map((x) => <option key={x} value={x}>{t(`people.type.${x}`)}</option>)}
            </select>}
          </div>
            </>}
          </div>
          <ol className="-mx-2 grid">
            {rows.map((r) => (
              <li key={r.key} className={`flex items-center gap-3 rounded-lg px-2 py-2 ${r.key === open ? "bg-surface outline-2 outline-[#f3c56b]" : "hover:bg-surface"}`}>
                <div className="relative flex min-h-12 min-w-0 flex-1 items-center gap-3">
                  {/* It covers the row, and the name's link lies above it, because a link can't be inside a button. */}
                  <button aria-pressed={r.key === open} aria-labelledby={`row-${r.key}`} onClick={() => pick(r)} className="absolute inset-0 rounded-lg" />
                  {r.rank && <span className="w-7 shrink-0 text-center text-muted tabular-nums">{new Intl.NumberFormat(locale).format(r.rank)}</span>}
                  {!one && <Image src={`https://github.com/${r.user}.png`} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full bg-surface" />}
                  <span id={`row-${r.key}`} className="min-w-0 flex-1 leading-snug">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className={`min-w-0 wrap-anywhere ${one ? "" : "font-semibold"}`}>{one ? r.about : <a href={`https://github.com/${r.user}`} target="_blank" rel="noopener noreferrer" className="relative hover:underline">{r.user}</a>}</span><span className={`text-muted tabular-nums ${r.rank ? "" : "text-sm"}`}>{r.side}</span></span>
                    {!one && r.about && <span className="line-clamp-2 text-base text-muted">{r.about}</span>}
                  </span>
                  {r.rank && <span aria-hidden className="text-xl text-muted rtl:-scale-x-100">›</span>}
                </div>
                {r.path && <Ticket user={r.user} path={r.path} />}
              </li>
            ))}
          </ol>
          {!rows.length && <p>{t("people.none")}</p>}
          <Pages page={page} count={pagesIn(found.length, EACH)} onPage={(to) => { setPage(to); setOpen(null); top.current?.scrollIntoView(); }} />
          <Footer />
        </main>
      </div>
    </>
  );
}
