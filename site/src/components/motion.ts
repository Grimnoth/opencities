"use client";
import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

/** Follows `on`, but a moment late when it turns off, so a page can fade away before it goes. */
export function useStay(on: boolean, ms: number): boolean {
  const [here, setHere] = useState(on);
  useEffect(() => {
    if (on) return setHere(true);
    const t = setTimeout(() => setHere(false), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return on || (here && ms > 0);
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

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Makes a `ref` for something that opens over the city. When it closes, a still copy of it fades away, so nothing has to wait for that. */
export const fadeAway = (ms: number) => (el: HTMLElement | null) => {
  if (!el || !ms) return;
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
    copy.animate({ opacity: 0, translate: "0 6px" }, { duration: Math.min(ms, 120), easing: "ease-out", fill: "forwards" }).finished.finally(() => copy.remove());
  });
};
