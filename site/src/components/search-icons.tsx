/** What a row of the search leads to, which decides its picture. */
export type Look = "landmark" | "sight" | "building" | "street" | "shop" | "city" | "park" | "near" | "globe" | "add" | "address";
const GRAY = "bg-[#f0f0f0] text-[#0a0a0a]", GOLD = "bg-[#fdefcf] text-[#8a5a00]", BLUE = "bg-[#e1eefc] text-[#0b4f94]", GREEN = "bg-[#e0f2e8] text-[#1d6b4c]";
const LOOKS: Record<Look, [tint: string, d: string]> = {
  landmark: [GOLD, "M12 3l2.700 5.900 6.300.700-4.700 4.300 1.300 6.300L12 17l-5.600 3.200 1.300-6.300L3 9.600l6.300-.700Z"],
  sight: [GREEN, "M2.500 19 9 7l4 7M10.500 19 16 10l5.500 9ZM2.500 19h9"],
  building: [GRAY, "M5.500 21V4h9v17M14.500 10h4v11M3 21h18M8.500 8h3M8.500 12h3M8.500 16h3"],
  street: [BLUE, "M8 3 4.500 21M16 3l3.500 18M12 4v3M12 10.500v3M12 17v3"],
  shop: [GRAY, "M4 9.500 5.500 4h13L20 9.500M4 9.500a2.600 2.600 0 0 0 5.300 0 2.600 2.600 0 0 0 5.400 0 2.600 2.600 0 0 0 5.300 0M5.500 12.500V20h13v-7.500M10 20v-4.500h4V20"],
  city: [GRAY, "M3 21V11h5v10M8 21V4h7v17M15 21v-8h6v8M2 21h20M11.500 8v.010M11.500 12v.010M11.500 16v.010"],
  park: [GREEN, "M12 21v-5M12 3 6.500 10h3L5 16h14l-4.500-6h3Z"],
  near: [BLUE, "M12 5.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M12 12v.010"],
  globe: [BLUE, "M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19ZM2.500 12h19M12 2.500c2.800 2.600 4.200 5.800 4.200 9.500s-1.400 6.900-4.200 9.500c-2.800-2.600-4.200-5.800-4.200-9.500s1.400-6.900 4.200-9.500Z"],
  address: [BLUE, "M12 21.500s7-6.200 7-11.700a7 7 0 0 0-14 0c0 5.500 7 11.700 7 11.700ZM12 7.300a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z"],
  add: [GOLD, "M12 5v14M5 12h14"],
};
export const Picture = ({ look, busy }: { look: Look; busy?: boolean }) => (
  <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${LOOKS[look][0]}`} aria-hidden>
    <svg className={busy ? "motion-safe:animate-spin" : ""} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={LOOKS[look][1]} /></svg>
  </span>
);
