"use client";
import { type RefObject, useEffect, useRef, useState } from "react";
import type { CityView } from "opencities/engine";
import { useText } from "./text";

/** The first hints: the roam button, then jumping, then a building, then a word that the rest is up to them. `wait` is between the first and the second, with nothing to show. */
export type Step = "roam" | "wait" | "jump" | "click" | "free";
const KEY = "opencities-guide", AVATAR = "opencities-avatar";

/** Which hint a first-time visitor is at. Shown once on each device, and never to someone who has roamed before. */
export function useGuide() {
  const [step, setStep] = useState<Step | null>(null);
  useEffect(() => {
    // The project's own scripts take pictures and measure speed in a browser they steer, which gets no hints.
    if (navigator.webdriver) return;
    try { if (localStorage.getItem(KEY) || localStorage.getItem(AVATAR)) return; localStorage.setItem(KEY, "1"); } catch { /* storage is blocked, so it shows once on each visit */ }
    setStep("roam");
  }, []);
  return [step, setStep] as const;
}

/** Stays for a moment after its turn, so it can fade. */
function useFade(show: boolean) {
  const [here, setHere] = useState(show), [clear, setClear] = useState(false);
  useEffect(() => {
    if (show) { setHere(true); const t = setTimeout(() => setClear(true), 30); return () => clearTimeout(t); }
    setClear(false);
    const t = setTimeout(() => setHere(false), 350);
    return () => clearTimeout(t);
  }, [show]);
  return [here, clear && show] as const;
}

const BUBBLE = "pointer-events-auto relative flex items-center gap-1 rounded-xl bg-white py-1.5 ps-4 pe-1.5 text-start text-[16px] leading-snug font-semibold text-black shadow-2xl";
const Skip = ({ onSkip }: { onSkip: () => void }) => {
  const { t } = useText();
  return <button onClick={onSkip} onMouseDown={(e) => e.preventDefault()} className="min-h-11 shrink-0 self-start rounded-lg px-2.5 text-[14px] font-medium text-black/60 underline hover:text-black">{t("guide.skip")}</button>;
};
/** The bubble's arrow: a corner of a square, turned toward what it points at. */
const Arrow = ({ className }: { className: string }) => <span aria-hidden className={`absolute size-3.5 rotate-45 bg-white ${className}`} />;

/** Dims the page a little and points at the roam button. Touching anything else puts it away. */
export function Spot({ show, target, onSkip, onAway }: { show: boolean; target: RefObject<HTMLElement | null>; onSkip: () => void; onAway: () => void }) {
  const { t } = useText(), [here, clear] = useFade(show), [box, setBox] = useState<DOMRect | null>(null), bubble = useRef<HTMLDivElement>(null), away = useRef(onAway);
  away.current = onAway;
  useEffect(() => {
    if (!here) return;
    const measure = () => { const r = target.current?.getBoundingClientRect(); setBox(r && r.width > 0 && r.right > 0 && r.bottom > 0 && r.top < innerHeight ? r : null); };
    measure();
    const again = setInterval(measure, 200);
    addEventListener("resize", measure);
    return () => { clearInterval(again); removeEventListener("resize", measure); };
  }, [here, target]);
  useEffect(() => {
    if (!show) return;
    const press = (e: PointerEvent) => { const at = e.target as Node; if (!target.current?.contains(at) && !bubble.current?.contains(at)) away.current(); };
    addEventListener("pointerdown", press, true);
    return () => removeEventListener("pointerdown", press, true);
  }, [show, target]);
  if (!here || !box) return null;
  // Beside the button where there is room, as on a computer. Otherwise above it, as on a phone.
  const beside = innerWidth - box.right >= 330, width = Math.min(300, innerWidth - 24), middle = Math.max(12 + width / 2, Math.min(innerWidth - 12 - width / 2, box.left + box.width / 2));
  return (
    <div dir="ltr" className={`pointer-events-none fixed inset-0 z-55 transition-opacity duration-300 motion-reduce:transition-none ${clear ? "opacity-100" : "opacity-0"}`}>
      <div className="fixed rounded-lg shadow-[0_0_0_200vmax_rgb(0_0_0/.5)] outline-3 outline-offset-3 outline-[#f3c56b]" style={{ left: box.left, top: box.top, width: box.width, height: box.height }} />
      <div ref={bubble} className="fixed" style={beside ? { left: box.right + 20, top: box.top + box.height / 2, width, transform: "translateY(-50%)" } : { left: middle - width / 2, top: box.top - 18, width, transform: "translateY(-100%)" }}>
        <div role="note" dir="auto" className={`${BUBBLE} motion-safe:animate-[nudge_1.6s_ease-in-out_infinite]`}>
          <Arrow className={beside ? "top-1/2 -left-1.5 -translate-y-1/2" : "-bottom-1.5 left-1/2 -translate-x-1/2"} />
          <span className="min-w-0 flex-1 py-1.5">{t("guide.roam")}</span>
          <Skip onSkip={onSkip} />
        </div>
      </div>
    </div>
  );
}

const Cap = ({ children, wide }: { children: React.ReactNode; wide?: boolean }) => <kbd className={`grid h-8 place-items-center rounded-md border border-black/25 bg-black/5 font-sans text-[14px] font-semibold shadow-[0_2px_0_rgb(0_0_0/.25)] ${wide ? "px-6" : "w-8"}`}>{children}</kbd>;

/** Gets someone moving and jumping. It stays until they jump. */
export function JumpHint({ show, onSkip }: { show: boolean; onSkip: () => void }) {
  const { t } = useText(), [here, clear] = useFade(show);
  if (!here) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-3 bottom-32 z-40 flex justify-center transition-opacity duration-300 motion-reduce:transition-none pointer-coarse:bottom-50 pointer-coarse:justify-end landscape:pointer-coarse:bottom-36 ${clear ? "opacity-100" : "opacity-0"}`}>
      <div role="note" className={`${BUBBLE} max-w-md pointer-coarse:max-w-64`}>
        {/* On a phone the arrow points down at the Jump button. */}
        <Arrow className="-bottom-1.5 right-8 hidden pointer-coarse:block" />
        <div className="min-w-0 flex-1 py-1.5">
          <p className="pointer-coarse:hidden">{t("guide.keys", { space: t("walk.space") })}</p>
          <p className="hidden pointer-coarse:block">{t("guide.touch", { jump: t("walk.jump") })}</p>
          <div dir="ltr" aria-hidden className="mt-2 flex items-center gap-1.5 pointer-coarse:hidden"><Cap>W</Cap><Cap>A</Cap><Cap>S</Cap><Cap>D</Cap><span className="w-2" /><Cap wide>{t("walk.space")}</Cap></div>
        </div>
        <Skip onSkip={onSkip} />
      </div>
    </div>
  );
}

/** Says that the hints are over. It goes away by itself after 20 seconds, or when someone closes it. */
export function FreeHint({ show, onDone }: { show: boolean; onDone: () => void }) {
  const { t } = useText(), [here, clear] = useFade(show), done = useRef(onDone);
  done.current = onDone;
  useEffect(() => { if (!show) return; const t = setTimeout(() => done.current(), 20_000); return () => clearTimeout(t); }, [show]);
  if (!here) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-3 bottom-32 z-40 flex justify-center transition-opacity duration-300 motion-reduce:transition-none pointer-coarse:bottom-50 landscape:pointer-coarse:bottom-36 ${clear ? "opacity-100" : "opacity-0"}`}>
      <div className="flex max-w-md items-center gap-2 rounded-xl bg-white py-1.5 ps-4 pe-1.5 text-[16px] leading-snug font-semibold text-black shadow-2xl">
        <p role="status">{t("guide.free")}</p>
        <button onClick={onDone} onMouseDown={(e) => e.preventDefault()} className="pointer-events-auto min-h-11 shrink-0 rounded-lg px-3 text-[15px] font-medium text-black/70 underline underline-offset-2 hover:text-black">{t("walk.close")}</button>
      </div>
    </div>
  );
}

/** Spots on the screen to look for a building at, the best first: off to the sides and above whoever walks. */
const SPOTS: [number, number][] = [[0.34, 0.2], [-0.34, 0.2], [0.5, 0.06], [-0.5, 0.06], [0.18, 0.36], [-0.18, 0.36], [0.55, 0.3], [-0.55, 0.3], [0, 0.42], [0.36, -0.08], [-0.36, -0.08]];

/** Points at a building on the screen and asks for a click. It follows the building as the view moves. */
export function ClickHint({ show, city, onSkip }: { show: boolean; city: RefObject<CityView | null>; onSkip: () => void }) {
  const { t } = useText(), [here, clear] = useFade(show), [at, setAt] = useState(SPOTS[0]), now = useRef(at);
  useEffect(() => {
    if (!show) return;
    const find = () => {
      const c = city.current;
      if (!c) return;
      // It stays on the building it found for as long as one is there.
      const next = c.has(...now.current) ? now.current : SPOTS.find(([x, y]) => c.has(x, y));
      if (next && next !== now.current) { now.current = next; setAt(next); }
    };
    find();
    const again = setInterval(find, 700);
    return () => clearInterval(again);
  }, [show, city]);
  if (!here) return null;
  return (
    <div dir="ltr" className={`pointer-events-none absolute z-40 w-72 max-w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-full pb-5 transition-[opacity,left,top] duration-500 motion-reduce:transition-none ${clear ? "opacity-100" : "opacity-0"}`} style={{ left: `clamp(9.75rem, ${((at[0] + 1) / 2) * 100}%, calc(100% - 9.75rem))`, top: `max(7rem, ${((1 - at[1]) / 2) * 100}%)` }}>
      <div role="note" dir="auto" className={`${BUBBLE} motion-safe:animate-[nudge_1.6s_ease-in-out_infinite]`}>
        <Arrow className="-bottom-1.5 left-1/2 -translate-x-1/2" />
        <span className="min-w-0 flex-1 py-1.5"><span className="pointer-coarse:hidden">{t("guide.click")}</span><span className="hidden pointer-coarse:inline">{t("guide.tap")}</span></span>
        <Skip onSkip={onSkip} />
      </div>
    </div>
  );
}
