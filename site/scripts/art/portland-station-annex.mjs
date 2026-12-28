// node site/scripts/art/portland-station-annex.mjs places/us/portland modeselektr
// See Portland SOURCES.md. One landmark with the plaza drawn around it.
// Only the envelope of the annex is solid. The main terminal keeps its own ID.
import { readFileSync, writeFileSync, existsSync, copyFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import { masonry } from "./masonry.mjs";
import { rect, round } from "./tools.mjs";
import { forecourt } from "./portland-station-forecourt.mjs";

const [folder,by,exportFile]=process.argv.slice(2);
if (!folder||!by) throw Error("Give the Portland folder and GitHub username.");
const read=f=>JSON.parse(readFileSync(join(folder,f),"utf8"));
const place=read("place.json"), scene=read("scene.json"), key="w689036831", id="portland-station-annex";
const previous=scene.models.find(m=>m.id===key);
if(place.id!=="us/portland" || existsSync(join(folder,"buildings",key+".json")) ||
  (previous ? previous.name!==id || read("models/"+id+".json").by!==by : scene.parts.filter(p=>p[9]===key).length!==3))
  throw Error("Check the current annex outlines and contributions before replacing the three map parts.");

// Local X runs southeast, Z southwest from the clock tower. Draw in NAVD88,
// then move to the map's decimeter anchor and ground at the end.
const {PI,sin,cos}=Math, c=cos(50*PI/180), s=sin(50*PI/180);
const world=(x,z)=>[108+c*x-s*z,991-s*x-c*z];
const latlon=([e,n])=>[place.center[0]+n/111320,place.center[1]+e/(111320*cos(place.center[0]*PI/180))].map(v=>+v.toFixed(7));
const ground=groundFrom(scene.hills),grade=(x,z)=>ground(world(x,z).map(v=>2*v));
const east=184,north=926,foot=Math.round(ground([2*east,2*north])*10)/10;
const k=masonry(),g=k.s,{bar,quad,tri,box,skin}=g;
const brick="brick #9c4837",clay="brick #b55740",plinth="brick #89372b",stucco="stone #958a75",
  sill="stone #ba8466",stone="stone #b6aa97",red="tile #b74935",ridge="lead #8b3326",soot="paint #281f1e",
  fascia="paint #473931",iron="metal #363c37",wood="paint #53372b",light="paint #bea47d",
  glass="glass #42555a",dark="paint #283032",canvas="paint #2f4a3d",stripe="paint #e3cda3";
const row=(n,a,b,f)=>{for(let i=0;i<n;i++)f(a+b*i,i);};
function side(x,z,angle=0) {
  const dx=cos(angle),dz=sin(angle);
  return {at:(u,h,d)=>[x+dx*u-dz*d,h,z+dz*u+dx*d]};
}
function frame(f,m,x,y,w,h,d,t) { k.block(m,f,x-w/2,x+w/2,y,y+h,d,d+t); }
function shade(f,x,w,top) {
  const p=(u,v)=>f.at(x+u,top-v*.63,.16+v*.77);
  const n=9,span=w+.43;
  row(n,-span/2,span/n,(u,i)=>{
    const v=u+span/n,mat=i%2?stripe:canvas;
    quad(mat,p(u,1),p(v,1),p(v,0),p(u,0));
    const q=a=>f.at(x+a,top-.8,.93);
    quad(mat,q(u),q(v),p(v,1),p(u,1));
    tri(mat,q(u),f.at(x+(u+v)/2,top-.855,.93),q(v));
  });
  for(const u of [-span/2,span/2]){
    tri(canvas,p(u,0),p(u,1),f.at(x+u,top-.63,.16));
    bar(iron,f.at(x+u,top-.75,.12),p(u,1),.035);
  }
  bar(iron,p(-span/2,1),p(span/2,1),.052);
}
// True recessed openings. Horizontal lights above the boiler-room dado,
// tall sash windows in the offices, and eight-light transoms over the doors.
function facade(f,width,tall,bays) {
  const eave=tall?17.25:14.25,half=width/2;
  const openings=bays.map(([x,kind,w,awning=false])=>{
    const upper=kind==="up", high=kind==="high",door=!["sash","up","high"].includes(kind);
    const y0=upper?15.24:high?12.79:door?10.51:11.13,y1=upper?16.92:13.78;
    return {u0:x-w/2,u1:x+w/2,y0,y1,deep:.235,side:brick,fill(_,d){
      const strip=(m,a,b,wide,h,depth=.03,t=.052)=>frame(f,m,x+a,b,wide,h,d+depth,t);
      const panes=(a,b,n,mat=glass)=>{
        k.pane(mat,f,x-w/2,x+w/2,a,b,d);
        for(let i=1;i<n;i++)strip(wood,(i/n-.5)*w,a,.044,b-a);
      };
      if(door) {
        strip(wood,0,y0,w,2.39,0,.028);
        if(kind==="vent") {
          for(let i=0;i<21;i++)strip(iron,0,y0+.16+i*.1,w*.73,.062,.048);
          for(const a of [-.42,.42])strip(dark,w*a,y0,.13,2.35);
        } else {
          strip(glass,0,11.32,w-.24,1.41,.039,.023);
          strip(soot,0,10.72,w-.32,.44,.032);
          strip(light,.34*w,11.46,.047,.36,.081,.068);
          strip(light,0,10.55,w-.16,.105,.061);
        }
        strip(wood,0,12.81,w,.115,.018,.15);
        if(kind==="ac") {
          strip(stone,0,12.925,w,.855,0,.36);
          row(7,13.06,.08,y=>strip(iron,0,y,w-.19,.032,.357));
        } else {
          panes(12.92,y1,kind==="vent"?8:4);
          strip(wood,0,13.32,w,.05);
        }
        frame(f,stone,x,10.21,w+.22,.30,-.14,.38);
      } else {
        if(high) panes(y0,y1,4);
        else {
          const cross=upper?16.04:12.49;
          panes(y0,cross,1);panes(cross,y1,upper?2:4);
          strip(wood,0,cross-.048,w,.096,.029,.081);
          strip(light,0,cross-.025,w,.022,.11,.015);
        }
        frame(f,sill,x,y0-.108,w+.39,.108,-.24,.43);
      }
      for(const sign of [-1,1]) {
        strip(wood,sign*(w/2-.039),y0,.077,y1-y0,.012,.099);
        frame(f,clay,x+sign*(w/2+.105),y0,.21,y1-y0,-.027,.127);
      }
      frame(f,brick,x,y1,w+.45,.21,-.035,.114);
      strip(wood,0,y1-.083,w,.083);
      if(awning)shade(f,x,w,y1+.135);
    }};
  });
  for(const [bottom,top,mat] of [[9.79,10.72,stone],[10.72,12.53,plinth],[12.53,12.69,clay],
    [12.69,13.81,stucco],[13.81,14.18,brick],[14.18,14.87,stucco],[14.87,15.23,brick],[15.23,16.9,stucco],[16.9,17.25,brick]]) {
    if(bottom>=eave)break;
    const high=Math.min(top,eave);
    // Clip each course around the same opening. Finish the complete reveal once below.
    let x=-half;
    for(const h of openings.filter(h=>h.y0<high&&h.y1>bottom).sort((a,b)=>a.u0-b.u0)){
      if(x<h.u0)k.pane(mat,f,x,h.u0,bottom,high,0);
      if(h.y0>bottom)k.pane(mat,f,h.u0,h.u1,bottom,h.y0,0);
      if(h.y1<high)k.pane(mat,f,h.u0,h.u1,h.y1,high,0);
      x=h.u1;
    }
    if(x<half)k.pane(mat,f,x,half,bottom,high,0);
  }
  for(const h of openings){
    const {u0:a,u1:b,y0:l,y1:r,deep}=h;
    for(const u of [a,b])quad(brick,f.at(u,l,0),f.at(u,r,0),f.at(u,r,-deep),f.at(u,l,-deep));
    quad(wood,f.at(a,r,0),f.at(b,r,0),f.at(b,r,-deep),f.at(a,r,-deep));
    h.fill(h,-deep);
  }
  for(const [h,m] of [[10.63,stone],[12.55,clay]]) {
    let a=-half;
    for(const o of openings.filter(o=>o.y0<=h).sort((a,b)=>a.u0-b.u0)) {
      if(o.u0>a)k.block(m,f,a,o.u0,h,h+.092,0,.103);
      a=o.u1;
    }
    k.block(m,f,a,half,h,h+.092,0,.103);
  }
  if(tall)for(const u of [-half+.21,half-.21])frame(f,brick,u,12.58,.42,4.65,-.027,.078);
}
// Keep the round end inside the surveyed roof edge at the mapped spur.
const x0=81.86,x1=98.47,x2=115.0,z0=-16.99,z1=-16.87,R=5.01;
const mid=(x0+x1)/2,lo=(x1+x2)/2;
const street=side(mid,-11.34),tracks=side(mid,-22.64,PI),northEnd=side(x0,z0,PI/2);
const upstairs=[-5.21,0,5.21].flatMap(x=>[-.72,.72].map(t=>[x+t,"up",1.035,true]));
facade(street,x1-x0,true,[...upstairs,...["sash","sash","door","door","sash","sash","door","sash"].map((kind,i)=>[-6.84+1.92*i,kind,1.09,kind==="sash"])]);
facade(tracks,x1-x0,true,[...Array.from({length:6},(_,i)=>[-6.4+2.54*i-.58,-6.4+2.54*i+.58].map(x=>[x,"up",.85])).flat(),
  [-6.82,"high",1.33],[-4.45,"door",1.22],[-2.08,"sash",1.16],[.3,"sash",1.15],[2.58,"ac",1.17],[4.66,"sash",1.13],[6.54,"sash",1.1]]);
facade(northEnd,11.30,true,[[-3.67,"door",1.23],[-1.18,"sash",1.12],[1.12,"sash",1.12],[3.61,"sash",1.12],
  [-3.4,"up",1.19],[0,"up",1.19],[3.4,"up",1.19]]);
facade(side(x1,z0,-PI/2),11.30,true,[]);
facade(side(lo,z1+R),x2-x1,false,[[-4.67,"door",1.34],[-1.33,"high",2.25],[2.57,"high",2.25],[6.45,"high",2.25]]);
facade(side(lo,z1-R,PI),x2-x1,false,[[-6.59,"high",2.11],[-3.72,"door",1.18],[-.9,"high",2.07],[1.91,"high",2.07],[5.43,"vent",2.48]]);
const arc=[];
row(8,0,PI/7,(a,i)=>{
  const p=[x2+R*sin(a),z1+R*cos(a)];
  if(i){
    const [x,z]=arc.at(-1);
    facade(side((x+p[0])/2,(z+p[1])/2,-a+PI/14),2*R*sin(PI/14),false,[[0,"high",1.55]]);
  }
  arc.push(p);
});
// Two different roof pitches and the rounded boiler wing.
const roofBands=[[0,.08,fascia],[.08,.21,iron],[.21,.29,fascia]];
for(const [u,v,w,d,top] of [[mid,z0,17.26,12.59,17.31],[lo,z1,x2-x1,10.44,14.28]]) {
  for(const [a,b,m] of roofBands)box(m,u,v,w-(a===0?.2:0),d-(a===0?.2:0),top-.29+a,top-.29+b);
}
const [A,B,C,D]=rect(mid,z0,17.26,12.59,17.31),P=[88.04,22.23,z0],Q=[92.66,22.23,z0];
quad(red,A,B,Q,P);tri(red,B,C,Q);quad(red,C,D,P,Q);tri(red,D,A,P);
for(const [a,b] of [[A,P],[B,Q],[C,Q],[D,P],[P,Q]])bar(ridge,a,b,.137);
for(const sign of [-1,1]) {
  const left=[x1,14.28,z1+sign*5.22],right=[x2,14.28,z1+sign*5.22];
  const face=[left,right,[x2,18.34,z1],[x1,18.34,z1]];
  quad(red,...(sign>0?face:face.reverse()));
}
bar(ridge,[x1,18.34,z1],[x2,18.34,z1],.137);
const ap=(a,r,h)=>[x2+r*sin(a),h,z1+r*cos(a)];
row(28,0,PI/28,a=>{
  const b=a+PI/28;
  tri(red,ap(a,5.22,14.28),ap(b,5.22,14.28),[x2,18.34,z1]);
  for(const [l,h,m] of roofBands)quad(m,ap(a,5.22,13.99+l),ap(b,5.22,13.99+l),ap(b,5.22,13.99+h),ap(a,5.22,13.99+h));
  tri(fascia,ap(b,5.22,14),ap(a,5.22,14),[x2,14,z1]);
});
function dormer(x,sign) {
  const f=side(x,z1+sign*4.02,sign>0?0:PI);
  frame(f,wood,0,15.42,2.01,1.05,-.19,.19);
  for(let i=0;i<4;i++)frame(f,glass,(i-1.5)*.455,15.67,.386,.61,0,.04);
  for(const a of [-1,1])tri(brick,f.at(a,15.43,0),f.at(a,16.44,0),f.at(a,17,-2.16));
  quad(ridge,f.at(-1.19,16.46,.19),f.at(1.19,16.46,.19),f.at(1.19,17.09,-2.24),f.at(-1.19,17.09,-2.24));
  frame(f,fascia,0,16.34,2.37,.14,0,.19);
}
dormer(109.3,1);dormer(109.3,-1);
skin(iron,[[.15,16.48],[.15,18.85],[.225,18.89],[.09,19.09]].map(([r,h])=>round(r,h,10,102.7,-18.38)));
for(const [x,z,h] of [[86.2,-11.19,17.25],[93.93,-11.19,17.25],[86.32,-22.73,17.25],[93.92,-22.73,17.25],[81.71,-17,17.25],[114.81,-11.71,14.22],[103.52,-11.71,14.22]]) {
  bar(iron,[x,10.28,z],[x,h,z],.117);
  for(const y of [11.05,13.65,h-.4])box(iron,x,z,.18,.18,y,y+.07);
}
// The 80-foot steam stack. Recessed panels, blind arcading and an open flue.
const sx=98.92,sz=-12.96;
box(stucco,sx,sz,2.29,2.29,10.03,33.93);
for(const a of [-1,1])for(const b of [-1,1])
  box(brick,sx+a*1.06,sz+b*1.06,.35,.35,10.12,34.1);
for (const [h,w,t] of [[14.16,2.48,.28],[18.12,2.46,.24],[21.78,2.43,.22],[25.03,2.43,.22],
  [28.44,2.43,.22],[31.56,2.55,.31],[33.89,2.59,.25],[34.14,2.74,.17]])box(brick,sx,sz,w,w,h,h+t);
row(4,0,PI/2,a=>{
  const f=side(sx,sz,a);
  frame(f,brick,0,31.8,2.45,2.13,1.08,.147);
  row(3,-.7,.7,x=>{
    frame(f,plinth,x,31.91,.51,1.31,1.223,.019);
    row(10,0,PI/10,t=>{
      const p=(v,r)=>f.at(x+r*cos(v),33.22+r*sin(v),1.25);
      tri(plinth,f.at(x,33.22,1.25),p(t,.26),p(t+PI/10,.26));
      quad(clay,p(t,.344),p(t+PI/10,.344),p(t+PI/10,.26),p(t,.26));
    });
  });
  frame(f,clay,0,34.31,2.68,.18,1,.34);
  row(7,-1.04,.345,x=>frame(f,clay,x,33.75,.18,.18,1.212,.095));
});
box(soot,sx,sz,2.02,2.02,34.31,34.33);

forecourt(g,grade);
g.turn(-50);
for(const [material,points] of g.sets) {
  if(!points.every(Number.isFinite))throw Error("Invalid coordinate in "+material);
  for(let i=0;i<points.length;i+=3){
    points[i]+=108-east;points[i+1]-=foot;points[i+2]+=north-991;
  }
}
const out=mkdtempSync(join(tmpdir(),"portland-annex-"));
try {
  const file=join(out,"annex.glb");
  writeFileSync(file,k.save());
  for(const f of ["place.json","scene.json","facts.json"])copyFileSync(join(folder,f),join(out,f));
  const model=await addLandmark(out,file,{
    // Paving heights already follow the grade. Keep low curbs above it at a distance.
    id,by,name:"Union Station Annex",building:key,at:latlon([east,north]),terrainFit:true,
    source:"https://www.openstreetmap.org/way/689036831",credit:"OpenStreetMap contributors",license:"ODbL-1.0",
    notes:"Drawn by site/scripts/art/portland-station-annex.mjs with the passenger forecourt and rose garden. From the 2019 Metro scan, floor plans and historic inventory. The steam stack is about 80 feet high. Finishes, planting, furnishings and paving details are estimates. See SOURCES.md.",
  },console.log);
  const plan=[[x0,-22.64],[x0,-11.34],[x1,-11.34],[x1,z1+R],...arc,[x1,z1-R],[x1,-22.64]];
  model.houses=[{building:key,outline:plan.map(([x,z])=>latlon(world(x,z)))}];
  const next=addToScene(scene,model,place.center);
  const here=next.models.find(m=>m.name===id);
  if(here.foot!==foot*10||here.near[0]!==east*10||here.near[1]!==north*10)throw Error("Check site anchor.");
  if(exportFile)copyFileSync(file,exportFile);
  for(const dir of ["models","near"])mkdirSync(join(folder,dir),{recursive:true});
  saveModel(folder,model);
  for(const suffix of [".bin","-small.bin"]){
    const f="near/"+id+suffix;
    copyFileSync(join(out,f),join(folder,f));
  }
  writeFileSync(join(folder,"scene.json"),JSON.stringify(next));
  writeFileSync(join(folder,"place.json"),withLandmarks(readFileSync(join(out,"place.json"),"utf8"),place.landmarks));
  copyFileSync(join(out,"facts.json"),join(folder,"facts.json"));
} finally {rmSync(out,{recursive:true});}
