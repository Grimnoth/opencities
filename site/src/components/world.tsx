"use client";
import { useEffect, useState } from "react";
import type { Listed } from "@/lib/brand";
import { Globe, type Rings } from "./globe";

/** The whole world in place of the city map, with every place on it. Choosing one flies there. */
export function World({ leaving, places, current, onPick, ...rings }: { /** It fades away over the city. */ leaving: boolean; places: Listed[]; current: Listed; onPick: (p: Listed) => void } & Rings) {
  const [hover, setHover] = useState<string | null>(null), [dive, setDive] = useState<Listed | null>(null);
  useEffect(() => { if (!leaving) setDive(null); }, [leaving]);
  return (
    <div inert={leaving} className={`visible absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#101418,#000_70%)] transition-opacity duration-(--move-globe) motion-reduce:transition-none starting:opacity-0 ${leaving ? "pointer-events-none opacity-0" : ""}`}>
      <Globe {...rings} still={leaving} places={places} shown={places} start={current.center} hover={hover} onHover={setHover} onPick={(p) => (p.id === current.id ? onPick(p) : setDive(p))} dive={leaving ? null : dive} onArrive={() => dive && onPick(dive)} />
      <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-500 ${dive ? "opacity-70 delay-500" : "opacity-0"}`} />
    </div>
  );
}
