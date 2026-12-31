/**
 * The A/B tests that run now, each by its flag's key in PostHog. A test shows two versions of something and counts which one works better.
 * With none here, nothing about tests is loaded or sent. How to run one is in docs/ab-tests.md.
 */
export const RUNNING: readonly string[] = ["two-identical-versions"];

/** What we use of PostHog's flags. */
type Flags = { onFeatureFlags: (then: (keys: string[], all: object, about?: { errorsLoading?: boolean }) => void) => unknown; getFeatureFlag: (test: string) => string | boolean | undefined };

/** Hands out versions once PostHog has answered. `patience` is how long someone waits for that, in milliseconds. */
export function versions(running: readonly string[], patience = 1500) {
  let answer: (from: Flags | null) => void;
  const answered = new Promise<Flags | null>((r) => { answer = r; }), given = new Map<string, Promise<string | null>>();
  const ask = async (test: string) => {
    let clock: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<null>((r) => { clock = setTimeout(() => r(null), patience); }), from = await Promise.race([answered, late]);
    clearTimeout(clock);
    // Asking is what counts someone in the test, so whoever didn't get an answer in time isn't counted.
    try { const v = from?.getFeatureFlag(test); return typeof v === "string" ? v : null; } catch { return null; }
  };
  return {
    /** PostHog is here. */
    from: (flags: Flags) => { flags.onFeatureFlags((_, __, about) => answer(about?.errorsLoading ? null : flags)); },
    /**
     * Which version of a test to show. Ask only at the moment someone is about to see it. `null` means the site as it is today: the test isn't running, or no answer came in time.
     * The answer stays the same until the page is loaded again.
     */
    versionOf: (test: string) => {
      if (!running.includes(test)) return Promise.resolve(null);
      if (!given.has(test)) given.set(test, ask(test));
      return given.get(test)!;
    },
  };
}
