"use client";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { CityView, Spotted } from "opencities/engine";
import { FITS, NOTE, spotId, type Tag } from "@/lib/report";
import { FLAG, Icon, send } from "./report";
import { useText } from "./text";

const TICK = "M5 12.500l4.500 4.500L19 7.500";
type Step = "open" | "sending" | "sent" | "already" | "often" | "failed";

/** "Report a mistake": someone taps anything on the map, says what is wrong with it and sends that. It works from above and while roaming, and needs no account. */
export function Flag({ city, place, onClose }: { city: RefObject<CityView | null>; /** The city on the screen. */ place: string; onClose: () => void }) {
  const { t } = useText(), [seen, setSeen] = useState<Spotted | null>(null), [missed, setMissed] = useState(false), [step, setStep] = useState<Step>("open"), [tags, setTags] = useState<Tag[]>([]), [note, setNote] = useState("");
  const id = useRef(""), card = useRef<HTMLElement>(null), other = tags.includes("other"), done = step === "sent" || step === "already", busy = step === "sending";
  // Once someone has chosen a tag, a stray tap on the map must not throw that away.
  const held = useRef(false);
  held.current = Boolean(seen) && (tags.length > 0 || step !== "open");
  useEffect(() => {
    const view = city.current;
    view?.select(null);
    view?.pointOut((what) => {
      if (held.current) return;
      setMissed(!what);
      if (!what) return;
      id.current = crypto.randomUUID();
      setSeen(what); setTags([]); setNote(""); setStep("open");
    });
    return () => view?.pointOut(null);
  }, [city, place]);
  useEffect(() => { if (seen) card.current?.focus({ preventScroll: true }); }, [seen, done]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); onClose(); } };
    addEventListener("keydown", key, true);
    return () => removeEventListener("keydown", key, true);
  }, [onClose]);
  const again = () => { setSeen(null); setTags([]); setNote(""); setStep("open"); };
  if (!seen) return (
    <div className="absolute inset-x-3 z-40 max-lg:top-[26%] lg:bottom-14 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg bg-[#1d5fae] py-1.5 ps-4 pe-1.5 text-white shadow-lg">
      <Icon path={FLAG} size={20} />
      <p role="status" className="text-lg font-semibold">{t(missed ? "flag.nothing" : "flag.aim")}</p>
      <button onClick={onClose} className="min-h-11 rounded-md bg-white/18 px-4 font-semibold hover:bg-white/28">{t("ride.cancel")}</button>
    </div>
  );
  const fits: readonly Tag[] = FITS[seen.kind], [lat, lon] = seen.at.map((n) => n.toFixed(5));
  const press = async () => { setStep("sending"); setStep(await send(id.current, seen.place, seen.id ?? spotId(seen.kind, seen.at), tags, other ? note : undefined)); };
  return (
    <section ref={card} tabIndex={-1} aria-labelledby="flag-title" className="absolute z-40 grid max-h-[85%] gap-3 overflow-y-auto glass rounded-xl p-4 outline-none max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:rounded-b-none max-lg:pb-[max(1rem,env(safe-area-inset-bottom))] lg:top-18 lg:right-18.5 lg:w-100">
      {done ? <>
        <p id="flag-title" role="status" className="flex items-center gap-2.5 rounded-lg bg-[#e3f1ea] px-4 py-3.5 text-lg font-semibold text-[#0f4a33]"><Icon path={TICK} />{t(step === "sent" ? "report.sent" : "flag.already")}</p>
        {seen.kind === "road" && <div className="grid gap-2"><p>{t("flag.osm")}</p>
          <a href={`https://www.openstreetmap.org/note/new?lat=${lat}&lon=${lon}#map=19/${lat}/${lon}`} target="_blank" rel="noreferrer" className="grid min-h-12 place-items-center rounded-lg border border-line px-4 text-center font-semibold hover:border-ink">{t("flag.osm.open")}</a></div>}
        <div className="flex gap-2">
          <button onClick={again} className="min-h-12 flex-1 rounded-lg border border-line px-4 font-semibold hover:border-ink">{t("flag.more")}</button>
          <button onClick={onClose} className="min-h-12 rounded-lg bg-ink! px-6 font-semibold text-page hover:opacity-85">{t("flag.done")}</button>
        </div>
      </> : <>
        <div>
          <p className="flex items-center gap-2 font-semibold text-[#1d5fae]"><Icon path={FLAG} size={18} /><span className="min-w-0 truncate">{t(`flag.${seen.kind}`)}{seen.name && `: ${seen.name}`}</span></p>
          <h2 id="flag-title" className="mt-0.5 text-xl leading-snug font-semibold">{t("report.title")}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {fits.map((tag) => {
            const on = tags.includes(tag);
            return <button key={tag} aria-pressed={on} disabled={busy} onClick={() => setTags(on ? tags.filter((x) => x !== tag) : [...tags, tag])} className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-3.5 text-base font-medium ${on ? "border-[#1d5fae] bg-[#1d5fae]! text-white" : "border-line bg-page hover:border-ink"}`}>{on && <Icon path={TICK} size={16} />}{t(`report.${tag}`)}</button>;
          })}
        </div>
        {other && <label className="grid gap-1.5">
          <span className="font-semibold">{t("report.note")}</span>
          <textarea autoFocus rows={3} maxLength={NOTE} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} aria-describedby="flag-note" className="ph-no-capture w-full resize-none rounded-lg border border-line bg-page px-3 py-2 text-base select-text" />
          <span id="flag-note" className="text-[15px] text-muted">{t("report.note.who")}</span>
        </label>}
        {seen.kind === "light" && <p className="text-[15px] text-muted">{t("flag.typical")}</p>}
        {(step === "failed" || step === "often") && <p role="alert">{t(`report.${step}`)}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} disabled={busy} className="min-h-12 rounded-lg border border-line bg-page px-5 font-semibold hover:border-ink">{t("ride.cancel")}</button>
          <button onClick={() => void press()} disabled={busy || !tags.length || (other && !note.trim())} className="min-h-12 flex-1 rounded-lg bg-[#1d5fae]! px-5 font-semibold text-white hover:brightness-110 disabled:opacity-40">{t(busy ? "report.sending" : "report.send")}</button>
        </div>
      </>}
    </section>
  );
}
