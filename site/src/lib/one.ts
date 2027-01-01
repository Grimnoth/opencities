// What the browser does in one tab at a time. The account menu is on every page, so this stays small.

export type Locks = Pick<LockManager, "request">;
/** Runs what renews or ends a sign-in, one at a time in all tabs. Each renewal ends the one before, and one that answers late would sign somebody in again who has just left. */
export const signing = <T,>(work: () => Promise<T>, locks: Locks | undefined = globalThis.navigator?.locks): Promise<T> => (locks ? locks.request("opencities-sign-in", work) as Promise<T> : work());
/** Asks our server to sign somebody out, or null when no answer comes. */
export const leave = (post: typeof fetch = fetch, locks?: Locks): Promise<Response | null> => signing(() => post("/api/auth/sign-out", { method: "POST" }).catch(() => null), locks);
