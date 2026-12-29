// Only fixed labels and checked numbers go into a comment. Never trust a verdict from the measured page.
import { verdict } from "./frame-stats.mjs";
import { pictureTime } from "./frame-proof.mjs";

export const places = ["fr/paris", "gb/london", "gb/fareham"];
export const metrics = ["opens", ...["turn", "low", "across"].flatMap((route) => [route + ".middle", route + ".p95"])];
const median = (a) => [...a].sort((x, y) => x - y)[3];
function check(ok) {
  if (!ok) throw Error("Invalid butter report");
}
function fields(object, keys) {
  check(object && typeof object === "object" && !Array.isArray(object) && Object.keys(object).length === keys.length &&
    keys.every((key) => Object.hasOwn(object, key)));
}

export function describe(data, expected, { source, revision }) {
  check(/^[a-z0-9-]+\/[a-z0-9_-]+$/i.test(source) && /^[a-f0-9]{40}$/.test(revision));
  fields(data, [...Object.keys(expected), "cores", "governors", "result", ...(data.picture === true ? ["picture"] : [])]);
  check(Object.entries(expected).every(([key, value]) => data[key] === value));
  check(data.cores === "4-7" && Array.isArray(data.governors) && data.governors.length === 2 &&
    data.governors.every((v) => ["performance", "schedutil"].includes(v)));
  const { result } = data;
  fields(result, places);
  const dated = Object.hasOwn(result[places[0]]?.proof ?? {}, "pictureTime");
  let held = false, changed = false;
  const rows = [], reasons = [];
  for (const place of places) {
    const row = result[place];
    fields(row, ["timings", "counts", "proof", "lowState"]);
    check(typeof row.lowState === "boolean");
    if (row.lowState) reasons.push(`${place}: sustained low GPU state`);
    fields(row.timings, metrics);
    const { proof } = row;
    fields(proof, ["sameGeometry", "sameCounts", "samePictures", "bytes", "views", ...(dated ? ["pictureTime"] : [])]);
    if (dated) check(proof.pictureTime === pictureTime);
    check([row.counts, proof.sameGeometry, proof.sameCounts, proof.samePictures].every((v) => typeof v === "boolean"));
    check(Number.isSafeInteger(proof.bytes) && proof.bytes > 0 && proof.bytes < 2e9);
    check(Array.isArray(proof.views) && proof.views.length === 2);
    const same = row.counts && proof.sameGeometry && proof.sameCounts && proof.samePictures;
    for (const [i, v] of proof.views.entries()) {
      const numbers = ["raw", "masked", "controlRaw", "controlMasked", "max", "mask"];
      fields(v, ["name", "pixels", ...numbers]);
      check(v.name === ["opening", "above"][i] && v.pixels === 900000 &&
        numbers.every((key) => Number.isInteger(v[key]) && v[key] >= 0 && v[key] <= v.pixels));
      check(v.masked <= v.raw && v.controlMasked <= v.controlRaw && v.max <= v.mask);
      if (proof.samePictures) check(Math.max(v.masked, v.controlMasked) <= 450 &&
        Math.max(v.raw, v.controlRaw) <= Math.max(450, v.max));
    }
    changed ||= !same;
    const stalls = [];
    for (const metric of metrics) {
      const samples = row.timings[metric];
      check(Array.isArray(samples) && samples.length === 4 && samples.every((a) =>
        Array.isArray(a) && a.length === 7 && a.every((n) => Number.isFinite(n) && n > 0 && n < 120000)));
      if (samples.some((series) => series.some((n) => n > 2 * median(series)))) stalls.push(metric);
      const decision = verdict(...samples);
      held ||= decision === "hold";
      const [a, b, c, d] = samples.map((s) => median(s).toFixed(2));
      rows.push(`| ${place} | ${metric} | ${a} → ${b} | ${c} → ${d} | ${decision} | ${same ? "match" : "review"} |`);
    }
    if (stalls.length) reasons.push(`${place}: stalled visits (${stalls.join(", ")})`);
  }
  const description = reasons.length ? "Unusable timing run — repeat needed" :
    held ? "Hold for review: confirmed slowdown" : changed ? "Review counts, geometry or pictures" : "No confirmed slowdown";
  const run = `https://github.com/william-wei-zhu/opencities/actions/runs/${expected.run}/attempts/${expected.attempt}`;
  const key = `${expected.run}-${expected.attempt}`;
  const body = [`<!-- butter-timing -->`, `**${description}** (advice only; never an approval).`,
    `Base \`${expected.base}\` → head \`${expected.head}\`. M2 Vulkan, cores 4–7, ${data.governors.join("/")}.`,
    `[Frames run](${run}) · [Raw results](https://github.com/${source}/blob/${revision}/${key}.json)`,
    "", "The page can influence timings and counts.",
    ...(reasons.length ? ["", ...reasons.map((reason) => `- ${reason}`)] : [
      "Two sets of seven alternating pairs; medians in ms.",
      "", "| Place | Measure | Base → head | Repeat | Timing | Counts and appearance |",
      "|---|---|---:|---:|---|---|", ...rows]),
    ...(data.picture ? ["", `![Paris, London and Fareham: base left, head right](https://raw.githubusercontent.com/${source}/${revision}/${key}.webp)`] : [])].join("\n");
  return { body, description };
}
