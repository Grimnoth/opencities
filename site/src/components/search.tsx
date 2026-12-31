"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useText } from "./text";
import { type Listed, plain, search, where } from "@/lib/brand";
import { nearPlaces } from "@/lib/find";
import { distance, inMiles } from "@/lib/language";
import { grouped, titled } from "@/lib/results";
import { claimed, taken, useClaims } from "./claims";
import { AddCity, MostWanted } from "./wish";
import { WISHES } from "@/lib/world";
import { type Find, type Here, type Target, useFinds } from "./finds";
import { type OnNear, useAsk } from "./near";
import { type Look, Picture } from "./search-icons";
import { BAR } from "./bar";

type Row = { key: string; name: string; note: string; look: Look; far?: number; whole?: boolean; /** It has something left to do in the open list. */ stays?: boolean; go: () => void };
type Props = { places: Listed[]; /** The city on the screen, or behind the globe. */ place: Listed; here: Here; onPlace: (p: Listed) => void; onFind: (to: Target) => void; onAdd: (name: string) => void; onNear: OnNear; /** Opens the globe with every place. Left out where that is open already. */ onBrowse?: () => void; className?: string };

/** The one search box. It looks and works the same on the map, while roaming, in full screen and on the globe. On a phone its results fill the screen. */
export function Search({ places, place, here, onPlace, onFind, onAdd, onNear, onBrowse, className = "" }: Props) {
  const { t, language } = useText();
  const [query, setQuery] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(-1), [lost, setLost] = useState(false), [adding, setAdding] = useState(""), input = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), more = useRef<HTMLDivElement>(null), list = useId();
  const claims = useClaims(places, open), finds = useFinds(query, open, places, place, here);
  const close = () => { setOpen(false); setQuery(""); setAt(-1); setLost(false); setAdding(""); input.current?.blur(); };
  const { busy, ask } = useAsk(places, (p, spot) => { if (!p) return open ? setLost(true) : onNear(null); close(); onNear(p, spot); onPlace(p); });
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && (input.current?.checkVisibility?.({ visibilityProperty: true }) ?? input.current?.offsetParent)) { e.preventDefault(); input.current?.focus(); input.current?.select(); } };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  // A press outside closes the list. Losing the focus to nothing doesn't: a button that turns off loses it, and Safari's buttons never take it.
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", press, true);
    return () => document.removeEventListener("pointerdown", press, true);
  }, [open]);

  const q = plain(query);
  const groups = useMemo(() => {
    const inside = t("search.here", { place: place.name }), others = t("search.others"), spot = ({ target, ...r }: Find): Row => ({ ...r, go: () => onFind(target) });
    if (!q) return [
      { rows: [{ key: "near", name: t("near"), note: t("search.nearest"), look: "near", stays: true, go: ask }] as Row[] },
      { title: inside, rows: finds.first.map(spot) },
      { title: others, rows: (onBrowse ? [{ key: "globe", name: t("search.browse"), note: t("search.browse.note"), look: "globe", go: onBrowse }] : []) as Row[] },
    ].filter((g) => g.rows.length);
    const city = (p: Listed): Row => {
      const region = p.id === "gb/london" ? t("search.greaterLondon") : where(p);
      return { key: p.id, name: p.name, note: p.kind === "park" ? (region ? t("search.park", { where: region }) : t("search.park.only")) : region, look: p.kind, go: () => onPlace(p) };
    };
    const found = search(places, q), cities = found.length ? found.slice(0, 5) : finds.sure.length ? [] : nearPlaces(places, q).slice(0, 3), all = [...finds.sure, ...finds.maybe], mine = (f: Find) => f.target.place === place.id;
    const elsewhere: Row[] = [
      ...cities.filter((p) => p.id !== place.id).map(city),
      ...all.filter((f) => !mine(f)).map(spot),
      ...claimed(claims, q).slice(0, 3).map((c): Row => ({ key: c.url + c.name, name: c.name.split(",")[0], note: t("claims.by", { user: c.user }), look: "city", go: () => { window.open(c.url, "_blank", "noopener"); } })),
    ];
    const local = [...cities.filter((p) => p.id === place.id).map(city), ...all.filter(mine).map(spot)];
    const known = taken(claims, q) || found.some((p) => [p.name, p.english ?? ""].some((n) => plain(n) === q) || plain(`${p.name} ${p.region}`) === q) || [...local, ...elsewhere].some((r) => r.whole || plain(r.name) === q);
    // It says that a city is missing, so not beside a landmark that has the word in its name, nor before everything is in the list.
    const add: Row[] = known || q.length < 3 || finds.busy || finds.sure.some((f) => f.look === "landmark") ? [] : [{ key: "add", name: t("search.absent", { name: titled(query) }), note: t("search.absent.add"), look: "add", stays: WISHES, go: () => (WISHES ? setAdding(q) : onAdd(titled(query))) }];
    return grouped({ title: inside, rows: local }, { title: others, rows: elsewhere }, add, q);
  }, [t, q, query, place, places, finds, claims, onPlace, onFind, onAdd, onBrowse, ask]);
  const rows = groups.flatMap((g) => g.rows), /** Nothing is chosen until someone types or presses an arrow, so Enter in the empty box never asks where they are. */ now = Math.min(q ? Math.max(at, 0) : at, rows.length - 1);
  const choose = (r?: Row) => { if (!r) return; if (r.stays) return r.go(); close(); r.go(); };
  useEffect(() => { if (open) document.getElementById(`${list}-${now}`)?.scrollIntoView({ block: "nearest" }); }, [open, now, list]);
  // "Add it" opens two buttons below a list that may be long.
  useEffect(() => { if (!adding) return; const b = more.current?.querySelector("button"); b?.scrollIntoView({ block: "nearest" }); b?.focus({ preventScroll: true }); }, [adding]);
  // Someone may be building the city already. It is still missing, so the email is offered too.
  const wish = WISHES && (adding === q || taken(claims, q)) && q ? <AddCity name={query} onBuild={adding === q ? (name) => { close(); onAdd(name); } : undefined} /> : null;

  return (
    <div ref={box} data-open={open || undefined} className={`ph-no-capture relative select-text ${open ? "z-50 w-115 max-w-full tight:fixed tight:inset-0 tight:flex tight:w-auto tight:flex-col tight:bg-white" : "z-20 w-80 max-2xl:w-64 max-xl:w-52 max-sm:w-auto"} min-w-0 max-sm:flex-1 ${className}`}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open || e.nativeEvent.isComposing) return;
        // It empties the box first, then closes it, and never also leaves full screen or the globe.
        e.stopPropagation(); e.nativeEvent.stopImmediatePropagation();
        if (query) { setQuery(""); setAt(-1); input.current?.focus(); } else close();
      }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <div className={open ? "tight:flex tight:items-center tight:p-3 tight:ps-1" : ""}>
        {open && <button type="button" onClick={close} aria-label={t("walk.close")} className="hidden size-11 shrink-0 place-items-center text-black tight:grid"><svg className="rtl:-scale-x-100" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 12H4M10.500 5.500 4 12l6.500 6.500" /></svg></button>}
        <div className={`${BAR} glass relative w-full rounded-lg p-0! ${open ? "outline-2 outline-[#0a72ef]" : ""}`}>
          <svg className="pointer-events-none absolute start-3 size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          <input
            ref={input} type="text" role="combobox" aria-expanded={open} aria-controls={open ? list : undefined} aria-activedescendant={open && now >= 0 ? `${list}-${now}` : undefined} aria-label={t("search")} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search"
            value={query} placeholder={t(open ? "search.hint" : "search")} onFocus={() => { setOpen(true); setLost(false); }} onClick={() => setOpen(true)}
            onChange={(e) => { setQuery(e.target.value); setAt(plain(e.target.value) ? 0 : -1); setLost(false); setAdding(""); setOpen(true); }}
            onKeyDown={(e) => {
              // The keys belong to the suggestions of a Japanese, Chinese or Korean keyboard while those are open.
              if (e.nativeEvent.isComposing) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((e.key === "ArrowDown" ? now + 1 : (now > 0 ? now : rows.length) - 1) % Math.max(1, rows.length)); }
              else if (e.key === "Enter") choose(rows[now]);
            }}
            className={`h-full w-full min-w-0 rounded-lg bg-transparent ps-10 text-[16px] outline-none placeholder:truncate ${open ? "pe-11 font-normal placeholder:text-muted" : "pe-2 font-semibold placeholder:text-ink sm:text-[15px] lg:pe-12"}`}
          />
          {!open && <kbd className="label pointer-events-none absolute end-3 text-muted max-lg:hidden">⌘K</kbd>}
          {open && query && <button type="button" onClick={() => { setQuery(""); setAt(-1); input.current?.focus(); }} aria-label={t("search.clear")} className="absolute end-0 grid size-11 place-items-center rounded-lg"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>}
        </div>
      </div>
      {open && (
        <div className="glass absolute inset-x-0 top-full mt-1.5 max-h-[min(36rem,70dvh)] overflow-y-auto overscroll-contain rounded-lg p-1.5 tight:static tight:mt-0 tight:max-h-none tight:flex-1 tight:rounded-none tight:pb-80 tight:shadow-none">
          <div id={list} role="listbox" aria-label={t("search")}>
            {groups.map((g, n) => (
              <div key={g.title ?? n} role="group" aria-label={g.title}>
                {g.title && <p aria-hidden className="px-2.5 pt-2 pb-1 text-[13px] font-medium text-muted">{g.title}</p>}
                {g.rows.map((r) => { const i = rows.indexOf(r); return (
                  // Pressing keeps the keyboard in the box, and a finger that scrolls the list chooses nothing.
                  <div key={r.key} id={`${list}-${i}`} role="option" aria-selected={i === now} aria-busy={(r.key === "near" && busy) || undefined} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(r)} onPointerMove={() => setAt(i)}
                    className={`flex min-h-13 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 ${i === now ? "bg-surface" : ""}`}>
                    <Picture look={r.look} busy={r.key === "near" && busy} />
                    <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[16px] font-semibold">{r.name}</span>{r.note && <span className="block truncate text-[14px] text-muted">{r.note}</span>}</span>
                    {r.far !== undefined && <span className="label shrink-0 text-[13px] text-muted">{distance(r.far, language, inMiles(place.id, language))}</span>}
                  </div>
                ); })}
              </div>
            ))}
          </div>
          {lost && <p role="alert" className="px-2.5 py-2 text-[15px]">{t("near.failed")}</p>}
          <div ref={more}>{wish}</div>
          {!q && <MostWanted most={5} onPick={(name) => { close(); onAdd(name); }} />}
        </div>
      )}
    </div>
  );
}
