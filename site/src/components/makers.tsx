"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type Listed, placeIn } from "@/lib/brand";
import type { Did } from "@/lib/contributors";
import { addressIn, localeOf, pathOf } from "@/lib/language";
import type { Makers } from "@/lib/makers";
import { EACH, pagesIn } from "@/lib/paging";
import { useDid } from "./did";
import { Pages } from "./pages";
import { useText } from "./text";

const asked = new Map<string, Promise<Makers | null>>();
const ask = (id: string) => {
  if (!asked.has(id)) asked.set(id, fetch(`/api/makers/${id}`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); }).catch(() => { asked.delete(id); return null; }));
  return asked.get(id)!;
};
/** Who built a place. Undefined until it is known, and null if it can't be reached. */
function useMakers(id: string) {
  const [got, setGot] = useState<{ id: string; makers: Makers | null }>();
  useEffect(() => { let here = true; void ask(id).then((makers) => { if (here) setGot({ id, makers }); }); return () => { here = false; }; }, [id]);
  return got?.id === id ? got.makers : undefined;
}

let everyone: number | undefined;
/** How many people have contributed to OpenCities. Undefined until it is known, and 0 if it can't be reached. */
function useTotal() {
  const [total, setTotal] = useState(everyone);
  useEffect(() => {
    if (everyone) return;
    let here = true;
    fetch("/api/contributors").then((r) => (r.ok ? r.json() : null)).then((a: { total?: number } | null) => { everyone = a?.total || undefined; }).catch(() => {}).finally(() => { if (here) setTotal(everyone ?? 0); });
    return () => { here = false; };
  }, []);
  return total;
}

const Face = ({ user, size, className = "" }: { user: string; size: number; className?: string }) => <Image src={`https://github.com/${user}.png`} alt="" width={size} height={size} style={{ width: size, height: size }} className={`shrink-0 rounded-full bg-white object-cover ${className}`} />;
/** The words of a language file with their `<b>` parts in bold. */
const Bold = ({ text }: { text: string }) => <>{text.split(/<b>(.*?)<\/b>/).map((part, i) => (i % 2 ? <b key={i} className="font-semibold"><bdi>{part}</bdi></b> : part))}</>;
const ROW = "group flex w-full items-center gap-3 rounded-lg bg-[#d5e6f4] px-3 text-start leading-tight text-black", Go = () => <svg className="size-4.5 shrink-0 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1 motion-reduce:transition-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></svg>;

/** How many people have contributed, and under it how many built this place, with their faces. It leads to those who built it. */
export function BuiltBy({ place, onOpen }: { place: Listed; onOpen: () => void }) {
  const { count, language } = useText(), makers = useMakers(place.id), total = useTotal();
  // The row keeps its room, so nothing below it moves when the names arrive.
  if (makers === undefined || total === undefined) return <div aria-hidden className="min-h-16 rounded-lg bg-[#d5e6f4]" />;
  if (!makers?.people.length) return null;
  const built = count("makers.built", makers.people.length, { place: placeIn(place, language).name });
  return (
    <button onClick={onOpen} className={`${ROW} min-h-16 py-2 text-[15px] hover:brightness-105`}>
      <span className="grid min-w-0 flex-1 gap-1">
        {total > 0 && <span><Bold text={count("makers.total", total)} /></span>}
        <span className="flex items-center gap-2">
          <span className="flex shrink-0 -space-x-2 rtl:space-x-reverse">{makers.people.slice(0, 4).map(({ user }, i) => <Face key={user} user={user} size={26} className={`border-2 border-[#d5e6f4] ${i > 2 ? "max-sm:hidden" : ""}`} />)}</span>
          <span className="min-w-0 flex-1">{total > 0 ? built.replace(/<\/?b>/g, "") : <Bold text={built} />}</span>
        </span>
      </span>
      <Go />
    </button>
  );
}

/** Whose 3D model a building has. Without `onOpen`, as while roaming, it only says so. */
export function ModelBy({ place, id, onOpen }: { place: Listed; id: string; onOpen?: () => void }) {
  const { t, language } = useText(), user = useMakers(place.id)?.shapes[id];
  if (!user) return null;
  const says = <><Face user={user} size={44} /><span className="grid min-w-0 flex-1 gap-0.5"><span className="text-lg leading-tight wrap-anywhere"><Bold text={t("makers.model", { user })} /></span>{onOpen && <span className="text-[15px]">{t("makers.title", { place: placeIn(place, language).name })}</span>}</span></>;
  return onOpen ? <button onClick={onOpen} className={`${ROW} min-h-16 py-2.5 hover:brightness-105`}>{says}<Go /></button> : <p className={`${ROW} min-h-16 py-2.5`}>{says}</p>;
}

const Says = ({ place, did }: { place: Listed; did: Did }) => <>{useDid()(place, did)}</>;
/** Everyone who built a place, and what they made, a page at a time. */
export function MakersPanel({ place, onAdd }: { place: Listed; onAdd: () => void }) {
  const { t, language } = useText(), makers = useMakers(place.id), [page, setPage] = useState(0), top = useRef<HTMLHeadingElement>(null), list = new Intl.ListFormat(localeOf(language), { type: "unit", style: "short" });
  return (
    <>
      <h2 ref={top} className="scroll-mt-5 text-[2.5rem] leading-none max-sm:text-[2rem]">{t("makers.title", { place: placeIn(place, language).name })}</h2>
      {makers && <ul className="divide-y divide-line border-y border-line">
        {makers.people.slice(page * EACH, (page + 1) * EACH).map(({ user, did, names }) => (
          <li key={user} className="flex gap-3.5 py-3.5">
            <Face user={user} size={44} />
            <div className="grid min-w-0 flex-1 gap-0.5">
              <a href={`https://github.com/${user}`} target="_blank" rel="noopener noreferrer" className="justify-self-start text-lg font-semibold wrap-anywhere text-link underline">{user}</a>
              <p><Says place={place} did={did} /></p>
              {names.length > 0 && <p className="text-[15px] wrap-anywhere text-muted">{list.format(names)}</p>}
            </div>
          </li>
        ))}
      </ul>}
      {makers?.parts && <ul className="grid gap-1.5">{makers.parts.map((p) => (
        <li key={p.id} className="wrap-anywhere"><Link href={addressIn(language, pathOf(p.id))} className="font-semibold text-link underline">{p.names?.[language]?.name ?? p.name}</Link>: {list.format(p.users.slice(0, 3))}{p.users.length > 3 && ` +${p.users.length - 3}`}</li>
      ))}</ul>}
      {makers && <Pages page={page} count={pagesIn(makers.people.length)} onPage={(to) => { setPage(to); top.current?.scrollIntoView(); }} />}
      <Link href="/contributors" className="group flex min-h-16 items-center justify-between gap-3 rounded-lg bg-[#f3c56b] px-4 text-xl font-semibold text-black hover:brightness-105">{t("people.all")}<Go /></Link>
      <button onClick={onAdd} className="min-h-12 rounded-lg bg-[#0b5cad] px-4 text-lg font-semibold text-white hover:brightness-110">{t("makers.add")}</button>
    </>
  );
}
