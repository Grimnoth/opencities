"use client";
import { useEffect, useRef, useState } from "react";
import { type Listed, placeIn } from "@/lib/brand";
import { EACH, pagesIn } from "@/lib/paging";
import { spotIn, TAGS, type Wrong } from "@/lib/report";
import type { Target } from "./finds";
import { Pages } from "./pages";
import { useText } from "./text";

/** The buildings that visitors reported, the most reported first. Each leads to its page, where the prompt to fix it is. */
export function ReportedList({ places, onOpen }: { places: Listed[]; onOpen: (to: Target) => void }) {
  const { t, language } = useText(), [all, setAll] = useState<Wrong[] | "failed" | null>(null), [page, setPage] = useState(0), top = useRef<HTMLOListElement>(null);
  useEffect(() => { let here = true; fetch("/api/reported").then((r) => (r.ok ? r.json() : Promise.reject())).then((x: Wrong[]) => { if (here) setAll(x); }, () => { if (here) setAll("failed"); }); return () => { here = false; }; }, []);
  if (!all) return <p role="status" className="text-lg">…</p>;
  if (all === "failed" || !all.length) return <p className="text-lg">{t(all === "failed" ? "reported.failed" : "reported.none")}</p>;
  return (
    <div className="grid gap-4">
      <p className="text-lg">{t("reported.about")}</p>
      <ol ref={top} className="grid scroll-mt-4 gap-2">
        {all.slice(page * EACH, (page + 1) * EACH).map((w) => {
          const place = places.find((p) => p.id === w.place), spot = spotIn(w.on), name = w.name ?? t(spot ? `flag.${spot.kind}` : "unnamed");
          if (!place) return null;
          return (
            <li key={`${w.place} ${w.on}`}>
              <button onClick={() => onOpen(spot ? { kind: "street", place: w.place, at: spot.at, name } : { kind: "page", place: w.place, id: w.on, name })} className="group flex w-full items-center gap-3 rounded-lg border border-line px-4 py-3 text-start hover:border-ink">
                <span className="grid min-w-0 flex-1 gap-1.5">
                  <span><b className="block text-lg leading-tight font-semibold wrap-anywhere">{name}</b><span className="text-base text-muted">{placeIn(place, language).name}</span></span>
                  <span className="flex flex-wrap gap-1.5">{TAGS.filter((x) => w.tags[x]).sort((a, b) => w.tags[b]! - w.tags[a]!).map((x) => <span key={x} className="rounded-md bg-[#e4eefa] px-2.5 py-1 text-[15px] font-medium text-[#0f2f57]">{t(`report.${x}`)} <b className="tabular-nums">{w.tags[x]}</b></span>)}</span>
                </span>
                <svg className="size-5 shrink-0 rtl:-scale-x-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></svg>
              </button>
            </li>
          );
        })}
      </ol>
      <Pages page={page} count={pagesIn(all.length)} onPage={(to) => { setPage(to); top.current?.scrollIntoView(); }} />
    </div>
  );
}
