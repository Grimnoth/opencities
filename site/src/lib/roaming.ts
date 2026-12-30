/** What happens to someone in avatar mode when the address names a city: they are there already, they travel there with their ride and everybody on it, or the map opens anew. */
export const wayTo = (id: string, { roaming, here, connected }: { roaming: boolean; /** The city they are in, or were in last. */ here: string; /** Whether the maps of other cities can be reached from this one. */ connected: boolean }): "stay" | "travel" | "open" =>
  !roaming ? "open" : id === here ? "stay" : connected ? "travel" : "open";

/** What Escape closes in avatar mode, one thing at a time. The last one is full screen, and it never ends avatar mode: only "Map view" does. */
export const LAYERS = ["avatars", "invitation", "people", "emoji", "rides", "shop", "page", "map", "full"] as const;
export type Layer = (typeof LAYERS)[number];
export const closes = (open: Partial<Record<Layer, boolean>>): Layer | null => LAYERS.find((x) => open[x]) ?? null;

/** Loads what someone picked under "Get around", while the menu shows it already. If that fails, `back` puts the menu on what they still have. Only the newest pick says anything: null means that they picked something else meanwhile. */
export async function picked(latest: { current: number }, load: () => Promise<unknown>, back: () => void): Promise<"idle" | "failed" | null> {
  const turn = ++latest.current;
  try { await load(); return turn === latest.current ? "idle" : null; } catch {
    if (turn !== latest.current) return null;
    back();
    return "failed";
  }
}
