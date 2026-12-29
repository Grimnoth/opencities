"use client";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

/** How long one page takes to fade into another. Matches `duration-250`. */
export const FADE = 250;
/** Follows `on`, but a moment late when it turns off, so a page can fade away before it goes. */
export function useStay(on: boolean): boolean {
  const [here, setHere] = useState(on);
  useEffect(() => {
    if (on) return setHere(true);
    const t = setTimeout(() => setHere(false), FADE);
    return () => clearTimeout(t);
  }, [on]);
  return on || here;
}

/** Keeps the map at one size, in the middle of its window, while the panel beside it slides. Resizing it for every picture of the slide would be slow. */
export function useSteadyMap(shut: boolean, panel: RefObject<HTMLElement | null>, map: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    // There is none on a phone, or for someone who asked for less motion.
    const slide = panel.current?.getAnimations().find((a) => a instanceof CSSTransition && a.transitionProperty === "margin-left"), el = map.current;
    if (!slide || !el) return;
    // As wide as the map without the panel, which is its size at one end of the slide.
    Object.assign(el.style, { width: `${panel.current!.parentElement!.clientWidth}px`, left: "50%", right: "auto", translate: "-50%" });
    const free = () => { Object.assign(el.style, { width: "", left: "", right: "", translate: "" }); };
    // It also ends when it is cut short, as by full screen. A newer slide has a size of its own.
    let over = false;
    const end = () => { if (!over) free(); };
    slide.finished.then(end, end);
    return () => { over = true; free(); };
  }, [shut, panel, map]);
}

/** How long the small map takes to grow, and how. The engine's own zoom goes the same way. */
const GROW = 350, EASE = "cubic-bezier(.215,.61,.355,1)", calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A `ref` for something that opens over the city. When it closes, a still copy of it fades away, so nothing has to wait for that. */
export function fadeAway(el: HTMLElement | null) {
  if (!el) return;
  const parent = el.parentElement;
  return () => queueMicrotask(() => {
    if (el.isConnected || !parent?.isConnected || calm()) return;
    const copy = el.cloneNode(true) as HTMLElement;
    copy.inert = true;
    copy.ariaHidden = "true";
    for (const part of [copy, ...copy.querySelectorAll<HTMLElement>(".rise, .appear")]) part.style.animation = "none";
    const chosen = el.querySelectorAll("select");
    copy.querySelectorAll("select").forEach((s, i) => { s.value = chosen[i].value; });
    parent.append(copy);
    copy.animate({ opacity: 0, translate: "0 6px" }, { duration: 160, easing: "ease-out", fill: "forwards" }).finished.finally(() => copy.remove());
  });
}

/** Moves a box from its place for `!big` to its place for `big`, or back. The canvas in it keeps the larger size on the way, because drawing it at every size would be slow. */
export function useGrow(box: RefObject<HTMLElement | null>, big: boolean, classes: (big: boolean) => string) {
  const was = useRef(big), how = useRef(classes);
  how.current = classes;
  useLayoutEffect(() => {
    const el = box.current, canvas = el?.querySelector("canvas");
    if (was.current === big || !el || !canvas) return;
    was.current = big;
    if (calm()) return;
    const place = () => ({ left: `${el.offsetLeft}px`, top: `${el.offsetTop}px`, width: `${el.offsetWidth}px`, height: `${el.offsetHeight}px`, right: "auto", bottom: "auto" });
    el.className = how.current(!big);
    // Halfway through the other way, it turns around from where it is.
    const from = place(), other = [canvas.clientWidth, canvas.clientHeight];
    el.className = how.current(big);
    el.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation || a instanceof CSSTransition)) a.cancel(); });
    const free = () => { Object.assign(canvas.style, { position: "", left: "", top: "", translate: "", width: "", height: "", maxWidth: "" }); };
    free();
    const to = place(), [w, h] = big ? [canvas.clientWidth, canvas.clientHeight] : other;
    Object.assign(canvas.style, { position: "absolute", left: "50%", top: "50%", translate: "-50% -50%", width: `${w}px`, height: `${h}px`, maxWidth: "none" });
    const move = el.animate([from, to], { duration: GROW, easing: EASE });
    move.finished.then(free, () => {});
  }, [big, box]);
}
