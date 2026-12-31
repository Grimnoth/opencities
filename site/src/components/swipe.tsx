"use client";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Ids, MAIN, SECOND } from "@/components/submit";
import { T, useText } from "@/components/text";
import { doesOf, goOf } from "@/lib/decide";
import { answers, cardKeyOf, optionsOf, type Choice, type Item } from "@/lib/decisions";

// The same pull requests as the list of /dev/approvals-queue, one at a time: full screen on a phone, and as a stack above the list on a computer. To the right marks a Go, and to the left leaves one untouched in the queue.
// A swipe only marks, as a tap in the list does, so nothing goes to GitHub before Submit. A finger, a mouse, two fingers on a trackpad and the arrow keys all do it.

/** So far, or so fast, a finger has to go before it counts. A drag that starts this close to the edge is the browser's own way back. */
const FAR = 0.33, FAST = 0.6, EDGE = 24;
/** After one flies away the next can't be marked for this long, so that a second tap doesn't mark what nobody has read. */
const FLIES = 220, REST = 250;
/** On a computer the same buttons land under the pointer, so it goes faster. It is still too long for a double click to mark two. */
const FLIES_WIDE = 170, REST_WIDE = 80;
/** Two fingers on a trackpad have let go when nothing more comes for this long. */
const STILL = 140;
/** An arrow that says which way to swipe. It is a button too, for whoever can't swipe, but it doesn't look like one. */
function Way({ right, calls, off, does, children }: { right: boolean; /** It moves a little, to show what to do. */ calls: boolean; off: boolean; does: () => void; children: ReactNode }) {
  return (
    <button type="button" disabled={off} onClick={does} className={`flex min-h-14 cursor-pointer items-center gap-2 px-1 text-xl whitespace-nowrap font-semibold disabled:cursor-default disabled:opacity-35 ${right ? "justify-end text-good" : "text-muted"}`}>
      {right && children}
      <span data-way={right ? "go" : "skip"} aria-hidden="true" className={right ? "" : "order-first -scale-x-100"}>
        <svg width="38" height="28" viewBox="0 0 38 28" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className={calls && !off ? "motion-safe:animate-[way_1.1s_ease-in-out_3]" : ""}><path d="M3 14h31M23 3l11 11-11 11" /></svg>
      </span>
      {!right && children}
    </button>
  );
}

/** Sends one back to its author with the note that is on the button, as the card suggests. */
type Back = { note: string; short: string; does: () => void } | null;
type Shows = { i: Item; back: Back; /** The question that has to be answered first. It takes the place of the line, and the picture gets smaller for it. */ asks: ReactNode; line: ReactNode; word: ReactNode; mark: ReactNode; moved: boolean };
/** One press accepts it, or opens the note when the card has none. It shows what the author will read, most of it on a phone and all of it on a computer. */
function Accept({ back, off, wide }: { back: NonNullable<Back>; off: boolean; wide?: boolean }) {
  return (
    <button type="button" data-back disabled={off} aria-keyshortcuts={wide ? "n" : undefined} onClick={back.does} className="grid w-full cursor-pointer gap-1 rounded-xl border border-line bg-page px-4 py-3 text-start hover:border-link disabled:cursor-default disabled:opacity-40">
      <span className="flex items-center justify-between gap-2 text-lg font-semibold text-link"><T k="dev.decisions.choice.notyet" />{wide ? <Key k="N" /> : <span aria-hidden="true">↩</span>}</span>
      {back.note && <span className={`text-[15px] leading-snug text-muted ${wide ? "" : "line-clamp-3"}`} dir="auto">{wide ? back.note : back.short}</span>}
    </button>
  );
}
function Face({ i, back, asks, line, word, mark, moved }: Shows) {
  const { t } = useText(), picture = i.pictures[0], [broken, setBroken] = useState(false);
  return (
    <>
      {picture && !broken ? <div className="relative min-h-0 overflow-hidden"><img src={picture.url} alt="" draggable={false} referrerPolicy="no-referrer" onError={() => setBroken(true)} className="pointer-events-none absolute inset-0 size-full object-cover" /></div> : asks && i.card ? <div className="grid min-h-0 content-center overflow-hidden bg-line/25 px-5 py-3"><p className="line-clamp-6 text-base text-muted" dir="auto"><Ids says={i.card.summary} /></p></div> : <span aria-hidden="true" className="grid place-items-center bg-line/40 text-2xl text-muted">{t(`dev.kind.${i.kind}`)}</span>}
      {/* The picture fills a box of its own, and the words have their own background: Safari made a picture with a height of 100% as tall as the whole card, under the words. */}
      {/* Without a picture, what it changes takes that place when there is a question below. */}
      {/* It can scroll, so it needs the touch rule of its card too, or a swipe that starts on the words does nothing. */}
      <div className={`relative flex max-h-full flex-col touch-pan-y overflow-y-auto bg-surface p-5 *:shrink-0 ${asks ? "gap-3" : "gap-1.5"}`}>
        <h2 className={`pb-0.5 ${asks ? "line-clamp-2 text-[1.375rem] leading-tight" : "line-clamp-3 text-[1.75rem] leading-[1.15]"}`} dir="auto">{i.title || t(`dev.kind.${i.kind}`)}</h2>
        {asks}
        {line && <p className="line-clamp-3 text-lg" dir="auto">{line}</p>}
        {back ? <Accept back={back} off={moved} /> : <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium">{word}{mark}</p>}
        {moved && <p role="status" className="rounded-lg border border-unsure px-3 py-2 text-base">{t("dev.decisions.moved")}</p>}
      </div>
    </>
  );
}

const Key = ({ k }: { k: string }) => <kbd aria-hidden="true" className="rounded-md border border-current px-1.5 font-sans text-xs leading-5 font-medium opacity-60">{k}</kbd>;
/** A button of the stack, with the key that does the same. */
function Act({ k, name, off, does, className, children }: { k: string; /** What `aria-keyshortcuts` calls it. */ name: string; off?: boolean; does: () => void; className: string; children: ReactNode }) {
  return <button type="button" disabled={off} aria-keyshortcuts={name} onClick={does} className={`flex cursor-pointer items-center justify-center gap-2.5 rounded-xl font-semibold transition-[filter,background-color] disabled:cursor-default disabled:opacity-40 ${className}`}>{children}<Key k={k} /></button>;
}
/** The same for a computer: large pictures on one side, and the words and the buttons on the other. Every card has its buttons in the same spot. */
function Wide({ i, back, asks, line, word, mark, moved, about, says, top, acts }: Shows & { /** How far along, and Undo. */ top: ReactNode; about: ReactNode; /** Fills the place of the pictures where there are none. */ says: ReactNode; acts: ReactNode }) {
  const { t } = useText(), [n, setN] = useState(0), [broken, setBroken] = useState<string[]>([]), pictures = i.pictures.filter((p) => !broken.includes(p.url)), picture = pictures[Math.min(n, pictures.length - 1)];
  return (
    <>
      {picture ? (
        <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] bg-line/40">
          <div className="relative min-h-0 overflow-hidden"><img src={picture.url} alt="" draggable={false} referrerPolicy="no-referrer" onError={() => setBroken([...broken, picture.url])} className="pointer-events-none absolute inset-0 size-full object-contain" /></div>
          {pictures.length > 1 && <div className="flex justify-center gap-2 p-2.5" onPointerDown={(e) => e.stopPropagation()}>{pictures.map((p, x) => <button key={p.url} type="button" aria-label={p.caption || `${x + 1}`} aria-current={p === picture} onPointerEnter={() => setN(x)} onClick={() => setN(x)} className="h-14 w-20 cursor-pointer overflow-hidden rounded-lg border-2 border-transparent opacity-70 aria-[current=true]:border-link aria-[current=true]:opacity-100 [[inert]_&]:border-transparent!"><img src={p.url} alt="" draggable={false} referrerPolicy="no-referrer" className="size-full object-cover" /></button>)}</div>}
        </div>
      ) : <div className="grid min-h-0 content-center gap-4 overflow-y-auto bg-line/25 p-10 text-xl">{says}</div>}
      <div className="grid min-h-0 cursor-auto grid-rows-[auto_minmax(0,1fr)_auto] border-s border-line select-text" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex min-h-12 items-center justify-between px-6 pt-3 text-base text-muted">{top}</div>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-6 pt-1 pb-5 *:shrink-0">
          <h2 className="text-2xl leading-tight font-semibold" dir="auto">{i.title || t(`dev.kind.${i.kind}`)}</h2>
          {asks}
          {back ? <Accept back={back} off={moved} wide /> : <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-medium">{word}{mark}</p>}
          {line && <p className={asks ? "text-base" : "text-lg"} dir="auto">{line}</p>}
          {moved && <p role="status" className="rounded-lg border border-unsure px-3 py-2 text-base">{t("dev.decisions.moved")}</p>}
          {about}
        </div>
        {acts}
      </div>
    </>
  );
}

export function Swipe({ order, find, choices, can, asks, tells, line, word, mark, set, back, sheet, send, close, wide }: {
  /** What is there to go through. */ order: Item[]; /** One that is open, wherever it is in the list by now. */ find: (n: number) => Item | undefined; choices: Record<number, Choice>;
  /** Whether a Go can be marked, or its card has more than one, so somebody has to read which. */ can: (i: Item) => "yes" | "which" | "no";
  /** The note to the author when the card suggests sending it back, or null. */ tells: (i: Item) => { note: string; short: string } | null; /** What somebody has to answer first, or null. */ asks: (i: Item) => ReactNode; /** The line under the title, or null where the question says enough. */ line: (i: Item) => ReactNode; word: (i: Item) => ReactNode; mark: (i: Item) => ReactNode;
  set: (i: Item, choice: string) => void; /** Puts back what was chosen before. */ back: (n: number, before: Choice | undefined) => void;
  /** Everything about one, to read or to answer. `next` goes on after an answer that needs nothing more. */ sheet: (i: Item, all: boolean, next: () => void) => ReactNode;
  /** The button that sends them or signs in, across the bottom, or null where neither works. */ send: ReactNode; close: () => void;
  /** On a computer it is a part of the page instead of a dialog over it. `line` says what it changes with more room than on a phone, `about` who made it and what the checks say, and `says` what the card says. */ wide?: { line: (i: Item) => ReactNode; about: (i: Item) => ReactNode; says: (i: Item) => ReactNode };
}) {
  const { t } = useText(), box = useRef<HTMLElement>(null), dialog = () => box.current as HTMLDialogElement | null, inner = useRef<HTMLDialogElement>(null), top = useRef<HTMLElement>(null), drag = useRef<{ id: number; x: number; y: number; at: number; dx: number; moved: boolean } | null>(null), pad = useRef({ dx: 0, over: false, least: Infinity, timer: 0 });
  const [past, setPast] = useState<{ n: number; before: Choice | undefined }[]>([]), [on, setOn] = useState<{ n: number; sha: string; card: string; before: Choice | undefined } | null>(null), [busy, setBusy] = useState(false), [more, setMore] = useState<"" | "answer" | "all">("");
  const seen = new Set(past.map((p) => p.n)), chosen = (i: Item) => answers(choices[i.number], i) && !!choices[i.number].choice;
  // The one on the screen stays there while the list behind it changes, until somebody goes on, it has landed, or it can't be approved anymore. One that somebody reads or answers in full stays even then.
  const now = on && find(on.n), held = now && (more || chosen(now) || can(now) !== "no") ? now : undefined, rest = order.filter((i) => i !== held && !seen.has(i.number) && !chosen(i)), i = held ?? rest[0], [under, third] = held ? rest : rest.slice(1);
  /** What was chosen before "Not yet" or "No" on the card, until its note is done. */
  const sending = useRef<{ before: Choice | undefined; note: string } | null>(null), [flies, rests] = wide ? [FLIES_WIDE, REST_WIDE] : [FLIES, REST];
  const moved = !!i && on?.n === i.number && (on.sha !== i.head || on.card !== cardKeyOf(i)), may = i && !moved ? can(i) : "no";
  const look = (x: Item, before = choices[x.number]) => setOn({ n: x.number, sha: x.head, card: cardKeyOf(x), before });
  // One that has landed makes way for the next, which can't be marked at once either.
  const rested = () => { setTimeout(() => setBusy(false), rests); };
  useEffect(() => { if (!i || on?.n === i.number) return; drag.current = null; if (on) { setBusy(true); rested(); } look(i); });
  useEffect(() => { if (wide) return; if (!dialog()?.open) dialog()?.showModal(); box.current?.focus(); }, []);
  useEffect(() => { if (more && !inner.current?.open) inner.current?.showModal(); if (more && sending.current) { const field = inner.current?.querySelector("textarea"); field?.focus(); field?.setSelectionRange(field.value.length, field.value.length); } }, [more]);

  const go = (x: Item) => {
    sending.current = null;
    // The button that was pressed leaves with its card, so a keyboard goes on from the stack.
    if (wide && box.current?.contains(document.activeElement)) box.current.focus({ preventScroll: true });
    setPast([...past, { n: x.number, before: on?.before }]); setOn(null); setMore("");
  };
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
    const el = top.current, wait = still() ? 0 : flies;
    if (el && wait) { stamps(right ? 90 : -90); el.style.transition = `transform ${wait}ms ease-in`; el.style.transform = `translateX(${right ? 130 : -130}%) rotate(${right ? 14 : -14}deg)`; }
    setTimeout(() => { if (right) set(i, goOf(i)!); go(i); rested(); }, wait);
  };
  /** Sends it back with the note that the card shows. The card leaves upwards, so it doesn't look like a Go or a Skip. */
  const accept = (x: Item, o: string) => {
    if (busy || moved || x !== i) return;
    setBusy(true);
    const el = top.current, wait = still() ? 0 : flies;
    if (el && wait) { el.style.transition = `transform ${wait}ms ease-in`; el.style.transform = "translateY(-120%)"; }
    setTimeout(() => { set(x, o); go(x); rested(); }, wait);
  };
  const backs = (x: Item): Back => { const o = option(x, "not yet"), says = tells(x); return says && o && !choices[x.number]?.note.trim() ? { ...says, does: () => (says.note ? accept(x, o) : sendBack(o)) } : null; };
  const undo = () => {
    const last = past.at(-1), x = last && find(last.n);
    if (!last || busy) return;
    back(last.n, last.before); setPast(past.slice(0, -1));
    if (x) look(x, last.before);
  };
  /** Marks "Not yet" or "No" and opens its note, which starts with the card's own draft. Going on takes a second press. */
  const sendBack = (o: string | undefined) => { if (!i || !o || busy || moved) return; const before = choices[i.number]; sending.current = { before, note: before?.note ?? "" }; set(i, o); setMore("answer"); };
  /** Somebody who closes the note instead has not chosen, but what they wrote stays. */
  const unsend = (x: Item) => { const s = sending.current, c = choices[x.number]; sending.current = null; if (!s) return; const wrote = !!c?.note.trim() && c.note !== s.note && c.note !== x.card?.draft; back(x.number, wrote ? { ...c, choice: s.before?.choice ?? "" } : s.before); };
  const option = (x: Item, does: "not yet" | "no") => optionsOf(x).find((o) => doesOf(o) === does);
  const down = (e: PointerEvent) => { if (busy || drag.current || e.button || (!wide && (e.clientX < EDGE || e.clientX > innerWidth - EDGE))) return; drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0, moved: false }; if (top.current) top.current.style.transition = "none"; };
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
    // A tap on its button is for the button.
    if (!d.moved && !(e.target as Element).closest("a, button")) setMore("all");
  };
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (wide) {
        // Not while somebody writes, answers in a dialog or reads the list below, where they would mark what they can't see.
        const at = e.target instanceof Element ? e.target : null, seat = box.current?.getBoundingClientRect();
        if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || !seat || seat.top > innerHeight / 2 || seat.bottom < (i ? innerHeight / 2 : 0) || document.querySelector("dialog[open]") || at?.closest("input, textarea, select, [contenteditable]")) return;
        // The letters are where they are on the keyboard when it types another alphabet.
        const k = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : e.key;
        const does = { n: () => { const b = i && backs(i); if (b) b.does(); else sendBack(i && option(i, "not yet")); }, x: () => sendBack(i && option(i, "no")), z: undo, " ": () => { if (i && !busy) setMore("all"); } }[k];
        if (does && !(k === " " && at?.closest("button, a, summary"))) { e.preventDefault(); if (!e.repeat) does(); return; }
      }
      if (more || !["ArrowRight", "ArrowLeft"].includes(e.key)) return; e.preventDefault(); if (!e.repeat) fly(e.key === "ArrowRight");
    };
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
  const undoes = past.length > 0 && <button type="button" aria-keyshortcuts="z" className="flex cursor-pointer items-center gap-2 font-medium text-link" onClick={undo}><T k="dev.swipe.undo" /><kbd aria-hidden="true" className="rounded-md border border-current px-1.5 font-sans text-xs leading-5 opacity-60">Z</kbd></button>;
  const stack = (x: Item, m: boolean) => (
    <Wide i={x} back={backs(x)} asks={asks(x)} line={wide!.line(x)} word={word(x)} mark={mark(x)} moved={m} about={wide!.about(x)} says={wide!.says(x)} top={<><span dir="ltr">{`${past.length + 1} / ${all}`}</span>{undoes}</>} acts={(
      <div dir="ltr" className="grid grid-cols-[2fr_3fr] gap-2.5 border-t border-line p-4 max-xl:grid-cols-2">
        <Act k="←" name="ArrowLeft" does={() => fly(false)} className="min-h-16 bg-line/50 px-2 text-lg hover:bg-line max-xl:text-base"><T k="dev.swipe.skip" /></Act>
        <Act k="→" name="ArrowRight" off={m || can(x) === "no"} does={() => fly(true)} className="min-h-16 bg-good text-xl text-page hover:brightness-110"><T k="dev.decisions.choice.go" /></Act>
        <div className="col-span-2 grid grid-flow-col gap-2.5 text-[15px] leading-tight max-xl:text-sm">
          {option(x, "not yet") && !backs(x) && <Act k="N" name="n" off={m} does={() => sendBack(option(x, "not yet"))} className="min-h-11 border border-line px-2 hover:bg-line/50"><T k="dev.decisions.choice.notyet" /></Act>}
          {option(x, "no") && <Act k="X" name="x" off={m} does={() => sendBack(option(x, "no"))} className="min-h-11 border border-line px-2 hover:bg-line/50"><T k="dev.decisions.choice.no" /></Act>}
          <Act k="␣" name="Space" does={() => { if (!busy) setMore("all"); }} className="min-h-11 border border-line px-2 hover:bg-line/50"><T k="dev.decisions.more" /></Act>
        </div>
      </div>
    )} />
  );
  const leave = () => inner.current?.close(), face = (x: Item, m: boolean) => <Face i={x} back={backs(x)} asks={asks(x)} line={line(x)} word={word(x)} mark={mark(x)} moved={m} />;
  const sheets = i && more && (
    <dialog ref={inner} onClose={(e) => { e.stopPropagation(); setMore(""); unsend(i); if (held && moved) look(i, on?.before); }} onClick={(e) => { if (e.target === inner.current) leave(); }} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && chosen(i)) { e.preventDefault(); go(i); } }} aria-label={i.title || `#${i.number}`} className={`max-h-[90dvh] w-full overflow-y-auto overscroll-contain border ${wide ? "ph-no-capture m-auto max-w-2xl rounded-3xl" : "mx-auto mt-auto mb-0 max-w-lg rounded-t-3xl"} border-line bg-page p-0 text-ink backdrop:bg-black/50`}>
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
      );
  if (wide) return (
    <section ref={box} tabIndex={-1} aria-label={t("dev.tab.person")} className="grid grid-cols-1 outline-none!">
      {i ? (
        <div className="relative mb-6 h-[clamp(27rem,calc(100dvh-20.5rem),50rem)]">
          {/* The furthest first. Each keeps its key on the way up, so it moves there on a spring. */}
          {[third, under, i].map((x, n) => x && (
            <article key={x.number} ref={x === i ? top : undefined} inert={x !== i} aria-hidden={x !== i} onPointerDown={x === i ? down : undefined} onPointerMove={x === i ? move : undefined} onPointerUp={x === i ? up : undefined} onPointerCancel={x === i ? () => { drag.current = null; settle(); } : undefined}
              className={`absolute inset-0 grid origin-bottom grid-cols-[minmax(0,1fr)_24rem] overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-xl transition-[scale,translate] duration-300 ease-[cubic-bezier(.3,1.5,.5,1)] select-none motion-reduce:transition-none xl:grid-cols-[minmax(0,1fr)_31rem] ${["translate-y-6 scale-[.95]", "translate-y-3 scale-[.975]", "translate-y-0 scale-100 cursor-grab"][n]}`}>
              {stack(x, x === i && moved)}
              {x === i && <><span aria-hidden="true" data-stamp="go" style={{ opacity: 0 }} className="absolute top-6 left-6 rounded-xl bg-good px-5 py-2 text-4xl font-semibold text-page"><T k="dev.decisions.choice.go" /></span><span aria-hidden="true" data-stamp="skip" style={{ opacity: 0 }} className="absolute top-6 left-6 rounded-xl bg-ink px-5 py-2 text-4xl font-semibold text-page"><T k="dev.swipe.skip" /></span></>}
            </article>
          ))}
          <p role="status" className="sr-only">{i.title}</p>
        </div>
      ) : <div className="rounded-3xl border border-line bg-surface p-10 text-center">{undoes && <div className="flex justify-center pb-4 text-base">{undoes}</div>}<p className="text-3xl font-semibold"><T k="dev.swipe.done" /></p><p className="mt-2 text-muted"><T k="dev.swipe.done.about" /></p></div>}
      {sheets}
    </section>
  );
  return (
    <dialog ref={(e) => { box.current = e; }} tabIndex={-1} onClose={(e) => { if (e.target === box.current) close(); }} aria-label={t("dev.approvals-queue")} className="ph-no-capture m-0 h-dvh max-h-none w-full max-w-none overflow-hidden overscroll-none bg-page p-0 text-ink outline-none">
      <div className="mx-auto grid h-full max-w-lg grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 px-4 pt-[max(.625rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center gap-2">
          <button type="button" aria-label={t("walk.close")} className="-ms-2 grid size-11 place-items-center text-2xl text-muted" onClick={() => dialog()?.close()}>×</button>
          <span className="flex-1 text-base whitespace-nowrap text-muted" dir="ltr">{i ? `${past.length + 1} / ${all}` : ""}</span>
          {past.length > 0 && <button type="button" className="min-h-11 px-2 font-medium text-link" onClick={undo}><T k="dev.swipe.undo" /></button>}
        </header>
        {i ? (
          <>
            <div className="relative">
              {under && <article key={under.number} inert aria-hidden="true" className={`${card} translate-y-2.5 scale-[.96]`}>{face(under, false)}</article>}
              <article key={i.number} ref={top} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; settle(); }} className={`${card} cursor-grab touch-pan-y shadow-xl select-none will-change-transform`}>
                {face(i, moved)}
                <span aria-hidden="true" data-stamp="go" style={{ opacity: 0 }} className="absolute top-6 left-5 rounded-xl bg-good px-4 py-1.5 text-3xl font-semibold text-page"><T k="dev.decisions.choice.go" /></span>
                <span aria-hidden="true" data-stamp="skip" style={{ opacity: 0 }} className="absolute top-6 right-5 rounded-xl bg-ink px-4 py-1.5 text-3xl font-semibold text-page"><T k="dev.swipe.skip" /></span>
              </article>
              <p role="status" className="sr-only">{i.title}</p>
            </div>
            {/* The arrows point where the finger goes, in every language. */}
            <footer dir="ltr" className="grid grid-cols-[auto_1fr_auto] items-center">
              <Way right={false} calls={!past.length} off={false} does={() => fly(false)}><T k="dev.swipe.skip" /></Way>
              <button type="button" className="min-h-14 px-3 text-base font-medium text-link" onClick={() => { if (!busy) setMore("answer"); }}><T k="dev.decisions.more" /></button>
              <Way right calls={!past.length} off={may === "no"} does={() => fly(true)}><T k="dev.decisions.choice.go" /></Way>
            </footer>
          </>
        ) : (
          <div className="grid content-center gap-4 text-center text-lg">
            <h2 className="text-4xl"><T k="dev.swipe.done" /></h2>
            <p className="text-muted"><T k="dev.swipe.done.about" /></p>
            <button type="button" className={`mx-auto min-h-11 ${SECOND}`} onClick={() => dialog()?.close()}><T k="walk.close" /></button>
          </div>
        )}
        {send}
      </div>
      {sheets}
    </dialog>
  );
}
