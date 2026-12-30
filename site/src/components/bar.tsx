import type { ReactNode } from "react";

/** What the buttons in the row on the map share, on phones and computers alike: their height, their space inside and their letters. */
export const BAR = "flex h-11.5 min-w-0 items-center gap-1.5 px-2 text-start text-[14px] font-semibold whitespace-nowrap sm:gap-2 sm:px-3.5 sm:text-[15px]";
/** The picture on one of them. */
export const ICON = "h-6 w-4.5 shrink-0 sm:w-5";

/** A picture and a name. Where the name leaves no room beside it, the picture wraps onto a second line, which is out of sight. */
export const Named = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <span className="flex h-6 min-w-0 flex-wrap-reverse content-end justify-center gap-x-1 overflow-hidden leading-6 *:max-w-full sm:gap-x-2">{icon}{children}</span>
);

/** The arrow of a button that opens a list, the same on every one. */
export const Down = ({ open }: { open?: boolean }) => (
  <svg className={`size-3 shrink-0 sm:size-3.5 ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 9l7 7 7-7" /></svg>
);

/** What the buttons in the header share. None has an outline, and on a phone they stand side by side, each 44 px wide. */
export const HEAD = "flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-3 font-medium whitespace-nowrap hover:bg-surface max-sm:px-2";
