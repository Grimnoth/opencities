/** What happens to someone in avatar mode when the address names a city: they are there already, they travel there with their ride and everybody on it, or the map opens anew. */
export const wayTo = (id: string, { roaming, here, connected }: { roaming: boolean; /** The city they are in, or were in last. */ here: string; /** Whether the maps of other cities can be reached from this one. */ connected: boolean }): "stay" | "travel" | "open" =>
  !roaming ? "open" : id === here ? "stay" : connected ? "travel" : "open";

/** What Escape closes in avatar mode, one thing at a time. The last one is full screen, and it never ends avatar mode: only "Back to map view" does. */
export const LAYERS = ["avatars", "invitation", "people", "emoji", "rides", "shop", "page", "map", "full"] as const;
export type Layer = (typeof LAYERS)[number];
export const closes = (open: Partial<Record<Layer, boolean>>): Layer | null => LAYERS.find((x) => open[x]) ?? null;
