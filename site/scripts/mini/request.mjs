// A writer supplies two JSON documents. Identity, permissions and GitHub evidence
// come from the dispatcher, never from these documents.
// A reason is public. Publishers must escape it as plain text.
// comparison: Frames desktop, a against b (a need not be main), with walk/night
// as requested by the check. limits: npm run speed on both sides, slowed phone,
// normal and first visits and shape memory. Report b per place: within every
// limit, over but no worse than a, or over and worse. both runs both profiles.
import { MOST_TIMED } from "../speed-plan.mjs";

const id = (s) => typeof s === "string" && /^[a-z0-9-]{1,60}$/.test(s);
const commit = (s) => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
export const place = (s) => typeof s === "string" && /^[a-z]{2}\/[a-z0-9-]{1,60}$/.test(s);
const between = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
const point = (p) => Array.isArray(p) && p.length === 2 && between(p[0], -90, 90) && between(p[1], -180, 180);
const list = (a, max) => Array.isArray(a) && a.length > 0 && a.length <= max;
const distinct = (a, max) => list(a, max) && new Set(a).size === a.length;
const object = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
const fields = (o, allowed) => object(o) && Object.keys(o).every((key) => allowed.includes(key));

function checkSpot(s) {
  if (!fields(s, ["id", "place", "view", "at", "facing", "look", "time", "clock", "height", "distance", "rise", "route", "shots", "marks"]) ||
      !id(s.id) || !place(s.place) || !["map", "foot", "car"].includes(s.view) || !point(s.at)) throw Error("Invalid camera spot");
  if (s.look !== undefined ? !point(s.look) || s.facing !== undefined : !between(s.facing, 0, 360)) throw Error("Give a facing or a target");
  if (s.time !== undefined && !["noon", "night"].includes(s.time)) throw Error("Invalid lighting");
  if (s.clock !== undefined && (typeof s.clock !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s.clock) ||
      !Number.isFinite(Date.parse(s.clock)) || new Date(s.clock).toISOString() !== s.clock.replace("Z", ".000Z"))) throw Error("Invalid UTC clock");
  for (const [key, min, max] of [["height", -500, 10000], ["distance", 1, 30000], ["rise", 0.07, 1.45]]) {
    if (s[key] !== undefined && (s.view !== "map" || !between(s[key], min, max))) throw Error("Invalid map view");
  }
  if (s.route !== undefined && (!list(s.route, 256) || s.route.length < 2 || !s.route.every(point))) throw Error("Invalid route");
  if (s.marks !== undefined && (!s.route || s.shots !== undefined)) throw Error("Distance marks need a route instead of shot times");
  for (const [a, max] of [[s.shots, 60], [s.marks, 3000]]) {
    if (a !== undefined && (!list(a, 20) || !a.every((n, i) => between(n, 0, max) && (!i || n > a[i - 1])))) throw Error("Invalid capture sequence");
  }
}

function checkJob(job, spots) {
  if (!object(job)) throw Error("Invalid job");
  if (job.kind !== "opening" || job.places !== undefined) {
    if (!distinct(job.places, 12) || !job.places.every(place)) throw Error("Invalid places");
  }
  if (job.kind === "opening") {
    if (!fields(job, ["kind", "measure", "places", "reason", "walk", "night"]) ||
        !["comparison", "limits", "both"].includes(job.measure)) throw Error("Invalid opening fields");
    if (job.reason !== undefined) {
      if (!job.places || typeof job.reason !== "string" || !job.reason.trim() || job.reason.length > 240 || /[\p{Cc}\p{Bidi_Control}]/u.test(job.reason)) throw Error("Give places and a short public reason");
      for (const key of ["walk", "night"]) if (job[key] !== undefined && typeof job[key] !== "boolean") throw Error("Invalid timing option");
    } else if (job.walk !== undefined || job.night !== undefined) throw Error("Only a reason can override the check");
    return;
  }
  if (!distinct(job.sizes, 2) || !job.sizes.every((size) => ["desktop", "phone"].includes(size))) throw Error("Invalid screen sizes");
  const options = ["kind", "sizes", "places", "spots", "repeat"];
  if (job.repeat !== undefined && (!Number.isInteger(job.repeat) || !between(job.repeat, 1, 9))) throw Error("Invalid repeat count");
  if (job.kind === "pictures") {
    if (!fields(job, [...options, "sides"]) || !["both", "b"].includes(job.sides)) throw Error("Invalid picture options");
  } else if (job.kind === "frames") {
    if (!fields(job, [...options, "profile", "moves"]) || !["steady", "walk-start"].includes(job.profile)) throw Error("Invalid frame profile");
    if (job.moves !== undefined && (job.profile !== "steady" || !distinct(job.moves, 3) || !job.moves.every((m) => ["stand", "turn", "walk"].includes(m)))) throw Error("Invalid movements");
  } else throw Error("Unknown job kind");
  if (!id(job.spots) || !Object.hasOwn(spots, job.spots)) throw Error("Missing spot list");
  for (const s of spots[job.spots]) {
    if (!job.places.includes(s.place)) throw Error("Spot outside the prepared places");
    if (job.kind === "frames" && (s.shots || s.marks || (job.profile === "walk-start" && s.view !== "foot"))) throw Error("Invalid frame spot");
  }
}

// Count visits, movements and captures on each side. Each spot already names
// one place. Reserve the largest check answer before its notice is available.
function work(job, spots, count) {
  if (job.kind === "opening") {
    const comparison = job.measure === "limits" ? 0 : job.reason ? 1 + Number(!!job.walk) + Number(!!job.night) : 3;
    return 2 * count * (comparison + (job.measure === "comparison" ? 0 : 2));
  }
  const group = spots[job.spots], times = job.sizes.length * (job.repeat ?? 1);
  if (job.kind === "frames") return 2 * times * group.length * (job.moves?.length ?? (job.profile === "steady" ? 3 : 1));
  return times * (job.sides === "both" ? 2 : 1) * group.reduce((n, s) => n + (s.shots?.length ?? s.marks?.length ?? 1), 0);
}

/** Read a v1 request and its named lists of camera spots. No paths or commands. */
export function request(text, cameras = "{}") {
  if (typeof text !== "string" || typeof cameras !== "string" || Buffer.byteLength(text) + Buffer.byteLength(cameras) > 60_000) throw Error("Invalid request size");
  const r = JSON.parse(text), spots = JSON.parse(cameras);
  if (!fields(r, ["v", "pr", "a", "b", "mergeOntoA", "jobs"]) || r.v !== 1 || !commit(r.a) || !commit(r.b)) throw Error("Expected a v1 request with two full commits");
  if (r.pr !== undefined && (!Number.isSafeInteger(r.pr) || r.pr < 1)) throw Error("Invalid pull request");
  if (r.mergeOntoA !== undefined && typeof r.mergeOntoA !== "boolean") throw Error("Invalid comparison");
  if (!list(r.jobs, 12) || !object(spots)) throw Error("Invalid jobs or spot lists");
  for (const [name, group] of Object.entries(spots)) {
    if (!id(name) || !list(group, 64) || !r.jobs.some((j) => j?.spots === name)) throw Error("Invalid or unused spot list");
    group.forEach(checkSpot);
    if (new Set(group.map((s) => s.id)).size !== group.length) throw Error("Duplicate spot");
  }
  const seen = new Set();
  let places = 0, total = 0;
  for (const job of r.jobs) {
    checkJob(job, spots);
    const key = JSON.stringify(job, Object.keys(job).sort());
    if (seen.has(key)) throw Error("Duplicate job");
    seen.add(key);
    const count = job.kind === "opening" && !job.reason ? Math.max(MOST_TIMED, job.places?.length ?? 0) : job.places.length;
    places += count;
    total += work(job, spots, count);
  }
  if (places > 16) throw Error("Too many places in one request");
  if (total > 512) throw Error("Too much work in one request");
  return { ...r, spots };
}
