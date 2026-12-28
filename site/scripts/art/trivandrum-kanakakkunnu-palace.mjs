// Kanakakkunnu Palace, drawn from the OSM plan and openly licensed exterior photos.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bow, box, masonry, sides } from "./masonry.mjs";
import { cross, glb, mix, plus, rect, sub, unit } from "./tools.mjs";

const at = [8.510578560869565, 76.95811034782609];
const { s, pane, block, wall, lid, ledge, slab, turned } = masonry();
const triangle = s.tri;
// Arch strips meet at a point at the crown.
s.tri = (material,a,b,c) => {
  if (Math.hypot(...cross(sub(b,a),sub(c,a))) > 1e-7) triangle(material,a,b,c);
};
const RED = "paint #b0473b", MOLD = "paint #883229", RED_EDGE = "paint #bf594a";
const WHITE = "paint #efe9dc", SHADE = "paint #c8c4b4", STONE = "stone #74736b";
const WOOD = "paint #916639", WOOD_EDGE = "paint #ac804a", WOOD_DARK = "paint #5a3c26";
const GLASS = "glass #5b5140";
const TILE = ["tile #8c5a46", "tile #96624c", "tile #a06a52", "tile #a96d51", "tile #875a48"];
const METAL = "metal #554233", DECK = "concrete #78625a";

const planBox = (x0, x1, z0, z1) => box(x0, x1, -z1, -z0);
// The two rounded halls use the surveyed outline in the local axes.
const main = [[-23.75,-17.9],[21.38,-17.9],[21.38,2.55],[20.79,6.16],[19.01,8.80],
  [15.38,11.12],[11.41,11.94],[7.89,11.16],[5.07,9.20],[3.25,6.37],[2.52,2.33],[-5.34,2.45],
  [-5.74,6.17],[-7.31,9.05],[-10.42,11.14],[-14.17,11.90],[-18.04,11.35],[-21.23,9.38],
  [-23.32,6.48],[-24.25,3.03]].reverse().map(([x,z]) => [x,-z]);
const rear = planBox(-23.55, 2.05, -26.5, -17.82);

function arch(u, w, y0, spring, rise) {
  return [[u-w/2,y0],[u+w/2,y0], ...Array.from({ length: 11 }, (_, i) => {
    const [x, y] = bow(w/2, rise, 1-i/10);
    return [u+x, spring+y];
  })];
}

function window(f, u, w, y0, spring, d) {
  slab(WOOD, f, arch(u, w, y0, spring, 0.64), d-0.02, d+0.02);
  slab(GLASS, f, arch(u, w-0.15, y0+0.07, spring, 0.55), d+0.022, d+0.03);
  const leaves = w > 2.55 ? 4 : 2;
  block(WOOD_EDGE, f, u-w/2, u+w/2, spring-0.055, spring+0.065, d+0.028, d+0.085);
  for (let j = 0; j < leaves; j++) {
    const a = u-w/2+j*w/leaves, b = a+w/leaves;
    block(WOOD, f, a, b, y0, y0+0.86, d+0.024, d+0.077);
    block(WOOD_DARK, f, a+0.09, b-0.09, y0+0.11, y0+0.72, d+0.075, d+0.094);
    block(WOOD_EDGE, f, a+0.125, b-0.125, y0+0.15, y0+0.68, d+0.092, d+0.106);
    block(WOOD_EDGE, f, a+w/leaves/2-0.025, a+w/leaves/2+0.025, y0+0.86, spring, d+0.028, d+0.064);
    block(WOOD_EDGE, f, a-0.043, a+0.043, y0, spring, d+0.037, d+0.085);
  }
  block(WOOD_EDGE, f, u+w/2-0.043, u+w/2+0.043, y0, spring, d+0.037, d+0.085);
  for (const y of [y0+1.16,y0+1.57,y0+1.98]) pane(WOOD_EDGE, f, u-w/2, u+w/2, y, y+0.038, d+0.071);
  for (const t of [-0.3,-0.15,0,0.15,0.3]) {
    const y = spring + 0.55 * Math.sqrt(1-(2*t)**2);
    pane(WOOD_EDGE, f, u+t*w-0.017, u+t*w+0.017, spring, y, d+0.039);
  }
}

function hall(plan, hidden) {
  lid(STONE, plan, -4, true);
  lid(DECK, plan, 5.98);
  ledge(MOLD, plan, [[0,-4],[0,0]]);
  ledge(RED, plan, [[0,0],[0,0.7]]);
  ledge(STONE, plan, [[0,0.57],[0.06,0.57],[0.06,0.74],[0,0.74]]);
  ledge(MOLD, plan, [[0,5.55],[0.08,5.58],[0.1,5.76],[0.19,5.83],[0.2,6.03],[0.1,6.09]]);
  ledge(RED_EDGE, plan, [[0.06,5.94],[0.23,5.94],[0.23,6.07],[0.06,6.07]]);
  ledge(SHADE, plan, [[0.1,6.75],[0.21,6.75],[0.21,6.83],[0.08,6.83]]);
  for (const f of sides(plan)) {
    const edge = f.long/2;
    const covered = hidden(f);
    const n = covered ? 0 : Math.max(1, Math.round(f.long/3.45));
    const route = [];
    for (let i = 0; i < n; i++) {
      const u = (i+0.5)*f.long/n-edge;
      const w = Math.min(2.78,f.long/n-0.56);
      const y0 = 0.74, spring = 3.05;
      route.push({u0:u-w/2,u1:u+w/2,y0,y1:spring+0.64,deep:0.24,arch:true,rise:0.64,
        fill: (_, d) => window(f,u,w,y0,spring,d+0.008)});
      block(SHADE, f, u-0.069,u+0.069,spring+0.68,spring+0.94,0,0.042);
      if (i) block(RED, f, u-f.long/n/2-0.065,u-f.long/n/2+0.065,0.71,5.62,0,0.10);
    }
    // Draw the springing course only between the window openings.
    let u0 = -edge;
    for (const h of route) {
      block(MOLD, f, u0, h.u0, 3.08,3.22,0,0.085);
      u0 = h.u1;
    }
    block(MOLD, f, u0, edge, 3.08,3.22,0,0.085);
    wall(RED,f,-edge,edge,0.7,5.62,0,route);
    if (!covered) {
      const count = Math.max(1,Math.round(f.long/0.57));
      const slots = Array.from({length:count},(_,i) => {
        const u = (i+0.5)*f.long/count-edge;
        return {u0:u-0.09,u1:u+0.09,y0:6.21,y1:6.63,deep:0.23,arch:true,rise:0.075};
      });
      wall(RED,f,-edge,edge,6.06,6.77,0.08,slots);
      // The inside face of the low parapet has the same openings.
      const inside = { at: (u,y,d) => f.at(-u,y,-0.153-d) };
      wall(RED,inside,-edge,edge,6.06,6.77,0,slots.map(({u0,u1,...h}) => ({...h,u0:-u1,u1:-u0,deep:0.006})));
      if (f.long > 7 && f.out[0] < -0.9) {
        const u = (Math.floor((n-1)/2)+0.5)*f.long/n-edge;
        for (let j = 0; j < 3; j++) block(STONE,f,u-1.5,u+1.5,0,0.24*(j+1),0,0.96-j*0.24);
      }
    }
  }
}

hall(main, f => f.mid[1] > 17.85);
hall(rear, f => f.mid[1] < 18 || (f.mid[0] > 1 && f.out[0] > 0));
s.box(RED, 8.45, -18.5, 25.2, 4.6, -4, 5.95);

function tileFace(a,b,c,d) {
  const normal = unit(cross(sub(b,a),sub(d ?? c,a)));
  s.tri(TILE[0],a,b,c);
  if (d) s.tri(TILE[0],a,c,d);
  const nx = Math.max(1,Math.round(Math.hypot(...sub(b,a))/0.44));
  const ny = Math.max(1,Math.round(Math.hypot(...sub(d ?? c,a))/0.50));
  const lerp = (p,q,t) => p.map((v,i) => mix(v,q[i],t));
  function point(u,v,offset) {
    return plus(lerp(lerp(a,d ?? c,v),lerp(b,c,v),u),normal,offset);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i+0.065)/nx, w = (i+0.965)/nx, v = (j+0.04)/ny, t = (j+0.98)/ny;
    const seed = Math.imul(i+1,73856093) ^ Math.imul(j+1,19349663);
    const m = TILE[(Math.imul(seed ^ (seed >>> 13),1274126177) >>> 25) % TILE.length];
    s.quad(m,point(u,v,0.020),point(w,v,0.020),point(w,t,0.017),point(u,t,0.017));
  }
}

function hip(x, z, w, d, eave, peak, ridge) {
  const [a,b,c,q] = rect(x,z,w,d,eave);
  const p = [x,peak,z+ridge/2], r = [x,peak,z-ridge/2];
  tileFace(a,b,p);
  tileFace(b,c,r,p);
  tileFace(c,q,r);
  tileFace(q,a,p,r);
  const eaves = [a,b,c,q].map(([east,,south]) => [east,-south]);
  lid(WOOD_DARK,eaves,eave-0.065,true);
  ledge(WOOD_DARK,eaves,[[-0.04,eave-0.065],[0,eave]]);
  for (const [one,two] of [[a,p],[b,p],[c,r],[q,r],[p,r]]) s.bar(TILE[2],one,two,0.12);
  for (const z0 of [p[2],r[2]]) turned(METAL,x,-z0,[[0.10,peak],[0.09,peak+0.17],[0.04,peak+0.37],[0.014,peak+0.46]],10);
}

hip(-14.50,-10.12,17.90,33.5,5.95,12.25,13.6);
hip(12.0,-6.35,18.10,27.0,5.99,13.05,9.9);
hip(11.68,-24.14,19.24,20.1,4.98,12.65,1.85);
// A shallow roof covers the link between the halls.
s.box(DECK,-1.5,-8.5,8.9,20.2,5.87,6.08);

const veranda = planBox(1.96,21.21,-34.1,-17.0);
lid(STONE,veranda,0.66);
lid(STONE,veranda,-4,true);
ledge(WHITE,veranda,[[0,-4],[0,0.62],[0.09,0.62],[0.09,0.71],[0,0.71]]);
const inner = planBox(5.2,16.4,-29.7,-17.6);
for (const f of sides(inner)) {
  const edge = f.long/2;
  const count = Math.round(f.long/3.7);
  const openings = Array.from({length:count},(_,i) => {
    const u = f.long*((i+0.5)/count-0.5);
    return {u0:u-0.84,u1:u+0.84,y0:0.71,y1:4.27,deep:0.22,arch:true,rise:0.77,
      fill: (h,d) => window(f,u,1.68,0.72,3.5,d+0.01)};
  });
  wall(SHADE,f,-edge,edge,0.66,5.7,0,openings);
}
lid(WOOD_DARK,inner,5.70);

function column(x,z,y0,y1) {
  s.box(WHITE,x,z,0.88,0.88,y0,y0+0.20);
  turned(WHITE,x,-z,[[0.43,y0+0.20],[0.43,y0+0.28],[0.33,y0+0.42],[0.34,y0+0.48],
    [0.28,y1-0.32],[0.35,y1-0.21],[0.38,y1-0.16],[0.38,y1-0.08]],24);
  s.box(WHITE,x,z,0.79,0.79,y1-0.12,y1);
}

function rail(f,a,b) {
  block(WHITE,f,a,b,0.69,0.80,-0.33,0.02);
  block(WHITE,f,a,b,1.58,1.70,-0.34,0.04);
  const count = Math.round((b-a)/0.30);
  for (let j = 0; j < count; j++) {
    const [x,,z] = f.at(mix(a,b,(j+0.5)/count),0,-0.16);
    turned(WHITE,x,-z,[[0.096,0.78],[0.105,0.84],[0.07,0.95],[0.05,1.10],[0.088,1.24],[0.088,1.37],[0.065,1.48],[0.10,1.58]],8);
  }
}

for (const f of sides(veranda)) {
  if (f.out[1] < -0.9) continue;
  const edge = f.long/2-0.55;
  const bays = Math.round(2*edge/3.45);
  const step = 2*edge/bays;
  for (let j = 0; j <= bays; j++) {
    const u = -edge+j*step;
    const [x,,z] = f.at(u,0,-0.58);
    if ((f.out[0] > 0.9 && Math.abs(z+25.65) < 4.05) || (j === bays && f.out[1] > 0.9)) continue;
    column(x,z,0.69,4.98);
  }
  for (let j = 0; j < bays; j++) {
    const u = -edge+j*step;
    if (f.out[0] > 0.9 && Math.abs(f.at(u+step/2,0)[2]+25.65) < 4.6) continue;
    rail(f,u+0.25,u+step-0.25);
  }
}

const porch = planBox(15.2,21.83,-30.65,-20.65);
lid(STONE,porch,0.23);
ledge(WHITE,porch,[[0,-4],[0,0.24]]);
for (const z of [-30.22,-27.45,-23.85,-21.08]) column(21.24,z,0.23,5.25);
for (const z of [-30.22,-21.08]) column(16.63,z,0.23,5.25);
s.box(WHITE,18.6,-25.65,6.86,10.45,5.22,5.55);
s.box(SHADE,18.6,-25.65,6.98,10.59,5.54,5.68);
s.box(WHITE,18.6,-25.65,7.14,10.70,5.68,5.80);
const [a,b,c,d] = rect(18.59,-25.65,7.22,10.76,5.80);
const p = [a[0],7.86,-25.65], q = [b[0],7.86,-25.65];
tileFace(a,b,q,p);
tileFace(c,d,p,q);
s.tri(WHITE,b,c,q);
s.tri(SHADE,d,a,p);
for (const end of [b,c]) s.bar(WHITE,end,q,0.19);
const porchFace = sides(porch)[1];
slab(SHADE,porchFace,[[-4.33,5.92],[4.33,5.92],[0,7.57]],0,0.39);
slab(WHITE,porchFace,[[-3.82,6.03],[3.82,6.03],[0,7.41]],0.39,0.418);
s.box(STONE,17.35,-25.65,2.85,3.77,0.23,0.37);
s.box(STONE,16.93,-25.65,2.45,3.69,0.36,0.51);
s.box(STONE,16.45,-25.65,2.15,3.61,0.50,0.66);

// The little octagonal flagstaff turret stands behind the curved hall.
const tx = 9.2, tz = 7.35;
turned(RED,tx,-tz,[[1.20,5.8],[1.20,11.2],[1.29,11.4],[1.29,11.56],[1.47,11.75],[1.48,12.44]],8);
turned(WHITE,tx,-tz,[[1.207,9.19],[1.207,9.29],[1.207,11.07],[1.26,11.18]],8);
for (let i = 0; i < 8; i++) {
  const ang = (i+0.5)*Math.PI/4, x = tx+1.12*Math.cos(ang), z = tz-1.12*Math.sin(ang);
  s.bar(RED,[x,9.28,z],[x,11.06,z],0.32);
  for (const y of [9.43,9.86,10.28,10.72]) s.bar(RED,[x,y,z],[x,y+0.17,z],0.51,0.25);
}
turned(MOLD,tx,-tz,[[1.34,11.62],[1.53,11.77],[1.55,12.21],[1.44,12.35]],8);
turned(TILE[3],tx,-tz,[[1.38,12.32],[1.22,12.49],[0.77,13.38],[0.055,15.15]],8);
turned(METAL,tx,-tz,[[0.049,15.10],[0.022,18.25]],8);
s.turn(-1.35);

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where the .glb file goes.");
mkdirSync(out,{recursive:true});
const file = glb(s);
writeFileSync(join(out,"kanakakkunnu-palace.glb"),file);
const count = [...s.sets.values()].reduce((n,p) => n+p.length/9,0);
console.log(`kanakakkunnu-palace: ${file.length} bytes, ${count} triangles, origin [${at.join(", ")}]`);
