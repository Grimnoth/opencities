import { type RefObject, useEffect, useRef, useState } from "react";
import { useText } from "./text";

export const Icon = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

/** One button of the tools over a map, such as "Zoom in". Its box has `glass`. */
export const Tool = ({ name, d, onClick }: { name: string; d: string; onClick: () => void }) => (
  <button onClick={onClick} aria-label={name} data-tip={name} className="grid size-11 place-items-center">
    <Icon d={d} />
  </button>
);

export function useOutside(box: RefObject<HTMLDivElement | null>, open: boolean, setOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [box, open, setOpen]);
}

const TRAIN = "M5 6q0-3 7-3t7 3v9q0 3-3 3H8q-3 0-3-3ZM5 11h14M12 3v8M9 14.5h.01M15 14.5h.01M9 18l-3 3M15 18l3 3";
const PAUSE = <svg width="1em" height="1em" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d="M3 1h3.5v14H3zM9.5 1H13v14H9.5z" /></svg>;

export function TrainSpeed({ below, trainSpeed }: { below: boolean; trainSpeed: (rate?: number) => number | undefined }) {
  const { t } = useText(), [speed, setSpeed] = useState(() => trainSpeed() ?? 1);
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useOutside(box, open, setOpen);
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };
  const rate = (n: number) => t("train.rate", { rate: n });
  const label = t("train.speed"), current = speed === 0 ? t("train.paused") : rate(speed);
  const icon = <span className={`grid justify-items-center gap-0.5 ${speed !== 1 ? "text-[#f3c56b]" : ""}`}>
    <Icon d={TRAIN} />
    {speed !== 1 && <span dir="ltr" className="text-[11px] leading-none font-semibold">{speed === 0 ? PAUSE : rate(speed)}</span>}
  </span>;
  return (
    <div ref={box} className="relative short:static" onKeyDown={(e) => { if (open && e.key === "Escape") { e.stopPropagation(); close(); } }}>
      <button ref={button} onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${label}: ${current}`} data-tip={open ? undefined : label} className="grid size-11 place-items-center">{icon}</button>
      {open && <div role="group" aria-label={label} className={`absolute ${below ? "top-0" : "bottom-0 short:-top-13 short:bottom-auto"} right-[calc(100%+.5rem)] grid w-max rounded-lg border border-white/15 bg-[#0a0a0a]/90 text-[15px]`}>
        <span className="w-46 px-2 pt-2 text-center font-medium">{label}</span>
        <div className="grid grid-cols-4 p-1">
          {[0, 0.5, 1, 2].map((n) => (
            <button key={n} aria-pressed={n === speed} aria-label={n === 0 ? t("train.pause") : undefined} onClick={(e) => { setSpeed(trainSpeed(n) ?? speed); if (e.detail) setOpen(false); else close(); }}
              className={`grid size-11 place-items-center rounded-md focus-visible:-outline-offset-2 ${n === speed ? "bg-[#f3c56b]! text-black" : ""}`}>
              {n === 0 ? PAUSE : <bdi dir="ltr">{rate(n)}</bdi>}
            </button>
          ))}
        </div>
      </div>}
    </div>
  );
}
