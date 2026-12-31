// Queen Street Mall, Albert Street and two paved squares.
// From the repository root, after building Brisbane:
// BY=jernejk node site/scripts/art/brisbane-mall.mjs [.cache/Brisbane.osm.pbf]
// OpenStreetMap supplies the paving, garden beds and openings. The shade,
// seating, finishes and pots are simple estimates from the photos in SOURCES.md.
import { ShapeUtils, Vector2 } from "three";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { inside, simplify } from "../../../packages/opencities/src/builder/geo.mjs";
import { join } from "../../../packages/opencities/src/builder/shapes.mjs";
import { pine as drawPine } from "./brisbane-mall-pines.mjs";
import { paver } from "./paving.mjs";
import { picture, roll, wrap } from "./ribbon.mjs";
import { palm, shrub } from "./sao-paulo/plants.mjs";
import { round } from "./tools.mjs";
import { area, cut, inset, inside as runs } from "./square.mjs";

const place = paver("places/au/brisbane", "brisbane-mall.mjs");
const [map] = readExtract(process.argv[2] ?? ".cache/Brisbane.osm.pbf", [[
  'relation["type"="multipolygon"]["highway"="pedestrian"]',
  'way["building"="roof"]', 'way["barrier"="wall"]', 'node["highway"="street_lamp"]',
]], [-27.474,153.021,-27.464,153.029]);
const { abs, ceil, cos, floor, hypot, max, min, sin, sqrt } = Math;
const sides = [-1,1], mix = (a,b,t) => a + (b-a)*t;
const steps = (n) => Array.from({ length: n }, (_,i) => i);
const middle = (P) => [0,1].map((k) => P.reduce((s,p) => s+p[k],0)/P.length);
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

// Cut where the rendered ground changes slope, including the diagonal
// across each of its 25 m squares.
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
async function granite(rgb, block, accent, band, square=false) {
  const long = 12*block, wide = 24*block/2;
  return picture({ long,wide,pixels: [768,768],color(s,u) {
    const j = floor(2*u/block), t = s/block + (j%2)/2, i = floor(t)%12, a = wrap(t,1), b = wrap(2*u/block,1);
    const edge = min(a,1-a,b/2,(1-b)/2);
    const line = band && min(u,wide-u) < 0.095, dark = roll(i+59,j+101) < accent;
    const strip = square && (j===6 || j===19) && b<0.47;
    const base = strip ? [89,95,101] : line ? [107,103,93] : dark ? square?[82,86,91]:[123,124,121] : rgb;
    const grain = (roll(floor(s*210),floor(u*210))-.5)*(square?82:46);
    const v = 19*(roll(i,j)-.5) + grain + (edge < 0.009 ? -59 : edge < 0.017 ? 13 : 0);
    return base.map((n) => n+v);
  } });
}
function pave({ put,near,far,pictures }, { outer,holes }, look, color, up = 0.06) {
  const sheet = { ...look.bands[0],position: [],uv: [] };
  pictures.push(sheet);
  for (const T of triangles(outer,holes)) onGround(T,(t) => {
    for (const [x,y] of t) {
      const [s,u] = street([x,y]);
      sheet.position.push(...put(x,y,up));
      sheet.uv.push(s/look.long,u/look.wide);
    }
    far.tri(color,...t.map(([x,y]) => put(x,y,0.32)));
  });
  if (up <= 0.06) return;
  // Cover the 19 cm sidewalks the viewer adds along Albert Street.
  // Carry walkers on the same surface, leaving the station openings clear.
  const P = outer.map(street), s = P.map(([x]) => x), u = P.map(([,y]) => y);
  const start = min(...s);
  const line = { long: max(...s)-start, at: (x,y) => toMap([x+start,y]) };
  place.tread(line,min(...u),max(...u),(y) => runs(outer,holes,line,y),up);
  for (const ring of [outer,...holes.map((p) => [...p].reverse())]) ring.forEach((a,i) => {
    const b = ring[(i+1)%ring.length], n = ceil(hypot(b[0]-a[0],b[1]-a[1])/3);
    const p = (k,h) => put(mix(a[0],b[0],k/n),mix(a[1],b[1],k/n),h);
    for (let k = 0; k < n; k++) near.quad(color,p(k,-0.05),p(k+1,-0.05),p(k+1,up),p(k,up));
  });
}

const white = "paint #e4e6dd", steel = "metal #71858a", dark = "metal #34484a";
const rim = "stone #d9d5c9", base = "stone #817e79", timber = "paint #985d41";
const glow = "lamp #ffe3ac", leaf = "planting #5c8138";

const curb = 0.24;

// Hanging baskets and trailing vines on the pavilion's two terrace edges.
function terrace({ put,near }) {
  const foot = [[13.83,0.24],[48.81,0.24],[48.81,8.23],[13.83,8.23]].reduce((h,p)=>h+place.up(...toMap(p))/4,0);
  const at = (s,u,h) => {
    const [e,n] = toMap([s,u]);
    return put(e,n,h+foot-place.up(e,n));
  };
  const leaves = ["planting #2f5732","planting #486d31","planting #608735","planting #729347","planting #9faa48"];
  for (const [s,start,count,h] of [[13.88,3.93,28,8.4],[13.48,0.28,48,4.73]]) {
    for (const i of steps(count)) {
      const u = start+0.165*i, k = i+count, long = h>7;
      const drop = long ? 0.69+3.93*roll(k,52) : 0.29+1.03*roll(k,53);
      const c = long ? i%4 : i%2 ? 3 : 1;
      const [x,y,z] = at(s-0.18,u,h-0.44);
      shrub({s:near,phone:true},x,-z,y,long?0.53:0.34,0.57+0.49*roll(k,43),
        long || i%3 ? leaves[c] : "planting #c24f62",k);
      const point = (t,w=0) => at(s-0.35-0.11*sin(t*7+i),u+0.12*sin(8*t+i)+w,h-t*drop);
      const n = ceil(drop/0.22);
      for (const j of steps(n)) {
        const t = j/n, r = (1-0.68*t)*(0.17+0.16*roll(i,j)), end = (j+1)/n;
        const p = point(t), q = point(end);
        for (const e of sides) {
          const tip = point(end+0.11/drop,r*e);
          near.tri(leaves[(i+j)%4],p,tip,q);
          near.tri(leaves[(k+j)%5],p,point(t,r*e*0.37),tip);
        }
      }
    }
  }
}

function streetKit({ near,far,put,stop }, up = 0.06) {
  const at = (s,u,h) => put(...toMap([s,u]),h+up-0.06);
  const ring = (P,h) => P.map(([x,y]) => at(x,y,h));
  const solid = (P) => stop(inset(P,0.055).map(toMap));
  function block(model,m,P,a,b) { model.skin(m,[ring(P,a),ring(P,b)]); }
  const bar = (m,a,b,w,h=w) => near.bar(m,at(...a),at(...b),w,h);
  const edge = (m,P,h,w,d) => P.forEach(([x,y],i) => bar(m,[x,y,h],[...P[(i+1)%P.length],h],w,d));

  // Bars of a slatted back and seat sit on two cast frames.
  function seat(s,u,n=2.2,turn=false,side=1) {
    const local = (a,b,h) => turn ? [s-b*side,u+a,h] : [s+a,u+b*side,h];
    const P = box(s,u,turn ? 0.69 : n,turn ? n : 0.69);
    solid(P);
    block(far,timber,P,0.28,0.96);
    for (const e of sides) {
      const x = e*(n/2-0.27);
      for (const y of [-0.19,0.19]) bar(dark,local(x,y,0),local(x,y,0.47),0.095);
      bar(dark,local(x,-0.31,0.45),local(x,0.31,0.45),0.09);
      bar(dark,local(x,0.23,0.43),local(x,0.34,1.0),0.08);
    }
    const slat = (b,h,m=timber) => bar(m,local(-n/2,b,h),local(n/2,b,h),0.095,0.066);
    for (const i of steps(5)) slat(-0.27+i*0.11,0.535,i%2 ? timber : "paint #ae734b");
    for (const i of steps(3)) bar(timber,local(-n/2,0.205+i*0.022,0.71+i*0.115),local(n/2,0.205+i*0.022,0.71+i*0.115),0.07,0.099);
  }

  function lamp(s,u,h=5.3,lantern=false,dish=false) {
    const P = box(s,u,0.37,0.37), paint = lantern ? "paint #28574e" : dark;
    solid(P);
    block(far,paint,P,0,h);
    block(near,paint,P,0,0.37);
    block(near,paint,box(s,u,0.18,0.18),0.36,h-0.36);
    block(near,steel,box(s,u,0.27,0.27),0.39,0.51);
    if (dish) {
      const [x,y,z] = at(s,u,h);
      near.skin(steel,[round(0.12,y-0.4,12,x,z),round(0.72,y-0.07,12,x,z),round(0.74,y,12,x,z)]);
      near.skin(glow,[round(0.14,y-0.39,12,x,z),round(0.67,y-0.16,12,x,z)]);
    } else if (lantern) {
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

  // Broad, folded leaves with a mix of lime, dark green and claret.
  function clump(s,u,h,seed) {
    const red = roll(seed,42) > 0.83;
    for (const i of steps(9)) {
      const a = i*2.4+seed, l = 0.22+0.32*roll(seed,i), x = l*cos(a), y = l*sin(a);
      const v = 0.22+roll(i,seed)*0.44, root = at(s,u,h), tip = at(s+x,u+y,h+v);
      const spine = at(s+x*0.52,u+y*0.52,h+v*0.86);
      const shade = red ? "planting #943e48" : i%3 ? "planting #7d9938" : "planting #a4b94a";
      for (const e of sides) {
        const p = at(s+0.47*x+e*y*0.21,u+0.47*y-e*x*0.21,h+v*0.67);
        near.tri(shade,root,p,spine);
        near.tri(red ? "planting #ba484f" : leaf,spine,p,tip);
      }
    }
  }
  function bed(P,wood=false) {
    const trim = wood ? "paint #794c41" : rim, inner = inset(P,0.18);
    solid(P);
    block(far,wood ? trim : base,P,0,0.77);
    block(far,leaf,inner,0.76,1.18);
    block(near,base,inset(P,0.08),-0.04,0.23);
    block(near,wood ? "paint #613b33" : "stone #aaa79c",P,0.2,0.77);
    if (wood) for (const i of steps(5)) edge(trim,P,0.26+0.112*i,0.055,0.102);
    edge(trim,inset(P,0.065),0.79,0.21,0.092);
    block(near,"planting #455831",inner,0.76,0.798);
    const [X,Y] = [0,1].map((k) => inner.map((p) => p[k]));
    const density = wood ? 0.56 : 0.83;
    for (let s = min(...X)+0.23; s < max(...X); s += density) for (let u = min(...Y)+0.24; u < max(...Y); u += density) {
      if (inside([s,u],inner)) clump(s,u,0.79,s*17+u*23);
    }
  }

  function column(s,u,h,wide=0.32,paint=white) {
    const foot = box(s,u,wide+0.21,wide+0.21);
    solid(foot);
    block(far,paint,foot,0,h);
    block(near,steel,foot,0,0.38);
    block(near,paint,box(s,u,wide,wide),0.38,h);
    block(near,dark,inset(foot,0.03),0.38,0.43);
  }

  // Generic open shelters. Two banks of glass above a steel spine,
  // with a row of louvres across them and a pair of supports at each end.
  function shade(s,u,length,width,h) {
    const left = s-length/2, right = s+length/2, wing = width/2;
    const high = (y) => h+abs(y)*0.165, panes = ceil(length/1.62);
    for (const e of sides) {
      const span = (x,y,d=0) => [x,u+e*y,high(y)+d];
      const pt = (x,y) => at(...span(x,y));
      const sheet = (model,color,a,b) => {
        const q = [pt(a,0),pt(b,0),pt(b,wing),pt(a,wing)];
        model.quad(color,...(e > 0 ? q : q.reverse()));
      };
      sheet(far,"paint #80a4a7",left,right);
      const open = width>12;
      for (const k of steps(panes)) {
        const a = mix(left,right,k/panes), b = mix(left,right,(k+1)/panes);
        if (!open) sheet(near,k%2 ? "glass #77a8ab" : "glass #88b3b8",a,b);
        bar(white,span(a,0),span(a,wing),0.12,0.23);
        if (open) {
          bar(dark,span(a,0,-0.16),span(a,wing,-0.16),0.11,0.117);
          for (const f of [0.2,0.51,0.83]) bar(dark,span(a,f*wing),span(b,f*wing),0.092);
        } else for (const i of steps(5)) {
          const x = mix(a,b,(i+0.5)/5);
          bar(dark,span(x,0,-0.16),span(x,wing,-0.16),0.082,0.12);
        }
      }
      bar(white,span(right,0),span(right,wing),0.15,0.26);
      for (const d of [0.38,0.75,1]) bar(white,span(left,d*wing,-0.26),span(right,d*wing,-0.26),0.19,0.31);
      for (const d of sides) {
        const x = s+d*length*0.37, y = u+e*width*0.32, top = h*0.54;
        column(x,y,top);
        for (const r of [0.09,0.89]) bar(white,[x,y,top-0.15],span(x,r*wing,-0.23),0.23);
        for (const j of sides) bar(steel,[x,y,top-0.1],span(x+j*length*0.1,wing*0.75,-0.36),0.135);
        far.bar(white,at(x,y,top),at(...span(x,wing*0.48)),0.4);
      }
    }
    bar(steel,[left,u,h-0.25],[right,u,h-0.25],0.52,0.61);
    for (const k of steps(panes)) {
      const x = mix(left,right,(k+0.5)/panes);
      bar(glow,[x-0.5,u,h-0.58],[x+0.5,u,h-0.58],0.21,0.09);
    }
  }

  // Low walls with a pale coping. A glass windbreak stands above the
  // edge of the busway. Leave gaps between the rails for the view down it.
  function wall(a,b,rail=false) {
    const length = hypot(b[0]-a[0],b[1]-a[1]), n = ceil(length/2.6);
    const normal = [(a[1]-b[1])/length,(b[0]-a[0])/length];
    const point = (t,d=0) => a.map((v,i) => mix(v,b[i],t)+normal[i]*d);
    const P = [point(0,-0.31),point(1,-0.31),point(1,0.31),point(0,0.31)];
    solid(P);
    block(far,rail ? steel : base,P,0,rail ? 1.36 : 0.94);
    const bottom = rail ? 0.37 : 0.78;
    for (const k of steps(n)) {
      const x = point(k/n), y = point((k+1)/n);
      bar(base,[...x,bottom/2],[...y,bottom/2],0.59,bottom);
      bar(rim,[...x,bottom],[...y,bottom],0.69,0.125);
      if (!rail) continue;
      bar(steel,[...x,1.42],[...y,1.42],0.09);
      bar(steel,[...x,0.51],[...y,0.51],0.055);
      for (const p of k ? [y] : [x,y]) bar(steel,[...p,0.38],[...p,1.44],0.072);
      bar("glass #79a5ac",[...x,0.66],[...y,0.66],0.035,0.24);
    }
  }
  // Cantilevered shop shades leave the pavement clear. Each group of
  // panels stops at a laneway or at a change in the building line.
  function awning(a,b,edge,depth,turn=false,slats=false,reverse=false) {
    const e = Math.sign(edge)*(reverse ? -1 : 1), h = 4.46;
    const light = slats && a>0;
    const point = (x,y,z=0) => turn ? [edge-e*y,x,h+z] : [x,edge-e*y,h+z];
    const count = ceil((b-a)/3.3);
    for (let i = 0; i < count; i++) {
      const l = mix(a,b,i/count), r = mix(a,b,(i+1)/count);
      const p = (x,y) => at(...point(x,y));
      const face = [p(l,0),p(r,0),p(r,depth),p(l,depth)];
      const panel = light ? "glass #ddf2f4" : slats || i%3 === 0 ? "glass #99afb0" : "paint #d4d4c8";
      near.quad(panel,...(turn === (e>0) ? face : face.reverse()));
      if (light) {
        // Narrow silver fins with room for daylight between the panes.
        const trim = "metal #d1d6d1";
        for (const j of [1,2,3]) {
          const x = mix(l,r,j/4);
          bar(trim,point(x,0,-0.04),point(x,depth,-0.04),0.046,0.083);
        }
        for (const y of [0.38,depth-0.53]) bar(trim,point(l,y,-0.133),point(r,y,-0.133),0.058);
        bar("paint #f1e2c6",point(l,0.5,-0.19),point(r,0.5,-0.19),1.09,0.32);
      } else if (slats) for (const j of steps(5)) {
        const x = mix(l,r,j/5);
        bar("metal #283339",point(x,0,-0.075),point(x,depth,-0.075),0.11,0.19);
      }
      bar(steel,point(l,0),point(l,depth),0.109,0.155);
      bar(light?steel:dark,point(l,depth),point(r,depth),0.146,light?0.14:0.26);
      if (i%2 === 0) bar(steel,point(l,0,1.56),point(l,depth-0.35),0.055);
      if (i%3 === 0) bar(glow,point(l+0.4,depth-0.4,slats?-0.19:-0.09),point(r-0.4,depth-0.4,slats?-0.19:-0.09),0.09);
    }
    bar(steel,point(b,0),point(b,depth),0.109,0.155);
  }

  // Small trees growing out of the planters in the open street photos.
  // Keep them away from existing trees, drawn separately from trees.bin.
  function potTree(s,u,height) {
    const [x,y,z] = at(s,u,0), bark = "paint #766652", green = "planting #4b712f";
    const turn = (a,r,h) => [x+r*cos(a),y+h,z-r*sin(a)];
    const top = turn(0,0,height-1.35);
    near.bar(bark,[x,y+0.76,z],top,0.2);
    far.bar(bark,[x,y+0.7,z],top,0.32);
    shrub({ s: far,phone: true },x,-z,y+height-3.2,1.7,3.65,green,u);
    for (const i of steps(12)) {
      const a = 2.4*i+u, r = i<8 ? 0.81 + 0.67*roll(u,i) : 0.54;
      const [a1,b1,c1] = turn(a,r,height-(i<8 ? 2.72 : 1.53)+roll(i,s)*0.87);
      near.bar(bark,turn(0,0,2.45+roll(i,u)*1.05),[a1,b1+0.67,c1],0.087);
      shrub({ s: near,phone: false },a1,-c1,b1,0.72+0.47*roll(i,u),1.41+0.94*roll(s,i),
        ["planting #426334","planting #617f3a","planting #476637"][i%3],i+u);
    }
  }
  function pine(s,u,height,clear) {
    solid(box(s,u,0.55,0.55));
    drawPine(near,false,at(s,u,0),height,s,clear);
    drawPine(far,true,at(s,u,0),height,s,clear);
  }
  function palmBed(s,u,h) {
    const [x,y,z] = at(s,u,0.76);
    const turned = (m,a,b,profile,n) => near.skin(m,profile.map(([r,t]) => round(r,t,n,a,-b)));
    palm({ s: near,turned,rail: near.bar },x,-z,y,h,u);
    far.bar("paint #908775",[x,y,z],[x,y+h,z],0.38);
    for (const i of steps(9)) {
      const a = i*2.4+u, r = 2.1+roll(i,u);
      const q = (t,d,v) => [x+t*r*cos(a)-d*sin(a),y+h+v,z-t*r*sin(a)-d*cos(a)];
      for (const e of sides) far.tri(leaf,q(0,0,0),q(0.48,e*0.85,0.65),q(1,0,-0.79-i*0.05));
    }
  }
  return { at,bar,block,bed,seat,lamp,column,shade,wall,awning,potTree,pine,palmBed };
}

const mall = plan(7781404,[548065673]);
const stone = await granite([199,195,185],0.69,0.043,true);
await place.model({
  id: "queen-street-mall",building: "r7781404",name: "Queen Street Mall",at: [x0,y0],
  notes: "The paving, bus station openings and main shade site follow OpenStreetMap. The shade roofs, seating, lights and planting are estimates from open photos and street photos.",
},(d) => {
  pave(d,mall,stone,"stone #d0c8b9",curb);
  const { bar,bed,seat,lamp,column,shade,wall,awning,pine } = streetKit(d,curb);
  // A narrow strip of asphalt down the lane, with a drain at the entrance.
  const lane = [[11.45,56.09],[39.56,55.96],[39.56,59.16],[11.45,59.29]].map(toMap);
  for (const T of triangles(lane)) onGround(T,t => {
    for (const m of [d.near,d.far]) m.tri("paint #706b64",...t.map(p => d.put(...p,m===d.far?0.27:0.073)));
  });
  for (const x of [14.96,21.13,30.34]) {
    const slab = (a,b,u,v,c,h) => d.near.quad(c,...[[a,u],[b,u],[b,v],[a,v]].map(p=>d.put(...toMap(p),h)));
    slab(x,x+0.56,57.45,57.99,"metal #575654",0.092);
    for (const i of steps(6)) slab(x+0.058+i*0.078,x+0.099+i*0.078,57.51,57.93,"metal #292b2c",0.101);
  }
  for (const group of [[-184.1,-169.3,-11.42,3.42],[-169.3,-91,-11.4,3.06],[-91,-17.53,-10.94,3.08],
    [-134,-30,14.5,3.58],[12.4,52,14.8,3.72],[11.5,51.3,-10.6,3.3],[51.3,72.4,-13.8,3.75],
    [72.4,85,-8.8,3.25],[85,172.6,-8.98,3.52],[172.6,213,-8.47,3.62]]) awning(...group);
  awning(52,123.6,15.3,3.32,false,true);
  awning(123.6,212.81,15.62,4.57,false,true);
  awning(15.24,48.5,212.65,3.6,true,true,true);
  awning(-210,-134,13.81,3.86,false,true);
  for (const group of [[-91,-56,-9.42],[-49,-31,-9.7],[-89,-56,12.63],[-49,-10.1,11.88],
    [16,56.1,11.91],[59.3,68.2,12.09],[68.2,104.4,12.04],[63.47,103.8,-10.33]]) awning(...group,3.32,true);
  shade(-4,0.7,29,19,8.1);
  shade(-119.3,3.1,12.2,9.5,5.2);
  terrace(d);

  // The canopy reaches past the stair rails. The shop side stays open.
  for (const id of [544524543,544524544,544524545,544524546]) {
    const P = mall.bed(id), [s,u] = middle(P);
    for (const e of sides) wall([s-2.25,u+1.49*e],[s+2.25,u+1.49*e],true);
    if (id===544524546) {
      for (const x of [s-3.39,s+3.39]) for (const e of sides) column(x,u+1.66*e,3.86,0.115);
      for (const e of sides) bar(steel,[s-5.3,u+1.69*e,3.89],[s+8.1,u+1.69*e,3.89],0.17,0.21);
      for (const i of steps(18)) {
        const x = s-5.3+i*0.78;
        bar(dark,[x,u-2.37,3.8],[x,u+2.45,4.14],0.129,0.11);
        if (i>0) bar("glass #688080",[x-0.78,u,3.96],[x,u,3.96],4.62,0.055);
      }
    }
  }
  // These beds sit beside the main walking lines. The map draws the
  // trees, including the pair near the eastern end of the centre block.
  for (const [s,u,w] of [[-158,6,6],[-100,6,5.8],[-74,5,5],[-55,5.1,4.8],[-28,6,6],
    [64.5,11.2,5.2],[82.5,-1.7,5.9],[93,0,4],[99,6,4.4],[117,0,5.6],[132,6.5,5],[146,5.4,5.2],[164,1.1,5.8],
    [182,7,5.7],[195,8.2,5.1],[203,5.6,5.4],[211,3.85,3.25]]) {
    bed(box(s,u,w,1.7),s!==64.5 && s!==82.5);
    seat(s,u+(u > 3 ? -1.33 : 1.33),w-0.72,false,u > 3 ? 1 : -1);
  }
  for (const row of [[211,3.85,18.5],[203,5.6,16.9],[195,8.2,18.5],[89,6.6,18.6,0.33]]) pine(...row);
  for (const [s,u] of [[-203,10.8],[-153,6],[-105,6],[-63,5],[-23,6],[107,0],[141,6.5],[169,1],[206.6,6]]) lamp(s,u);
  for (const [s,u] of [[-3,-71],[6,-59],[-3,-41],[5.8,-24],[-3.2,24],[6.1,39],[-3.1,54]]) {
    bed(box(s,u,1.68,5.2),true);
    seat(s+(s>0?-1.31:1.31),u,3.9,true,s>0?-1:1);
    if (u !== 54) lamp(s,u+4.3); // There is a streetlight at the lane.
  }
  // The long stone beds start just beyond the turn into Burnett Lane.
  for (const [s,u,size] of [[7.16,62.83,5.8],[7.54,72.5,6.6],[7.8,86,5.8],[-1.75,85,6.1]]) {
    bed(box(s,u,2.03,size));
    if (s<0) seat(s-1.36,u,4.2,true,1);
  }
  lamp(0.78,63.1,5.49,false,true);
  lamp(0.31,76.8,5.49,false,true);
});

// Leave room for the mapped gardens and service buildings. Paving runs
// under the free-standing eastern roof and up to each station entrance.
const king = plan(19557523,[482580486,373595547,1426651936,1426651965]);
const cool = await granite([144,148,151],0.88,0.047,false,true);
await place.model({
  id: "king-george-square",building: "r19557523",name: "King George Square",at: toMap([1,173]),
  notes: "OpenStreetMap gives the square, roof outline and garden beds. The palms, stone pattern, colours, seats, lights and wall heights are estimates from open photos and street photos.",
},(d) => {
  pave(d,king,cool,"stone #94999d",curb);
  const { at,bar,bed,seat,lamp,column,wall,palmBed } = streetKit(d,curb);
  for (let id = 1426651947; id <= 1426651953; id++) bed(king.bed(id));
  for (const u of [135,145,155,191,201,211]) palmBed(-36.2,u,9.7+roll(u,9));
  wall([-25.9,149],[-25.9,161.9]);
  wall([-25.9,149],[-20.4,149]);
  wall([30.1,133.6],[37,133.6]);
  wall([37.1,133.6],[37.1,128.4]);
  for (const u of [139,155,194,207]) seat(-32,u,4.1,true,1);
  for (const u of [143,162,184,205]) lamp(-30,u,5.8);
  for (const [s,u] of [[8,144],[15,184],[4,205]]) lamp(s,u);
  // The roof over the concourse is separate from the lower building
  // already on the map. Keep the centre of the square completely open.
  const roof = out(points(feature(373595547)).slice(0,-1).map(street));
  const iron = "metal #31363b", edge = "metal #4e5355";
  for (const t of triangles(roof)) for (const model of [d.far,d.near]) model.tri("metal #252b31",...t.map((p) => at(...p,8)));
  roof.forEach((a,i) => bar(edge,[...a,7.8],[...roof[(i+1)%roof.length],7.8],0.28,0.47));
  for (const p of [[20,153],[20,159],[26.7,155],[44,170],[47.3,179],[47,196],[46,214],[41,211]]) column(...p,8,0.39,edge);
  for (const u of steps(19).map((i) => 153+i*3.35)) {
    const xs = roof.flatMap(([x,y],i) => {
      const [a,b] = roof[(i+1)%roof.length];
      return y > u !== b > u ? [mix(x,a,(u-y)/(b-y))] : [];
    });
    bar(iron,[min(...xs),u,7.82],[max(...xs),u,7.82],0.18,0.53);
  }
});

const placeWest = plan(7772382);
const grey = await granite([185,183,178],0.88,0.04,false);
await place.model({
  id: "reddacliff-place",building: "r7772382",name: "Reddacliff Place",at: toMap([-272,19]),
  notes: "The paving and busway wall follow OpenStreetMap. The rail height, seats, lamps and planted trees are estimates from open photos.",
},(d) => {
  pave(d,placeWest,grey,"stone #c8c4bb");
  const { bed,seat,lamp,wall,potTree } = streetKit(d);
  const ramp = points(feature(625190760)).map(street);
  // The opening between the glass walls is the bus ramp, not a lawn.
  for (const T of triangles(ramp.map(toMap))) onGround(T,(t) => {
    for (const m of [d.near,d.far]) m.tri("paint #525b61",...t.map((p) => d.put(...p,m === d.far ? 0.28 : 0.047)));
  });
  ramp.slice(1).forEach((b,i) => wall(ramp[i],b,true));
  for (const [s,u] of [[-301,30],[-278,33],[-247,27],[-232,-4.2]]) {
    bed(box(s,u,4.2,2.15),true);
    seat(s,u-1.6,3.5);
    potTree(s,u,6.5);
  }
  for (const [s,u] of [[-300,13],[-274,13],[-247,13],[-250,-11],[-283,-11],[-235,25],[-275,47]]) lamp(s,u,6.4);
});

place.finish("Paving and shade along Queen and Albert streets, King George Square and Reddacliff Place");
