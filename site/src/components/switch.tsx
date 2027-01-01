import type { ReactNode } from "react";

/** Something to turn on or off, with a line below its name that says what it does. */
export const Switch = ({ on, onChange, name, note, icon }: { on: boolean; onChange: (on: boolean) => void; name: string; note: ReactNode; icon: ReactNode }) => (
  <button role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="flex w-full touch-manipulation items-center gap-3 rounded-lg text-start outline-offset-4 hover:bg-transparent!">{icon}
    <span className="min-w-0 flex-1"><span className="block leading-tight font-semibold">{name}</span><span className="mt-0.5 block text-[13px] leading-snug text-muted">{note}</span></span>
    <span className={`flex h-6 w-10 shrink-0 rounded-full p-0.5 ${on ? "justify-end bg-[#1d8a4e]" : "bg-black/45"}`} aria-hidden><span className="size-5 rounded-full bg-white" /></span>
  </button>
);
