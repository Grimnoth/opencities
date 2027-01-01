// Run after the road survey, before adding tram bridges. See Angers LESSONS.md.
// All elevations in this file are metres NGF. The scene uses half metres above hills.low.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { fingerprint } from "../../../packages/opencities/src/engine/road-facts.ts";
import { fitAtlantique } from "./angers-atlantique.mjs";
import { along, glb, shape } from "./tools.mjs";

const folder = process.argv[2] ?? "places/fr/angers";
const read = file => JSON.parse(readFileSync(join(folder, file)));
const map = read("scene.json"), { center } = read("place.json"), { low } = map.hills;
const projection = project(center), before = fingerprint(map);
const { hypot, round, ceil, min, max, abs } = Math;
const steel = "metal #475458", rail = "metal #64716e", zinc = "metal #a1a8a4";
const ashlar = "ashlar #837e72", stone = "stone #756e65", edge = "concrete #c9c4b8";
const concrete = "concrete #aaa69b", shadow = "concrete #7e7b73", pad = "metal #343836";
const sand = "concrete #b9b1a1", oak = "paint #aa8971";
const ends = [-1, 1], tenth = h => round(h * 10) / 10;
const geo = ([x, y]) => {
  const { lat, lon } = projection.from([x * 2, y * 2]);
  return [+lat.toFixed(7), +lon.toFixed(7)];
};

// The first two integers identify a raised road by its first point, not its index.
// The other two give its end. Check both so that a road edit cannot quietly move a model.
// Positions in each profile are projections on the chord, including for the curved A11.
// The piers give station, width along the crossing and length along the river.
const bridges = [
  {
    name: "Pont de la Basse-Chaîne", id: 629103823, half: 8.52, girders: 8,
    lines: [[[-791,-232,-859,-192], [-859,-192,-1028,-95]]],
    profile: [[0,25.46],[15,25.77],[30,25.93],[61,25.93],[83,25.74],[105,25.21],[126,24.67],[137,24.39]],
    piers: [[46,1.3,18.5],[91,1.3,18.5]], masonry: true, lamps: [5,31.5,58.4,85.1,111.2],
  },
  {
    name: "Pont de la Haute-Chaîne", id: 629098650, half: 7.94, bias: .92, girders: 6,
    lines: [[[556,1396,382,1510]]],
    profile: [[0,22.99],[15,23.38],[31,23.63],[46,23.70],[58,23.71],[75,23.58],[93,23.23],[104,22.92]],
    piers: [[32,2.5,17.12],[72,2.5,17.12]], bases: true,
  },
  {
    name: "Pont Jean-Moulin", id: 629275889, half: 7.85, bias: 1.4, girders: 4,
    lines: [[[1529,4190,1753,3957]]],
    profile: [[0,26.42],[33,26.01],[68,25.64],[103,25.18],[137,24.76],[162,24.45]],
    piers: [[53,2.4,13],[112,2.4,13]],
  },
  {
    name: "Pont de l’Atlantique", id: 629273049, half: 12.95, girders: 4,
    lines: [[[-2309,-1488,-2691,-1427]], [[-2677,-1457,-2372,-1507]]],
    surveyed: fitAtlantique,
    piers: [[67,3,23],[128,3,23]],
  },
  {
    name: "Viaduc de la Maine", id: 629274949, half: 10.45, girders: 2, viaduct: true,
    lines: [[[2475,4372,1555,4891]], [[1548,4875,2469,4355]]],
    profile: [[0,29.42],[59,30.05],[131,30.71],[198,31.32],[262,31.94],[328,32.54],[392,33.12],[459,33.75],[528,34.48]],
    piers: Array.from({length:8}, (_,i) => [44+63*i,3,12]),
  },
  {
    name: "Pont de Segré", id: 454902294, half: 4.12, cage: 5.3, girders: 3,
    // This former railway is now a path. No road or active rail crosses the river here.
    path: [[47.4918442,-.542609],[47.4926976,-.5437871]],
    profile: [[0,23],[130,23]], piers: [[65,4,12.5]], masonry: true,
  },
  {
    name: "Pont de Pruniers", id: 629107579, half: 2.14, cage: 6, girders: 2,
    lines: [[[-5945,-5971,-5665,-6091]]],
    // The terrain falls to water level beneath the ends of the truss.
    // Carry the walkway to the banks instead of bending both steel end spans.
    landings: [[[-16,26.12]], [[161,23.18],[180,20.65]]],
    profile: [[0,26.48],[16,26.15],[46,25.74],[76,25.36],[106,25.06],[137,24.69],[152,24.49]],
    piers: [[47,2.1,6],[105.2,2.1,6]], masonry: true,
  },
];

function locate(spec) {
  spec.surveyed?.(map);
  const lines = spec.lines?.map(way => way.map(([x,y,a,b]) => {
    const deck = map.decks.find(d => d[1]===x && d[2]===y && d.at(-3)===a && d.at(-2)===b);
    if (!deck) throw Error(spec.name + " has moved. Resurvey both ends before rebuilding.");
    return deck;
  }));
  const xy = spec.path ? spec.path.map(([lat,lon]) => projection.exact({lat,lon}).map(x=>x/2)) :
    [lines[0][0].slice(1,3), lines[0].at(-1).slice(-3,-1)].map(p=>p.map(x=>x/2));
  const [[x0,y0],[x1,y1]] = xy, len = hypot(x1-x0,y1-y0), u = (x1-x0)/len, v = (y1-y0)/len;
  const local = (x,y) => [(x-x0)*u+(y-y0)*v,(x-x0)*v-(y-y0)*u];
  const world = (s,t) => [x0+s*u+t*v,y0+s*v-t*u];
  const lanes = [];
  if (!lines) lanes.push([[0,0,23],[len,0,23]]);
  else for (const way of lines) {
    const points = [];
    for (const deck of way) for (let j=1; j<deck.length; j+=3) {
      const [s,t] = local(deck[j]/2,deck[j+1]/2);
      points.push({ s,t,deck,j,h:deck[j+2]/2+low });
    }
    points.sort((a,b)=>a.s-b.s);
    const a=points[0], b=points.at(-1);
    // Keep the original approaches and blend into the IGN profile. Where OSM
    // splits a road mid-span, the two copies of that shared vertex get the same level.
    const lane = [];
    for (const p of points) {
      const blend = min(1, (p.s-a.s)/30, (b.s-p.s)/30);
      const h = spec.surveyed ? p.h : along(spec.profile,p.s), end = (p.s-a.s < b.s-p.s) ? a : b;
      const rise = spec.surveyed || spec.landings ? h : h+(end.h-along(spec.profile,end.s))*(1-blend);
      p.deck[p.j+2] = tenth(2*(rise-low));
      if (!lane.length || p.s > lane.at(-1)[0]+.01)
        lane.push([p.s,p.t,p.deck[p.j+2]/2+low]);
    }
    lanes.push(lane);
  }
  const twin = lanes.length > 1, start = max(...lanes.map(l=>l[0][0])), end = min(...lanes.map(l=>l.at(-1)[0]));
  const sample = lanes.map(line => {
    const z = line.map(([s,,h])=>[s,h]);
    return s => [along(line,s),along(z,s)];
  });
  const point = s => {
    const [a,h] = sample[0](s);
    if (!twin) return [a+(spec.bias||0),h];
    const [b,k] = sample[1](s);
    return [(a+b)/2,(h+k)/2];
  };
  const path = s => world(s,point(s)[0]), mid = (start+end)/2;
  const ramps = [];
  if (spec.landings) {
    // Render the narrow deck with the truss. Its original path still carries walkers.
    map.deckPaths ??= {};
    map.deckPaths[map.decks.indexOf(lines[0][0])] = "model";
    map.floors ??= [];
    spec.landings.forEach((steps,i) => {
      const s = i ? end : start, ramp = [[s,point(s)[1]],...steps];
      const floor = [4,...ramp.flatMap(([l,h]) => [...path(l).map(v => round(v*2)),tenth(2*(h-low))])];
      const old = map.floors.findIndex(d => d[1]===floor[1] && d[2]===floor[2]);
      if (old===-1) map.floors.push(floor);
      else map.floors[old]=floor;
      ramps.push(ramp);
    });
  }
  if (spec.path) {
    // Let walkers stand on the 8 m timber deck, without adding a traffic lane.
    const floor = [8,...xy.flatMap(([x,y])=>[round(x*2),round(y*2),tenth(2*(23-low))])];
    map.floors ??= [];
    const old = map.floors.findIndex(d=>d[1]===floor[1] && d[2]===floor[2]);
    if (old===-1) map.floors.push(floor);
    else map.floors[old]=floor;
  }
  const [east,north]=path(mid), at=geo([east,north]), base=tenth(point(mid)[1]);
  const breaks = [...new Set([start,end,...lanes.flat().map(p=>p[0])])].sort((a,b)=>a-b).filter(s=>s>=start && s<=end);
  const road = {
    height:tenth(base-low+.2), width:tenth(spec.half*2), ends:[geo(path(start)),geo(path(end))],
    along:breaks.map(s=>[...geo(path(s)),tenth(point(s)[1]-low)]),
  };
  // Only replace the generic posts on these exact carriageways. Preserve all slip roads.
  map.posts = map.posts.filter(([x,y,,,width]) => {
    const [s,t] = local(x/2,y/2);
    return s<start-.2 || s>end+.2 || !lines?.some((way,i)=>
      way.some(d=>d[0]===width) && abs(t-sample[i](s)[0])<.85);
  });
  // An edge follows its own carriageway where two roads share the substructure.
  function pt(s,t,up=0,absolute=false) {
    const [c,h]=point(s), [x,y]=world(s,c+t);
    const height=twin ? sample[t<0?1:0](s)[1] : h;
    return [x-east,up+(absolute?0:height)-base,north-y];
  }
  return {spec,road,at,start,end,breaks,pt,point,twin,sample,ramps};
}

function draw({spec,start,end,breaks,pt,point,twin,sample,ramps}, detail) {
  const g=shape(), half=spec.half, long=end-start;
  const spanLevels=spec.piers.map(([s])=>s);
  const beamDepth=spec.viaduct?2.54:spec.cage?1.52:1.88;
  const bar=(m,s,t,y,a,b,h,w,d=w)=>g.bar(m,pt(s,t,y),pt(a,b,h),w,d);
  const girder=spec.viaduct?"metal #586970":spec.cage?steel:shadow;
  function post(s,width,length,abutment) {
    const h=point(s)[1], head=h-beamDepth-.25;
    const ring=(w,l,y)=>{
      // Slightly rounded noses on both sides. Level bearing seats even on a grade.
      const r=min(w/2,l/5),a=w/2-r,b=l/2-r;
      const points=[];
      for (const [x,z,k] of [[a,b,0],[a,-b,1],[-a,-b,2],[-a,b,3]]) {
        const n=detail?4:1;
        for(let i=0;i<=n;i++) {
          const angle=(1-k-i/n)*Math.PI/2;
          points.push(pt(s+x+r*Math.cos(angle),z+r*Math.sin(angle),y,true));
        }
      }
      return points;
    };
    const mat=spec.masonry?stone:concrete;
    const footing=spec.bases?1:.42;
    g.skin(shadow,[ring(width+footing,length+footing,15),ring(width+footing,length+footing,min(head-.8,18.64))]);
    g.skin(mat,[ring(width,length,17.4),ring(width,length,head-.44)],{cap:false});
    g.skin(spec.masonry?ashlar:edge,[ring(width,length,head-.48),ring(width+.18,length+.24,head-.27),ring(width+.18,length+.24,head)]);
    if (!abutment && detail) for(const side of ends) {
      const zz=side*(length/2-.16);
      g.bar(rail,pt(s,zz,head,true),pt(s,zz,head+.11,true),.32);
    }
    const count=spec.girders;
    for(let i=0;i<count;i++){
      const t=((i+.5)/count-.5)*min(length,half*1.6);
      g.bar(pad,pt(s,t,head,true),pt(s,t,-beamDepth+.05),min(.68,width*.6),.61);
    }
  }
  for(const [s,w,l] of spec.piers) post(s,w,l,false);
  // Keep the elevated approaches and paths under them clear.
  if (!spec.viaduct && !twin && spec.name!=="Pont Jean-Moulin")
    for(const s of [start,end]) post(s,1.65,half*1.91,true);

  for (const ramp of ramps) for (let i=1;i<ramp.length;i++) {
    const [a,y]=ramp[i-1], [b,h]=ramp[i];
    const edgeAt=(f,t,up)=>pt(a+(b-a)*f,t,y+(h-y)*f+up,true);
    g.bar(stone,edgeAt(0,0,-.52),edgeAt(1,0,-.52),4,.89);
    g.bar(sand,edgeAt(0,0,-.09),edgeAt(1,0,-.09),4,.18);
    for(const side of ends){
      const t=side*1.91, count=ceil(abs(b-a)/2.3);
      g.bar(steel,edgeAt(0,t,1.08),edgeAt(1,t,1.08),.09);
      for(let j=1;j<=count;j++) g.bar(steel,edgeAt(j/count,t,-.1),edgeAt(j/count,t,1.08),.08);
      if (detail) g.bar(rail,edgeAt(0,t,.51),edgeAt(1,t,.51),.07);
    }
  }
  // The viewer still supplies the roadway, its collision surface and internal curbs.
  // Bars along a run stop at each change of slope.
  const sorted = [start,...spanLevels,end];
  const iron=spec.cage?steel:rail;
  for(let i=1;i<breaks.length;i++){
    const a=breaks[i-1],b=breaks[i];
    if (b-a<.02) continue;
    const run=(m,t,y,w,d)=>bar(m,a,t,y,b,t,y,w,d);
    for(const side of ends) {
      const t=side*(half-.1), w=spec.cage ? .25 : 1.65;
      run(edge,side*(half-w/2),-.32,w,.49);
      run(shadow,t,-.63,.19,.16);
      if(!spec.cage && !spec.viaduct) run(sand,side*(half-w/2),.015,w,.11);
      run(iron,t,1.13,.12,.105);
      if(detail) {
        run(iron,t,.23,.07,.07);
        run(zinc,t,.66,.054,.054);
        run(edge,t,-.12,.25,.19);
        if(spec.viaduct) run("glass #9daeb4",t,1.43,.07,1.18);
      }
    }
    if (spec.surveyed) {
      // The centre-to-centre distance changes with the two bends.
      // Cover the median between the inner kerbs, keeping its surface
      // just below the carriageways to avoid coplanar faces at joins.
      const offset = (s,i) => sample[i](s)[0]-point(s)[0];
      const north = s => pt(s,offset(s,0)-4.25+.12,sample[0](s)[1]-.04,true);
      const south = s => pt(s,offset(s,1)+6-.12,sample[1](s)[1]-.04,true);
      g.quad(shadow,north(a),north(b),south(b),south(a));
      // The northern traffic strip is narrower than its half of the span.
      for (const side of ends) {
        const inner = s => pt(s,side*min(half-1, abs(offset(s,side<0?1:0))+(side<0?6:4.25)-.2),-.055);
        const outer = s => pt(s,side*(half-.6),-.055);
        const top = [inner(a),outer(a),outer(b),inner(b)];
        g.quad(sand,...(side>0 ? top : top.reverse()));
      }
    }
    if (spec.path || spec.landings) run(oak,0,-.16,half*2,.32);
    if (!twin) run(concrete,0,-.56,half*2-.55,.56);
    else for(const side of ends){
      const offset=s=>sample[side<0?1:0](s)[0]-point(s)[0];
      bar(concrete,a,offset(a),-.66,b,offset(b),-.66,half+.65,.7);
    }
    for(let n=0;n<spec.girders;n++){
      const t=((n+.5)/spec.girders-.5)*half*1.6;
      run(girder,t,-(.8+beamDepth)/2,spec.viaduct ? .25 : .46,beamDepth-.8);
      if(detail) run(girder,t,-beamDepth+.07,.72,.15);
    }
  }
  for(const side of ends) {
    const t=side*(half-.1), count=ceil(long/(detail?2.35:9));
    for(let j=0;j<=count;j++) {
      const s=start+long*j/count;
      bar(iron,s,t,-.1,s,t,spec.viaduct&&detail?2.05:1.16,.11);
      if(detail && !spec.viaduct && j<count)for(let k=1;k<5;k++) {
        const p=s+long*k/(count*5);
        bar(rail,p,t,.14,p,t,1.13,.044);
      }
    }
  }
  if(detail) for(const s of spec.lamps??[])for(const side of ends){
    const t=side*(half+.12);
    bar(steel,s,t,-.55,s,t,7.23,.134);
    bar(steel,s,t,7.17,s,t-side*1.58,7.55,.085);
    bar("lamp #efe2c1",s,t-side*1.4,7.51,s,t-side*2.08,7.51,.27,.12);
  }
  if(spec.cage){
    const high=spec.cage;
    for(let i=1;i<sorted.length;i++){
      const a=sorted[i-1],b=sorted[i],count=round((b-a)/5.5);
      for(let j=0;j<=count;j++){
        const s=a+j*(b-a)/count;
        if(!j&&i>1)continue;
        bar(steel,s,-half,high,s,half,high,.27,.32);
        for(const t of [-half,half]) {
          bar(steel,s,t,-.54,s,t,high+.11,.29,.26);
          if(detail) {
            bar(steel,s,t,high-1.1,s,.65*t,high,.16);
            bar(zinc,s,t,0,s,t,.42,.39);
          }
        }
      }
      for(const side of ends) {
        const t=side*half;
        for(let j=0;j<count;j++){
          const s=a+j*(b-a)/count,next=s+(b-a)/count;
          bar(steel,s,t,high,next,t,high,.31,.37);
          bar(steel,s,t,-.28,next,t,-.28,.39,.61);
          bar(steel,s,t,0,next,t,high,.19,.21);
          bar(steel,s,t,high,next,t,0,.19,.21);
          if(detail) bar(rail,s,t,high-.12,next,-t,high-.12,.105);
        }
      }
    }
  }
  return g;
}

const plans=bridges.filter(spec => !process.argv.includes("--atlantique") || spec.surveyed).map(locate);
if (fingerprint(map)!==before) throw Error("The Angers street survey changed.");
const tmp=mkdtempSync(join(tmpdir(),"angers-ponts-"));
try {
  writeFileSync(join(folder,"scene.json"),JSON.stringify(map));
  for (const plan of plans) {
    const {spec,road,at}=plan, file=join(tmp,"near.glb"), plain=join(tmp,"far.glb");
    writeFileSync(file,glb(draw(plan,true)));
    writeFileSync(plain,glb(draw(plan,false)));
    await addLandmark(folder,file,{
      name:spec.name,building:"w"+spec.id,by:"Alexandrevbr",at,road,plain,terrainFit:true,
      source:"https://www.data.gouv.fr/datasets/mns-lidar-hd",license:"CC-BY-4.0",
      notes:"OpenStreetMap outlines and IGN LiDAR HD elevations fitted to the map's approaches. See LESSONS.md for structural references. Estimated stationing, bearings, railings, finishes and details.",
    },console.log);
    console.log(spec.name,at,road.height);
  }
} finally { rmSync(tmp,{recursive:true,force:true}); }
