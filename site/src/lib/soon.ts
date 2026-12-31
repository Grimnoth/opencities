/**
 * Waits up to a second for something that a page shows inside `Suspense`. Next.js keeps the server awake only for what is being asked again when the first part of a page goes out.
 * An old answer that comes later than that would never be replaced.
 */
export const soon = (read: Promise<unknown>, most = 1000) => { let timer: ReturnType<typeof setTimeout>; return Promise.race([read.catch(() => {}), new Promise((done) => { timer = setTimeout(done, most); })]).finally(() => clearTimeout(timer)); };
