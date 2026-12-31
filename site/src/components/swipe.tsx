"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { MAIN, SECOND } from "@/components/submit";
import { T, useText } from "@/components/text";
import { goOf } from "@/lib/decide";
import { answers, cardKeyOf, type Choice, type Item } from "@/lib/decisions";

// The same pull requests as the list of /dev/queue, one at a time and full screen, for a phone. To the right marks a Go, and to the left leaves one untouched in the queue.
// A swipe only marks, as a tap in the list does, so nothing goes to GitHub before Submit. A finger, a mouse, two fingers on a trackpad and the arrow keys all do it.

/** So far, or so fast, a finger has to go before it counts. A drag that starts this close to the edge is the browser's own way back. */
const FAR = 0.33, FAST = 0.6, EDGE = 24;
/** After one flies away the next can't be marked for this long, so that a second tap doesn't mark what nobody has read. */
const FLIES = 220, REST = 250;
/** Two fingers on a trackpad have let go when nothing more comes for this long. */
const STILL = 140;
/** An arrow that says which way to swipe. It is a button too, for whoever can't swipe, but it doesn't look like one. */
function Way({ right, calls, off, does, children }: { right: boolean; /** It moves a little, to show what to do. */ calls: boolean; off: boolean; does: () => void; children: ReactNode }) {
  return (
    <button type="button" disabled={off} onClick={does} className={`flex min-h-14 cursor-pointer items-center gap-3 px-2 text-xl font-semibold disabled:cursor-default disabled:opacity-35 ${right ? "justify-end text-good" : "text-muted"}`}>
      {right && children}
      <span data-way={right ? "go" : "skip"} aria-hidden="true" className={right ? "" : "order-first -scale-x-100"}>
        <svg width="56" height="28" viewBox="0 0 56 28" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className={calls && !off ? "motion-safe:animate-[way_1.1s_ease-in-out_3]" : ""}><path d="M3 14h49M41 3l11 11-11 11" /></svg>
      </span>
      {!right && children}
    </button>
  );
}

type Shows = { i: Item; line: ReactNode; word: ReactNode; mark: ReactNode; moved: boolean };
function Face({ i, line, word, mark, moved }: Shows) {
  const { t } = useText(), picture = i.pictures[0], [broken, setBroken] = useState(false);
  return (
    <>
      {picture && !broken ? <img src={picture.url} alt="" draggable={false} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="pointer-events-none block h-full min-h-0 w-full object-cover" /> : <span aria-hidden="true" className="grid place-items-center bg-line/40 text-2xl text-muted">{t(`dev.kind.${i.kind}`)}</span>}
      {/* It can scroll, so it needs the touch rule of its card too, or a swipe that starts on the words does nothing. */}
      <div className="flex max-h-full flex-col gap-1.5 touch-pan-y overflow-y-auto p-5 *:shrink-0">
        <h2 className="line-clamp-3 pb-0.5 text-[1.75rem] leading-[1.15]" dir="auto">{i.title || t(`dev.kind.${i.kind}`)}</h2>
        <p className="line-clamp-3 text-lg" dir="auto">{line}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium">{word}{mark}</p>
        {moved && <p role="status" className="rounded-lg border border-unsure px-3 py-2 text-base">{t("dev.decisions.moved")}</p>}
      </div>
    </>
  );
}

export function Swipe({ order, find, choices, can, line, word, mark, set, back, sheet, send, close }: {
  /** What is there to go through, the easy ones first. */ order: Item[]; /** One that is open, wherever it is in the list by now. */ find: (n: number) => Item | undefined; choices: Record<number, Choice>;
  /** Whether a Go can be marked, or its card has more than one, so somebody has to read which. */ can: (i: Item) => "yes" | "which" | "no";
  line: (i: Item) => ReactNode; word: (i: Item) => ReactNode; mark: (i: Item) => ReactNode;
  set: (i: Item, choice: string) => void; /** Puts back what was chosen before. */ back: (n: number, before: Choice | undefined) => void;
  /** Everything about one, to read or to answer. `next` goes on after an answer that needs nothing more. */ sheet: (i: Item, all: boolean, next: () => void) => ReactNode;
  /** The button that sends them or signs in, across the bottom, or null where neither works. */ send: ReactNode; close: () => void;
}) {
  const { t } = useText(), box = useRef<HTMLDialogElement>(null), inner = useRef<HTMLDialogElement>(null), top = useRef<HTMLElement>(null), drag = useRef<{ id: number; x: number; y: number; at: number; dx: number; moved: boolean } | null>(null), pad = useRef({ dx: 0, over: false, least: Infinity, timer: 0 });
  const [past, setPast] = useState<{ n: number; before: Choice | undefined }[]>([]), [on, setOn] = useState<{ n: number; sha: string; card: string; before: Choice | undefined } | null>(null), [busy, setBusy] = useState(false), [more, setMore] = useState<"" | "answer" | "all">("");
  const seen = new Set(past.map((p) => p.n)), chosen = (i: Item) => answers(choices[i.number], i) && !!choices[i.number].choice;
  // The one on the screen stays there while the list behind it changes, until somebody goes on or it has landed.
  const held = on && find(on.n), rest = order.filter((i) => i !== held && !seen.has(i.number) && !chosen(i)), i = held ?? rest[0], under = held ? rest[0] : rest[1];
  const moved = !!i && on?.n === i.number && (on.sha !== i.head || on.card !== cardKeyOf(i)), may = i && !moved ? can(i) : "no";
  const look = (x: Item, before = choices[x.number]) => setOn({ n: x.number, sha: x.head, card: cardKeyOf(x), before });
  // One that has landed makes way for the next, which can't be marked at once either.
  const rested = () => { setTimeout(() => setBusy(false), REST); };
  useEffect(() => { if (!i || on?.n === i.number) return; drag.current = null; if (on) { setBusy(true); rested(); } look(i); });
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); box.current?.focus(); }, []);
  useEffect(() => { if (more && !inner.current?.open) inner.current?.showModal(); }, [more]);

  const go = (x: Item) => { setPast([...past, { n: x.number, before: on?.before }]); setOn(null); setMore(""); };
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stamps = (dx: number) => {
    const by = (way: string | undefined) => Math.min(1, Math.max(0, (way === "go" ? dx : -dx) / 90));
    top.current?.querySelectorAll<HTMLElement>("[data-stamp]").forEach((s) => { s.style.opacity = String(by(s.dataset.stamp)); });
    // The arrow on that side leans the same way.
    box.current?.querySelectorAll<HTMLElement>("[data-way]").forEach((s) => { s.style.translate = still() ? "" : `${by(s.dataset.way) * (s.dataset.way === "go" ? 10 : -10)}px`; });
  };
  /** Puts the card where the finger has it. One that can't get a Go hardly follows to the right. */
  const lean = (dx: number) => {
    const stuck = dx > 0 && may !== "yes", x = stuck ? dx / 4 : dx;
    if (top.current && !still()) top.current.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`;
    stamps(stuck ? 0 : dx);
  };
  const settle = () => { if (top.current) { top.current.style.transition = "transform .2s"; top.current.style.transform = ""; } stamps(0); };
  const fly = (right: boolean) => {
    if (!i || busy) return;
    if (right && may !== "yes") { settle(); if (may === "which") setMore("all"); return; }
    setBusy(true);
    const el = top.current, wait = still() ? 0 : FLIES;
    if (el && wait) { el.style.transition = `transform ${wait}ms ease-in`; el.style.transform = `translateX(${right ? 130 : -130}%) rotate(${right ? 14 : -14}deg)`; }
    setTimeout(() => { if (right) set(i, goOf(i)!); go(i); rested(); }, wait);
  };
  const undo = () => {
    const last = past.at(-1), x = last && find(last.n);
    if (!last || busy) return;
    back(last.n, last.before); setPast(past.slice(0, -1));
    if (x) look(x, last.before);
  };
  const down = (e: PointerEvent) => { if (busy || drag.current || e.button || e.clientX < EDGE || e.clientX > innerWidth - EDGE) return; drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0, moved: false }; if (top.current) top.current.style.transition = "none"; };
  const move = (e: PointerEvent) => {
    const d = drag.current, el = top.current;
    if (!d || !el || e.pointerId !== d.id) return;
    d.dx = e.clientX - d.x;
    if (!d.moved && Math.hypot(d.dx, e.clientY - d.y) > 8) { d.moved = true; try { el.setPointerCapture(d.id); } catch { /* the finger is gone */ } }
    if (!d.moved) return;
    lean(d.dx);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    const w = top.current?.clientWidth ?? 1, much = Math.abs(d.dx) > w * FAR || (Math.abs(d.dx) > 50 && Math.abs(d.dx) / Math.max(1, e.timeStamp - d.at) > FAST);
    if (d.moved && much) return fly(d.dx > 0);
    settle();
    if (!d.moved) setMore("all");
  };
  useEffect(() => {
    const keys = (e: KeyboardEvent) => { if (more || !["ArrowRight", "ArrowLeft"].includes(e.key)) return; e.preventDefault(); if (!e.repeat) fly(e.key === "ArrowRight"); };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  });
  // A trackpad. After the fingers let go it goes on by itself for a while, ever slower, so what comes after a swipe counts only once it gets faster again.
  useEffect(() => {
    const el = box.current, wheel = (e: WheelEvent) => {
      if (more || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      // Or the browser goes back a page.
      e.preventDefault();
      const p = pad.current, by = Math.abs(e.deltaX);
      clearTimeout(p.timer);
      p.timer = window.setTimeout(() => { p.over = false; if (p.dx) { p.dx = 0; settle(); } }, STILL);
      if (busy || drag.current) { p.least = Infinity; return; }
      if (p.over) { if (by <= p.least * 2 + 8) { p.least = Math.min(p.least, by); return; } p.over = false; }
      if (!i) return;
      if (!p.dx && top.current) top.current.style.transition = "none";
      p.dx -= e.deltaX;
      if (Math.abs(p.dx) > (top.current?.clientWidth ?? 1) * FAR) { const right = p.dx > 0; Object.assign(p, { dx: 0, over: true, least: Infinity }); fly(right); } else lean(p.dx);
    };
    el?.addEventListener("wheel", wheel, { passive: false });
    return () => el?.removeEventListener("wheel", wheel);
  });
  const card = "absolute inset-0 grid grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-3xl border border-line bg-surface text-ink", all = past.length + rest.length + (held ? 1 : 0);
  const leave = () => inner.current?.close(), face = (x: Item, m: boolean) => <Face i={x} line={line(x)} word={word(x)} mark={mark(x)} moved={m} />;
  return (
    <dialog ref={box} tabIndex={-1} onClose={(e) => { if (e.target === box.current) close(); }} aria-label={t("dev.queue")} className="ph-no-capture m-0 h-dvh max-h-none w-full max-w-none overflow-hidden overscroll-none bg-page p-0 text-ink outline-none">
      <div className="mx-auto grid h-full max-w-lg grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 px-4 pt-[max(.625rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center gap-2">
          <button type="button" aria-label={t("walk.close")} className="-ms-2 grid size-11 place-items-center text-2xl text-muted" onClick={() => box.current?.close()}>×</button>
          <span className="flex-1 text-base whitespace-nowrap text-muted" dir="ltr">{i ? `${past.length + 1} / ${all}` : ""}</span>
          {past.length > 0 && <button type="button" className="min-h-11 px-2 font-medium text-link" onClick={undo}><T k="dev.swipe.undo" /></button>}
        </header>
        {i ? (
          <>
            <div className="relative">
              {under && <article key={under.number} aria-hidden="true" className={`${card} translate-y-2.5 scale-[.96]`}>{face(under, false)}</article>}
              <article key={i.number} ref={top} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; settle(); }} className={`${card} cursor-grab touch-pan-y shadow-xl select-none will-change-transform`}>
                {face(i, moved)}
                <span aria-hidden="true" data-stamp="go" style={{ opacity: 0 }} className="absolute top-6 left-5 rounded-xl bg-good px-4 py-1.5 text-3xl font-semibold text-page"><T k="dev.decisions.choice.go" /></span>
                <span aria-hidden="true" data-stamp="skip" style={{ opacity: 0 }} className="absolute top-6 right-5 rounded-xl bg-ink px-4 py-1.5 text-3xl font-semibold text-page"><T k="dev.swipe.skip" /></span>
              </article>
              <p role="status" className="sr-only">{i.title}</p>
            </div>
            {/* The arrows point where the finger goes, in every language. */}
            <footer dir="ltr" className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <Way right={false} calls={!past.length} off={false} does={() => fly(false)}><T k="dev.swipe.skip" /></Way>
              <button type="button" className="min-h-14 px-3 text-base font-medium text-link" onClick={() => { if (!busy) setMore("answer"); }}><T k="dev.decisions.more" /></button>
              <Way right calls={!past.length} off={may === "no"} does={() => fly(true)}><T k="dev.decisions.choice.go" /></Way>
            </footer>
          </>
        ) : (
          <div className="grid content-center gap-4 text-center text-lg">
            <h2 className="text-4xl"><T k="dev.swipe.done" /></h2>
            <p className="text-muted"><T k="dev.swipe.done.about" /></p>
            <button type="button" className={`mx-auto min-h-11 ${SECOND}`} onClick={() => box.current?.close()}><T k="walk.close" /></button>
          </div>
        )}
        {send}
      </div>
      {i && more && (
        <dialog ref={inner} onClose={(e) => { e.stopPropagation(); setMore(""); if (held && moved) look(i, on?.before); }} onClick={(e) => { if (e.target === inner.current) leave(); }} aria-label={i.title || `#${i.number}`} className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl border border-line bg-page p-0 text-ink backdrop:bg-black/50">
          <div className="grid grid-cols-1 gap-3 p-5 pb-0 text-lg wrap-anywhere">
            <h2 className="text-2xl leading-tight" dir="auto">{i.title}</h2>
            {sheet(i, more === "all", () => go(i))}
            <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-page px-5 pt-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
              {chosen(i) && <button type="button" className={`min-h-11 ${MAIN}`} onClick={() => go(i)}><T k="dev.swipe.next" /></button>}
              {more === "answer" && <button type="button" className={`min-h-11 ${SECOND}`} onClick={() => setMore("all")}><T k="dev.swipe.all" /></button>}
              <button type="button" className={`min-h-11 ${SECOND}`} onClick={leave}><T k="dev.submit.cancel" /></button>
            </div>
          </div>
        </dialog>
      )}
    </dialog>
  );
}
