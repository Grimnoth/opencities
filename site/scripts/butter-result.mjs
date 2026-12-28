// Only fixed labels and checked numbers go into a comment. Never trust a verdict from the measured page.
import { verdict } from "./frame-stats.mjs";

export const places = ["fr/paris", "gb/london", "gb/fareham"];
export const metrics = ["opens", ...["turn", "low", "across"].flatMap((route) => [route + ".middle", route + ".p95"])];
export const context = "OpenCities / butter";
const median = (a) => [...a].sort((x, y) => x - y)[3];
function check(ok) {
  if (!ok) throw Error("Invalid butter report");
}
function fields(object, keys) {
  check(object && typeof object === "object" && !Array.isArray(object) && Object.keys(object).length === keys.length &&
    keys.every((key) => Object.hasOwn(object, key)));
}

export function describe(data, expected) {
  fields(data, [...Object.keys(expected), "cores", "governors", "result"]);
  check(Object.entries(expected).every(([key, value]) => data[key] === value));
  check(data.cores === "4-7" && Array.isArray(data.governors) && data.governors.length === 2 &&
    data.governors.every((v) => ["performance", "schedutil"].includes(v)));
  const { result } = data;
  fields(result, places);
  let held = false, changed = false;
  const rows = [];
  for (const place of places) {
    const row = result[place];
    fields(row, ["timings", "counts", "proof"]);
    fields(row.timings, metrics);
    const { proof } = row;
    fields(proof, ["sameGeometry", "sameCounts", "samePictures", "bytes", "views"]);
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
    for (const metric of metrics) {
      const samples = row.timings[metric];
      check(Array.isArray(samples) && samples.length === 4 && samples.every((a) =>
        Array.isArray(a) && a.length === 7 && a.every((n) => Number.isFinite(n) && n > 0 && n < 120000)));
      const decision = verdict(...samples);
      held ||= decision === "hold";
      const [a, b, c, d] = samples.map((s) => median(s).toFixed(2));
      rows.push(`| ${place} | ${metric} | ${a} → ${b} | ${c} → ${d} | ${decision} | ${same ? "match" : "review"} |`);
    }
  }
  const description = held ? "Hold for review: confirmed slowdown" : changed ? "Review counts, geometry or pictures" : "No confirmed slowdown";
  const body = [`<!-- butter-timing -->`, `**${description}** (advice only; never an approval).`,
    `Base \`${expected.base}\` → head \`${expected.head}\`. M2 Vulkan, cores 4–7, ${data.governors.join("/")}.`,
    "The page can influence timings and counts. Two sets of seven alternating pairs; medians in ms.",
    "", "| Place | Measure | Base → head | Repeat | Timing | Counts and appearance |",
    "|---|---|---:|---:|---|---|", ...rows].join("\n");
  return { body, description, state: held || changed ? "failure" : "success" };
}
