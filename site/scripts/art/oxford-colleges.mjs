// Draws Oxford's colleges: node site/scripts/art/oxford-colleges.mjs places/gb/oxford, with the names of some at the end to do only those.
// The laser scan gives every roof, wall height, chimney and dormer. What the windows and parapets look like is known for each range, but their exact sizes are typical ones.
import { M, lathe, ngon, pinnacle, side, tower, turret } from "./college-kit.mjs";
import { around } from "./london-kit.mjs";
import { LEADED, OLD, SLATE, STONE, run } from "./oxford.mjs";

const tudor = { kind: "tudor", doors: 4 }, old = { ...tudor, ...OLD }, hall = { kind: "hall", ...LEADED }, chapel = { kind: "chapel", ...LEADED }, georgian = { kind: "georgian", doors: 5, ...SLATE }, jacobean = { kind: "jacobean", doors: 4 }, victorian = { kind: "victorian", doors: 5, ...SLATE };
const NOTES = "Heights, roofs, chimneys and dormers are from the Environment Agency's laser scan of early 2023, and the walls stand on OpenStreetMap's outlines. The windows, battlements and other details under about a meter are typical of their time, not measured.";
const college = (o) => ({ notes: NOTES, ...o });

/** Butterfield's patterned walls at Keble: red brick with bands of white stone and blue-black brick. */
const BANDS = [[1.2, 0.3, "stone #dccdaa"], [2.3, 0.35, "brick #5e4a4c"], [3.6, 0.3, "stone #dccdaa"], [4.8, 0.5, "brick #5e4a4c"], [6.1, 0.3, "stone #dccdaa"], [7.4, 0.35, "brick #5e4a4c"], [8.6, 0.3, "stone #dccdaa"], [10, 0.5, "brick #5e4a4c"], [11.4, 0.3, "stone #dccdaa"], [12.8, 0.35, "brick #5e4a4c"], [14.2, 0.3, "stone #dccdaa"]];
const keble = { ...victorian, wall: "brick #98503f", trim: "stone #dccdaa", dark: "brick #5e4a4c", stack: "brick #98503f", stripes: BANDS };

const LIST = {
  brasenose: college({ building: "w227672554", name: "Brasenose College", parts: [
    [old, ["w227672554", "w301653290", "w301653291", "w301653292", "w301653293", "w301653294", "w301653295", "w301661560", "w301661558", "w297710660", "w293724016", "w297710658", "w297710659"]], [old, ["w297710656"]], [hall, ["w297710647"]], [chapel, ["w60929921"]],
    [tudor, ["w297710648", "w297710655", "w297710650", "w297710652", "w297710653", "w297710654", "w301661546", "w301661548", "w301661550", "w301661556", "w301661553"]]] }),
  university: college({ building: "w297760074", name: "University College", parts: [
    [tudor, ["w297760074", "w297525315", "w297525320", "w297525321", "w297525322", "w297525323", "w297525324", "w297525325", "w297525327", "w297525328", "w297525330", "w297525317", "w297525318", "w297914365", "w297525308"]], [chapel, ["w112557741"]], [hall, ["w297525287"]], [tudor, ["w66454360"]], [{ ...chapel, pinnacle: false }, ["w297525329"]], [jacobean, ["w66454376"]]] }),
  queens: college({ building: "w27151764", name: "The Queen's College", parts: [
    [{ ...georgian, top: "cornice" }, ["w27151764"]], [georgian, ["w27151079"]], [{ ...georgian, windows: "sash", floors: 1 }, ["w27042203", "w27151753", "w89415136"]], [georgian, ["w27042135"]]] }),
  allsouls: college({ building: "w301650424", name: "All Souls College", parts: [
    [old, ["w301650424", "w301650425", "w301650426", "w301650427", "w301650411", "w301650413", "w301774452"]], [chapel, ["w228850334"]], [hall, ["w301650409"]], [old, ["w301650410", "w301771913", "w301650429", "w301650416", "w301650419", "w301650428"]], [{ ...chapel, buttress: 0.5 }, ["w62118518"]], [old, ["w301650422", "w301650423"]], [georgian, ["w301650431"]], [{ kind: "cloister", ...LEADED, top: "parapet" }, ["w301650408"]]], also: ["w227773847"] }),
  lincoln: college({ building: "w301653289", name: "Lincoln College", parts: [
    [old, ["w301653289", "w301653287", "w301661538", "w301661562", "w301661566", "w301661567"]], [hall, ["w301661540"]], [chapel, ["w301653288"]], [tudor, ["w301661568", "w301661565", "w301661564"]]] }),
  exeter: college({ building: "w227761181", name: "Exeter College", parts: [
    [tudor, ["w227761181", "w301630468", "w301630469", "w301630470", "w301630471", "w301630472", "w301630473", "w301630474", "w301630475", "w301630476", "w301630477", "w301630478", "w301630465", "w301630466", "w301630467", "w1418427621"]], [hall, ["w227762234"]], [jacobean, ["w301630464"]]] }),
  jesus: college({ building: "w227803491", name: "Jesus College", parts: [
    [tudor, ["w227803491", "w301448600", "w301448601", "w301448602", "w301448603", "w301448604", "w301448605", "w301448606", "w301448607", "w301448608", "w301448613", "w301448614", "w301448615", "w301448616", "w301448617", "w301448619", "w294960705"]], [hall, ["w301448598"]], [chapel, ["w191369421"]], [jacobean, ["w301448609", "w301448599", "w301448610"]]] }),
  hertford: college({ building: "w301468878", name: "Hertford College", parts: [
    [georgian, ["w301468877", "w301468878", "w301468879", "w301468880", "w228464753", "w301468860", "w301468881"]], [chapel, ["w62333107"]], [{ ...jacobean }, ["w301468869", "w301468870", "w301468872", "w301468873", "w301468874", "w301468875", "w301468876", "w301468882"]]] }),
  newcollege: college({ building: "r3961794", name: "New College", parts: [
    [old, ["r3961794"]], [{ ...chapel, ...OLD }, ["w23762392"]], [{ ...hall, ...OLD }, ["w23950697", "w297867730"]], [old, ["w23950708"]], [old, ["w23762346", "w1040542244", "w1040542243"]], [{ kind: "cloister", ...OLD }, ["r11267"]], [old, ["w62091707", "w126369411", "w126369483"]]], also: ["w126369404"] }),
  newcollege2: college({ building: "w126369479", name: "New College, Holywell Buildings", parts: [[victorian, ["w126369479"]], [victorian, ["w228200461"]]] }),
  magdalen: college({ building: "r182657", name: "Magdalen College", parts: [
    [old, ["r182657"]], [{ ...chapel, ...OLD }, ["w38255267"]], [{ ...hall, ...OLD }, ["w77881439"]], [old, ["w77881412"]], [old, ["w77881383"]], [tudor, ["w77881421", "w77881303"]], [old, ["w77881410", "w297913636", "w77881309", "w77881425", "w77881441"]], [tudor, ["w77881448", "r12631161"]]] }),
  magdalen2: college({ building: "w38255269", name: "Magdalen College New Building", parts: [[{ ...georgian, arcade: true }, ["w38255269"]]] }),
  merton: college({ building: "w301498998", name: "Merton College", parts: [
    [old, ["w301498998", "w301498993", "w301498994", "w301498995", "w95664347", "w301498996", "w301498992"]], [{ ...hall, ...OLD }, ["w39607373"]], [old, ["w301498999", "w301499000", "w301499001", "w39606975", "w228196820"]], [{ ...jacobean, ...OLD }, ["w301498988", "w301498989", "w301498990", "w301498991", "w301499011", "w301498997"]], [jacobean, ["w301499006", "w301499007", "w301499008", "w301499009", "w301499010"]]] }),
  corpus: college({ building: "w227757604", name: "Corpus Christi College", parts: [
    [old, ["w227757604", "w300514938", "w300514939", "w300514940", "w300514941", "w300514942", "w300514943", "w300514944", "w300514945", "w300514946"]], [hall, ["w300514927"]], [chapel, ["w300514925"]], [old, ["w300514948", "w300514931", "w112571408", "w112571398"]], [georgian, ["w112571404"]]] }),
  oriel: college({ building: "w228217135", name: "Oriel College", parts: [
    [jacobean, ["w228217135", "w297378806", "w297378807", "w297875358", "w297875359", "w297875833", "w297378808", "w297378805", "w297378801", "w297378809"]], [hall, ["w297378802"]], [chapel, ["w62375721"]], [georgian, ["w62124682"]], [jacobean, ["w297378803", "w62123776", "w62124680", "w297876284"]], [{ ...jacobean, floors: 4 }, ["w62124679"]]] }),
  christchurch: college({ building: "w24077527", name: "Christ Church", parts: [
    [{ ...tudor, top: "parapet" }, ["w24077527"]], [{ ...tudor, top: "parapet" }, ["w24075773", "w359897757", "w166689681"]], [{ ...tudor, top: "parapet" }, ["w849367648", "w849367647", "w931780661"]], [hall, ["w146575301"]], [tudor, ["w148100589"]], [{ kind: "plain" }, ["w359895135"]], [tudor, ["w931833393"]]] }),
  peckwater: college({ building: "w24449069", name: "Peckwater Quadrangle", parts: [
    [{ ...georgian, pilasters: "ionic" }, ["w24449069"]], [{ ...georgian, floors: 3, fronts: [{ near: [-131, -211], reach: 22, floors: 2, bay: 5.4, w: 1.9, tall: 4.4, cols: 4, rows: 6, pilasters: "leaf", doors: 0 }] }, ["w24448698"]], [georgian, ["w24450437", "w301894833", "w301894834"]]] }),
  keble: college({ building: "w296009662", name: "Keble College", parts: [
    [{ ...keble, kind: "hall", dormers: false, buttress: 0.8, w: 2.4, from: 0.42, to: 0.92, bay: 5.2, top: "parapet", stripes: BANDS }, ["w296009662", "w295051660", "w295051661"]],
    [keble, ["w90709838", "w228658820", "w90709864"]], [keble, ["w90709858", "w90709867"]], [keble, ["w90709852", "w296008123"]]] }),
  stedmund: college({ building: "w297847779", name: "St Edmund Hall", parts: [
    [{ ...old, doors: 3 }, ["w297847778", "w297847779", "w297847780", "w297847781", "w297847782", "w297847783", "w297847784", "w297847785", "w227484714"]], [{ kind: "georgian", ...SLATE, quoins: true, chimneys: false }, ["w227479101", "w227479102"]], [jacobean, ["w227480040", "w227480041"]]] }),
  worcester: college({ building: "w849457928", name: "Worcester College", parts: [
    [{ ...georgian, floors: 3, doors: 0, fronts: [{ near: [-725, 218], reach: 8, floors: 2, arcade: true, doors: 0 }] }, ["w849457928", "w849457927", "w69991341"]], [{ ...georgian, floors: 3, doors: 3 }, ["w301621505", "w301621506", "w301621507", "w301621508", "w301621509", "w301621510", "w169617900"]],
    [{ ...old, doors: 2, top: "eaves", dormers: true }, ["w93711479", "w301621501", "w301621502"]]] }),
  meadow: college({ building: "w24450278", name: "Meadow Building", parts: [[{ ...victorian, floors: 5 }, ["w24450278"]]] }),
  balliol: college({ building: "w227664176", name: "Balliol College", parts: [
    [victorian, ["w227664176", "w296615741", "w303916217", "w303916218", "w296615757", "w303916219", "w303916220", "w296615729"]], [chapel, ["w296615723"]], [{ ...hall, ...SLATE }, ["w296615727"]], [tudor, ["w49424069", "w296618260", "w296618261"]], [victorian, ["w362249442", "w303916212", "w296615763", "w296615767", "w303916213", "w296615751", "w303916214", "w303916215", "w303916216", "w296615739", "w296615748"]]] }),
  trinity: college({ building: "w296490471", name: "Trinity College", parts: [
    [{ ...georgian, floors: 1, bay: 5, w: 2.2, tall: 6.4, first: 2.6, cols: 4, rows: 7, doors: 0, chimneys: false, dormers: false }, ["w23184279"]], [hall, ["w296490471"]], [old, ["w296490472", "w296490473", "w296490475", "w296490476"]], [georgian, ["w23184290", "w23184300"]], [jacobean, ["w23184387"]], [jacobean, ["w23184275"]]] }),
  stjohns: college({ building: "w228363362", name: "St John's College", parts: [
    [old, ["w228363362", "w297318626", "w297318627", "w300444722", "w300444723", "w300444724", "w297318628", "w297318629"]], [hall, ["w297318625"]], [chapel, ["w90731142"]], [tudor, ["w296656204", "w296656205", "w300441412", "w300441413", "w296656206", "w296656207", "w296656208"]], [jacobean, ["w296659584", "w296659585", "w296659586", "w300449259", "w300449261", "w300449262", "w300449264", "w300449266", "w300449267"]]] }),
  wadham: college({ building: "w227519775", name: "Wadham College", parts: [
    [{ ...jacobean, top: "battlements" }, ["w227519775", "w296199326", "w296199327", "w296199318", "w296199319", "w300280493"]], [{ ...hall, ...SLATE }, ["w292739198"]], [chapel, ["w228700929"]], [jacobean, ["w296199309", "w296199313", "w65237631"]]] }),
  pembroke: college({ building: "w228236697", name: "Pembroke College", parts: [
    [tudor, ["w228236697", "w300217645", "w300217646", "w300217647", "w300217648", "w300217649", "w300217650", "w300217651", "w300217635", "w300217636"]], [georgian, ["w27583208"]], [hall, ["w300217654"]], [tudor, ["w300217637", "w300217638", "w300217639", "w300217640", "w300217641", "w300217642", "w300217643", "w300217644", "w27583229", "w300217652"]]] }),
};
const RAD = Math.PI / 180, { cos, sin, PI } = Math;
/** A gate tower: an arch with a door, a large window over it and smaller ones above. `at` is its middle, `w` how wide its front is, and `z` its foot and top. */
const gate = (d, at, turn, w, [z0, z1], { l = w + 0.8, s = STONE, stages, arch = true, ...o } = {}) => { const h = z1 - z0; return tower(d, { at, turn: turn * RAD, w, l, z0: z0 - 1.5, z1, m: s.wall, trim: s.trim, lines: [z0 + h * 0.36, z0 + h * 0.68], ...(arch && { arch: { w: w * 0.42, h: h * 0.27, y: z0 + 0.1, sides: [0] } }), stages: stages ?? [{ y: z0 + h * 0.41, h: h * 0.2, w: w * 0.34, lights: 3, transom: 0.5, kind: "square" }, { y: z0 + h * 0.74, h: h * 0.15, w: w * 0.26, lights: 2, kind: "square" }], ...o }); };
/** A small eight-sided lantern with columns, a dome and a gold ball. */
const lantern = (d, c, r, z0, z1, { m = STONE.trim, roof = M.lead, turn = 0, posts = true } = {}) => { const h = z1 - z0, y0 = z0 + h * 0.18, y1 = z0 + h * 0.55; lathe(d, m, c, 8, [[r * 1.15, z0 - 1], [r * 1.15, y0], [r * 0.8, y0 + 0.05], [r * 0.8, y1]], turn); for (const f of around(ngon(c, r * 0.8, 8, turn))) d.k.pane(M.glass, f, f.long * 0.22, f.long * 0.78, y0 + 0.4, y1 - 0.4, 0.03); if (posts) d.ring(...c, r, y0, y1, 8, r * 0.11, { m, sides: 8, turn: 0.5 }); lathe(d, m, c, 8, [[r, y1], [r * 1.2, y1 + 0.15], [r * 1.2, y1 + 0.45], [r, y1 + 0.5]], turn); lathe(d, roof, c, 16, [[r * 1.02, y1 + 0.45], [r * 0.98, y1 + h * 0.08], [r * 0.75, y1 + h * 0.17], [r * 0.35, y1 + h * 0.24], [r * 0.14, y1 + h * 0.3], [0.04, z1 - 0.3]], turn); d.ball(...c, z1 - 0.5, 0.2, M.gold, 8); };
/** A clock with gold hands on a blue face. */
const clock = (d, f, u, y, r) => { d.k.slab("paint #20305a", f, Array.from({ length: 24 }, (_, i) => [u + r * cos((i / 24) * 2 * PI), y + r * sin((i / 24) * 2 * PI)]), 0, 0.1); d.k.hoop(M.gold, f, [u, y], [[r + 0.14, 0], [r + 0.14, 0.2], [r - 0.08, 0.2], [r - 0.08, 0.1]], 24); for (const [t, a] of [[0.75, 1.15], [0.5, 2.6]]) { const q = (e) => { const [x, h, n] = f.at(u + r * e * cos(a), y + r * e * sin(a), 0.16); return [x, -n, h]; }; d.bar(M.gold, q(0), q(t), 0.12 * r, 0.05); } };
/** A slender spire on a roof ridge. */
const fleche = (d, c, r, z0, z1, m = M.lead) => { const h = z1 - z0; lathe(d, m, c, 8, [[r, z0 - 1], [r * 0.9, z0 + h * 0.15], [r * 1.1, z0 + h * 0.17], [r * 0.55, z0 + h * 0.18], [r * 0.55, z0 + h * 0.4], [r * 1.15, z0 + h * 0.41], [r * 0.7, z0 + h * 0.48], [0.04, z1]]); for (const q of ngon(c, r * 0.85, 8)) d.bar(m, [...q, z0 + h * 0.17], [...q, z0 + h * 0.41], 0.16); };

const DRAW = {
  brasenose(d) { gate(d, [-99.5, 42], 13.5, 7.6, [63.6, 79.4], { s: OLD }); gate(d, [-107, -54], -76, 7.4, [63, 82.6], { l: 7, turrets: { r: 0.9, up: 1.6 } }); },
  university(d) { gate(d, [73, -45], 78, 6.6, [62.3, 78.4]); gate(d, [105, -45.4], 78, 6.6, [61, 78.4]); d.dome(M.lead, 37.5, -47, 4.2, 73, 4, { n: 24, steps: 7, stop: 0.9 }); lathe(d, STONE.wall, [37.5, -47], 16, [[4.2, 66], [4.2, 72.6], [4.6, 72.8], [4.6, 73.1], [4.2, 73.2]]); lantern(d, [37.5, -47], 0.9, 77, 80); },
  queens(d) {
    // A dome on eight pairs of columns over the gate, with a queen's statue under it.
    const c = [134.6, -19.8], t = 8 * RAD, m = STONE.trim; lathe(d, STONE.wall, c, 4, [[3.7, 60], [3.7, 69.2], [4, 69.4], [4, 69.8], [3.4, 69.9]], t); const f = side([133.2, -24.4], [137.4, -23.8]); d.k.slab(M.door, f, [[0.9, 62], [3.4, 62], [3.4, 65.4], [2.9, 66.3], [2.15, 66.7], [1.4, 66.3], [0.9, 65.4]], -0.4, 0.03); d.ring(...c, 2.7, 69.9, 74, 8, 0.28, { m: STONE.wall, cap: "ionic", turn: 0.35, sides: 9 }); d.ring(...c, 2.7, 69.9, 74, 8, 0.28, { m: STONE.wall, cap: "ionic", turn: 0.65, sides: 9 });
    d.k.turned(m, ...c, [[2.4, 74], [3.2, 74.1], [3.2, 74.7], [3.5, 74.9], [3.5, 75.1], [2.7, 75.2]], 24); d.dome(M.lead, ...c, 2.8, 75.1, 2.6, { n: 24, steps: 7, ribs: 8, stop: 0.93 }); d.ball(...c, 77.5, 0.35, M.gold); d.figure(...c, 69.9, 3, m);
    // The lantern over the passage between the hall and the chapel.
    lathe(d, STONE.wall, [139.3, 29.6], 4, [[2.3, 74], [2.3, 80], [2.6, 80.2], [2.6, 80.5], [2.2, 80.8]], t); lantern(d, [139.3, 29.6], 1.7, 80.8, 90.4, { turn: t });
  },
  allsouls(d) {
    // Hawksmoor's twin towers: each floor steps back until only thin stone posts are left.
    for (const [x, y] of [[9.4, 67.2], [12.4, 55.2]]) {
      const c = [x, y], a = 14 * RAD, { wall: m, trim: t } = STONE; tower(d, { at: c, turn: a, w: 6.9, z0: 61.5, z1: 77.6, m, trim: t, top: "parapet", corners: 0.9, pins: 3.4, lines: [68.5, 73.4], stages: [{ y: 64, h: 3.4, w: 1.6, lights: 2 }, { y: 69.4, h: 3, w: 1.6, lights: 2 }, { y: 74, h: 2.8, w: 1.5, lights: 2 }] });
      tower(d, { at: c, turn: a, w: 5.2, z0: 77.5, z1: 84.4, m, trim: t, top: "open", pins: 4.2, mids: 1, stages: [{ y: 78.6, h: 4.8, w: 1.7, lights: 2, kind: "bell" }] }); lathe(d, m, c, 8, [[1.9, 84.3], [1.7, 88.6], [2, 88.8], [2, 89]], a); for (const f of around(ngon(c, 1.85, 8, a))) d.k.pane("slate #5b554b", f, 0.4, f.long - 0.4, 85.2, 88, 0.04); for (const q of ngon(c, 2.1, 8, a)) pinnacle(d, q, 0.22, 84.4, 7.6, t, a); lathe(d, t, c, 8, [[1.5, 88.9], [0.9, 90.4], [0.3, 91.2], [0.05, 94.2]], a);
    }
    // The gate to Radcliffe Square, under a cap shaped like an onion.
    const c = [-37.4, 48.2], a = 14 * RAD, g = tower(d, { at: c, turn: a + PI, w: 5.4, z0: 61.4, z1: 71, m: STONE.wall, trim: STONE.trim, top: "parapet", pins: 3, corners: 0.7, arch: { w: 2.6, h: 4.6, y: 62.9, sides: [0, 2]} }); for (const f of g.walls.filter((_, i) => i % 2 === 0)) for (const u of [0.9, 1.6]) for (const q of [u, f.long - u]) d.k.block(M.iron, f, q - 0.03, q + 0.03, 63, 66, 0, 0.05);
    lathe(d, STONE.trim, c, 8, [[2.1, 71], [2.1, 72.4], [2.3, 72.5], [2, 72.6]], a); lathe(d, M.lead, c, 16, [[2.05, 72.5], [2.2, 73.2], [1.9, 74.2], [1.1, 75], [0.5, 75.6], [0.2, 76.6], [0.05, 78]], a);
  },
  exeter(d) { gate(d, [-223.7, 69.6], 193.5, 7.6, [64.6, 83.9], { l: 7.2, turrets: { r: 0.8, up: 1.4 } }); gate(d, [-231, 108.4], 193.5, 7.2, [64, 83.8], { turrets: { r: 0.8, up: 1.2 } }); },
  jesus(d) { gate(d, [-233.6, 57], 13.5, 7, [64.8, 80.2]); gate(d, [-336.4, 63], 193.5, 6.6, [64.8, 83]); },
  hertford(d) { tower(d, { at: [-24.4, 109.8], turn: 13.5 * RAD, w: 5.4, z0: 61, z1: 80.4, m: STONE.wall, trim: STONE.trim, top: "parapet", lines: [75], stages: [{ y: 76.2, h: 3, w: 1.6, lights: 2, kind: "bell" }] }); },
  newcollege(d) {
    const { wall: m, trim: t } = OLD; tower(d, { at: [40.2, 176.3], turn: 10.5 * RAD, w: 9, z0: 60.7, z1: 90.6, m, trim: t, corners: 1.2, lines: [70, 80.4], stages: [{ y: 82.4, h: 4.8, w: 1.9, lights: 2, kind: "bell" }, { y: 73, h: 2, w: 0.7, lights: 1 }] }); turret(d, [36.4, 172.8], 1.4, 60.7, 95, { m, trim: t, lines: [70, 80.4, 90.6] });
    turret(d, [55.8, 160], 1.3, 62, 87.6, { m, trim: t }); lathe(d, STONE.trim, [124, 138], 8, [[0.9, 80], [0.9, 86], [1.2, 86.2], [0.05, 89.2]]);
  },
  newcollege2(d) { gate(d, [162.6, 197.6], 99, 8, [61.6, 84.6], { l: 9.4, turrets: { r: 0.9, up: 1.6 } }); },
  magdalen(d) { gate(d, [433.6, -91], 11.5, 7.4, [57.6, 76.6], { s: OLD, l: 7, turrets: { r: 0.95, up: 1.5 }, stages: [{ y: 64, h: 4.4, w: 2.8, lights: 4, transom: 0.5, kind: "square" }, { y: 70.6, h: 4, w: 2.6, lights: 4, transom: 0.5, kind: "square" }] }); },
  merton(d) { gate(d, [60, -187.6], 104, 6.6, [59.6, 75], { s: OLD }); },
  corpus(d) { gate(d, [-57, -217], 193.5, 6.2, [60, 73.4], { s: OLD }); },
  christchurch(d) {
    // Tom Tower: a gate between two rounded turrets, and Wren's eight-sided belfry with its dome over it.
    const { wall: m, trim: t } = STONE, c = [-245.2, -311], z = 60.6, a = 3 * RAD, east = [cos(a), sin(a)], p = (u, v) => [c[0] + east[0] * u - east[1] * v, c[1] + east[1] * u + east[0] * v], g = tower(d, { at: c, turn: a + PI, w: 10.6, l: 12.4, z0: z - 1.5, z1: z + 21, m, trim: t, top: "none", lines: [z + 7.4, z + 13.4], arch: { w: 4.2, h: 6, y: z, sides: [0, 2], rise: 2 }, stages: [{ y: z + 8.6, h: 7.8, w: 3.4, lights: 4, rise: 2.6, transom: 0.5, sides: [0, 2] }] });
    for (const f of [g.walls[0], g.walls[2]]) { clock(d, f, f.long / 2, z + 18.9, 1.15); d.k.slab(t, f, [[f.long / 2 - 2.6, z + 16.6], [f.long / 2, z + 17.6], [f.long / 2 + 2.6, z + 16.6], [f.long / 2, z + 18]], 0, 0.25); for (const u of [1.6, f.long - 1.6]) { d.k.slab("stone #a08d6c", f, [[u - 0.55, z + 8.4], [u + 0.55, z + 8.4], [u + 0.55, z + 10.6], [u, z + 11.4], [u - 0.55, z + 10.6]], 0, 0.04); d.figure(...f.plan(u, 0.35), z + 8.4, 2, t); } }
    for (const v of [-6, 6]) { turret(d, p(-5.9, v), 1.9, z - 1.5, z + 14.2, { m, trim: t, cap: "none", turn: a, lines: [z + 1.6, z + 4.6, z + 7.4, z + 10.6] }); lathe(d, M.lead, p(-5.9, v), 8, [[2.05, z + 14.2], [2, z + 14.8], [1.7, z + 15.8], [0.9, z + 16.7], [0.3, z + 17.3], [0.05, z + 18.8]], a); for (const f of around(ngon(p(-5.9, v), 1.92, 8, a))) for (const y of [2, 5, 8, 11]) d.k.slab("stone #a08d6c", f, [[0.3, z + y], [f.long - 0.3, z + y], [f.long - 0.3, z + y + 1.6], [f.long / 2, z + y + 2.1], [0.3, z + y + 1.6]], -0.1, 0.03); }
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { turret(d, p(u * 4.4, v * 4.4), 1, z + 17, z + 23.6, { m, trim: t, cap: "none", turn: a, lines: [z + 21] }); lathe(d, M.lead, p(u * 4.4, v * 4.4), 8, [[1.1, z + 23.6], [1.05, z + 24], [0.7, z + 24.9], [0.2, z + 25.6], [0.04, z + 27]], a); }
    const y0 = z + 21, y1 = z + 30.4; lathe(d, t, c, 8, [[5.3, y0 - 0.4], [5.3, y0], [4.7, y0 + 0.7]], a);
    for (const f of around(ngon(c, 4.65, 8, a))) { const l = f.long, h = { u0: l / 2 - 1.15, u1: l / 2 + 1.15, y0: y0 + 1.6, y1: y0 + 7.8, deep: 0.45, arch: true, rise: 1.9, fill: (q, e) => { d.k.pane("slate #4d4840", f, q.u0, q.u1, q.y0, q.y1, e); for (const u of [l / 2]) d.k.block(t, f, u - 0.09, u + 0.09, q.y0, q.y1, e, e + 0.15); d.k.block(t, f, q.u0, q.u1, q.y0 + 2.4, q.y0 + 2.6, e, e + 0.14); } }; d.k.wall(m, f, 0, l, y0, y1, 0, [h]); d.dress(f, { ...h, rise: 1.15 }, 0, { frame: 0, m: t }); d.k.slab(t, f, [[l / 2 - 1.5, y0 + 7], [l / 2 - 1.25, y0 + 7], [l / 2, y0 + 9.2], [l / 2 + 1.25, y0 + 7], [l / 2 + 1.5, y0 + 7], [l / 2, y0 + 10.4]], 0, 0.22); d.band(f, 0, l, y1 - 0.2, y1 + 0.1, 0.25, t, [0.4, 0.4]); }
    for (const q of ngon(c, 4.75, 8, a)) pinnacle(d, q, 0.34, y0 + 0.4, 12.2, t, a); lathe(d, M.lead, c, 16, [[4.7, y1 + 0.05], [4.75, y1 + 0.7], [4.4, y1 + 1.9], [3.5, y1 + 3.4], [2.3, y1 + 4.7], [1.3, y1 + 5.5], [0.75, y1 + 6.4], [0.4, y1 + 7.6], [0.06, y1 + 9.4]], a); d.ball(...c, y1 + 9.2, 0.3, M.gold);
    // The bell tower over the stairs of the hall has a tall turret at each corner.
    for (const q of [[-157.2, -356.2], [-143, -355], [-144.2, -343], [-158.4, -344.2]]) turret(d, q, 1.35, 60, 89, { m, trim: t, cap: "spire", lines: [80] });
  },
  meadow(d) { gate(d, [-103, -393.4], 262, 7.4, [57.4, 84.6], { l: 7, turrets: { r: 0.8, up: 1.6 }, top: "open" }); },
  balliol(d) { gate(d, [-288.6, 163.4], 283.5, 7.6, [64.2, 85.2], { turrets: { r: 0.9, up: 1.4 } }); turret(d, [-295.2, 165], 1.5, 63, 85, { m: STONE.wall, trim: STONE.trim, cap: "spire", lines: [78] }); fleche(d, [-298.2, 199], 0.9, 81.8, 90.6); lathe(d, STONE.trim, [-352.4, 277.2], 8, [[1.5, 82], [1.5, 85], [1.8, 85.2], [1.7, 85.4]]); lathe(d, M.lead, [-352.4, 277.2], 8, [[1.7, 85.4], [1.3, 86.4], [0.4, 87.4], [0.05, 89.8]]); },
  trinity(d) { const t = tower(d, { at: [-283.4, 242], turn: 202 * RAD, w: 8.4, l: 6, z0: 61.5, z1: 81, m: STONE.wall, trim: STONE.trim, top: "none", lines: [70.4, 76.6], arch: { w: 2.6, h: 4.6, y: 63.1, sides: [0] }, stages: [{ y: 71.6, h: 3.4, w: 1.7, lights: 2, rise: 0.85 }, { y: 77.4, h: 2.6, w: 1.5, lights: 2, kind: "bell", rise: 0.75 }] }); for (const f of t.walls) { d.balustrade(f, 0, f.long, 81.1, 82.3, { m: STONE.trim }); for (const u of [0.5, f.long - 0.5]) d.pilaster(f, u, 0.7, 63.4, 80.6, { m: STONE.wall, trim: STONE.trim, cap: "ionic" }); } for (const q of t.plan) d.figure(q[0] * 0.95 + -283.4 * 0.05, q[1] * 0.95 + 242 * 0.05, 82.3, 2.2, STONE.trim); },
  stjohns(d) { gate(d, [-413, 342], 193.5, 7.2, [63.4, 79.6], { s: OLD }); },
  wadham(d) { gate(d, [-112.6, 304], 193.5, 7, [63.4, 78.6]); lantern(d, [-61.4, 307], 1.3, 79, 84.4); turret(d, [-72, 340], 1.1, 63, 82, { m: STONE.wall, trim: STONE.trim }); },
  pembroke(d) { gate(d, [-348, -308], 283.5, 6.6, [61.6, 78.6]); lantern(d, [-411, -321], 1, 76.4, 80.4, { posts: false }); },
  peckwater(d) { gate(d, [-82, -214.6], 13.5, 7, [60.8, 74.4], { top: "parapet", stages: [{ y: 70, h: 2.6, w: 1.8, lights: 2, kind: "square" }] }); },
};
for (const [n, draw] of Object.entries(DRAW)) LIST[n].draw = draw;
await run(LIST);
