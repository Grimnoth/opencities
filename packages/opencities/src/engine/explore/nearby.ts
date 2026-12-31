/** Everything is drawn again after this many meters. */
const AGAIN = 10;
type Page = { show(): void; hide(): void };

/** Draws what stands around a person, such as hedges or fences, again and again as they move. Each drawing is made a little in every frame on a second page, while the first still shows. `any` says whether there is anything near a spot, so a place without any there takes no memory. */
export function nearby<P extends Page>({ make, any, draw, done }: { make: () => P; any: (x: number, z: number) => boolean; draw: (page: P, x: number, z: number) => Generator<void, void>; done?: (page: P) => void }) {
  let cx = Infinity, cz = Infinity, walls: unknown, steps: Generator<void, void> | null = null, shown = 0, pages: [P, P] | null = null;
  return {
    /** `contact` changes when walls around the person arrive or change. */
    follow(x: number, z: number, contact?: unknown) {
      // While a drawing is on its way, it is finished first, or someone fast would never see one.
      if (!steps && (Math.hypot(x - cx, z - cz) >= AGAIN || contact !== walls)) {
        cx = x; cz = z; walls = contact;
        if (!pages) { if (!any(x, z)) return; pages = [make(), make()]; }
        steps = draw(pages[1 - shown], x, z);
      }
      if (!steps || !pages) return;
      const end = performance.now() + 1;
      let step;
      do { step = steps.next(); } while (!step.done && performance.now() < end);
      if (!step.done) return;
      steps = null;
      pages[shown].hide(); shown = 1 - shown; pages[shown].show();
      done?.(pages[shown]);
    },
    /** Shows the finished page once more, after a picture it needs has arrived. */
    again() { if (pages && !steps) pages[shown].show(); },
    /** Ends it, and gives the pages back to be thrown away. */
    stop(): P[] { const all = pages ?? []; steps = null; pages = null; return [...all]; },
  };
}
