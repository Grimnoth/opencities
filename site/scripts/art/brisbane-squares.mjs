// The lower gardens and paving of Anzac Square.
// BY=jernejk node site/scripts/art/brisbane-squares.mjs [.cache/Brisbane.osm.pbf]
import { ShapeUtils, Vector2 } from "three";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { simplify } from "../../../packages/opencities/src/builder/geo.mjs";
import { join } from "../../../packages/opencities/src/builder/shapes.mjs";
import { postOfficeSquare, walkPostOfficeSquare } from "./brisbane-squares-post.mjs";
import { fronds } from "./brisbane-squares-palms.mjs";
import { park } from "./brisbane-squares-park.mjs";
import { walkGarden } from "./brisbane-squares-churchyard.mjs";
import { walkChurch } from "./brisbane-squares-steps.mjs";
import { walkTerrace } from "./brisbane-squares-terrace.mjs";
import { paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { area, cut, inset } from "./square.mjs";

const place = paver("places/au/brisbane", "brisbane-squares.mjs");
const [map] = readExtract(process.argv[2] ?? ".cache/Brisbane.osm.pbf", [[
  'relation["type"="multipolygon"]["highway"="pedestrian"]',
  'node["highway"="street_lamp"]',
]], [-27.474,153.021,-27.464,153.029]);
const { ceil, floor, max, min, sqrt } = Math;
const sides = [-1,1];
const steps = (n) => Array.from({ length: n }, (_,i) => i);
const box = (x,y,w,d) => [[x-w/2,y-d/2],[x+w/2,y-d/2],[x+w/2,y+d/2],[x-w/2,y+d/2]];
const out = (P) => area(P) > 0 ? P : [...P].reverse();
const flat = ({ lat,lon }) => place.flat([lat,lon]);
const feature = (id) => {
  const w = map.find((e) => e.id === id);
  if (!w) throw Error("Check the OpenStreetMap outline for " + id);
  return w;
};

// Meters along Queen Street towards Edward Street and across it towards
// King George Square. Zero is the crossing with Albert Street.
const cx = 0.75502, cy = sqrt(1 - cx*cx), [x0,y0] = place.flat([-27.4696737,153.0252468]);
const toMap = ([s,u]) => [x0+cx*s-cy*u,y0+cy*s+cx*u];
const street = ([x,y]) => [(x-x0)*cx+(y-y0)*cy,(y-y0)*cx-(x-x0)*cy];
const points = (w) => w.geometry.map(flat);
function plan(id, leave = []) {
  const { members } = feature(id);
  const rings = (role) => join(members.filter((m) => m.role === role && !leave.includes(m.ref)).map(points)).map((P) => {
    if (P[0].join() !== P.at(-1).join()) throw Error("Unclosed paving in r" + id);
    return out(simplify(P,0.09).slice(0,-1));
  });
  const outer = rings("outer");
  if (outer.length !== 1) throw Error("Check the paving in r" + id);
  const bed = (ref) => out(points(members.find((m) => m.ref === ref)).slice(0,-1).map(street));
  return { outer: outer[0], holes: rings("inner"), bed };
}
function triangles(P, holes = []) {
  const all = [P,...holes].flat(), path = (ring) => ring.map(([x,y]) => new Vector2(x,y));
  return ShapeUtils.triangulateShape(path(P),holes.map(path)).map((t) => out(t.map((i) => all[i])));
}

// Keep the paving only 6 cm above the path. Cut where the rendered ground
// changes slope, including the diagonal across each of its 25 m squares.
function onGround(T, add) {
  const { half,across } = place.scene.hills, size = 2*half/(across-1);
  const cells = (k) => {
    const d = T.map((p) => (p[k]+half)/size), start = floor(min(...d));
    return steps(ceil(max(...d))-start).map((i) => (start+i)*size-half);
  };
  for (const x of cells(0)) for (const y of cells(1)) {
    let P = T;
    for (const f of [([a]) => a-x, ([a]) => x+size-a, ([,b]) => b-y, ([,b]) => y+size-b]) P = cut(P,f);
    for (const e of sides) {
      const Q = cut(P,([a,b]) => e*((a-x)-(b-y)));
      for (let i = 2; i < Q.length; i++) {
        const t = [Q[0],Q[i-1],Q[i]];
        if (area(t) > 0.0001) add(t);
      }
    }
  }
}

// The darker pavers are individual stones. The grey line along
// the joints is a few pixels, independent of how many blocks the mall has.
async function granite(rgb, block, accent, band) {
  const long = 12*block, wide = 24*block/2;
  return picture({ long,wide,pixels: [768,768],color(s,u) {
    const j = floor(2*u/block), t = s/block + (j%2)/2, i = floor(t)%12, a = wrap(t,1), b = wrap(2*u/block,1);
    const edge = min(a,1-a,b/2,(1-b)/2);
    const line = band && min(u,wide-u) < 0.095, dark = roll(i+59,j+101) < accent;
    const base = line ? [107,103,93] : dark ? [123,124,121] : rgb;
    const grain = (roll(floor(s*210),floor(u*210))-.5)*46;
    const v = 19*(roll(i,j)-.5) + grain + (edge < 0.009 ? -59 : edge < 0.017 ? 13 : 0);
    return base.map((n) => n+v);
  } });
}
function pave({ put,far,pictures }, { outer,holes }, look, color) {
  const sheet = { ...look.bands[0],position: [],uv: [] };
  pictures.push(sheet);
  for (const T of triangles(outer,holes)) onGround(T,(t) => {
    for (const [x,y] of t) {
      const [s,u] = street([x,y]);
      sheet.position.push(...put(x,y,0.06));
      sheet.uv.push(s/look.long,u/look.wide);
    }
    far.tri(color,...t.map(([x,y]) => put(x,y,0.32)));
  });
}

const steel = "metal #71858a", dark = "metal #34484a", glow = "lamp #ffe3ac";

function streetKit({ near,far,put,stop }) {
  const at = (s,u,h) => put(...toMap([s,u]),h);
  const ring = (P,h) => P.map(([x,y]) => at(x,y,h));
  const solid = (P) => stop(inset(P,0.055).map(toMap));
  function block(model,m,P,a,b) { model.skin(m,[ring(P,a),ring(P,b)]); }
  const bar = (m,a,b,w,h=w) => near.bar(m,at(...a),at(...b),w,h);
  function lamp(s,u,h=5.3,lantern=false) {
    const P = box(s,u,0.37,0.37), paint = lantern ? "paint #28574e" : dark;
    solid(P);
    block(far,paint,P,0,h);
    block(near,paint,P,0,0.37);
    block(near,paint,box(s,u,0.18,0.18),0.36,h-0.36);
    block(near,steel,box(s,u,0.27,0.27),0.39,0.51);
    if (lantern) {
      const foot = box(s,u,0.43,0.43), cap = box(s,u,0.63,0.63);
      block(near,paint,foot,h-0.52,h-0.41);
      near.skin(glow,[ring(foot,h-0.41),ring(cap,h+0.09)]);
      for (const e of sides) for (const d of sides) bar(paint,[s+e*0.22,u+d*0.22,h-0.45],[s+e*0.31,u+d*0.31,h+0.1],0.042);
      near.skin(paint,[ring(box(s,u,0.78,0.78),h+0.1),ring(box(s,u,0.1,0.1),h+0.39)]);
    } else {
      block(near,paint,box(s,u,0.21,0.21),h-0.41,h);
      for (const e of sides) {
        bar(steel,[s,u,h-0.5],[s+e*0.79,u,h],0.088);
        bar(dark,[s+e*0.3,u,h],[s+e*1.2,u,h],0.35,0.13);
        bar(glow,[s+e*0.44,u,h-0.074],[s+e*1.17,u,h-0.074],0.25,0.035);
      }
    }
  }

  return { lamp };
}

const anzac = plan(17246153), leaf = await fronds();
const sand = await granite([213,198,175],0.8,0.01,false);
await place.model({
  id: "anzac-square",building: "r17246153",name: "Anzac Square",at: toMap([335,163]),
  notes: "The paths, memorial locations, lawns and lamps follow OpenStreetMap. The tree sizes, plinths, planters and paving are estimated from street photos.",
},(d) => {
  pave(d,anzac,sand,"stone #d8c8ac");
  // Keep the radial lawns on the same slope as their paths. The shrine
  // and the stairs above them belong to the separate terrace model.
  for (let id = 1253118302; id <= 1253118309; id++) {
    const lawn = anzac.bed(id);
    for (const T of triangles(lawn.map(toMap))) onGround(T,(t) => {
      for (const m of [d.near,d.far]) m.tri("lawn #7e9b55",...t.map((p) => d.put(...p,m === d.far ? 0.29 : 0.04)));
    });
  }
  park(place, d, leaf);
  const { lamp } = streetKit(d);
  for (const node of map) {
    if (node.tags.highway !== "street_lamp") continue;
    const [s,u] = street(flat(node));
    if (s > 305 && s < 364 && u > 129 && u < 194) lamp(s,u,3.42,true);
  }
});
walkTerrace(place);
walkChurch(place);
walkGarden(place);
walkPostOfficeSquare(place);
place.finish("The two squares and their stairs and elevated paths");
await postOfficeSquare(place);
