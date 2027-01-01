// 14 photo-verified 3D architectural models for Santander's Puertochico, Calle Castelar,
// Dique de Gamazo, San Martín, Reina Victoria & Península de la Magdalena (.glb):
//   node site/scripts/art/santander-puertochico.mjs <name> .cache/glbs/puertochico/<slug>.glb
//   node site/scripts/art/santander-puertochico.mjs --all .cache/glbs/puertochico
// Footprints from OpenStreetMap (santander-puertochico.json). Materials, silhouettes and roof forms
// verified visually against openly licensed Wikimedia Commons photographs.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, abs, max, min, hypot, floor } = Math;
const MAP = JSON.parse(readFileSync(new URL("santander-puertochico.json", import.meta.url), "utf8"));

const area = (p) => p.reduce((t, [x, y], i) => {
  const [a, b] = p[(i + 1) % p.length];
  return t + x * b - a * y;
}, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
const at = (e, n, y) => [e, y, -n];

function makeHelpers(s) {
  const lid = (m, out, holes, y) => {
    const v = (p) => p.map(([a, b]) => new Vector2(a, b));
    const o = ccw(out);
    const h = holes.map((q) => [...ccw(q)].reverse());
    const all = [...o, ...h.flat()];
    for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) {
      const p = f.map((i) => all[i]);
      const tri = area(p) < 0 ? [...p].reverse() : p;
      s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
    }
  };
  const floorCap = (m, out, y) => {
    const v = (p) => p.map(([a, b]) => new Vector2(a, b));
    const o = ccw(out);
    for (const f of ShapeUtils.triangulateShape(v(o), [])) {
      const p = f.map((i) => o[i]);
      const tri = area(p) < 0 ? p : [...p].reverse();
      s.tri(m, ...tri.map(([a, b]) => at(a, b, y)));
    }
  };
  const walls = (m, out, y0, y1) => {
    const o = ccw(out);
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1));
    });
  };
  const prism = (m, out, y0, y1, { roof = m, base = false } = {}) => {
    walls(m, out, y0, y1);
    lid(roof, out, [], y1);
    if (base) floorCap(m, out, y0);
  };
  const turned = (m, e, n, list, sides = 16, { turn = 0, cap = true, base = true } = {}) =>
    s.skin(
      m,
      list.map(([y, r]) =>
        Array.from({ length: sides }, (_, i) => {
          const a = (i / sides) * 2 * PI + turn;
          const q = max(r, 0.02);
          return at(e + q * cos(a), n + q * sin(a), y);
        })
      ),
      { cap, base }
    );
  const shrink = (pts, f) => {
    const cx = pts.reduce((t, p) => t + p[0], 0) / pts.length;
    const cy = pts.reduce((t, p) => t + p[1], 0) / pts.length;
    return pts.map(([x, y]) => [mix(cx, x, f), mix(cy, y, f)]);
  };
  const hipRoof = (m, out, y0, y1, inset = 0.55) => {
    const o = ccw(out);
    const top = shrink(o, inset);
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      s.quad(m, at(...p, y0), at(...q, y0), at(...top[(i + 1) % top.length], y1), at(...top[i], y1));
    });
    lid(m, top, [], y1);
  };
  const orientedBox = (m, cx, cy, angle, lenU, lenV, y0, y1, { roof = m, gable = 0, roofMat = m, gableMat = m, base = false } = {}) => {
    const ca = cos(angle), sa = sin(angle);
    const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
    const hu = lenU / 2, hv = lenV / 2;
    const corners = [pt(-hu, -hv), pt(hu, -hv), pt(hu, hv), pt(-hu, hv)];
    prism(m, corners, y0, y1, { roof: gable > 0 ? m : roof, base });
    if (gable > 0) {
      const [p0, p1, p2, p3] = corners;
      const r0 = pt(-hu, 0), r1 = pt(hu, 0);
      s.quad(roofMat, at(...p0, y1), at(...p1, y1), at(...r1, y1 + gable), at(...r0, y1 + gable));
      s.quad(roofMat, at(...p2, y1), at(...p3, y1), at(...r0, y1 + gable), at(...r1, y1 + gable));
      s.tri(gableMat, at(...p3, y1), at(...p0, y1), at(...r0, y1 + gable));
      s.tri(gableMat, at(...p1, y1), at(...p2, y1), at(...r1, y1 + gable));
    }
  };
  // Clipped-gable (jerkinhead) roof oriented along angle (ridge along U, slopes across V)
  const jerkinRoof = (roofMat, gableMat, cx, cy, angle, lenU, lenV, y0, y1, clipFrac = 0.14) => {
    const ca = cos(angle), sa = sin(angle);
    const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
    const hu = lenU / 2, hv = lenV / 2;
    const ru = hu * (1 - clipFrac);
    const p0 = pt(-hu, -hv), p1 = pt(hu, -hv), p2 = pt(hu, hv), p3 = pt(-hu, hv);
    const r0 = pt(-ru, 0), r1 = pt(ru, 0);
    // Two long slopes
    s.quad(roofMat, at(...p0, y0), at(...p1, y0), at(...r1, y1), at(...r0, y1));
    s.quad(roofMat, at(...p2, y0), at(...p3, y0), at(...r0, y1), at(...r1, y1));
    // Two clipped hip ends
    const ym = mix(y0, y1, 0.52);
    const m0a = pt(-hu, -hv * 0.45), m0b = pt(-hu, hv * 0.45);
    const m1a = pt(hu, -hv * 0.45), m1b = pt(hu, hv * 0.45);
    s.quad(gableMat, at(...p3, y0), at(...p0, y0), at(...m0a, ym), at(...m0b, ym));
    s.tri(roofMat, at(...m0b, ym), at(...m0a, ym), at(...r0, y1));
    s.tri(roofMat, at(...p3, y0), at(...m0b, ym), at(...r0, y1));
    s.tri(roofMat, at(...m0a, ym), at(...p0, y0), at(...r0, y1));
    s.quad(gableMat, at(...p1, y0), at(...p2, y0), at(...m1b, ym), at(...m1a, ym));
    s.tri(roofMat, at(...m1a, ym), at(...m1b, ym), at(...r1, y1));
    s.tri(roofMat, at(...p1, y0), at(...m1a, ym), at(...r1, y1));
    s.tri(roofMat, at(...m1b, ym), at(...p2, y0), at(...r1, y1));
  };
  // Gable roof fitted to any oriented rectangle along angle (ridge along U)
  const gableRoof = (roofMat, gableMat, cx, cy, angle, lenU, lenV, y0, y1, { overhangU = 0, overhangV = 0 } = {}) => {
    const ca = cos(angle), sa = sin(angle);
    const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
    const hu = lenU / 2 + overhangU, hv = lenV / 2 + overhangV;
    const p0 = pt(-hu, -hv), p1 = pt(hu, -hv), p2 = pt(hu, hv), p3 = pt(-hu, hv);
    const r0 = pt(-hu, 0), r1 = pt(hu, 0);
    s.quad(roofMat, at(...p0, y0), at(...p1, y0), at(...r1, y1), at(...r0, y1));
    s.quad(roofMat, at(...p2, y0), at(...p3, y0), at(...r0, y1), at(...r1, y1));
    s.tri(gableMat, at(...p3, y0), at(...p0, y0), at(...r0, y1));
    s.tri(gableMat, at(...p1, y0), at(...p2, y0), at(...r1, y1));
  };
  const addWindows = (glassMat, out, rows, { spacing = 3.4, width = 1.4, minEdge = 4.2, offset = 0.08, frameMat = null, framePad = 0.16 } = {}) => {
    const o = ccw(out);
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const len = hypot(dx, dy);
      if (len < minEdge) return;
      const ux = dx / len, uy = dy / len;
      const nx = uy * offset, ny = -ux * offset;
      const count = max(1, floor((len - 1.2) / spacing));
      const step = (len - 1.2) / count;
      for (let k = 0; k < count; k++) {
        const c = 0.6 + (k + 0.5) * step;
        const a0 = [p[0] + ux * (c - width / 2) + nx, p[1] + uy * (c - width / 2) + ny];
        const a1 = [p[0] + ux * (c + width / 2) + nx, p[1] + uy * (c + width / 2) + ny];
        for (const [y0, y1] of rows) {
          if (frameMat) {
            const fw = width + framePad * 2;
            const fnx = uy * (offset * 0.55), fny = -ux * (offset * 0.55);
            const f0 = [p[0] + ux * (c - fw / 2) + fnx, p[1] + uy * (c - fw / 2) + fny];
            const f1 = [p[0] + ux * (c + fw / 2) + fnx, p[1] + uy * (c + fw / 2) + fny];
            s.quad(frameMat, at(...f0, y0 - framePad), at(...f1, y0 - framePad), at(...f1, y1 + framePad), at(...f0, y1 + framePad));
          }
          s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
        }
      }
    });
  };
  // Continuous horizontal ribbon window strips along long edges
  const addRibbon = (glassMat, out, rows, { minEdge = 4.0, margin = 0.8, offset = 0.08 } = {}) => {
    const o = ccw(out);
    o.forEach((p, i) => {
      const q = o[(i + 1) % o.length];
      const dx = q[0] - p[0], dy = q[1] - p[1];
      const len = hypot(dx, dy);
      if (len < minEdge) return;
      const ux = dx / len, uy = dy / len;
      const nx = uy * offset, ny = -ux * offset;
      const a0 = [p[0] + ux * margin + nx, p[1] + uy * margin + ny];
      const a1 = [q[0] - ux * margin + nx, q[1] - uy * margin + ny];
      for (const [y0, y1] of rows) s.quad(glassMat, at(...a0, y0), at(...a1, y0), at(...a1, y1), at(...a0, y1));
    });
  };
  // Helper: oriented point transform from local (u, v) to world (e, n)
  const frameOf = (cx, cy, deg) => {
    const a = (deg * PI) / 180;
    const ca = cos(a), sa = sin(a);
    return {
      a, ca, sa,
      pt: (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca],
      at3: (u, v, y) => at(cx + u * ca - v * sa, cy + u * sa + v * ca, y),
    };
  };
  return { lid, floorCap, walls, prism, turned, shrink, hipRoof, orientedBox, jerkinRoof, gableRoof, addWindows, addRibbon, frameOf };
}

export const METADATA = [
  {
    key: "real_club_maritimo",
    slug: "real-club-maritimo-de-santander",
    name: "Real Club Marítimo de Santander",
    building: "w174647685",
    open: true,
    photos: [
      "File:Santander - Real Club Marítimo 1.jpg",
      "File:Santander - Real Club Marítimo 2.jpg",
      "File:Real Club Marítimo de Santander (Puertochico).jpg",
    ],
    notes: "Photo-verified (File:Santander - Real Club Marítimo 1.jpg, 2.jpg & Puertochico.jpg): white rationalist nautical clubhouse raised on cylindrical concrete pilotes over Puertochico water, with crimson-red window frames, cylindrical bridge tower, cantilevered balcony decks, corner glazed sunroom and north footbridge.",
  },
  {
    key: "edificio_siboney",
    slug: "edificio-siboney",
    name: "Edificio Siboney",
    building: "r9880135",
    open: false,
    photos: [
      "File:Edificio Siboney.jpg",
      "File:Calle Castelar in Santander.jpg",
    ],
    notes: "Photo-verified (File:Edificio Siboney.jpg, File:Calle Castelar in Santander.jpg): 1931 rationalist ocean-liner landmark by José Enrique Marrero Regalado on Calle Castelar, with crisp white rounded prows, twin projecting semicircular staircase drums, continuous ribbon windows and terracotta-red-and-white striped cylindrical corner penthouse turrets.",
  },
  {
    key: "sede_gobierno_cantabria",
    slug: "sede-del-gobierno-de-cantabria",
    name: "Sede del Gobierno de Cantabria",
    building: "w728842172",
    open: false,
    photos: [
      "File:Santander - Gobierno de Cantabria.jpg",
    ],
    notes: "Photo-verified clean contemporary massing (File:Santander - Gobierno de Cantabria.jpg): Peña Herbosa headquarters with pale ice-blue glass spandrel curtain wall, dark ribbon glazing, recessed columned entrance portico and cantilevered metallic rooftop canopy on slender struts.",
  },
  {
    key: "naves_de_gamazo",
    slug: "naves-de-gamazo",
    name: "Naves de Gamazo",
    building: "w781283780",
    open: false,
    photos: [
      "File:Naves de Gamazo.jpg",
      "File:Naves de Gamazo 1.jpg",
    ],
    notes: "Photo-verified (File:Naves de Gamazo.jpg, 1.jpg): twin parallel historic maritime exhibition halls (Fundación ENAIRE) with whitewashed stone relief long walls, rustic exposed-brick gable ends with stone corner finials, dark standing-seam zinc roofs with glazed ridge skylights and cantilevered entrance canopy.",
  },
  {
    key: "la_caseta_de_bombas",
    slug: "la-caseta-de-bombas",
    name: "La Caseta de Bombas",
    building: "w360260845",
    open: false,
    photos: [
      "File:Dique de Gamazo (Santander).jpg",
      "File:Dique de Gamazo (Santander, Cantabria).jpg",
    ],
    notes: "Photo-verified (File:Dique de Gamazo (Santander).jpg): 1906 historic brick-and-limestone dry-dock pump house beside Dique de Gamazo with terracotta-red brick walls, pale limestone semicircular arch bays, gable oculus medallion and clay-tile gable roof.",
  },
  {
    key: "cear_vela",
    slug: "cear-de-vela-principe-felipe",
    name: "CEAR de Vela Príncipe Felipe",
    building: "w5184620",
    open: false,
    photos: [
      "File:CEAR de Vela Principe Felipe, Santander.jpg",
    ],
    notes: "Photo-verified clean modern waterfront massing (File:CEAR de Vela Principe Felipe, Santander.jpg): High Performance Sailing Center on Dique de Gamazo with long charcoal-framed glazed boat hangar and taller curved barrel-arch north pavilion.",
  },
  {
    key: "escuela_nautica",
    slug: "escuela-tecnica-superior-de-nautica",
    name: "Escuela Técnica Superior de Náutica",
    building: "r9846160",
    open: false,
    photos: [
      "File:Santander - Planetario, Escuela Técnica Superior de Náutica y Palacio de Festivales de Cantabria.jpg",
      "File:Santander - Escuela Técnica Superior de Náutica.jpg",
    ],
    notes: "Photo-verified (File:Santander - Planetario, Escuela Técnica Superior de Náutica y Palacio de Festivales de Cantabria.jpg): stepped pale travertine maritime university complex on Gamazo featuring its signature patinated ribbed dark-bronze planetarium dome and recessed horizontal ribbon glazing.",
  },
  {
    key: "centro_nautico_pesquera",
    slug: "centro-de-formacion-nautico-pesquera",
    name: "Centro de Formación Náutico Pesquera",
    building: "w781281900",
    open: false,
    photos: [
      "File:Centro de Formación Náutico Pesquera, Santander.jpg",
    ],
    notes: "Photo-verified (File:Centro de Formación Náutico Pesquera, Santander.jpg): two-story coastal maritime school on San Martín waterfront with white structural frame, cobalt-blue vertical facade piers, wraparound upper steel balcony and dark charcoal hipped roof.",
  },
  {
    key: "instituto_oceanografia",
    slug: "instituto-espanol-de-oceanografia",
    name: "Instituto Español de Oceanografía",
    building: "w781281558",
    open: false,
    photos: [
      "File:Instituto Espanol de Oceanografia - Santander.jpg",
    ],
    notes: "Photo-verified clean coastal massing (File:Instituto Espanol de Oceanografia - Santander.jpg): pale mint-white two-story oceanographic center on Promontorio de San Martín with continuous ribbon windows, projecting mid-level balcony slab and deep roof fascia.",
  },
  {
    key: "balneario_magdalena",
    slug: "balneario-de-la-magdalena",
    name: "Balneario de la Magdalena",
    building: "w788612094",
    open: false,
    photos: [
      "File:Playa de La Magdalena. Cantabria. Spain.Europe - panoramio.jpg",
      "File:Santander - Playa de la Magdalena 2.jpg",
    ],
    notes: "Photo-verified (File:Playa de La Magdalena. Cantabria. Spain.Europe - panoramio.jpg): whitewashed beachfront pavilion perched on a rustic stone seawall over Playa de la Magdalena with covered bayfront colonnade veranda, curved west terrace pergola and upper belvedere.",
  },
  {
    key: "caballerizas_magdalena",
    slug: "caballerizas-reales-de-la-magdalena",
    name: "Caballerizas Reales de la Magdalena",
    building: "w704279926",
    open: false,
    photos: [
      "File:Caballerizas Reales de la Magdalena 1.jpg",
      "File:Caballerizas Reales de la Magdalena 2.jpg",
      "File:Santander - Caballerizas.jpg",
      "File:Santander.Isla.Magdalena.jpg",
    ],
    notes: "Photo-verified (File:Caballerizas Reales de la Magdalena 1.jpg, 2.jpg & Santander - Caballerizas.jpg): 1914 Anglo-Norman Royal Stables by Javier González de Riancho with butter-cream stucco, white-and-burgundy half-timbering, chestnut shingled hipped roofs, dormers, ridge cupola lanterns, square pyramidal clock tower and red-iron courtyard gateway.",
  },
  {
    key: "paraninfo_magdalena",
    slug: "paraninfo-de-la-magdalena",
    name: "Paraninfo de la Magdalena",
    building: "w704279949",
    open: false,
    photos: [
      "File:Santander - Calle Familia Real.jpg",
      "File:Santander.Isla.Magdalena.jpg",
      "File:Peninsula de La Magdalena.jpg",
    ],
    notes: "Photo-verified (File:Santander - Calle Familia Real.jpg & Santander.Isla.Magdalena.jpg): Anglo-Norman auditorium hall matching Caballerizas Reales with butter-cream stucco walls, wide chestnut-brown clipped-gable roof, twin burgundy-trimmed half-timbered front gables and central white lattice porch balcony.",
  },
  {
    key: "iglesia_inmaculada",
    slug: "iglesia-de-la-inmaculada-concepcion",
    name: "Iglesia de la Inmaculada Concepción",
    building: "w798745048",
    open: false,
    photos: [
      "File:Inmaculada-Church-Canalejas-Santander.jpg",
    ],
    notes: "Photo-verified (File:Inmaculada-Church-Canalejas-Santander.jpg): cream Neo-Gothic church and cloister on Paseo de Canalejas featuring a tall central crocket spire over a round clock dial and rose window, flanked by twin corner pinnacle towers and dark slate pitched roofs.",
  },
  {
    key: "casa_palacio_promontorio",
    slug: "casa-palacio-el-promontorio",
    name: "Casa-Palacio El Promontorio",
    building: "w786199731",
    open: false,
    photos: [
      "File:Chabola en reina victoria - panoramio.jpg",
      "File:Playa de la Magdalena. Santander. Cantabria. Spain. Europe - panoramio.jpg",
    ],
    notes: "Photo-verified (File:Chabola en reina victoria - panoramio.jpg): 1918 Cantabrian regionalist stone tower-palace on the Reina Victoria cliff below Hotel Real, featuring a rustic limestone retaining plinth, carved dark-wood eaves, clay hipped roof and square stone tower crowned with ornate Gothic crenellated pinnacles.",
  },
];

function buildModel(key) {
  const s = shape();
  const h = makeHelpers(s);
  const { prism, walls, turned, shrink, hipRoof, orientedBox, jerkinRoof, gableRoof, addWindows, addRibbon, frameOf } = h;
  const info = MAP[key];

  const draw = {
    // 1. Real Club Marítimo de Santander (w174647685) — open: true!
    // Crisp white rationalist nautical pavilion raised on concrete pilotes over Puertochico water,
    // crimson-red window frames, cylindrical bridge tower, cantilevered balcony decks, corner glass sunroom & north footbridge.
    real_club_maritimo() {
      const WHITE = "paint #f4f5f2";
      const TRIM = "paint #fafaf7";
      const PILOTE = "concrete #c8c7c0";
      const TIE = "concrete #85887b";
      const RED = "paint #9e2b25";
      const GLASS = "glass #355061";
      const ROOF = "concrete #dcddd8";
      const RAIL = "metal #eaedea";
      const AWNING = "paint #264d80";

      const poly = info.parts[0].pts;
      const f = frameOf(0, 0, info.deg);

      // 1. Concrete pilotes planted deep into Puertochico water/seabed (y = -2.2..2.9 m) + waterline tie-beams
      const colUs = [-21.5, -15.5, -9.5, -3.5, 2.5, 9.0, 15.5, 21.0];
      for (const u of colUs) {
        const vs = u < 4.5 ? [-6.5, -1.8, 3.2, 7.0] : [-4.5, -0.4, 3.8];
        for (const v of vs) {
          const [ex, ny] = f.pt(u, v);
          turned(PILOTE, ex, ny, [[-2.2, 0.44], [0.4, 0.42], [2.9, 0.36]], 10);
        }
      }
      // Horizontal concrete tie-beams bracing pilotes near waterline (y = -0.1..0.45 m)
      for (const v of [-6.5, 7.0]) s.bar(TIE, f.at3(-21.5, v, 0.15), f.at3(2.5, v, 0.15), 0.45, 0.55);
      for (const v of [-4.5, 3.8]) s.bar(TIE, f.at3(2.5, v, 0.15), f.at3(21.0, v, 0.15), 0.45, 0.55);
      for (const u of [-21.5, -9.5, 2.5]) s.bar(TIE, f.at3(u, -6.5, 0.15), f.at3(u, 7.0, 0.15), 0.45, 0.55);
      for (const u of [9.0, 21.0]) s.bar(TIE, f.at3(u, -4.5, 0.15), f.at3(u, 3.8, 0.15), 0.45, 0.55);

      // 2. Main lower deck slab + 1st & 2nd floor white envelope spanning full footprint (y = 2.6..9.3 m)
      prism(WHITE, poly, 2.6, 9.3, { roof: ROOF, base: true });
      walls(TRIM, poly, 2.5, 3.05);
      walls(TRIM, poly, 9.05, 9.65); // crisp white nautical parapet over east 2-story wing
      addWindows(GLASS, poly, [[3.6, 5.2], [6.2, 8.2]], { spacing: 3.6, width: 1.9, minEdge: 4.5, frameMat: RED, framePad: 0.18 });

      // 3. Taller 3-story west & central volume (u in [-23.2, +7.5], rising to y = 12.6 m)
      orientedBox(WHITE, ...f.pt(-8.2, 0.5), f.a, 30.8, 15.2, 9.2, 12.6, { roof: ROOF });
      orientedBox(TRIM, ...f.pt(-8.2, 0.5), f.a, 31.3, 15.7, 12.35, 13.05, { roof: ROOF });
      // Red-framed windows on 3rd floor
      const upperCorners = [f.pt(-23.6, -7.1), f.pt(7.2, -7.1), f.pt(7.2, 8.1), f.pt(-23.6, 8.1)];
      addWindows(GLASS, upperCorners, [[10.0, 11.7]], { spacing: 4.2, width: 2.3, minEdge: 6.0, frameMat: RED, framePad: 0.18 });

      // Upper stepped penthouse setback box on central block (u in [-11, +6], y = 12.6..14.4 m)
      orientedBox(WHITE, ...f.pt(-2.5, 1.5), f.a, 15.0, 9.6, 12.6, 14.3, { roof: ROOF });

      // 4. Iconic cylindrical white "ship's funnel / bridge" tower (NW side, u = -9.5, v = +5.6, rising to 17.8 m!)
      const [tx, ty] = f.pt(-9.5, 5.6);
      turned(WHITE, tx, ty, [[2.6, 3.3], [16.5, 3.3], [16.6, 3.55], [17.6, 3.55], [17.7, 3.25]], 20);
      // Curved red-framed observation windows near top of drum tower
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * 2 * PI + 0.1, a1 = ((i + 0.65) / 8) * 2 * PI;
        const rG = 3.36, rF = 3.33;
        s.quad(RED, at(tx + rF * cos(a0), ty + rF * sin(a0), 13.6), at(tx + rF * cos(a1), ty + rF * sin(a1), 13.6), at(tx + rF * cos(a1), ty + rF * sin(a1), 15.4), at(tx + rF * cos(a0), ty + rF * sin(a0), 15.4));
        s.quad(GLASS, at(tx + rG * cos(a0 + 0.04), ty + rG * sin(a0 + 0.04), 13.8), at(tx + rG * cos(a1 - 0.04), ty + rG * sin(a1 - 0.04), 13.8), at(tx + rG * cos(a1 - 0.04), ty + rG * sin(a1 - 0.04), 15.2), at(tx + rG * cos(a0 + 0.04), ty + rG * sin(a0 + 0.04), 15.2));
      }
      // Tall vertical staircase window on north side of drum (visible in rcm_2.jpg & rcm_3.jpg)
      s.quad(RED, f.at3(-10.3, 8.92, 5.2), f.at3(-8.7, 8.92, 5.2), f.at3(-8.7, 8.92, 11.8), f.at3(-10.3, 8.92, 11.8));
      s.quad(GLASS, f.at3(-10.1, 8.96, 5.4), f.at3(-8.9, 8.96, 5.4), f.at3(-8.9, 8.96, 11.6), f.at3(-10.1, 8.96, 11.6));

      // 5. Cantilevered west & southwest balcony decks, white ship railings, glazed corner sunroom & exterior diagonal stair!
      orientedBox(TRIM, ...f.pt(-24.4, -0.8), f.a, 2.2, 14.5, 5.7, 6.05, { roof: TRIM, base: true });
      orientedBox(TRIM, ...f.pt(-24.3, -4.0), f.a, 2.2, 8.2, 9.0, 9.32, { roof: TRIM, base: true });
      // White nautical pipe rails on west balconies
      for (const yr of [6.45, 6.95]) s.bar(RAIL, f.at3(-25.4, -8.0, yr), f.at3(-25.4, 6.4, yr), 0.1);
      for (const yr of [9.75, 10.25]) s.bar(RAIL, f.at3(-25.3, -8.0, yr), f.at3(-25.3, 0.1, yr), 0.1);
      // Glazed corner bay sunroom at SW corner (rcm_2.jpg) + blue nautical sun awning above
      orientedBox(GLASS, ...f.pt(-24.2, -5.8), f.a, 2.1, 4.2, 6.05, 8.95, { roof: TRIM });
      orientedBox(AWNING, ...f.pt(-24.5, -5.8), f.a, 1.8, 4.6, 11.75, 12.05, { roof: AWNING });
      // Diagonal exterior nautical stair from lower SW deck up to 2nd floor terrace (rcm_2.jpg)
      s.bar(WHITE, f.at3(-24.7, -4.5, 2.8), f.at3(-24.7, -1.2, 5.9), 0.9, 0.25);

      // 6. North white pedestrian footbridge linking club entrance to Puertochico seawall (rcm_1.jpg)
      orientedBox(WHITE, ...f.pt(-11.8, 11.2), f.a, 3.0, 6.5, 2.55, 3.05, { roof: ROOF, base: true });
      for (const uSide of [-13.2, -10.4]) {
        s.bar(RAIL, f.at3(uSide, 7.8, 4.0), f.at3(uSide, 14.4, 4.0), 0.12);
        for (const vPost of [8.8, 10.6, 12.4, 14.2]) s.bar(RAIL, f.at3(uSide, vPost, 3.0), f.at3(uSide, vPost, 4.05), 0.12);
      }
      // Slender bare mast antenna atop tower (NO flags!)
      s.bar(RAIL, at(tx, ty, 17.6), at(tx, ty, 20.4), 0.12);
    },

    // 2. Edificio Siboney (r9880135) — 1931 rationalist "ocean-liner" landmark on Calle Castelar!
    // Crisp white horizontal curved balcony bands, dark commercial base, twin semicircular staircase drums,
    // and twin terracotta-red-and-white striped cylindrical corner funnel turrets!
    edificio_siboney() {
      const WHITE = "paint #f3f2ee";
      const TRIM = "paint #faf9f6";
      const BASE = "stone #5a5d60";
      const SHOP = "glass #2e3d47";
      const GLASS = "glass #384c59";
      const SHUTTER = "paint #ddd8cc";
      const RED = "brick #a84238";
      const ROOF = "concrete #c8c7c2";

      const ySkirt = -(info.drop + 0.65);

      // Extrude exact 75 Catastro parts cleanly, keeping triangle budget lean while preserving every curved prow & setback
      for (const p of info.parts) {
        const top = p.top;
        // Solid stone commercial base burying the 2.18 m slope
        prism(BASE, p.pts, ySkirt, 3.6, { roof: WHITE });
        if (top > 3.6) {
          prism(WHITE, p.pts, 3.6, top, { roof: ROOF });
          // Crisp horizontal nautical balcony shadow/cornice bands at each story on larger blocks
          walls(TRIM, p.pts, top - 0.45, top + 0.25);
          // Add ribbon windows only on edges >= 3.2 m to stay crisp and well under triangle cap
          const rows = [];
          for (let y = 4.6; y + 1.8 <= top - 0.5; y += 3.15) rows.push([y, y + 1.65]);
          if (rows.length) {
            addRibbon(GLASS, p.pts, rows, { minEdge: 4.0, margin: 0.55, offset: 0.08 });
          }
          // Ground floor dark commercial shopfronts on long street edges
          addRibbon(SHOP, p.pts, [[0.6, 3.1]], { minEdge: 4.8, margin: 0.6, offset: 0.09 });
        }
      }

      // Signature 1931 architectural landmarks along south Calle Castelar facade (verified in siboney_1 & siboney_2!)
      const f = frameOf(0, 0, info.deg);

      // 1. TWO projecting semicircular vertical glass-and-white staircase/bay drums along Calle Castelar south facade
      for (const uDrum of [-11.5, 11.0]) {
        const [dx, dy] = f.pt(uDrum, -12.6);
        turned(WHITE, dx, dy, [[3.4, 2.85], [26.2, 2.85], [26.3, 3.05], [27.0, 3.05]], 14);
        for (let y = 4.5; y < 24.5; y += 3.15) {
          turned(GLASS, dx, dy, [[y, 2.92], [y + 1.55, 2.92]], 14, { cap: false, base: false });
          turned(TRIM, dx, dy, [[y - 0.35, 3.02], [y, 3.02]], 14, { cap: false, base: false });
        }
      }

      // 2. TWO iconic cylindrical corner "ship funnel" penthouse turrets with TERRACOTTA-RED & WHITE horizontal stripes!
      for (const [uT, vT] of [[-24.2, -7.8], [24.2, -7.8]]) {
        const [tx, ty] = f.pt(uT, vT);
        // Main turret cylinder rising above the rounded corner prow (y = 21.0..30.6 m)
        turned(WHITE, tx, ty, [[21.0, 3.7], [29.4, 3.7]], 18);
        // Alternating crisp terracotta-red horizontal Art Deco stripes (matching siboney_1 & siboney_2!)
        for (const yr of [24.8, 25.5, 26.2, 26.9, 27.6, 28.3]) {
          turned(RED, tx, ty, [[yr, 3.77], [yr + 0.36, 3.77]], 18, { cap: false, base: false });
        }
        // Dark glazed corner window strip wrapped around turret
        turned(GLASS, tx, ty, [[26.0, 3.81], [28.0, 3.81]], 10, { cap: false, base: false });
        // Stepped circular white ship-funnel crown cornice rings
        turned(TRIM, tx, ty, [[29.1, 4.05], [29.75, 4.05], [29.8, 3.85], [30.5, 3.85], [30.6, 3.55]], 18);
      }

      // 3. Stepped penthouse terracotta-red horizontal accent bands + subtle shutter accents along south rooftop
      for (const uPen of [-15.0, 0.0, 15.0]) {
        orientedBox(WHITE, ...f.pt(uPen, -9.8), f.a, 8.2, 4.4, 24.5, 28.4, { roof: ROOF });
        orientedBox(RED, ...f.pt(uPen, -9.8), f.a, 8.35, 4.55, 26.6, 27.2, { roof: RED });
        orientedBox(SHUTTER, ...f.pt(uPen, -9.8), f.a, 8.35, 4.55, 25.1, 26.1, { roof: SHUTTER });
      }
    },

    // 3. Sede del Gobierno de Cantabria (w728842172) — Peña Herbosa 29
    // Clean contemporary ice-blue glass curtain-wall headquarters with cantilevered metallic rooftop canopy (ZERO flags!).
    sede_gobierno_cantabria() {
      const ICE = "paint #cfe2e7";
      const GLASS = "glass #3a5466";
      const MULLION = "metal #7d8994";
      const STONE = "stone #d8d9d5";
      const PLINTH = "stone #8b8f92";
      const CANOPY = "metal #aeb5bd";
      const STEEL = "metal #626b73";
      const ROOF = "concrete #b9bcbf";

      const ySkirt = -(info.drop + 0.7);
      const f = frameOf(0, 0, info.deg);

      for (let idx = 0; idx < info.parts.length; idx++) {
        const p = info.parts[idx];
        const top = p.top;
        // Main south-facing core blocks (P6, P7, P4, P2) get the signature pale ice-blue glass curtain wall;
        // perimeter service blocks (P0, P1, P3, P5, P8) get clean light architectural stone cladding.
        const isGlassCore = idx === 6 || idx === 7 || idx === 4 || idx === 2;
        prism(PLINTH, p.pts, ySkirt, 3.6, { roof: isGlassCore ? ICE : STONE });
        if (top > 3.6) {
          prism(isGlassCore ? ICE : STONE, p.pts, 3.6, top, { roof: ROOF });
          const rows = [];
          for (let y = 4.8; y + 1.8 <= top - 0.5; y += 3.35) rows.push([y, y + 1.75]);
          if (rows.length) {
            addRibbon(GLASS, p.pts, rows, { minEdge: 4.5, margin: 0.45, offset: 0.08 });
            if (isGlassCore) {
              for (const [y0] of rows) walls(MULLION, p.pts, y0 - 0.14, y0);
            }
          }
          walls(MULLION, p.pts, top - 0.35, top + 0.25);
        }
      }

      // Recessed south Peña Herbosa entrance portico glazing + slender cylindrical stainless columns (gobierno_1.jpg)
      orientedBox(GLASS, ...f.pt(2.0, -13.2), f.a, 15.0, 2.2, 0.0, 3.6, { roof: MULLION });
      for (const uCol of [-4.0, 0.5, 5.0, 9.5]) {
        const [cx, cy] = f.pt(uCol, -14.8);
        turned(STEEL, cx, cy, [[ySkirt, 0.32], [3.8, 0.30]], 10);
      }

      // Signature dramatic projecting cantilevered metallic canopy roof supported on angled steel struts (gobierno_1.jpg!)
      orientedBox(CANOPY, ...f.pt(1.2, -8.5), f.a, 24.5, 14.5, 27.4, 28.0, { roof: CANOPY, base: true });
      // Rooftop glass penthouse tucked beneath the floating canopy
      orientedBox(GLASS, ...f.pt(1.0, -6.5), f.a, 18.0, 9.5, 24.5, 27.4, { roof: ROOF });
      // Slender perimeter support struts holding up the projecting canopy eaves
      for (const uStrut of [-9.5, -4.8, 0.0, 4.8, 9.5]) {
        s.bar(STEEL, f.at3(uStrut, -13.8, 24.5), f.at3(uStrut, -14.9, 27.5), 0.18);
        s.bar(STEEL, f.at3(uStrut, -2.5, 24.5), f.at3(uStrut, -2.0, 27.5), 0.18);
      }
      // STRICTLY NO FLAGS OR EMBLEMS!
    },

    // 4. Naves de Gamazo (w781283780) — Fundación ENAIRE maritime exhibition halls!
    // Twin parallel historic gabled halls: whitewashed masonry relief long walls, exposed brick gable ends
    // with corner pilasters & spherical finials, dark standing-seam zinc roofs with glazed ridge skylights & west entrance canopy.
    naves_de_gamazo() {
      const WHITE = "paint #efece5";
      const TRIM = "paint #f6f4ef";
      const PLINTH = "stone #c8c3b8";
      const BRICK = "brick #b47d67";
      const PILASTER = "brick #9d5e48";
      const ZINC = "metal #565d65";
      const SKYLIGHT = "glass #7d9eb2";
      const CANOPY = "metal #c4c7ca";
      const GLASS = "glass #30424f";

      // Deep foundation skirt (-3.85 m) because LiDAR drops 3.29 m on the bay side of Dique de Gamazo!
      const ySkirt = -(info.drop + 0.6);
      const ang = (info.deg * PI) / 180;
      const f = frameOf(0, 0, info.deg);

      // Build both parallel gabled halls (P0 south, P1 north)
      const halls = [
        { pts: info.parts[0].pts, uC: -0.7, vC: -4.2, lenU: 41.2, lenV: 11.2, eave: 6.4, ridge: 10.2 },
        { pts: info.parts[1].pts, uC: 0.7, vC: 5.4, lenU: 41.2, lenV: 7.8, eave: 6.2, ridge: 9.4 },
      ];

      for (const hl of halls) {
        // Deep stone plinth skirt + whitewashed main masonry body
        prism(PLINTH, hl.pts, ySkirt, 0.95, { roof: WHITE });
        prism(WHITE, hl.pts, 0.95, hl.eave, { roof: ZINC });
        walls(TRIM, hl.pts, hl.eave - 0.35, hl.eave + 0.15);

        const [cx, cy] = f.pt(hl.uC, hl.vC);
        // Standing-seam zinc gable roof + rustic exposed brick gable triangles (matching naves_1.jpg!)
        gableRoof(ZINC, BRICK, cx, cy, ang, hl.lenU, hl.lenV, hl.eave, hl.ridge, { overhangU: 0.15, overhangV: 0.35 });
        // Continuous glazed skylight ridge along crown (verified from interior naves_2.jpg!)
        orientedBox(SKYLIGHT, cx, cy, ang, hl.lenU * 0.82, 2.2, hl.ridge - 0.55, hl.ridge + 0.18, { roof: SKYLIGHT });
        // Rustic exposed brick gable end veneers + vertical corner pilasters + spherical white stone finials!
        for (const sgn of [-1, 1]) {
          const uEnd = hl.uC + sgn * (hl.lenU / 2 - 0.1);
          orientedBox(BRICK, ...f.pt(uEnd, hl.vC), ang, 0.45, hl.lenV - 0.6, 0.95, hl.eave, { roof: BRICK });
          for (const vs of [-1, 1]) {
            const [px, py] = f.pt(uEnd, hl.vC + vs * (hl.lenV / 2 - 0.35));
            orientedBox(PILASTER, px, py, ang, 0.85, 0.85, 0.95, hl.eave + 0.45, { roof: TRIM });
            turned(TRIM, px, py, [[hl.eave + 0.4, 0.35], [hl.eave + 0.72, 0.42], [hl.eave + 1.05, 0.25], [hl.eave + 1.15, 0.05]], 10);
          }
        }
      }

      // Raised segmental-arch blind window relief panels along the south whitewashed facade (signature of naves_1.jpg!)
      for (const uBay of [-16.0, -9.8, -3.6, 2.6, 8.8, 15.0]) {
        orientedBox(TRIM, ...f.pt(uBay, -9.85), ang, 3.6, 0.28, 3.0, 5.1, { roof: TRIM });
        orientedBox(WHITE, ...f.pt(uBay, -9.92), ang, 3.0, 0.22, 3.25, 4.85, { roof: WHITE });
      }

      // Sleek cantilevered modern museum entrance canopy & recessed dark glass doors at west gable end (naves_1.jpg!)
      orientedBox(CANOPY, ...f.pt(-22.2, 0.2), ang, 3.6, 17.0, 3.55, 4.05, { roof: CANOPY, base: true });
      orientedBox(GLASS, ...f.pt(-21.0, -4.2), ang, 0.6, 4.8, 0.8, 3.55, { roof: GLASS });
      orientedBox(GLASS, ...f.pt(-20.4, 5.2), ang, 0.6, 3.6, 0.8, 3.55, { roof: GLASS });
    },

    // 5. La Caseta de Bombas (w360260845) — 1906 historic brick-and-stone dry-dock pump house beside Dique de Gamazo!
    // Verified in File:Dique de Gamazo (Santander).jpg: warm terracotta brick walls, pale gray limestone archivolts,
    // corner pilasters, cornice & round gable oculus medallion, topped by a terracotta clay-tile gable roof.
    la_caseta_de_bombas() {
      const BRICK = "brick #b6533e";
      const ARCH_RECESS = "brick #8a3829";
      const STONE = "stone #cbc7be";
      const PLINTH = "stone #aba69c";
      const TILE = "brick #ba6244";
      const GLASS = "glass #364957";

      const poly = info.parts[0].pts;
      const ySkirt = -(info.drop + 0.7);
      const ang = (info.deg * PI) / 180;
      const f = frameOf(0, 0, info.deg);

      // Stone plinth + historic terracotta-red brick main walls (raised from OSM 4 m to authentic 6.0 m eave / 8.8 m ridge!)
      prism(PLINTH, poly, ySkirt, 1.15, { roof: BRICK });
      prism(BRICK, poly, 1.15, 6.0, { roof: TILE });
      // Pale limestone horizontal cornice & base stringcourse
      walls(STONE, poly, 1.0, 1.35);
      walls(STONE, poly, 5.65, 6.15);

      // Limestone corner pilasters on all 4 corners
      for (const [u, v] of [[-10.4, -5.5], [10.4, -5.5], [10.4, 5.5], [-10.4, 5.5]]) {
        orientedBox(STONE, ...f.pt(u, v), ang, 0.95, 0.95, 0.9, 6.1, { roof: STONE });
      }
      // Three tall semicircular recessed brick arches framed in pale limestone on BOTH gable ends (dique_1.jpg!)
      for (const sgn of [-1, 1]) {
        const uG = sgn * 10.65;
        for (const vA of [-3.3, 0.0, 3.3]) {
          orientedBox(STONE, ...f.pt(uG, vA), ang, 0.35, 2.55, 1.3, 5.15, { roof: STONE });
          orientedBox(ARCH_RECESS, ...f.pt(uG + sgn * 0.06, vA), ang, 0.32, 2.05, 1.35, 4.85, { roof: ARCH_RECESS });
        }
        // Signature circular pale limestone oculus medallion centered in the gable triangle!
        orientedBox(STONE, ...f.pt(uG + sgn * 0.04, 0), ang, 0.36, 1.9, 6.5, 8.15, { roof: STONE });
        orientedBox(GLASS, ...f.pt(uG + sgn * 0.09, 0), ang, 0.32, 1.25, 6.75, 7.9, { roof: GLASS });
      }
      // Five rhythmic stone-framed arched bays along both long side walls
      for (const vSide of [-5.75, 5.75]) {
        const vsgn = vSide > 0 ? 1 : -1;
        for (const uBay of [-7.6, -3.8, 0.0, 3.8, 7.6]) {
          orientedBox(STONE, ...f.pt(uBay, vSide), ang, 2.35, 0.35, 1.35, 5.05, { roof: STONE });
          orientedBox(GLASS, ...f.pt(uBay, vSide + vsgn * 0.06), ang, 1.8, 0.3, 1.75, 4.75, { roof: GLASS });
        }
      }
      // Clay-tile gable roof with limestone-trimmed gable pediments
      gableRoof(TILE, STONE, 0, 0, ang, 21.8, 11.8, 6.0, 8.9, { overhangU: 0.2, overhangV: 0.35 });
    },

    // 6. CEAR de Vela Príncipe Felipe (w5184620) — High Performance Sailing Center on Dique de Gamazo!
    // Verified in File:CEAR de Vela Principe Felipe, Santander.jpg: long charcoal-framed glazed boat hangar +
    // taller dramatic dark curved barrel-arch north pavilion overlooking the slipway (NO flags!).
    cear_vela() {
      const CHARCOAL = "metal #333940";
      const ROOF_DARK = "metal #464e57";
      const GLASS = "glass #354c5c";
      const MULLION = "metal #58626b";
      const PLINTH = "concrete #bdbcb6";
      const WHITE = "paint #eceae3";

      const ySkirt = -(info.drop + 0.7);
      const ang = (info.deg * PI) / 180; // ~80.3 deg (long axis N-S!)
      const f = frameOf(0, 0, info.deg);

      // 1. Long main glazed boat hangar & training center (P0 + P1)
      const p0 = info.parts[0], p1 = info.parts[1], p2 = info.parts[2], p3 = info.parts[3];
      prism(PLINTH, p0.pts, ySkirt, 0.7, { roof: ROOF_DARK });
      prism(CHARCOAL, p0.pts, 0.7, 7.2, { roof: ROOF_DARK });
      addRibbon(GLASS, p0.pts, [[1.1, 6.4]], { minEdge: 5.5, margin: 0.5, offset: 0.09 });

      // East higher double-height glazed waterfront arcade wing (P1)
      prism(PLINTH, p1.pts, ySkirt, 0.7, { roof: ROOF_DARK });
      prism(CHARCOAL, p1.pts, 0.7, 8.0, { roof: ROOF_DARK });
      addRibbon(GLASS, p1.pts, [[1.0, 3.8], [4.4, 7.2]], { minEdge: 5.0, margin: 0.45, offset: 0.1 });

      // Low pitched standing-seam dark metallic gable roof covering the 58 m N-S hangar hall (cear_1.jpg)
      const [hCx, hCy] = f.pt(-3.5, 0.5);
      gableRoof(ROOF_DARK, CHARCOAL, hCx, hCy, ang, 58.0, 17.5, 7.6, 10.2, { overhangU: 0.3, overhangV: 0.4 });
      // Crisp exposed steel roof frame ribs along the glazed hangar
      for (let u = -30; u <= 22; u += 5.2) {
        s.bar(MULLION, f.at3(u, -8.5, 0.7), f.at3(u, -8.5, 7.9), 0.25);
        s.bar(MULLION, f.at3(u, 8.5, 0.7), f.at3(u, 8.5, 7.9), 0.25);
      }

      // 2. Signature taller DARK CURVED BARREL-ARCH PAVILION at north end (P2, left of cear_1.jpg!)
      prism(PLINTH, p2.pts, ySkirt, 0.7, { roof: CHARCOAL });
      prism(CHARCOAL, p2.pts, 0.7, 8.6, { roof: CHARCOAL });
      addRibbon(GLASS, p2.pts, [[1.2, 7.2]], { minEdge: 5.0, margin: 0.6, offset: 0.09 });
      // Curved sweeping sail-arch roof flush over P2 (peaking at 12.2 m)
      const nArch = 10;
      const fa = frameOf(-3.75, 29.75, info.deg - 90);
      const aLen = 21.2, aSpan = 6.8;
      const archRings = [-aSpan / 2, aSpan / 2].map((v) =>
        Array.from({ length: nArch + 1 }, (_, i) => {
          const t = (i / nArch) * 2 - 1; // -1..1
          const u = t * (aLen / 2);
          const y = 8.4 + 3.8 * (1 - t * t);
          return fa.at3(u, v, y);
        })
      );
      for (let i = 0; i < nArch; i++) {
        s.quad(CHARCOAL, archRings[0][i], archRings[0][i + 1], archRings[1][i + 1], archRings[1][i]);
        // Close front & back curved arch tympanums
        s.quad(CHARCOAL, fa.at3((i / nArch * 2 - 1) * (aLen / 2), -aSpan / 2, 8.4), fa.at3(((i + 1) / nArch * 2 - 1) * (aLen / 2), -aSpan / 2, 8.4), archRings[0][i + 1], archRings[0][i]);
        s.quad(CHARCOAL, fa.at3(((i + 1) / nArch * 2 - 1) * (aLen / 2), aSpan / 2, 8.4), fa.at3((i / nArch * 2 - 1) * (aLen / 2), aSpan / 2, 8.4), archRings[1][i], archRings[1][i + 1]);
      }

      // 3. Auxiliary white technical annex (P3)
      prism(PLINTH, p3.pts, ySkirt, 0.7, { roof: WHITE });
      prism(WHITE, p3.pts, 0.7, 5.2, { roof: ROOF_DARK });
    },

    // 7. Escuela Técnica Superior de Náutica (r9846160) — Universidad de Cantabria!
    // Verified in File:Santander - Planetario, Escuela Técnica Superior de Náutica y Palacio de Festivales de Cantabria.jpg:
    // Iconic ribbed dark-bronze/copper PLANETARIUM DOME on west end + stepped pale travertine university blocks with ribbon glass.
    escuela_nautica() {
      const TRAV = "ashlar #cfc8ba";
      const BAND = "stone #ded8cc";
      const PLINTH = "stone #a9a295";
      const GLASS = "glass #324450";
      const BRONZE = "copper #6d584b";
      const BRONZE_RIB = "metal #503f35";
      const ROOF = "concrete #b8b4aa";

      // CRITICAL SLOPE FIX: Gamazo cliff drops 5.18 m south and rises 2.74 m north!
      const ySkirt = -(info.drop + 0.65);

      const p0 = info.parts[0], p1 = info.parts[1], p2 = info.parts[2], p3 = info.parts[3], p4 = info.parts[4];

      // 1. Stepped travertine university wings (P0 north terrace, P2 west podium, P3 main H-shaped body, P4 central crown)
      const wings = [
        { p: p0, top: 7.4, rows: [[3.6, 5.6]] },
        { p: p2, top: 9.8, rows: [[2.4, 4.4], [5.8, 7.8]] },
        { p: p3, top: 13.6, rows: [[2.2, 4.2], [5.8, 7.8], [9.4, 11.4]] },
        { p: p4, top: 16.6, rows: [[2.2, 4.2], [5.8, 7.8], [9.4, 11.4], [12.8, 14.8]] },
      ];
      for (const w of wings) {
        prism(PLINTH, w.p.pts, ySkirt, 1.4, { roof: TRAV });
        prism(TRAV, w.p.pts, 1.4, w.top, { roof: ROOF });
        // Crisp horizontal travertine spandrel cornice ledges (signature horizontal stratification in nautica_1 & nautica_2!)
        for (let y = 4.6; y < w.top; y += 3.6) walls(BAND, w.p.pts, y, y + 0.55);
        walls(BAND, w.p.pts, w.top - 0.5, w.top + 0.3);
        addRibbon(GLASS, w.p.pts, w.rows, { minEdge: 5.0, margin: 0.7, offset: 0.08 });
      }

      // 2. THE ICONIC PATINATED DARK-BRONZE RIBBED PLANETARIUM DOME (P1, centered at (-50.4, -4.0), radius 6.75 m!)
      const dCx = -50.4, dCy = -4.0, dR = 6.75;
      // Pale travertine cylindrical drum base buried cleanly to slope skirt
      turned(PLINTH, dCx, dCy, [[ySkirt, dR + 0.25], [1.2, dR + 0.15]], 24);
      turned(TRAV, dCx, dCy, [[1.2, dR], [4.4, dR]], 24);
      turned(GLASS, dCx, dCy, [[1.8, dR + 0.07], [3.6, dR + 0.07]], 24, { cap: false, base: false });
      turned(BAND, dCx, dCy, [[4.1, dR + 0.22], [4.6, dR + 0.22]], 24);

      // Tall ribbed bronze-brown planetarium dome rising smoothly from y = 4.5 m to 15.6 m (matching nautica_2.jpg!)
      const domeProfile = [];
      const nLat = 10;
      for (let i = 0; i <= nLat; i++) {
        const t = i / nLat; // 0 at base, 1 at oculus
        const theta = t * (PI / 2);
        const r = dR * cos(theta * 0.92);
        const y = 4.5 + 11.0 * Math.pow(sin(theta), 0.82);
        domeProfile.push([y, max(0.9, r)]);
      }
      turned(BRONZE, dCx, dCy, domeProfile, 24);

      // 16 raised dark-bronze vertical meridian ribs curving over the dome (signature detail in nautica_2.jpg!)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * PI;
        const ca = cos(a), sa = sin(a);
        for (let i = 0; i < domeProfile.length - 1; i++) {
          const [y0, r0] = domeProfile[i], [y1, r1] = domeProfile[i + 1];
          s.bar(BRONZE_RIB, at(dCx + (r0 + 0.06) * ca, dCy + (r0 + 0.06) * sa, y0), at(dCx + (r1 + 0.06) * ca, dCy + (r1 + 0.06) * sa, y1), 0.18);
        }
      }
      // Small bronze ventilation lantern ring at dome apex
      turned(BRONZE_RIB, dCx, dCy, [[15.3, 1.35], [16.3, 1.35], [16.4, 1.15]], 14);
    },

    // 8. Centro de Formación Náutico Pesquera (w781281900) — San Martín waterfront!
    // Verified in File:Centro de Formación Náutico Pesquera, Santander.jpg:
    // Crisp white concrete frame, COBALT-BLUE vertical facade piers, tall gridded white-mullion glass bays,
    // wraparound 2nd-floor cantilevered steel balcony walkway & dark charcoal-slate hipped roof.
    centro_nautico_pesquera() {
      const WHITE = "paint #eef0f2";
      const BLUE = "paint #1d5d8c";
      const GLASS = "glass #44657a";
      const ROOF = "slate #485058";
      const PLINTH = "concrete #c6c8c6";
      const RAIL = "metal #dde1e4";

      const ySkirt = -1.6;
      const f = frameOf(0, 0, info.deg);

      for (let i = 0; i < info.parts.length; i++) {
        const p = info.parts[i];
        const top = i === 4 ? 8.4 : i === 0 ? 5.6 : p.top + 0.8;
        prism(PLINTH, p.pts, ySkirt, 0.5, { roof: WHITE });
        prism(WHITE, p.pts, 0.5, top, { roof: ROOF });

        const rows = top >= 7.5 ? [[1.1, 3.6], [4.7, 7.2]] : [[1.1, 4.2]];
        // Rhythmic cobalt-blue vertical piers + glazed classroom bays along all major facades (nautico_pesquera_1.jpg!)
        addWindows(GLASS, p.pts, rows, { spacing: 3.1, width: 2.0, minEdge: 4.5, offset: 0.08, frameMat: BLUE, framePad: 0.24 });
        if (top >= 7.5) {
          // Wraparound white 2nd-floor balcony deck slab + railings
          walls(WHITE, p.pts, 3.95, 4.45);
          walls(RAIL, p.pts, 4.85, 5.15);
          hipRoof(ROOF, shrink(p.pts, 1.03), top, top + 2.1, 0.55);
        } else if (i === 0) {
          hipRoof(ROOF, p.pts, top, top + 1.4, 0.6);
        }
      }
      // Cantilevered white south waterfront balcony deck & railing on main block P4
      orientedBox(WHITE, ...f.pt(8.5, -9.2), f.a, 24.0, 2.2, 3.95, 4.35, { roof: WHITE, base: true });
      s.bar(RAIL, f.at3(-3.3, -10.2, 5.25), f.at3(20.3, -10.2, 5.25), 0.12);
    },

    // 9. Instituto Español de Oceanografía (w781281558) — Promontorio de San Martín!
    // Verified in File:Instituto Espanol de Oceanografia - Santander.jpg:
    // Clean pale mint-cream white 2-story modernist research center, continuous horizontal ribbon windows,
    // projecting mid-level balcony slab, deep top roof fascia & sage-green planter plinth (NO flags!).
    instituto_oceanografia() {
      const MINT = "paint #e9ede3";
      const TRIM = "paint #f4f6f0";
      const GLASS = "glass #3c5668";
      const PLINTH = "concrete #c8cbc4";
      const GREEN = "paint #567d4c";
      const ROOF = "concrete #c2c5c0";

      const poly = info.parts[0].pts;
      const ySkirt = -1.8;

      prism(PLINTH, poly, ySkirt, 0.6, { roof: MINT });
      prism(MINT, poly, 0.6, 8.8, { roof: ROOF });
      // Subtle low sage-green planter curb base around footprint
      walls(GREEN, shrink(poly, 1.02), -0.4, 0.75);
      // Continuous horizontal ribbon glazing on both research stories + crisp vertical white mullions
      addRibbon(GLASS, poly, [[1.3, 3.6], [4.9, 7.1]], { minEdge: 5.0, margin: 0.7, offset: 0.08 });
      const o = ccw(poly);
      o.forEach((p, i) => {
        const q = o[(i + 1) % o.length], dx = q[0] - p[0], dy = q[1] - p[1], len = hypot(dx, dy);
        if (len < 6.0) return;
        const ux = dx / len, uy = dy / len, nx = uy * 0.12, ny = -ux * 0.12;
        for (let d = 2.6; d <= len - 2.4; d += 2.8) {
          const mx = p[0] + ux * d + nx, my = p[1] + uy * d + ny;
          s.bar(TRIM, at(mx, my, 1.3), at(mx, my, 3.65), 0.16);
          s.bar(TRIM, at(mx, my, 4.85), at(mx, my, 7.15), 0.16);
        }
      });
      // Signature projecting cantilevered horizontal mid-floor balcony slab & deep upper fascia band (ieo_1.jpg!)
      const midSlab = shrink(poly, 1.06);
      prism(TRIM, midSlab, 3.85, 4.45, { roof: TRIM, base: true });
      const topFascia = shrink(poly, 1.07);
      prism(MINT, topFascia, 7.35, 9.15, { roof: ROOF, base: true });
      // Recessed rooftop technical penthouse with perimeter cornice
      prism(MINT, shrink(poly, 0.56), 9.1, 10.8, { roof: ROOF });
      walls(TRIM, shrink(poly, 0.57), 10.55, 10.9);
    },

    // 10. Balneario de la Magdalena (w788612094) — historic beachfront pavilion over Playa de la Magdalena!
    // Verified in File:Playa de La Magdalena. Cantabria. Spain.Europe - panoramio.jpg:
    // Rustic coastal masonry seawall plinth, bright cream-white colonnaded veranda overlooking the beach,
    // curved west terrace with airy metallic pergola canopy, overhanging slate-gray roof & upper center belvedere.
    balneario_magdalena() {
      const WALL = "stone #7e7466";
      const STONE_CAP = "stone #b8b2a5";
      const WHITE = "paint #f2efe7";
      const GLASS = "glass #3b5566";
      const ROOF = "slate #5d646b";
      const METAL = "metal #7d858c";
      const WOOD = "paint #b59168";

      const p0 = info.parts[0].pts;
      const p1 = info.parts[1].pts;
      const ySkirt = -2.4; // firmly embedded into Playa de la Magdalena beach & seawall!
      const f = frameOf(0, 0, info.deg);

      // 1. Rustic dark stone seawall plinth along entire 60.5 m waterfront footprint (y = -2.4..1.85 m)
      prism(WALL, p0, ySkirt, 1.85, { roof: STONE_CAP });
      walls(STONE_CAP, p0, 1.6, 1.95);

      // 2. Recessed bright cream-white beachfront dining pavilion behind the open south veranda (y = 1.85..5.6 m)
      orientedBox(WHITE, ...f.pt(1.5, 1.6), f.a, 54.0, 6.2, 1.85, 5.6, { roof: ROOF });
      // Large dark-framed seafront panoramic windows facing south beach & north promenade
      const pavCorners = [f.pt(-25.5, -1.5), f.pt(28.5, -1.5), f.pt(28.5, 4.7), f.pt(-25.5, 4.7)];
      addWindows(GLASS, pavCorners, [[2.4, 4.8]], { spacing: 3.6, width: 2.3, minEdge: 5.0 });

      // 3. Open south veranda colonnade pillars + continuous overhanging veranda roof (playa_mag_pano2.jpg!)
      for (let u = -24.5; u <= 26.5; u += 4.25) {
        orientedBox(WHITE, ...f.pt(u, -4.3), f.a, 0.42, 0.42, 1.85, 5.55, { roof: WHITE });
      }
      // Metal promenade guardrail along the south seawall terrace edge
      s.bar(METAL, f.at3(-29.0, -4.8, 2.85), f.at3(28.5, -4.8, 2.85), 0.1);
      s.bar(METAL, f.at3(-29.0, -4.8, 2.35), f.at3(28.5, -4.8, 2.35), 0.08);
      // Warm timber-lined soffit & overhanging low-pitched roof spanning both pavilion and south colonnade
      orientedBox(WOOD, ...f.pt(1.2, -0.2), f.a, 56.5, 10.6, 5.45, 5.75, { roof: ROOF, base: true });
      hipRoof(ROOF, [f.pt(-27.2, -5.6), f.pt(29.8, -5.6), f.pt(29.8, 5.2), f.pt(-27.2, 5.2)], 5.7, 7.15, 0.65);

      // 4. Signature curved rounded west prow sea terrace with light metallic pergola ribs (playa_mag_pano2.jpg!)
      const [wx, wy] = f.pt(-27.2, -0.6);
      turned(WALL, wx, wy, [[ySkirt, 4.6], [1.85, 4.6]], 14);
      turned(STONE_CAP, wx, wy, [[1.7, 4.75], [1.98, 4.75]], 14);
      for (let i = 0; i <= 6; i++) {
        const a = (PI * 0.5) + (i / 6) * PI + f.a;
        const px = wx + 4.4 * cos(a), py = wy + 4.4 * sin(a);
        s.bar(METAL, at(px, py, 1.95), at(px, py, 4.85), 0.1);
        s.bar(METAL, at(px, py, 4.85), at(wx, wy, 5.15), 0.09);
      }

      // 5. Upper 2nd-story white center belvedere pavilion (P1, y = 5.6..8.8 m)
      prism(WHITE, p1, 5.5, 8.6, { roof: ROOF });
      addWindows(GLASS, p1, [[6.2, 8.0]], { spacing: 2.2, width: 1.3, minEdge: 3.0 });
      hipRoof(ROOF, shrink(p1, 1.08), 8.6, 9.8, 0.45);
    },

    // 11. Caballerizas Reales de la Magdalena (w704279926) — 1914 Anglo-Norman Royal Stables!
    // Verified in File:Caballerizas Reales de la Magdalena 1.jpg, 2.jpg, Santander - Caballerizas.jpg & Santander.Isla.Magdalena.jpg:
    // Warm butter-cream stucco lower walls, white upper half-timbering framed by burgundy-red timber beams,
    // steep chestnut-brown hipped roofs with rows of white/burgundy dormers, 3 ridge cupola lanterns,
    // square corner clock tower with round clock dial & steep pyramidal spire, and red-iron courtyard gateway with stone finials!
    caballerizas_magdalena() {
      const CREAM = "paint #f2e4b0";
      const WHITE = "paint #f6f4ee";
      const BURG = "paint #922d26";
      const ROOF = "brick #7d4e3e";
      const STONE = "ashlar #cfc8ba";
      const GLASS = "glass #384c59";
      const CLOCK = "paint #faf9f5";
      const IRON = "paint #a32b24";

      const p0 = info.parts[0], p1 = info.parts[1], p2 = info.parts[2], p3 = info.parts[3], p4 = info.parts[4];
      const ang = (info.deg * PI) / 180; // -19.1 deg
      const ySkirt = -2.5;

      // Helper: build an Anglo-Norman stable wing with cream lower wall, burgundy belt, white half-timbered upper frieze & chestnut roof
      const buildWing = (pts, yBase, yEave, yRidge, inset = 0.35) => {
        prism(STONE, pts, ySkirt, yBase, { roof: CREAM });
        prism(CREAM, pts, yBase, yEave - 1.5, { roof: CREAM });
        walls(BURG, pts, yEave - 1.55, yEave - 1.25); // burgundy timber belt
        prism(WHITE, pts, yEave - 1.25, yEave, { roof: ROOF });
        walls(BURG, pts, yEave - 0.3, yEave + 0.15); // burgundy eaves trim
        addWindows(GLASS, pts, [[yBase + 1.1, yBase + 3.0]], { spacing: 4.4, width: 1.35, minEdge: 6.0, frameMat: WHITE, framePad: 0.14 });
        hipRoof(ROOF, shrink(pts, 1.03), yEave, yRidge, inset);
      };

      // Helper: signature Anglo-Norman ridge cupola ventilator lantern (burgundy louvered box + flaring chestnut pyramid!)
      const addCupola = (cx, cy, yBase) => {
        orientedBox(BURG, cx, cy, ang, 2.3, 2.3, yBase - 0.4, yBase + 1.5, { roof: ROOF });
        const ca = cos(ang), sa = sin(ang);
        const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
        const baseR = [pt(-1.55, -1.55), pt(1.55, -1.55), pt(1.55, 1.55), pt(-1.55, 1.55)];
        hipRoof(ROOF, baseR, yBase + 1.45, yBase + 3.55, 0.06);
        s.bar(WHITE, at(cx, cy, yBase + 3.45), at(cx, cy, yBase + 4.35), 0.1);
      };

      // Helper: white-and-burgundy hipped roof dormer along eaves
      const addDormer = (cx, cy, yEave) => {
        orientedBox(WHITE, cx, cy, ang, 2.4, 2.6, yEave - 0.2, yEave + 1.55, { roof: ROOF });
        orientedBox(BURG, cx, cy, ang, 2.55, 2.75, yEave + 1.35, yEave + 1.62, { roof: ROOF });
        const ca = cos(ang), sa = sin(ang);
        const pt = (u, v) => [cx + u * ca - v * sa, cy + u * sa + v * ca];
        hipRoof(ROOF, [pt(-1.35, -1.45), pt(1.35, -1.45), pt(1.35, 1.45), pt(-1.35, 1.45)], yEave + 1.55, yEave + 2.85, 0.15);
      };

      // 1. Southwest long front stable wing (P1, dG = [-1.84, 0.49])
      buildWing(p1.pts, 0.6, 6.2, 10.6, 0.28);
      // Row of signature dormers along SW front wing + 2 ridge cupola lanterns!
      const f1 = frameOf(-16.0, -8.3, info.deg);
      for (const uD of [-14.0, -7.5, -1.0, 5.5, 12.0]) {
        addDormer(...f1.pt(uD, -4.4), 6.2);
        addDormer(...f1.pt(uD, 4.4), 6.2);
      }
      addCupola(...f1.pt(-7.0, 0), 10.3);
      addCupola(...f1.pt(7.5, 0), 10.3);

      // 2. North hillside long stable wing (P3, dG = [-1.59, +6.14]! Raised cleanly so pine hillside NEVER pokes through!)
      buildWing(p3.pts, 2.5, 9.4, 13.8, 0.28);
      const f3 = frameOf(2.3, 17.8, info.deg);
      for (const uD of [-20.0, -12.0, -4.0, 4.0, 12.0, 20.0]) addDormer(...f3.pt(uD, -4.5), 9.4);
      addCupola(...f3.pt(-8.0, 0), 13.5);
      addCupola(...f3.pt(10.0, 0), 13.5);

      // 3. Inner courtyard connector wing (P2)
      buildWing(p2.pts, 1.2, 6.8, 10.2, 0.35);

      // 4. Low southeast enclosed courtyard pavilions (P0) with crisp WHITE X-LATTICE rooftop balustrades (caballerizas_1..3.jpg!)
      prism(STONE, p0.pts, ySkirt, 1.2, { roof: CREAM });
      prism(CREAM, p0.pts, 1.2, 5.8, { roof: ROOF });
      walls(BURG, p0.pts, 5.5, 5.85);
      walls(WHITE, p0.pts, 5.85, 6.7); // signature crisp white lattice balustrade parapet!
      addWindows(GLASS, p0.pts, [[2.2, 4.4]], { spacing: 4.5, width: 1.5, minEdge: 5.5, frameMat: WHITE, framePad: 0.14 });

      // Front south courtyard stone gate piers with spherical finials + crimson-red vertical iron fence (flush between P0 end pavilions!)
      const fg = frameOf(14.25, -28.0, info.deg);
      for (const uPier of [-7.4, -2.5, 2.5, 7.4]) {
        const [gx, gy] = fg.pt(uPier, 0);
        orientedBox(STONE, gx, gy, ang, 1.2, 1.2, ySkirt, 4.4, { roof: STONE });
        turned(STONE, gx, gy, [[4.4, 0.58], [4.95, 0.28], [5.32, 0.44], [5.68, 0.34], [5.82, 0.05]], 10);
      }
      // Red iron gate rails between outer piers
      for (const [uA, uB] of [[-6.8, -3.0], [3.0, 6.8]]) {
        s.bar(IRON, fg.at3(uA, 0, 1.6), fg.at3(uB, 0, 1.6), 0.14);
        s.bar(IRON, fg.at3(uA, 0, 3.8), fg.at3(uB, 0, 3.8), 0.14);
        for (let t = 0.18; t <= 0.85; t += 0.18) s.bar(IRON, fg.at3(mix(uA, uB, t), 0, 1.5), fg.at3(mix(uA, uB, t), 0, 3.85), 0.1);
      }

      // 5. SIGNATURE SQUARE CORNER CLOCK TOWER (P4, centered at (2.8, -3.0), rising to 19.6 m!)
      prism(STONE, p4.pts, ySkirt, 1.2, { roof: CREAM });
      prism(CREAM, p4.pts, 1.2, 7.2, { roof: ROOF });
      const tCx = 2.8, tCy = -3.0;
      orientedBox(CREAM, tCx, tCy, ang, 5.8, 5.8, 1.2, 12.2, { roof: WHITE });
      orientedBox(BURG, tCx, tCy, ang, 6.0, 6.0, 12.0, 12.35, { roof: WHITE });
      orientedBox(WHITE, tCx, tCy, ang, 5.8, 5.8, 12.35, 14.2, { roof: ROOF });
      orientedBox(BURG, tCx, tCy, ang, 6.4, 6.4, 14.05, 14.48, { roof: ROOF });
      // Steep pyramidal chestnut spire crown (matching caballerizas_2 & caballerizas_3.jpg!)
      const ft = frameOf(tCx, tCy, info.deg);
      const tBase = [ft.pt(-3.55, -3.55), ft.pt(3.55, -3.55), ft.pt(3.55, 3.55), ft.pt(-3.55, 3.55)];
      hipRoof(ROOF, tBase, 14.4, 19.4, 0.05);
      s.bar(WHITE, at(tCx, tCy, 19.3), at(tCx, tCy, 20.6), 0.13);
      // Round white clock dial framed in burgundy on the south & east courtyard faces (caballerizas_wide.jpg!)
      orientedBox(BURG, ...ft.pt(0, -2.96), ang, 1.8, 0.18, 9.6, 11.4, { roof: BURG });
      orientedBox(CLOCK, ...ft.pt(0, -3.03), ang, 1.42, 0.12, 9.78, 11.22, { roof: CLOCK });
      orientedBox(BURG, ...ft.pt(2.96, 0), ang, 0.18, 1.8, 9.6, 11.4, { roof: BURG });
      orientedBox(CLOCK, ...ft.pt(3.03, 0), ang, 0.12, 1.42, 9.78, 11.22, { roof: CLOCK });
    },

    // 12. Paraninfo de la Magdalena (w704279949) — companion Anglo-Norman auditorium beside Caballerizas!
    // Verified in File:Santander - Calle Familia Real.jpg & Santander.Isla.Magdalena.jpg:
    // Butter-cream stucco walls, wide chestnut-brown jerkinhead (clipped-gable) roof, twin burgundy-trimmed
    // white half-timbered pointed front gables, central porch balcony with crisp white X-lattice balustrade.
    paraninfo_magdalena() {
      const CREAM = "paint #f2e4b0";
      const WHITE = "paint #f6f4ee";
      const BURG = "paint #922d26";
      const ROOF = "brick #7d4e3e";
      const STONE = "ashlar #cfc8ba";
      const GLASS = "glass #384c59";

      const [p0, p1, p2, p3, p4] = info.parts;
      const ang = (info.deg * PI) / 180; // -18.4 deg
      const ySkirt = -2.2;

      // 1. Surrounding ground wings & north annex (buried into +2.74 m north slope)
      prism(STONE, p0.pts, ySkirt, 0.8, { roof: CREAM });
      prism(CREAM, p0.pts, 0.8, 5.4, { roof: ROOF });
      hipRoof(ROOF, p0.pts, 5.4, 7.2, 0.35);

      prism(STONE, p2.pts, ySkirt, 1.6, { roof: CREAM });
      prism(CREAM, p2.pts, 1.6, 6.2, { roof: ROOF });
      hipRoof(ROOF, p2.pts, 6.2, 8.0, 0.45);

      prism(STONE, p1.pts, ySkirt, 0.8, { roof: CREAM });
      prism(CREAM, p1.pts, 0.8, 5.8, { roof: ROOF });
      walls(BURG, p1.pts, 5.5, 5.85);
      addWindows(GLASS, p1.pts, [[1.6, 4.0]], { spacing: 4.2, width: 1.5, minEdge: 5.0, frameMat: WHITE, framePad: 0.14 });
      hipRoof(ROOF, shrink(p1.pts, 1.02), 5.8, 7.4, 0.52);

      prism(STONE, p3.pts, ySkirt, 0.8, { roof: CREAM });
      prism(CREAM, p3.pts, 0.8, 6.4, { roof: ROOF });

      // 2. Main central Anglo-Norman auditorium hall (P4, centered around (1.0, 2.3), 23.8 × 7.6 m along -18.4 deg)
      prism(STONE, p4.pts, ySkirt, 0.9, { roof: CREAM });
      prism(CREAM, p4.pts, 0.9, 7.6, { roof: ROOF });
      walls(BURG, p4.pts, 7.3, 7.65);
      // Wide dramatic chestnut-brown clipped-gable (jerkinhead) roof (exact profile in familia_real.jpg!)
      jerkinRoof(ROOF, WHITE, 1.0, 2.3, ang, 24.4, 10.8, 7.55, 13.2, 0.16);

      // 3. Signature south front facade facing Calle Familia Real (flush on south edge of P1, matching familia_real.jpg!):
      // Twin symmetrical white half-timbered pointed gable bays with burgundy bargeboards + central white lattice porch!
      const ff = frameOf(-1.5, -5.8, info.deg);
      for (const uG of [-7.4, 7.4]) {
        const [gx, gy] = ff.pt(uG, -1.2);
        orientedBox(CREAM, gx, gy, ang, 5.8, 5.6, ySkirt, 6.4, { roof: WHITE });
        orientedBox(WHITE, gx, gy, ang, 5.95, 5.7, 6.4, 7.6, { roof: ROOF });
        // Pointed cross-gable facing south (ridge perpendicular to building axis!)
        gableRoof(ROOF, WHITE, gx, gy, ang + PI / 2, 6.4, 6.2, 7.55, 10.9);
        // Burgundy-red decorative bargeboard frame & half-timber band on gable face
        orientedBox(BURG, ...ff.pt(uG, -4.15), ang, 6.0, 0.28, 6.2, 6.55, { roof: BURG });
        orientedBox(GLASS, ...ff.pt(uG, -4.18), ang, 2.2, 0.2, 7.7, 9.3, { roof: GLASS });
        orientedBox(GLASS, ...ff.pt(uG, -4.18), ang, 2.0, 0.2, 1.8, 4.4, { roof: GLASS });
      }
      // Central entrance loggia porch + upper terrace with crisp WHITE X-LATTICE BALUSTRADE + twin small dormers!
      orientedBox(CREAM, ...ff.pt(0, -2.0), ang, 9.2, 4.4, ySkirt, 5.6, { roof: WHITE });
      orientedBox(WHITE, ...ff.pt(0, -4.2), ang, 9.4, 0.4, 5.6, 6.75, { roof: WHITE }); // prominent white balcony balustrade
      for (const uDoor of [-2.8, 0, 2.8]) orientedBox(GLASS, ...ff.pt(uDoor, -4.3), ang, 1.5, 0.22, 1.2, 4.4, { roof: GLASS });
      for (const uDorm of [-2.4, 2.4]) {
        const [dx, dy] = ff.pt(uDorm, -0.4);
        orientedBox(WHITE, dx, dy, ang, 2.2, 2.4, 7.5, 9.0, { roof: ROOF });
        gableRoof(ROOF, BURG, dx, dy, ang + PI / 2, 2.8, 2.4, 9.0, 10.3);
      }
    },

    // 13. Iglesia de la Inmaculada Concepción (w798745048) — Paseo de Canalejas!
    // Verified in File:Inmaculada-Church-Canalejas-Santander.jpg:
    // Cream-ivory Neo-Gothic church & cloister with tall central crocket spire over round clock dial & rose window,
    // twin flanking corner pinnacle towers, Gothic buttresses and dark slate pitched nave roof!
    iglesia_inmaculada() {
      const CREAM = "paint #efe4c8";
      const TRIM = "paint #f6eed9";
      const STONE = "ashlar #cfc5ae";
      const SLATE = "slate #464e57";
      const GLASS = "glass #384959";
      const CLOCK = "paint #faf9f4";
      const IRON = "metal #2c3138";

      const [p0, p1, p2] = info.parts;
      // CRITICAL SLOPE FIX: Canalejas drops 4.49 m across this huge complex!
      const ySkirt = -(info.drop + 0.65);

      // 1. Low courtyard/cloister base wings (P0 & P2)
      for (const pw of [p0, p2]) {
        prism(STONE, pw.pts, ySkirt, 1.2, { roof: CREAM });
        prism(CREAM, pw.pts, 1.2, 6.6, { roof: SLATE });
        walls(TRIM, pw.pts, 6.3, 6.75);
        addWindows(GLASS, pw.pts, [[2.6, 5.0]], { spacing: 4.0, width: 1.35, minEdge: 5.0 });
        hipRoof(SLATE, pw.pts, 6.6, 8.6, 0.55);
      }

      // 2. Main church & cloister volume (P1, raised to authentic 15.2 m cream nave!)
      prism(STONE, p1.pts, ySkirt, 1.6, { roof: CREAM });
      prism(CREAM, p1.pts, 1.6, 15.0, { roof: SLATE });
      walls(TRIM, p1.pts, 14.5, 15.25);
      addWindows(GLASS, p1.pts, [[4.5, 8.2], [9.8, 13.0]], { spacing: 4.2, width: 1.4, minEdge: 5.5, frameMat: TRIM, framePad: 0.16 });
      hipRoof(SLATE, shrink(p1.pts, 0.96), 15.0, 18.8, 0.52);

      // 3. GRAND NEO-GOTHIC 3-SPIRE CREAM FRONT FACADE flush with the SSW nave edge ([7.75,-15.75] -> [26.75,-5.25])!
      const fAng = Math.atan2(-5.25 - (-15.75), 26.75 - 7.75); // exact +28.9 deg matching nave footprint!
      const ff = frameOf(17.25, -10.5, (fAng * 180) / PI);

      // Helper: Gothic crocket pinnacle spire (tapered octagonal cream stone spirelet)
      const gothicSpire = (cx, cy, rBase, y0, yShaft, yTip) => {
        turned(CREAM, cx, cy, [[y0, rBase], [yShaft, rBase * 0.94]], 8);
        turned(TRIM, cx, cy, [[yShaft - 0.3, rBase * 1.08], [yShaft + 0.3, rBase * 1.08]], 8);
        turned(TRIM, cx, cy, [[yShaft + 0.25, rBase * 0.92], [mix(yShaft, yTip, 0.55), rBase * 0.48], [yTip, 0.08]], 8);
      };

      // Central elevated Neo-Gothic gable screen & belfry tower (rising from ySkirt to 30.2 m!)
      orientedBox(CREAM, ...ff.pt(0, 2.5), fAng, 10.0, 5.2, ySkirt, 19.6, { roof: TRIM });
      // Central tall pointed belfry & crocket spire (exact centerpiece of inmaculada_1.jpg!)
      gothicSpire(...ff.pt(0, 2.2), 2.55, 18.8, 24.4, 30.2);
      // Tall pointed belfry lancet window + slender iron cross at pinnacle apex
      orientedBox(GLASS, ...ff.pt(0, -0.2), fAng, 1.4, 0.3, 20.6, 23.8, { roof: GLASS });
      s.bar(IRON, ff.at3(0, 2.2, 30.0), ff.at3(0, 2.2, 32.0), 0.12);
      s.bar(IRON, ff.at3(-0.6, 2.2, 31.3), ff.at3(0.6, 2.2, 31.3), 0.1);

      // Round white clock dial centered below the belfry spire (inmaculada_1.jpg!)
      orientedBox(CLOCK, ...ff.pt(0, -0.28), fAng, 1.9, 0.16, 17.0, 18.9, { roof: CLOCK });
      s.bar(IRON, ff.at3(0, -0.4, 17.95), ff.at3(0, -0.4, 18.65), 0.1);

      // Pointed Neo-Gothic rose window & recessed entrance portal below clock
      orientedBox(TRIM, ...ff.pt(0, -0.25), fAng, 5.2, 0.45, 7.6, 14.8, { roof: TRIM });
      orientedBox(GLASS, ...ff.pt(0, -0.42), fAng, 3.6, 0.25, 8.6, 13.8, { roof: GLASS });
      orientedBox(IRON, ...ff.pt(0, -0.35), fAng, 4.4, 0.35, 1.6, 5.8, { roof: IRON });

      // Two mid-facade flanking buttress pinnacle turrets (u = ±4.6, rising to 22.8 m)
      for (const uMid of [-4.6, 4.6]) gothicSpire(...ff.pt(uMid, 0.6), 1.15, ySkirt, 18.2, 22.6);

      // Two TALL OUTER CORNER OCTAGONAL PINNACLE TOWERS (u = ±9.2, rising to 25.0 m — matching inmaculada_1.jpg!)
      for (const uOut of [-9.2, 9.2]) gothicSpire(...ff.pt(uOut, 2.2), 2.05, ySkirt, 19.6, 25.0);

      // Steep pitched dark slate nave roof aligned 100% flush with P1's nave wing extending NNW behind the front screen!
      const [nCx, nCy] = ff.pt(0.6, 16.5);
      gableRoof(SLATE, CREAM, nCx, nCy, fAng + PI / 2, 28.0, 17.6, 15.0, 20.6);
    },

    // 14. Casa-Palacio El Promontorio (w786199731) — 1918 Cantabrian regionalist stone tower-palace on Reina Victoria cliff!
    // Verified in File:Chabola en reina victoria - panoramio.jpg & Playa de la Magdalena panoramio:
    // Rustic limestone retaining cliff plinth, warm ashlar stone palace body, dark carved-wood overhanging eaves,
    // terracotta hipped roof & dramatic square stone tower crowned with ornate Gothic crenellated pinnacles!
    casa_palacio_promontorio() {
      const PLINTH = "stone #8b8272";
      const ASHLAR = "ashlar #cfc2a9";
      const QUOIN = "stone #e2dac9";
      const WOOD = "paint #5e3d2d";
      const TILE = "brick #a65c42";
      const GLASS = "glass #384e5e";

      const poly = info.parts[0].pts;
      const ySkirt = -2.6; // deeply anchored into Reina Victoria cliff!
      const ang = (info.deg * PI) / 180;
      const f = frameOf(0, 0, info.deg);

      // 1. Rustic dark limestone cliff retaining terrace plinth (y = -2.6..2.8 m)
      prism(PLINTH, shrink(poly, 1.06), ySkirt, 2.8, { roof: ASHLAR });

      // 2. Main Cantabrian ashlar stone mansion body (2.8..9.4 m, raised from OSM's flattened 4 m!)
      prism(ASHLAR, poly, 2.8, 9.4, { roof: TILE });
      addWindows(GLASS, poly, [[3.8, 5.8], [6.8, 8.6]], { spacing: 3.0, width: 1.3, minEdge: 3.5, frameMat: QUOIN, framePad: 0.16 });
      // Deep overhanging carved dark-wood Cantabrian eaves + terracotta clay-tile hipped roof
      prism(WOOD, shrink(poly, 1.12), 9.15, 9.65, { roof: TILE, base: true });
      hipRoof(TILE, shrink(poly, 1.12), 9.6, 12.0, 0.35);

      // 3. Glazed south bay-view solarium porch overlooking Playa de la Magdalena (promontorio_1.jpg)
      orientedBox(GLASS, ...f.pt(2.6, -2.8), ang, 5.2, 3.0, 2.8, 7.0, { roof: WOOD });
      orientedBox(WOOD, ...f.pt(2.6, -2.8), ang, 5.8, 3.6, 6.95, 7.4, { roof: TILE, base: true });

      // 4. SIGNATURE SQUARE CANTABRIAN STONE TOWER crowned with ornate Gothic crenellated pinnacles (rising to 18.2 m!)
      const [tCx, tCy] = f.pt(-1.6, 0.5);
      orientedBox(ASHLAR, tCx, tCy, ang, 6.4, 6.4, 2.8, 16.0, { roof: ASHLAR });
      // Pale limestone corner quoin pilasters on all 4 corners of the tower
      const ft = frameOf(tCx, tCy, info.deg);
      for (const [su, sv] of [[-3.1, -3.1], [3.1, -3.1], [3.1, 3.1], [-3.1, 3.1]]) {
        orientedBox(QUOIN, ...ft.pt(su, sv), ang, 0.65, 0.65, 2.8, 16.1, { roof: QUOIN });
      }
      // Top-story triple-arched belvedere loggia windows on all 4 tower faces (promontorio_1.jpg!)
      for (const side of [0, 1, 2, 3]) {
        const sa = ang + (side * PI) / 2;
        const fs = frameOf(tCx, tCy, info.deg + side * 90);
        for (const uW of [-1.45, 0, 1.45]) {
          orientedBox(QUOIN, ...fs.pt(uW, -3.22), sa, 1.15, 0.16, 12.8, 14.9, { roof: QUOIN });
          orientedBox(GLASS, ...fs.pt(uW, -3.27), sa, 0.8, 0.12, 13.0, 14.65, { roof: GLASS });
        }
      }
      // Projecting corbelled Gothic stone parapet cornice (15.7..16.5 m)
      orientedBox(QUOIN, tCx, tCy, ang, 7.1, 7.1, 15.7, 16.5, { roof: ASHLAR, base: true });
      // Ornate Gothic crenellated stone PINNACLES ringing all 4 parapet sides (4 taller corner spires + 4x3 merlon spires!)
      for (const [pu, pv, tall] of [
        [-3.25, -3.25, 2.1], [3.25, -3.25, 2.1], [3.25, 3.25, 2.1], [-3.25, 3.25, 2.1],
        [-1.6, -3.25, 1.25], [0, -3.25, 1.25], [1.6, -3.25, 1.25],
        [-1.6, 3.25, 1.25], [0, 3.25, 1.25], [1.6, 3.25, 1.25],
        [-3.25, -1.6, 1.25], [-3.25, 0, 1.25], [-3.25, 1.6, 1.25],
        [3.25, -1.6, 1.25], [3.25, 0, 1.25], [3.25, 1.6, 1.25],
      ]) {
        const [px, py] = ft.pt(pu, pv);
        turned(QUOIN, px, py, [[16.45, tall > 1.8 ? 0.34 : 0.22], [16.45 + tall * 0.55, tall > 1.8 ? 0.28 : 0.18], [16.45 + tall, 0.04]], 6);
      }
    },
  };

  if (!draw[key]) throw new Error(`Unknown puertochico landmark: ${key}`);
  draw[key]();
  const buf = glb(s);
  let tris = 0, minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of s.sets.values()) {
    tris += p.length / 9;
    for (let i = 0; i < p.length; i += 3) {
      minX = min(minX, p[i]); maxX = max(maxX, p[i]);
      minY = min(minY, p[i + 1]); maxY = max(maxY, p[i + 1]);
      minZ = min(minZ, p[i + 2]); maxZ = max(maxZ, p[i + 2]);
    }
  }
  return { buf, tris, minY, maxY, width: maxX - minX, depth: maxZ - minZ };
}

const [, , arg1, arg2] = process.argv;
if (arg1 === "--all") {
  const outDir = arg2 || ".cache/glbs/puertochico";
  mkdirSync(outDir, { recursive: true });
  const manifest = [];
  for (const m of METADATA) {
    const info = MAP[m.key];
    const outPath = join(outDir, `${m.slug}.glb`);
    const res = buildModel(m.key);
    writeFileSync(outPath, res.buf);
    console.log(
      `${m.slug.padEnd(40)} ${String(res.tris).padStart(6)} tris | ${res.width.toFixed(1)}x${res.depth.toFixed(1)}m | y=[${res.minY.toFixed(1)}, ${res.maxY.toFixed(1)}]m | ${(res.buf.length / 1024).toFixed(0)} KB`
    );
    manifest.push({
      slug: m.slug,
      name: m.name,
      building: m.building,
      at: `${info.center[0]}, ${info.center[1]}`,
      glb: `.cache/glbs/puertochico/${m.slug}.glb`,
      open: m.open,
      photos: m.photos,
      notes: m.notes,
    });
  }
  writeFileSync(join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(`\nGenerated ${manifest.length} GLBs and wrote ${join(outDir, "manifest.json")}`);
} else if (arg1 && arg2) {
  const res = buildModel(arg1);
  writeFileSync(arg2, res.buf);
  console.log(`${arg1}: ${res.tris} triangles, y=[${res.minY.toFixed(1)}, ${res.maxY.toFixed(1)}] m, at ${MAP[arg1].center.join(", ")}`);
} else {
  console.error("Usage: node site/scripts/art/santander-puertochico.mjs <key> <out.glb>  OR  --all <outDir>");
  process.exit(1);
}
