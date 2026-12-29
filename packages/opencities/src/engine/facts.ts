import type { Facts } from "./data.ts";

/** How much of the file is read in one step, in characters. That takes a slow phone about 10 ms. */
const STEP = 100_000;

/**
 * Reads what the map says about each building into `into`, in short steps. Amsterdam has 41,000 buildings, and all at once they froze a slow phone.
 * The file has one building on each line. A piece that ends in the middle of a building isn't valid JSON, so any other file is read whole. It stops early once `over` says that the city was closed.
 */
export async function readFacts(text: string, into: Record<string, Facts>, rest: () => Promise<void>, over = () => false) {
  try {
    for (let from = text.indexOf("{") + 1, to = 0; to < text.length; from = to + 1) {
      const cut = text.indexOf(',\n"', from + STEP);
      to = cut < 0 ? text.length : cut;
      const some = JSON.parse(cut < 0 ? `{${text.slice(from)}` : `{${text.slice(from, to)}}`) as Record<string, Facts>;
      Object.assign(into, some);
      if (to < text.length) await rest();
      if (over()) return;
    }
  } catch { Object.assign(into, JSON.parse(text)); }
}
