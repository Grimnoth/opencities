"use client";
import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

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
    slide.finished.then(free, () => {});
    return free;
  }, [shut, panel, map]);
}
