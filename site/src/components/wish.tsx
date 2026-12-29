"use client";
import { type FormEvent, useEffect, useId, useState } from "react";
import { buildersOf } from "@/lib/cities";
import type { Claim } from "@/lib/claims";
import { type City, lookUp, nameOf, WISHES } from "@/lib/world";
import { useText } from "./text";

/** "Add Lisbon to the map", with two ways: build it, or put it on the wish list and get one email on the day it is here. The wish list shows only for a city that the list of the world's cities knows. Without `onBuild`, somebody is building the city already. */
export function AddCity({ name, onBuild, className = "" }: { name: string; onBuild?: (name: string) => void; className?: string }) {
  const { t, language } = useText(), id = useId(), typed = name.trim(), title = typed.replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase()), asked = `${language}|${typed}`, [found, setFound] = useState<{ asked: string; cities: City[] }>({ asked: "", cities: [] }), [openFor, setOpenFor] = useState("");
  useEffect(() => {
    if (!WISHES) return;
    let here = true;
    const timer = setTimeout(() => lookUp(typed, language).catch(() => []).then((cities) => { if (here) setFound({ asked, cities }); }), 250);
    return () => { here = false; clearTimeout(timer); };
  }, [typed, language, asked]);
  const cities = found.asked === asked ? found.cities : [], open = openFor === asked && cities.length > 0;
  if (!onBuild && !cities.length) return null;
  const button = "min-h-12 rounded-lg px-3 py-1.5 leading-tight font-semibold hover:brightness-110";
  return (
    <div role="group" aria-labelledby={id} className={`ph-no-capture grid gap-2.5 p-3 ${className}`}>
      <p id={id} className="text-lg leading-tight font-semibold break-words">{onBuild ? t("search.add", { name: title }) : t("wish.ask", { city: cities[0].name })}</p>
      {/* "Build it" keeps its half, so it doesn't move when the second button appears. */}
      <div className="grid grid-cols-2 gap-2">
        {onBuild && <button type="button" onClick={() => onBuild(title)} className={`${button} bg-[#0b5cad] text-white`}>{t("search.build")}</button>}
        {cities.length > 0 && <button type="button" aria-expanded={open} onClick={() => setOpenFor(open ? "" : asked)} className={`${button} bg-[#f3c56b] text-[#17130a]`}>{t("wish.add")}</button>}
      </div>
      {open && <Wish key={asked} cities={cities} />}
    </div>
  );
}

/** The email field. Nothing is sent before someone presses "Tell me". */
function Wish({ cities }: { cities: City[] }) {
  const { t, language } = useText(), [picked, setPicked] = useState<City | null>(null), [email, setEmail] = useState(""), [state, setState] = useState<"ask" | "busy" | "sent" | "wrong" | "failed">("ask"), city = picked ?? cities[0];
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/wishes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, city: city.id, language }) }).catch(() => null);
    setState(r?.ok ? "sent" : r?.status === 400 ? "wrong" : "failed");
  };
  const box = "grid gap-2 text-[15px] leading-snug";
  if (state === "sent") return <p role="status" className={box}>{t("wish.sent")}</p>;
  return (
    <form onSubmit={send} className={box}>
      {cities.length > 1 && (
        <select aria-label={city.name} value={city.id} onChange={(e) => setPicked(cities.find((c) => c.id === e.target.value) ?? null)} className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base">
          {cities.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      )}
      <div className="flex gap-2">
        <input type="email" required autoFocus maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); if (state !== "busy") setState("ask"); }} placeholder={t("wish.email")} aria-label={t("wish.email")} className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-base placeholder:text-muted" />
        <button disabled={state === "busy"} className="min-h-11 shrink-0 rounded-lg bg-ink px-4 font-semibold text-page disabled:opacity-60">{t("wish.tell")}</button>
      </div>
      <p role={state === "wrong" || state === "failed" ? "alert" : undefined}>{state === "wrong" || state === "failed" ? t(`wish.${state}`) : t("wish.promise", { city: city.name })}</p>
    </form>
  );
}

type Wanted = { city: string; name: string; people: number };
let known: Promise<Wanted[]> | null = null;
/** The cities that most people wait for, with a number for each. Pressing one leads to building it. With `claims`, it also says who is building one already. Nothing shows while nobody waits. */
export function MostWanted({ most, onPick, claims = [], className = "" }: { most: number; onPick: (name: string) => void; claims?: Claim[]; className?: string }) {
  const { t, language } = useText(), [all, setAll] = useState<(Wanted & { shown: string })[]>([]);
  useEffect(() => {
    if (!WISHES) return;
    let here = true;
    known ??= fetch("/api/wishes").then((r) => (r.ok ? r.json() : { wanted: [] })).then((a: { wanted: Wanted[] }) => a.wanted).catch(() => []);
    void known.then(async (list) => { const shown = await Promise.all(list.slice(0, most).map(async (w) => ({ ...w, shown: await nameOf(w.city, language) }))); if (here) setAll(shown); });
    return () => { here = false; };
  }, [most, language]);
  if (!all.length) return null;
  const builders = buildersOf(all.map(({ name }) => ({ name, region: "", country: "" })), claims);
  return (
    <section className={className}>
      <h2 className="label px-3 pt-2 pb-1 text-muted">{t("wish.wanted")}</h2>
      <ul>{all.map((w, i) => <li key={w.city}><button type="button" onClick={() => onPick(w.shown)} className="flex min-h-11 w-full items-center justify-between gap-4 rounded-lg px-3 text-start hover:bg-surface"><span className="min-w-0 py-1"><span className="block truncate font-semibold">{w.shown}</span>{builders[i] && <span className="block text-base break-words text-muted">{t("claims.by", { user: builders[i].user })}</span>}</span><span className="shrink-0 tabular-nums">{w.people}</span></button></li>)}</ul>
    </section>
  );
}
