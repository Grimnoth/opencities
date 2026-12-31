/**
 * How each place paints its streets: the crosswalks, and the lines between lanes.
 *
 * The kind of crosswalk is the one that OpenStreetMap has most often there (`crossing:markings` on 1.4 million crossings, planet file of 2026-12-21).
 * Sizes and lane lines come from the road rules named beside each country. What no source says keeps the usual look, `PLAIN`.
 * A new country or city needs only a line here.
 */

/** `lines` are two solid lines along the crosswalk, `dashes` and `dots` broken ones, `bars` the broad stripes that cars drive over, and `ladder` both. */
export type Kind = "none" | "lines" | "dashes" | "dots" | "bars" | "ladder";
type Paint = "white" | "yellow";
/** Meters painted, then meters left open. No gap is a line that goes on. */
type Dash = [mark: number, gap: number];
type Line = { lines: 1 | 2; dash: Dash };
type Crosswalk = { kind: Kind; paint: Paint };
export type Marks = {
  /** Crosswalks where two main streets meet, and so at traffic lights. */
  lights: Crosswalk;
  /** Crosswalks at all other junctions. */
  other: Crosswalk;
  bars: Dash;
  /** How broad the lines of `lines` and `ladder` are. */
  line: number;
  /** The two broken lines of `dashes` and `dots`. */
  dashes: { width: number; dash: Dash };
  dots: { width: number; dash: Dash };
  /** Between the two directions, on a street with one lane each way and with two. */
  centre: { paint: Paint; two: Line; four: Line };
  /** Between lanes that go the same way. */
  lane: Dash;
  left: boolean;
};

const USUAL: Dash = [3.06, 5.94], dashed = (mark: number, gap: number): Line => ({ lines: 1, dash: [mark, gap] }), broken = dashed(...USUAL), solid: Line = { lines: 1, dash: [1, 0] }, double: Line = { lines: 2, dash: [1, 0] };
const white = (two = broken, four = two) => ({ paint: "white" as const, two, four }), yellow = (two = broken, four = double) => ({ paint: "yellow" as const, two, four });

export const PLAIN: Marks = {
  lights: { kind: "bars", paint: "white" }, other: { kind: "bars", paint: "white" },
  bars: [0.65, 0.65], line: 0.2, dashes: { width: 0.12, dash: [0.5, 0.5] }, dots: { width: 0.3, dash: [0.3, 0.3] },
  centre: white(), lane: USUAL, left: false,
};

type Own = Partial<Omit<Marks, "lights" | "other" | "left">> & { /** At traffic lights, then at other junctions. */ walk?: [lights: Kind, other: Kind]; /** Crosswalks at traffic lights are yellow. */ gold?: true };

export const COUNTRIES: Record<string, Own> = {
  // Secondary source: https://www.dubizzle.com/blog/cars/road-markings-uae/
  ae: { centre: yellow(broken, solid) },
  // https://en.wikipedia.org/wiki/Lane_marker and the city of Bariloche's guide to road signs
  ar: { centre: yellow(solid) },
  at: { walk: ["bars", "none"] },
  // AS 1742.10, in South Australia's supplement: lines of 150 mm, 1 m long and 0.3 m apart
  au: { walk: ["dashes", "none"], dashes: { width: 0.15, dash: [1, 0.3] } },
  // CET São Paulo, Manual de Sinalização Urbana, volume 5
  br: { bars: [0.4, 0.6], centre: yellow(dashed(2, 6)) },
  // https://www.ontario.ca/document/official-mto-drivers-handbook/pavement-markings, and Quebec's page on pavement markings
  ca: { walk: ["lines", "none"], centre: yellow() },
  cl: { walk: ["lines", "bars"] },
  // GB 5768.3: one solid line for one lane each way, two for more
  cn: { bars: [0.4, 0.6], centre: yellow(solid) },
  cu: { walk: ["bars", "none"] },
  // Two broken lines, 0.5 m long and 0.2 m apart, only at lights (VwV-StVO to § 25 and 26). Lane lines in towns are 3 m and 3 m
  de: { walk: ["dashes", "none"], dashes: { width: 0.12, dash: [0.5, 0.2] }, centre: white(dashed(3, 3), solid), lane: [3, 3] },
  dk: { walk: ["bars", "none"] },
  ee: { walk: ["bars", "none"] },
  eg: { walk: ["bars", "none"] },
  es: { walk: ["dots", "bars"], dots: { width: 0.5, dash: [0.5, 0.5] } },
  // Instruction interministérielle sur la signalisation routière, part 7: line T1, and solid on four lanes
  fr: { bars: [0.5, 0.6], centre: white(dashed(3, 10), solid), lane: [3, 10] },
  // Two rows of studs (diagram 1055.1). Traffic Signs Manual, chapter 5: centre line 1008, warning line 1004 and lane line 1005
  gb: { walk: ["dots", "none"], dots: { width: 0.1, dash: [0.1, 0.25] }, centre: white(dashed(2, 4), dashed(4, 2)), lane: [1, 5] },
  // https://www.td.gov.hk/en/road_safety/ : yellow stripes at lights
  hk: { walk: ["bars", "none"], gold: true },
  hu: { walk: ["bars", "none"] },
  // S.I. 181/1997: lines of 100 mm, stripes of 0.5 to 0.7 m, and centre line RRM 002
  ie: { walk: ["lines", "none"], line: 0.1, bars: [0.6, 0.6], centre: white(dashed(3, 3)) },
  // IRC:35-2015. It paints the double line yellow, but doesn't say so for two lanes, and one place has one color here
  in: { centre: { paint: "white", two: dashed(3, 6), four: double } },
  // Shizuoka police, standards for road markings: solid where each side has 6 m or more
  jp: { walk: ["bars", "none"], bars: [0.45, 0.45], centre: white(dashed(5, 5), solid), lane: [5, 5] },
  // Road Traffic Act, enforcement rules, annex 6
  kr: { centre: yellow(solid) },
  lv: { walk: ["bars", "none"] },
  // NOM-034-SCT2/SEDATU-2022
  mx: { bars: [0.4, 0.4], centre: yellow() },
  nl: { walk: ["dashes", "bars"] },
  // Waka Kotahi: 3 m and 7 m
  nz: { centre: white(dashed(3, 7)), lane: [3, 7] },
  // Secondary source: https://roadsign.pk
  pk: { centre: yellow() },
  pt: { walk: ["lines", "bars"] },
  // LTA, Standard Details of Road Elements, SDRE14-8: broken yellow lines at lights
  sg: { walk: ["dashes", "none"], gold: true },
  // Secondary source: https://open-exam-prep.com
  th: { centre: yellow() },
  // General Directorate of Highways: 3 m and 3 m in towns
  tr: { bars: [0.5, 0.5], centre: white(dashed(3, 3)), lane: [3, 3] },
  // Rules for traffic signs, markings and signals, https://law.moj.gov.tw (K0040014)
  tw: { bars: [0.4, 0.4], centre: yellow(dashed(4, 6)), lane: [4, 6] },
  // MUTCD, 11th edition, part 3: https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/part3.pdf
  us: { walk: ["bars", "none"], bars: [0.6, 0.6], line: 0.3, centre: yellow(dashed(3, 9)), lane: [3, 9] },
  // QCVN 41:2024
  vn: { centre: yellow() },
  // SADC Road Traffic Signs Manual, RTM3 and RTM4
  za: { walk: ["lines", "bars"], line: 0.1, bars: [0.6, 0.6] },
};

/** Cities whose crosswalks differ from the rest of their country. */
export const CITIES: Record<string, [lights: Kind, other: Kind]> = {
  "ca/banff": ["lines", "bars"], "ca/conception-bay-south": ["lines", "bars"], "ca/london-ontario": ["ladder", "none"], "ca/ottawa": ["lines", "lines"], "ca/toronto": ["ladder", "none"],
  "de/cologne": ["dashes", "bars"], "de/oelde": ["dashes", "bars"],
  "es/granada": ["bars", "bars"],
  "gb/exmoor-national-park": ["dots", "bars"],
  "in/varkala": ["bars", "none"],
  "jp/hiroshima": ["bars", "bars"], "jp/kobe": ["bars", "bars"], "jp/kofu": ["bars", "bars"], "jp/mount-fuji": ["bars", "bars"], "jp/tokyo": ["bars", "bars"], "jp/yokohama": ["bars", "bars"],
  "nl/amsterdam": ["bars", "bars"], "nl/utrecht": ["dashes", "none"],
  "pl/krakow": ["bars", "none"], "pl/warsaw": ["bars", "none"],
  "th/bangkok": ["bars", "none"], "th/chiang-mai": ["bars", "ladder"],
  "us/atlanta": ["ladder", "none"], "us/bellevue": ["lines", "none"], "us/bonita-springs": ["lines", "lines"], "us/boston": ["ladder", "ladder"], "us/brookline": ["ladder", "none"], "us/camden": ["bars", "bars"], "us/cape-coral": ["lines", "lines"], "us/chicago": ["bars", "bars"], "us/columbus": ["lines", "none"], "us/coral-gables": ["ladder", "lines"], "us/dallas": ["ladder", "none"], "us/flatbush": ["bars", "bars"], "us/fort-lauderdale": ["lines", "none"], "us/fort-myers": ["ladder", "lines"], "us/grand-canyon": ["bars", "bars"], "us/hanover": ["bars", "bars"], "us/idaho-falls": ["lines", "none"], "us/kansas-city": ["lines", "none"], "us/laie": ["bars", "bars"], "us/lehigh-acres": ["bars", "lines"], "us/logan": ["lines", "none"], "us/lubbock": ["lines", "none"], "us/mesa": ["lines", "none"], "us/miami": ["ladder", "lines"], "us/miami-beach": ["ladder", "lines"], "us/naples": ["ladder", "none"], "us/new-york": ["bars", "bars"], "us/oakland": ["lines", "bars"], "us/ogden": ["lines", "none"], "us/orlando": ["ladder", "none"], "us/philadelphia": ["bars", "bars"], "us/portland": ["ladder", "none"], "us/provo": ["lines", "none"], "us/redwood-city": ["lines", "none"], "us/salt-lake-city": ["lines", "none"], "us/san-francisco": ["bars", "bars"], "us/san-mateo": ["lines", "none"], "us/sanibel": ["bars", "bars"], "us/sarasota": ["lines", "lines"], "us/savannah": ["ladder", "none"], "us/scottsdale": ["lines", "none"], "us/st-george": ["lines", "none"], "us/tampa": ["ladder", "none"], "us/urbana-champaign": ["lines", "none"], "us/washington": ["ladder", "ladder"], "us/west-palm-beach": ["lines", "lines"],
};

/** The marks of a place such as `gb/london`. `left` is whether it drives on the left. */
export function marksOf(id: string, left = false): Marks {
  const { walk, gold, ...own } = COUNTRIES[id.split("/")[0]] ?? {}, [lights, other] = CITIES[id] ?? walk ?? ["bars", "bars"];
  return { ...PLAIN, ...own, lights: { kind: lights, paint: gold ? "yellow" : "white" }, other: { kind: other, paint: "white" }, left };
}

/** The same for the shader. The first of each two is at traffic lights, or on two-lane streets. */
export function markUniforms(marks: Marks) {
  const walks = [marks.lights, marks.other], middles = [marks.centre.two, marks.centre.four];
  return {
    uBars: { value: walks.flatMap(({ kind, paint }) => [...(kind === "bars" || kind === "ladder" ? marks.bars : [0, 1]), Number(paint === "yellow")]) },
    uEdges: { value: walks.flatMap(({ kind }) => kind === "lines" || kind === "ladder" ? [marks.line, 1, 0] : kind === "dashes" || kind === "dots" ? [marks[kind].width, ...marks[kind].dash] : [0, 1, 0]) },
    uCentre: { value: middles.flatMap(({ lines, dash }) => [Number(marks.centre.paint === "yellow"), lines, ...dash]) },
    uLane: { value: marks.lane },
    uLeft: { value: marks.left ? 1 : -1 },
    uGold: { value: [0.86, 0.62, 0.12] },
  };
}
