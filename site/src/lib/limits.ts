import { createHmac } from "node:crypto";
import type { Store, Write } from "./firestore.ts";

/** What everything that keeps something needs: the database, the secret that codes are made with, and the time. */
export type Base = { store: Store; secret: string; now: () => number };
export const DAY = 86_400_000, HOUR = 3_600_000;

/** A code for an address or a connection. Nobody can find out from it what it was made from. */
export const code = (secret: string, text: string) => createHmac("sha256", secret).update(text).digest("hex").slice(0, 32);

/** How often something happened, such as one connection asking in one hour. It is kept under a code, for a day. */
export function limitsOf({ store, secret, now }: Base) {
  const path = (what: string) => `limits/${code(secret, what)}`;
  const one = (what: string, by = 1): Write => ({ count: path(what), by, data: { at: now() } });
  return {
    /** Whether it may happen once more. It counts nothing. */
    room: async (what: string, most: number) => Number((await store.get(path(what)))?.n ?? 0) < most,
    /** Counts it, and says whether that was still allowed. */
    take: async (what: string, most: number) => ((await store.commit([one(what)]))?.[0] ?? Infinity) <= most,
    /** Counts these back, because nothing came of them. */
    back: (...what: string[]) => store.commit(what.map((w) => one(w, -1))),
  };
}
