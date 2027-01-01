// Open platform shelters and covered walks that the building pass leaves bare.
// From the root, after the scene and railways, with the same OpenStreetMap extract:
// BY=jernejk node site/scripts/art/brisbane-canopies.mjs
import { readFileSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { inside, simplify } from "../../../packages/opencities/src/builder/geo.mjs";
import { join } from "../../../packages/opencities/src/builder/shapes.mjs";
import { platformOf } from "../../../packages/opencities/src/engine/footing.ts";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";
import { along, paver } from "./paving.mjs";
import { mix } from "./tools.mjs";

const folder = "places/au/brisbane", place = paver(folder, "brisbane-canopies.mjs");
const rail = JSON.parse(readFileSync(folder + "/rails.json", "utf8"));
const [features] = readExtract(".cache/Brisbane.osm.pbf", [[
  'way["building"="roof"]', 'relation["building"="roof"]', 'way["building:part"="roof"]',
  'way["amenity"="shelter"]', 'way["public_transport"="platform"]', 'way["railway"="platform"]',
  'way["highway"="footway"]["covered"="yes"]', 'node["amenity"="bench"]',
]], [-27.537, 152.952, -27.401, 153.106]);
const map = new Map(features.filter(w => w.type !== "node").map(w => [w.id, w]));
const { abs, ceil, hypot, max, min, round } = Math;
const steps = (n) => Array.from({ length: n }, (_, i) => i);
const flat = ({ lat, lon }) => place.flat([lat, lon]);
const benches = features.filter(w => w.type === "node").map(flat);
const idOf = (id) => map.get(id).type[0] + id;
const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
const between = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const mid = (P) => [0, 1].map((i) => P.reduce((s, p) => s + p[i], 0) / P.length);
const ground = (p) => place.up(...p);
const pairs = (P) => P.map((a, i) => [a, P[(i + 1) % P.length]]);
const box = (P) => [min(...P.map(p => p[0])), min(...P.map(p => p[1])), max(...P.map(p => p[0])), max(...P.map(p => p[1]))];
const overlaps = (a, b, extra = 0) => a[0] <= b[2] + extra && b[0] <= a[2] + extra && a[1] <= b[3] + extra && b[1] <= a[3] + extra;
function outline(id) {
  const w = map.get(id);
  if (!w) throw Error("Check the map for " + id);
  const lines = w.geometry ? [w.geometry.map(flat)] : join(w.members.filter(m => m.role === "outer").map(m => m.geometry.map(flat)));
  const [P] = lines;
  if (lines.length !== 1 || dist(P[0], P.at(-1)) > 0.01) throw Error("Check the outer ring of " + idOf(id));
  return simplify(P, 0.13).slice(0, -1);
}

// Tall blocks, stair towers and station halls take precedence, even when a
// covered path or an attached canopy continues under them in OpenStreetMap.
function wall(row, start) {
  const P = steps((row.length - start) / 2).map(i => [row[start + i * 2] / 2, row[start + i * 2 + 1] / 2]);
  return { P, bounds: box(P), high: row[start === 2 ? 1 : 0]/2 };
}
const walls = [...place.scene.buildings.map(row => wall(row, 2)), ...place.scene.parts.map(row => wall(row, 10))];
// Some of the city's existing trees grow right up through a mapped walk.
// Leave a small opening for each trunk. Keep the trees themselves as drawn.
const trees = [], grove = readFileSync(folder + "/trees.bin");
for (let i = 0; i < grove.length; i += 6) {
  trees.push([grove.readInt16LE(i)/2, grove.readInt16LE(i+2)/2]);
}
const stands = rail.platforms.map(platformOf).map(({ ring, faces }) => {
  const P = ring.map(p => [p.x, -p.z, p.y]);
  return { P, bounds: box(P), triangles: faces.map(f => f.map(i => P[i])) };
});
const lines = rail.tracks.flatMap(line => {
  const P = lineOf(line, 1).map(p => [p.x, -p.z]);
  return P.slice(1).map((b, i) => ({ a: P[i], b, bounds: box([P[i], b]) }));
});
function separation([x,y], {a,b}) {
  const u = b[0] - a[0], v = b[1] - a[1], t = ((x-a[0])*u + (y-a[1])*v) / (u*u + v*v || 1);
  return dist([x,y], between(a, b, min(1, max(0, t))));
}

// Match the triangles a walker stands on, including on an embankment or a viaduct.
// A roof itself often overhangs the platform. Only the feet have to be inside.
function platform(near, [x, y]) {
  for (const { triangles } of near) for (const [a,b,c] of triangles) {
    const d = (b[1]-c[1])*(a[0]-c[0]) + (c[0]-b[0])*(a[1]-c[1]);
    if (!d) continue;
    const u = ((b[1]-c[1])*(x-c[0]) + (c[0]-b[0])*(y-c[1]))/d;
    const v = ((c[1]-a[1])*(x-c[0]) + (a[0]-c[0])*(y-c[1]))/d;
    if (u >= -1e-6 && v >= -1e-6 && u+v <= 1.000001) return u*a[2] + v*b[2] + (1-u-v)*c[2];
  }
}

// Local s runs along the long edge of the tightest rectangle, u to its left.
function axes(P) {
  const [x,y] = mid(P);
  return pairs(P).map(([a,b]) => {
    const l = dist(a,b), c = (b[0]-a[0])/l, s = (b[1]-a[1])/l;
    const local = ([e,n]) => [(e-x)*c+(n-y)*s, (n-y)*c-(e-x)*s];
    const point = (d,u) => [x+c*d-s*u, y+s*d+c*u];
    const [lo,left,hi,right] = box(P.map(local));
    return { local, point, lo, hi, size: hi-lo >= right-left ? (hi-lo)*(right-left) : Infinity };
  }).sort((a,b) => a.size-b.size)[0];
}

// A cut across an outline gives pairs of edges. Keep the edges as functions
// so the ends of a strip still meet exactly where the roof bends or narrows.
function crossings(edges, s) {
  return edges.filter(([[a],[b]]) => (a > s) !== (b > s))
    .map(([[a,u],[b,v]]) => d => mix(u,v,(d-a)/(b-a))).sort((a,b) => a(s)-b(s));
}
function intervals(ring, blocks, s) {
  const hits = crossings(ring,s);
  let runs = steps(hits.length/2).map(i => hits.slice(i*2,i*2+2));
  for (const block of blocks) {
    const sides = crossings(block,s);
    for (let i = 0; i < sides.length; i += 2) {
      const a = sides[i], b = sides[i+1];
      runs = runs.flatMap(([l,r]) => b(s) <= l(s) || a(s) >= r(s) ? [[l,r]] :
        [a(s) > l(s) && [l,a], b(s) < r(s) && [b,r]].filter(Boolean));
    }
  }
  return runs;
}
function cuts(ring, blocks, lo, hi) {
  const xs = new Set(ring.map(([p]) => p[0]));
  for (const block of blocks) for (const [[a,b],[c,d]] of block) {
    if (a > lo && a < hi && inside([a,b],ring.map(([p]) => p))) xs.add(a);
    for (const [[x,y],[u,v]] of ring) {
      const den = (c-a)*(v-y)-(d-b)*(u-x);
      if (!den) continue;
      const t = ((x-a)*(v-y)-(y-b)*(u-x))/den, k = ((x-a)*(d-b)-(y-b)*(c-a))/den;
      if (t >= 0 && t <= 1 && k >= 0 && k <= 1) xs.add(mix(a,c,t));
    }
  }
  // Follow undulating ground, even where long edges need only two points in plan.
  const out = [...xs].sort((a,b) => a-b);
  return out.slice(1).flatMap((b,i) => {
    const a = out[i], n = ceil((b-a)/16);
    return steps(n).map(j => [mix(a,b,j/n),mix(a,b,(j+1)/n)]);
  });
}

const red = "paint #b65a4c", zinc = "metal #c6caca", trim = "paint #536472", cream = "paint #eeeae0";
const light = "lamp #fff0ca", steel = "metal #677681", white = "paint #eeefe7";
const fascia = ["paint #3b515c","paint #69818b","paint #eee4d2","paint #79443d","paint #54716a"];
function drawing({near, far, put, stop}) {
  const point = (p,h) => put(...p,h-ground(p)), posts = [];
  // All the load-bearing posts have separate stop outlines. Nothing else
  // closes off either the platform or the space below a cantilevered awning.
  function post(p, base, top, m = steel, width = 0.24) {
    if (posts.some(q => dist(q,p)<0.9)) return;
    posts.push(p);
    const [x,y] = p, h = width/2 - 0.02;
    stop([[x-h,y-h],[x+h,y-h],[x+h,y+h],[x-h,y+h]]);
    near.skin(m,[base+0.19,top].map(z => [[x-h,y-h],[x+h,y-h],[x+h,y+h],[x-h,y+h]].map(q=>point(q,z))),{cap:false});
    // Cast shoe with its bottom open, below the paving.
    const shoe = width/2+0.045;
    near.skin(trim,[base-0.08,base+0.27].map(z => [[x-shoe,y-shoe],[x+shoe,y-shoe],[x+shoe,y+shoe],[x-shoe,y+shoe]].map(q=>point(q,z))));
    const r = width*0.6;
    far.skin(m,[base-0.12,top].map(z => [[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]].map(q => point(q,z))),{cap:false});
  }
  function panel(s, a,b,c,d, color, edge, deep, start, end, left, right) {
    const lower = p => [p[0],p[1]-deep,p[2]], [A,B,C,D] = [a,b,c,d].map(lower);
    s.quad(color,a,b,c,d);
    s.quad(cream,D,C,B,A);
    if (start) s.quad(edge,D,A,a,d);
    if (end) s.quad(edge,B,C,c,b);
    if (left) s.quad(edge,A,B,b,a);
    if (right) s.quad(edge,C,D,d,c);
  }
  return {near, far, point, post, panel, posts};
}

// Shared shallow slabs. The OSM footprint controls every change of width.
// A station has steel frames, a shop has tie rods back to the wall.
function slab(d, { id, P, kind, slope, color, height }) {
  const { near, far, point, post, panel } = d, bounds = box(P);
  const { local, point: xy, lo, hi } = axes(P), ring = pairs(P.map(local));
  const buildings = walls.filter(w => overlaps(w.bounds,bounds,1.5));
  const blocks = buildings.map(w => pairs(w.P.map(local)));
  const trunks = trees.filter(([x,y]) => x>=bounds[0] && x<=bounds[2] && y>=bounds[1] && y<=bounds[3] && inside([x,y],P));
  for (const [x,y] of trunks.map(local)) {
    const r = 1.23;
    blocks.push(pairs([[x-r,y],[x,y-r],[x+r,y],[x,y+r]]));
  }
  const tracks = lines.filter(t => overlaps(t.bounds,bounds,3));
  // Leave room for the whole bench and post base when coordinates round to 10 cm.
  const seats = benches.filter(p => overlaps([...p,...p],bounds,2)), seatGap = 1.22;
  const train = kind === "rail", shop = kind === "shop", walk = kind === "walk";
  const nearStands = train ? stands.filter(w => overlaps(w.bounds,bounds,1)) : [];
  const at = s => intervals(ring,blocks,s);
  const pitch = slope ?? map.get(id).tags["roof:shape"];
  const top = color ?? (shop ? "metal #a8adad" : train ? zinc : white);
  const edge = shop ? fascia[id%fascia.length] : top === red ? "paint #873e37" : trim;
  const deep = shop ? 0.34 : 0.22, clearance = height ?? (shop ? 3.45 : walk ? 3.55 : train ? 3.95 : 4.3);
  // Sample both halves of an island. The map trims the platform at the rail,
  // so following just one eave could put the entire roof on the street below.
  const n = ceil((hi-lo)/7), samples = [];
  for (const i of steps(n+1)) {
    const s = mix(lo,hi,(i+0.02)/(n+0.04)), levels = [];
    for (const [l,r] of intervals(ring,[],s)) for (const j of steps(9)) {
      const p = xy(s,mix(l(s),r(s),(j+0.5)/9));
      const base = train ? platform(nearStands,p) : ground(p);
      if (base !== undefined) levels.push(base);
    }
    if (levels.length) samples.push([s,max(...levels)]);
  }
  if (!samples.length) throw Error("No surface under " + idOf(id));
  function level(s) {
    const b = samples.findIndex(([x]) => x >= s);
    if (b <= 0) return samples[b === 0 ? 0 : samples.length-1][1];
    const [x,h] = samples[b-1], [y,k] = samples[b];
    return mix(h,k,(s-x)/(y-x));
  }
  // A skillion keeps the same slope across a cut for a tree.
  function lift(s,u,t) {
    if (pitch === "gabled") return 0.66*(1-abs(t*2-1));
    if (pitch !== "skillion") return 0;
    if (trunks.length) {
      const x = min(hi-1e-6,max(lo+1e-6,s));
      for (const [l,r] of intervals(ring,[],x)) {
        if (l(x)-0.002 <= u && u <= r(x)+0.002 && r(x)-l(x)>0.01)
          return 0.47*max(0,min(1,(u-l(x))/(r(x)-l(x))));
      }
    }
    return 0.47*t;
  }
  const high = (s,u,t) => max(ground(xy(s,u))+3.25,level(s)+clearance+lift(s,u,t));
  const frame = (s,l,r,t,h=0) => {
    const u = mix(l(s),r(s),t);
    return point(xy(s,u),high(s,u,t)+h);
  };
  for (const [a,b] of cuts(ring,blocks,lo,hi)) {
    // On an almost square end the entire fascia can lie in one 2 mm slice.
    if (b-a < 1e-6) continue;
    const s = (a+b)/2;
    for (const [l,r] of at(s)) {
      if (r(s)-l(s) < 0.005) continue;
      const outside = x => !at(x).some(([u,v]) => u(x) < r(x)-0.005 && v(x) > l(x)+0.005);
      const start = outside(a-1e-7), end = outside(b+1e-7), split = pitch === "gabled" ? 2 : 1;
      const section = (x,t,h) => frame(x,l,r,t,h);
      for (const j of steps(split)) {
        const t = j/split, u = (j+1)/split;
        for (const mesh of [near,far]) panel(mesh,section(a,t),section(b,t),section(b,u),section(a,u),
          top,edge,deep,start,end,j===0,j+1===split);
      }
      if (b-a > 0.25) {
        for (const t of [0,1]) near.bar(cream,section(a,t,-0.035),section(b,t,-0.035),0.08,0.07);
        if (split === 2) near.bar(steel,section(a,0.5),section(b,0.5),0.14,0.12);
        if (!shop) for (const t of (r(s)-l(s)>5 ? [0.23,0.77] : [0.37])) {
          near.bar(steel,section(a,t,-deep-0.04),section(b,t,-deep-0.04),0.13,0.09);
        }
      }
    }
  }

  const count = max(1,round((hi-lo)/(shop ? 5.5 : walk ? 7 : 10.8)));
  for (const i of steps(count)) {
    // Where a seat sits in the row of posts, move the whole transverse frame
    // a short distance along the platform, keeping the route past it clear.
    const ideal = mix(lo,hi,(i+0.5)/count);
    const clear = s => {
      if (s<lo+0.5 || s>hi-0.5 || !at(s).length) return false;
      return seats.every(p => abs(local(p)[0]-s)>seatGap);
    };
    const s = shop ? ideal : [0,0.7,-0.7,1.4,-1.4,2,-2].map(x=>x+ideal).find(clear) ?? ideal;
    for (const [l,r] of at(s)) {
      const w = r(s)-l(s);
      if (w < 0.65) continue;
      const beam = (t,h) => frame(s,l,r,t,h-deep);
      if (shop) {
        // The wall can be on either side. Don't hang rods from open air.
        const wallAt = u => buildings.find(w => inside(xy(s,u),w.P));
        const gaps = [0.15,0.4,0.75,1.1,1.45];
        const left = gaps.find(u=>wallAt(l(s)-u)), right = gaps.find(u=>wallAt(r(s)+u));
        if (left || right) {
          const end = left ? -left/w : 1+right/w;
          const wall = wallAt(mix(l(s),r(s),end));
          if (wall && wall.high > clearance+1.58)
            near.bar(steel,beam(left ? 0.94 : 0.06,deep),beam(end,1.42),0.055);
          near.bar(trim,beam(min(0,end),-0.04),beam(max(1,end),-0.04),0.085,0.08);
        } else {
          // The wall steps back from this stretch. Hold the roof from one
          // side so the middle of the mapped sidewalk stays open.
          const t = [0.09,0.91].find(t=>seats.every(q=>dist(q,xy(s,mix(l(s),r(s),t)))>seatGap));
          if (t !== undefined) {
            const p = xy(s,mix(l(s),r(s),t));
            post(p,ground(p),max(ground(p)+3.25,level(s)+clearance)-deep,trim,0.18);
            near.bar(trim,beam(t,-0.65),beam(0.5,-0.08),0.09);
          }
          near.bar(trim,beam(0,-0.06),beam(1,-0.06),0.15,0.14);
        }
        if (w>1.5) near.bar(light,beam(0.39,-0.15),beam(0.61,-0.15),0.085,0.06);
        continue;
      }
      const line = pitch === "gabled" ? [0.015,0.5,0.985] : [0.015,0.985];
      for (const [j,t] of line.entries()) if (j) near.bar(steel,beam(line[j-1],-0.095),beam(t,-0.095),0.22,0.2);
      for (const center of w>8.8 || id===48034875 ? [0.28,0.72] : [0.5]) {
        // Move the foot off a gap between the two mapped faces of an island.
        for (const shift of [0,-0.32,0.32,-0.69,0.69,-1.1,1.1,-1.55,1.55,-1.91,1.91]) {
          const t = center+shift/w;
          if (t<0.1 || t>0.9) continue;
          const p = xy(s,mix(l(s),r(s),t)), z = train ? platform(nearStands,p) : ground(p);
          if (z === undefined || tracks.some(v=>separation(p,v)<2.02) || seats.some(q=>dist(q,p)<seatGap)) continue;
          // Keep the shoe outside the wall too, even at an acute corner.
          const u = mix(l(s),r(s),t);
          if (blocks.some(B => B.some(([a,b]) => separation([s,u],{a,b})<0.32))) continue;
          const h = high(s,u,t)-deep;
          post(p,z,h,steel,walk ? 0.19 : 0.25);
          for (const sign of [-1,1]) {
            const end = t+sign*min(0.21,1.3/w);
            if (end>0 && end<1) near.bar(steel,beam(t,-0.82),beam(end,-0.15),0.12);
          }
          break;
        }
      }
      // Recess a short strip light between frames.
      const t = 0.34, len = min(2.6,(hi-lo)/count*0.43);
      const u = mix(l(s),r(s),t), lamp = x => point(xy(x,u),high(x,u,t)-deep-0.11);
      if ([s-len,s-len/2,s-0.3].every(x => at(x).some(([l,r]) => l(x)<u && u<r(x))))
        near.bar(light,lamp(s-len),lamp(s-0.3),0.12,0.085);
    }
  }
}

// Roma Street. Each of the three OSM roof outlines has three parts, a
// barrel over the middle and a skillion either side. The shared nodes give
// six cross sections. Keep their unequal widths and the bend at the east end.
function roma(d, i) {
  const { near, far, point, panel, post } = d, coords = id => map.get(id).geometry.slice(0,-1).map(flat);
  const main = coords(482267972-i), south = coords(482267975-i), north = coords(482267967+i);
  const sections = main.slice(0,6).map((p,j) => [south[i === 0 ? [6,7,9,10,11,13][j] : j+6], p, main[11-j], north[11-j]]);
  const bounds = box(outline(482272246+i)), platforms = stands.filter(w => overlaps(w.bounds,bounds));
  const seats = benches.filter(p => overlaps([...p,...p],bounds,1.3));
  const center = sections.map(P => between(P[1],P[2],0.5)), length = [0];
  for (let j=1; j<center.length; j++) length.push(length[j-1]+dist(center[j-1],center[j]));
  const long = length.at(-1), frames = round(long/10.6), step = long/frames;
  function profile(s) {
    const j = max(1,length.findIndex(d => d>=s-0.00001));
    const P = sections[j].map((p,k) => between(sections[j-1][k],p,(s-length[j-1])/(length[j]-length[j-1])));
    const bases = [1,2].map(k => platform(platforms,P[k]));
    const z = max(...bases.filter(v => v !== undefined));
    if (!Number.isFinite(z)) throw Error("Check Roma Street platform height at " + s);
    // u runs from -1 to 1 over the middle, out to +/-2 at the eaves.
    const plan = u => u < -1 ? between(P[0],P[1],u+2) : u>1 ? between(P[2],P[3],u-1) : between(P[1],P[2],(1+u)/2);
    const h = u => abs(u)<=1 ? 4.47+1.04*(1-u*u) : 4.09+(2-abs(u))*0.38;
    return { z, plan, at: (u,dh=0) => point(plan(u),z+h(u)+dh) };
  }

  for (const mesh of [near,far]) {
    const close = mesh === near, ribs = close ? 10 : 4;
    const grid = [-2,...steps(ribs+1).map(j=>2*j/ribs-1),2];
    const stations = [...length];
    if (close) for (let j=1; j<frames; j++) stations.push(j*step-0.78,j*step+0.78);
    stations.sort((a,b)=>a-b);
    for (let j=1; j<stations.length; j++) {
      const a = stations[j-1], b = stations[j], A = profile(a), B = profile(b);
      const skylight = abs((a+b)/2 - round((a+b)/2/step)*step)<0.79;
      for (let k=1; k<grid.length; k++) {
        const l = grid[k-1], r = grid[k], lightPanel = close && skylight && abs(l)<=1 && abs(r)<=1;
        panel(mesh,A.at(l),B.at(l),B.at(r),A.at(r),lightPanel ? "glass #e1dabb" : red,
          "paint #92382e",0.19,j===1,j===stations.length-1,k===1,k===grid.length-1);
      }
      if (close) for (const sign of [-1,1]) {
        near.bar(trim,A.at(sign*2,-0.22),B.at(sign*2,-0.22),0.18,0.21);
        near.bar(steel,A.at(sign,-0.27),B.at(sign,-0.27),0.21,0.23);
        near.bar(steel,A.at(sign*1.85,-0.31),B.at(sign*1.85,-0.31),0.12,0.12);
      }
    }
  }
  for (const i of steps(frames)) {
    const ideal = (i+0.5)*step;
    const s = [0,0.8,-0.8,1.6,-1.6].map(x=>x+ideal).find(d => {
      const {plan} = profile(d);
      return [-0.93,0.93].every(t => seats.every(p=>dist(plan(t),p)>1.16));
    }) ?? ideal;
    const { plan, at, z } = profile(s);
    for (const sign of [-1,1]) {
      const p = [0.93,0.79,1.06,0.65,1.2].map(u=>plan(u*sign)).find(q=>platform(platforms,q) !== undefined);
      const foot = p && platform(platforms,p);
      // Two frames straddle a stair opening in the south side of the island.
      if (foot !== undefined) {
        post(p,foot,z+4.26,trim,0.285);
        near.bar(trim,point(p,z+3.27),at(sign*1.46,-0.44),0.14);
      }
      near.bar(steel,at(0,-1.41),at(sign,-0.37),0.19,0.25);
      near.bar(steel,at(sign,-0.37),at(sign*1.98,-0.31),0.19,0.24);
      for (const u of [0,0.2,0.4,0.6,0.8]) near.bar(trim,at(sign*u,-0.24),at(sign*(u+0.2),-0.24),0.11);
      near.bar(light,profile(ideal-0.43*step).at(sign*1.85,-0.4),profile(ideal+0.43*step).at(sign*1.85,-0.4),0.135,0.105);
    }
  }
}

// The free-standing shelter in Cathedral Square. Its stepped OSM outline
// is eight squares. Estimate the height and use a flared shade on a single
// post for each one, leaving the square and paths underneath alone.
function square(d) {
  const { near, far, point, post } = d, P = outline(1210526670);
  const a = P.reduce((best,p) => p[0] < best[0] ? p : best);
  const b = P.reduce((best,p) => p[1] < best[1] ? p : best);
  const dx = (b[0]-a[0])/2, dy = (b[1]-a[1])/2;
  const site = (x,y) => [a[0]+dx*x-dy*y,a[1]+dy*x+dx*y];
  const top = max(...P.map(ground))+5.9, ivory = "paint #ede6d7", rim = "paint #d9cdb5";
  for (const [i,j] of [[0,0],[1,0],[1,1],[2,1],[1,2],[2,2],[2,3],[3,3]]) {
    const foot = site(i+0.5,j+0.5);
    const ring = (r,h) => [[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,y]) => point(site(i+0.5+x,j+0.5+y),top+h));
    post(foot,ground(foot),top-3.2,ivory,0.36);
    for (const m of [near,far]) {
      const bands = [ring(0.029,-3.3), ring(0.096,-1.94), ring(0.248,-0.86), ring(0.498,-0.16)];
      m.skin(white,bands,{cap:false});
      m.skin(rim,[bands.at(-1),ring(0.498,0)]);
      if (m===near) for (let k=1; k<bands.length; k++) for (let c=0; c<4; c++) {
        near.bar(rim,bands[k-1][c],bands[k][c],0.135);
      }
    }
  }
}

// Where the map gives a covered path instead of the edges, follow its bends.
function strip(path, start, end, width) {
  const n = ceil((end-start)/9);
  const side = u => steps(n+1).map(i => path.at(mix(start,end,i/n),u));
  const ring = [...side(-width/2), ...side(width/2).reverse()];
  return simplify([...ring,ring[0]],0.12).slice(0,-1);
}
function street(id, width) {
  const path = along(map.get(id).geometry.map(flat));
  return { id, P: strip(path,0,path.long,width), kind: "shop" };
}
function railway(id, extra = {}) {
  return { id, P: outline(id), kind: "rail", ...extra };
}
function bus(id, extra = {}) {
  return { id, P: outline(id), kind: "bus", ...extra };
}
const shops = (...ways) => ways.map(id => ({ id, P: outline(id), kind: "shop" }));
const railways = (...ways) => ways.map(id => railway(id));
const buses = (...ways) => ways.map(id => bus(id));

// Two stations have shelter=yes and platform edges but no separate outline.
// Keep the covered portion short. The lengths are estimates from open photos.
function auchenflower() {
  const ids = [48034864,48034875,48034876,48034880];
  const paths = ids.map(id => {
    const P = map.get(id).geometry.map(flat);
    return along(P[0][1] > P.at(-1)[1] ? P.reverse() : P);
  });
  const island = along(steps(17).map(i => mid([1,2].map(j => paths[j].at(paths[j].long*i/16,0)))));
  return [paths[0],island,paths[3]].map((line,i) => ({
    id: ids[[0,1,3][i]], P: strip(line,54,103,i===1 ? 5.85 : 2.82), kind: "rail", slope: i===1 ? "gabled" : "skillion",
  }));
}
function eagle() {
  const edges = (a,b) => {
    const other = new Set(map.get(b).nodes);
    const P = map.get(a).geometry.filter((_,i) => other.has(map.get(a).nodes[i])).map(flat);
    const line = along([...new Map(P.map(p=>[p[0],p])).values()].sort((a,b)=>a[0]-b[0]));
    return { id: a, P: strip(line,40,91,a===983113366 ? 4.95 : 7.65), kind: "rail", slope: "gabled" };
  };
  return [edges(1102343000,1102343001),edges(983113366,1102343003)];
}

// Group nearby stops. A large shopping street can share a shape with the
// nearest interchange, but every corner must be within 500 m of its own spot.
// A shelter over a footway is distinct from a building over the tracks.
const groups = [
  ["roma-street","Roma Street station",[
    railway(1451218166,{color:red}), bus(1451217530,{color:red,height:5.25}), bus(627699969,{color:red,height:5.1}),
  ]],
  ["south-brisbane","South Brisbane station",[
    railway(1090455460,{color:"metal #c3b6b1"}), railway(1431630917,{color:"metal #b6a6a0"}),
    ...shops(1431630915,1431630916),
  ]],
  ["south-bank","South Bank station",[
    ...railways(1436570987,1441716979),bus(1552032533,{kind:"walk"}),
  ]],
  ["milton","Milton station",railways(421475411)],
  ["auchenflower","Auchenflower station",auchenflower()],
  ["taringa","Taringa station",railways(1244012564,1244012565,1244012566,1244012567)],
  ["indooroopilly","Indooroopilly station",railways(1258900223,1258900224)],
  ["bowen-hills","Bowen Hills station and Federation Street",[
    ...railways(1244009820,1244009821,1244009822,1244009824,1244009825,1547082203,42405825),...buses(1395933122,1395933123),
  ]],
  ["albion","Albion station and Truro Street",[
    ...railways(1244003702,1244003703,1244003706,1244003713),...buses(1327377940,1327377943),
  ]],
  ["eagle-junction","Eagle Junction station",eagle()],
  ["toombul","Toombul station and interchange",[...railways(62203615,62203618),bus(54009429)]],
  ["norman-park","Norman Park station",railways(968333429,968333430)],
  ["boggo-road","Boggo Road and Dutton Park stations",[
    ...railways(1497797689,1497797693),bus(15398541),
  ]],
  ["fairfield","Fairfield station",railways(1341945061,1341945062)],
  ["yeronga","Yeronga station",railways(1336303042,1336303043)],
  ["mitchelton","Mitchelton station and interchange",[
    railway(1349369263),...buses(1349369248,1349369249,1349369250),
  ]],
  ["oxford-park","Oxford Park station",railways(1379239119,1379239125)],
  ["grovely","Grovely and Keperra stations",railways(1379041734,1379041744,1381588920)],
  ["kedron-brook","Kedron Brook station",buses(507742393,507742394)],
  ["enoggera","Enoggera interchange",buses(248963358)],
  ["kelvin-grove","Normanby and QUT Kelvin Grove stations",buses(480017420,480017421,20973650,20973651)],
  ["eastern-busway","Stones Corner and Langlands Park stations",buses(679184174,1552729012,1552729013)],
  ["cannon-hill","Cannon Hill interchange",buses(1241626756,1241626757)],
  ["st-lucia","UQ Lakes and Chancellor's Place",[
    ...buses(739718855,15398564,15398565), ...[893203672,954090649,954171484,1443628308].map(id => bus(id,{kind:"walk"})),
  ]],
  ["city","the city centre",[
    ...shops(1359706585,482580485,482580488),street(1252719558,3.25),
    bus(1208436379,{kind:"walk",height:8.6,color:"metal #505359"}), { id:1210526670, P:outline(1210526670), kind:"square" },
  ]],
  ["valley","Fortitude Valley",[
    ...shops(1369629561,1369629562,1369629563,1369629564,1369629565,1507996992,1210467573,1210497213),
  ]],
  ["james-street","James Street",[
    ...shops(736937361,1429647411,1429649344,1429649345,1349507241),street(750282206,3.2),
  ]],
];

for (const [key,name,roofs] of groups) {
  if (process.argv.length>2 && !process.argv.slice(2).includes(key)) continue;
  const romaStreet = key === "roma-street", estimate = ["auchenflower","eagle-junction"].includes(key);
  const street = key === "city" || roofs.every(r=>r.kind==="shop");
  const id = key+"-canopies", building = idOf(romaStreet ? 482272247 : roofs[0].id);
  const P = roofs.flatMap(r=>r.P).concat(romaStreet ? outline(482272248) : []);
  const [x,y,u,v] = box(P), at = key === "city" ? [-118,198] : [(x+u)/2,(y+v)/2];
  if (P.some(p => dist(p,at)>500)) throw Error("Split the shelters at " + key);
  const notes = estimate ? "OpenStreetMap marks shelters on the platforms. Their extent, heights and colors are estimates from open station photos." :
    key === "city" ? "The covered walks and the curved canopy at Waterfront Place follow OpenStreetMap. Heights, supports and colours are estimated from open photos and photos." :
    street ? "The roofs and covered paths follow OpenStreetMap. The width over paths without outlines, heights, colors and rods are estimates from open street photos." :
    romaStreet ? "The red central arches, sloping sides and platform outlines follow OpenStreetMap. Heights, steelwork and roof lights are estimated from open station photos." :
    "The roof or covered platform outlines come from OpenStreetMap. The clearance, supports and colors are estimated from open station photos.";
  await place.model({id,building,name: (street ? (key==="james-street" ? "Covered walks around " : "Covered walks in ") : "Shelters at ")+name,at,notes,land:true,hollow:true,paving:false}, draw => {
    const d = drawing(draw);
    if (romaStreet) for (const i of steps(3)) roma(d,i);
    for (const roof of roofs) {
      if (roof.kind === "square") square(d);
      else slab(d,roof);
    }
    console.log(id,roofs.length+(romaStreet ? 3 : 0),"roofs,",d.posts.length,"posts");
  });
}
place.finish("Open shelters over rail and busway platforms and covered walks in the city and Fortitude Valley");
