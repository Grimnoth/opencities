/** A way that trains take over the map. `long` is its length in meters, and `stops` holds how far along each stop is and how many seconds trains wait there. On a way that `starts` or `ends` at a buffer, trains stand there first or last. Everywhere else they come from past the edge of the map. */
export type Way = { long: number; stops: [at: number, wait: number][]; speed?: number; starts?: boolean; ends?: boolean };
/** Meters per second that a train gains or loses in each second. */
const GAIN = 0.7;

/** Where the front of a train is, by the seconds since it set out. It slows down for every stop, waits there with its middle at the platform's, and speeds up again. */
export function timeline(way: Way, train: number, speed: number) {
  const waits: { start: number; end: number }[] = [];
  const legs: { from: number; start: number; long: number; top: number; up: number; down: number; time: number }[] = [], first = way.starts ? train : 0, last = way.ends ? way.long : way.long + train, most = Math.min(speed, way.speed ?? speed);
  let at = first, clock = 0, standing = Boolean(way.starts);
  const run = (to: number, stops: boolean) => {
    const long = to - at;
    if (long <= 0) return;
    // On a short leg a train never reaches its full speed.
    const ends = Number(standing) + Number(stops), top = ends ? Math.min(most, Math.sqrt((2 * GAIN * long) / ends)) : most, up = standing ? top / GAIN : 0, down = stops ? top / GAIN : 0, time = up + down + (long - (top * (up + down)) / 2) / top;
    legs.push({ from: at, start: clock, long, top, up, down, time });
    at = to; clock += time; standing = stops;
  };
  for (const [stop, wait] of way.stops) {
    run(Math.min(stop + train / 2, way.long), true);
    waits.push({ start: clock, end: clock + wait });
    clock += wait;
  }
  if (last > at) run(last, Boolean(way.ends));
  return {
    total: clock,
    waitAt: (t: number) => waits.find(({ start, end }) => t >= start && t < end),
    at(t: number) {
      let leg = legs[0];
      if (!leg || t <= leg.start) return first;
      for (const l of legs) { if (l.start > t) break; leg = l; }
      const s = Math.min(t - leg.start, leg.time), left = leg.time - s;
      if (s < leg.up) return leg.from + (GAIN * s * s) / 2;
      if (left < leg.down) return leg.from + leg.long - (GAIN * left * left) / 2;
      return leg.from + (leg.top * leg.up) / 2 + leg.top * (s - leg.up);
    },
  };
}
