// Walter Taylor Bridge, Indooroopilly. Run before building the roads:
// node site/scripts/art/brisbane-bridges-taylor.mjs places/au/brisbane OUTPUT
// The OSM outlines of the road and bridge have separate nodes at the towers.
// See “Bridge sizes” in places/au/brisbane/SOURCES.md for the span.
// The tower heights and deck width are estimates from the map and photos.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, shape, glb, rect } from "./tools.mjs";

const [folder, out] = process.argv.slice(2);
const map = project(JSON.parse(readFileSync(join(folder, "place.json"), "utf8")).center);
const { atan2, PI, cos, sin, hypot } = Math;
const span = 182.9, south = [-10979.85,-8324.25], north = [-10878.25,-7972.75];
const angle = atan2(north[1]-south[1],north[0]-south[0]), c = cos(angle), d = sin(angle);
const begin = -hypot(-11025-south[0],-8481-south[1])/2, middle = span / 2;
const profile = [[begin,20],[-44,20.9],[0,21.5],[44,21.8],[middle,21.5],[137,20.35],[span,17.9]];
const road = (s) => along(profile,s), base = road(middle);
const spot = (s) => {
  const { lat,lon } = map.from([south[0]+2*s*c,south[1]+2*s*d]);
  return [+lat.toFixed(7),+lon.toFixed(7)];
};
const sides = [-1,1], count = (n) => Array.from({length:n+1},(_,i) => i);
const pairs = (a,draw) => a.slice(1).forEach((q,i) => draw(a[i],q,i));
const wall = "concrete #e2d5be", trim = "paint #f3e9d8", foot = "concrete #c6baa7", reveal = "concrete #ac9e8d";
const rail = "metal #676a6b", steel = "metal #a8acab", wire = "metal #4d5053", window = "glass #516264";

function draw(plain) {
  const g = shape();
  const y = (h) => h - base + 0.2;
  const point = ([s,m,h]) => [s-middle,y(h),-m];
  const bar = (material,w,a,b,h) => g.bar(material,point(a),point(b),w,h);
  const block = (material,s,m,a,b,lo,hi) => g.box(material,s-middle,-m,a,b,y(lo),y(hi));
  const taper = (material,s,m,a,b,lo,hi,inset) => g.skin(material,[rect(s-middle,-m,a,b,y(lo)),rect(s-middle,-m,a-2*inset,b-2*inset,y(hi))],{base:true});
  // A clear passage through each inhabited tower. Close the soffit with
  // the same arch as the end elevations so it reads from the highway.
  function opening(s,h) {
    const n = plain ? 10 : 24, W = 5.65, R = 5.35;
    const half = 5.12, crown = h + 10.3;
    const arc = (i,x,w=W) => point([s+x,w*cos(PI*i/n),h+3.55+R*sin(PI*i/n)]);
    const cap = (i,x) => point([s+x,W*cos(PI*i/n),crown]);
    for (let i=0;i<n;i++) {
      const j = i+1;
      g.quad(wall,arc(j,half),arc(i,half),cap(i,half),cap(j,half));
      g.quad(wall,arc(i,-half),arc(j,-half),cap(j,-half),cap(i,-half));
      g.quad(reveal,arc(j,-half),arc(i,-half),arc(i,half),arc(j,half));
      if (!plain) for (const e of sides) g.bar(trim,arc(i,e*5.14),arc(j,e*5.14),0.3);
    }
  }
  for (const s of [0,span]) {
    const h = road(s);
    for (const e of sides) {
      const m = e*8.43;
      block(foot,s,m,12,6.4,3,h-4);
      block(trim,s,m,12.4,6.75,h-4.2,h-3.7);
      block(wall,s,m,10.75,5.62,h-3.8,h+11.4);
      taper(wall,s,e*8.6,10.75,5.38,h+11.3,h+18.65,0.6);
      block(trim,s,e*8.6,9.55,4.16,h+18.65,h+20.45);
      block(wall,s,e*8.6,9,3.58,h+20.45,h+21.53);
      if (!plain) {
        for (const z of [h+3.6,h+11.26,h+18.2]) block(trim,s,m,10.92,5.82,z,z+0.25);
        for (const a of sides) {
          for (const z of [h-2.3,h+6.3,h+13.2]) {
            const x = s+a*(z>h+11 ? 5.36 : 5.4);
            block(reveal,x,m,0.17,1.04,z,z+2.38);
            block(window,x+a*0.1,m,0.12,0.74,z+0.17,z+2.26);
            block(trim,x+a*0.14,m,0.13,0.09,z+0.13,z+2.25);
          }
          block(trim,s+a*5.5,e*5.98,0.47,0.65,h-2,h+18.15);
        }
        for (const z of [h-8,h-4,h+0.4,h+5.1,h+9.4]) for (const x of [-2.7,0,2.7]) {
          block(window,s+x,e*(z<h-4 ? 11.65:11.25),1,0.19,z,z+2.2);
        }
      }
    }
    block(foot,s,0,10.6,11.9,h-5.5,h-2.3);
    opening(s,h);
    block(wall,s,0,10.24,11.75,h+10.29,h+18.55);
    block(trim,s,0,10.48,12,h+18.55,h+18.95);
    for (const a of sides) {
      if (!plain) for (const m of [-3.28,0,3.28]) {
        block(window,s+5.15*a,m,0.14,0.97,h+10.54,h+12.66);
        block(trim,s+5.27*a,m,0.25,1.24,h+10.41,h+10.55);
        block(trim,s+5.13*a,m,0.22,0.34,h+13.7,h+17.51);
      }
      block(rail,s,5.42*a,2.9,0.96,h+18.8,h+19.6);
    }
  }
  // Approach piers, floor girders and the parallel-chord stiffening truss.
  const cable = (s) => road(s)+4.65+14.48*(s/middle-1)**2;
  for (const e of sides) {
    const m = 4.35*e, p = (s,z) => [s,m,road(s)+z];
    pairs(profile.map(([s])=>s),(a,b) => {
      bar(rail,0.7,p(a,-1.23),p(b,-1.23),1.43);
      if (!plain) bar(steel,0.25,p(a,1.13),p(b,1.13));
    });
    for (const s of [-62,-39,-19]) block(foot,s,e*3.6,1.58,1.84,5,road(s)-1.8);
    for (const [s,direction] of [[0,-1],[span,1]]) {
      const a = s+direction*34, h = s === 0 ? road(a):21.6;
      taper(wall,a,e*7.28,6.5,3.72,h-4.62,h+3,0.65);
      const ropes = plain ? [0] : [-1,0,1];
      for (const k of ropes) bar(wire,plain ? 0.69:0.23,[s,e*5.4+0.25*k,cable(s)],[a,e*7.28+k*0.4,h+1.64]);
    }
    const n = plain ? 22 : 30;
    pairs(count(n).map((i)=>span*i/n),(a,b,i) => {
      const suspension = (s) => [s,m+e*1.08,cable(s)];
      bar(wire,plain ? 0.68:0.53,suspension(a),suspension(b));
      if (i) bar(rail,plain ? 0.24:0.17,suspension(a),p(a,3.34));
      bar(steel,plain ? 0.44:0.33,p(a,3.45),p(b,3.45));
      if (!plain || i%2 === 0) bar(steel,plain ? 0.44:0.32,p(a,-0.38),p(b,3.45));
      if (!plain || i%2 === 1) bar(rail,plain ? 0.44:0.34,p(a,3.45),p(b,-0.38));
      if (plain) return;
      bar(steel,0.27,p(a,-1.08),p(a,3.5));
      for (const k of [-0.47,0.47]) bar(wire,0.14,[a,e*5.4,cable(a)+k],[b,e*5.4,cable(b)+k]);
      if (e===1) {
        bar(steel,0.46,[a,-4.56,road(a)-1.88],[a,6.15,road(a)-1.88]);
        bar(steel,0.26,[a,4.21,road(a)-1.73],[a,6.24,road(a)-0.27]);
      }
    });
  }
  if (!plain) pairs(profile.map(([s])=>s),(a,b) => {
    bar(rail,0.4,[a,6.04,road(a)-0.36],[b,6.04,road(b)-0.36]);
    bar(rail,0.13,[a,6.13,road(a)+1.25],[b,6.13,road(b)+1.25]);
  });
  return g.turn(angle*180/PI);
}

mkdirSync(out,{recursive:true});
const files = ["walter-taylor","walter-taylor-light"].map((name,i) => {
  const file = join(out,name+".glb");
  writeFileSync(file,glb(draw(i===1)));
  return file;
});
await addLandmark(folder,files[0],{
  id:"walter-taylor-bridge", building:"w588831378", name:"Walter Taylor Bridge",
  at:spot(middle), by:"jernejk", plain:files[1], license:"MIT",
  source:"https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-bridges-taylor.mjs",
  notes:"The two towers and 183 m suspension span follow the mapped bridge and road. Tower heights, arch openings, steelwork and colors are estimated from open photos.",
  road:{height:base,width:9.2,ends:[spot(begin),spot(span)],along:profile.map(([s,h]) => [...spot(s),h])}
},console.log);
