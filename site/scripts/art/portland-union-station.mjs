// node site/scripts/art/portland-union-station.mjs places/us/portland modeselektr
// One building, including the open concourse and its two umbrella roofs.
// See Portland's SOURCES.md for the survey, plans and original contribution.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import sharp from "sharp";
import { masonry } from "./masonry.mjs";
import { round, rect } from "./tools.mjs";

const [folder, by, exportFile] = process.argv.slice(2);
if (!folder || !by) throw Error("Give the Portland folder and a GitHub username.");
const read = f => JSON.parse(readFileSync(join(folder, f), "utf8"));
const place = read("place.json"), id = "w156423744";
if (place.id !== "us/portland") throw Error("Only for Portland, Oregon.");

// Metres from the tower at east 108, north 991. +x runs along the tracks
// toward the southeast, +z toward the forecourt. Map ground here is 10.3 m.
const kit = masonry(), g = kit.s, { box, quad, tri, bar, skin } = g;
const { sin, cos, PI, hypot } = Math, deg = PI / 180;
const plaster = "stucco #b7aa90", brick = "brick #934436", clay = "brick #aa533e",
  trim = "stone #a3523d", rim = "paint #d08561", plinth = "brick #79392f",
  stone = "stone #c9bba3", roof = "tile #a74332", cap = "lead #80352b", dark = "paint #462d26",
  black = "iron #292c29", iron = "metal #475250", cream = "paint #e7d6b8",
  glass = "glass #405054", shade = "paint #253739", brass = "brass #976d3d", lamp = "lamp #ffedd1",
  canopy = "metal #a84431", red = "paint #7a362b", copper = "copper #52756b";
const series = (n, start, step, draw) => { for (let i = 0; i < n; i++) draw(start + step * i, i); };
// Work on a facade in its own coordinates. Positive depth is out of the wall.
function face(x, z, a = 0) {
  const c = cos(a), s = sin(a);
  const p = (u, y, d = 0) => [x + c*u - s*d, y, z + s*u + c*d];
  const line = (m, l, r, w, h) => bar(m, p(...l), p(...r), w, h);
  function block(m, u, d, w, t, l, h) {
    const [xx,,zz] = p(u, 0, d);
    if (Math.abs(s*c) < .0001) return box(m, xx, zz, Math.abs(c)>.5?w:t, Math.abs(c)>.5?t:w, l, h);
    line(m,[u-w/2,(h+l)/2,d],[u+w/2,(h+l)/2,d],t,h-l);
  }
  const panel = (m,u,d,w,l,h) => quad(m,p(u-w/2,l,d),p(u+w/2,l,d),p(u+w/2,h,d),p(u-w/2,h,d));
  const stroke = (m,u,y,v,h,d,t) => {
    const b=t/(2*hypot(v-u,h-y)), dx=(h-y)*b, dy=(u-v)*b;
    quad(m,p(u+dx,y+dy,d),p(v+dx,h+dy,d),p(v-dx,h-dy,d),p(u-dx,y-dy,d));
  };
  function arch(m, u, y, d, r, inside = 0, arc = PI, n = 18) {
    const q = (i,rad) => p(u+cos(i*arc/n)*rad,y+sin(i*arc/n)*rad,d);
    for (let i=0;i<n;i++) {
      if (inside) quad(m,q(i,r),q(i+1,r),q(i+1,inside),q(i,inside));
      else tri(m,p(u,y,d),q(i,r),q(i+1,r));
    }
  }
  return {p,line,block,panel,stroke,arch};
}
const front=(z)=>face(0,z), back=z=>face(0,z,PI), end=x=>face(x,0,-PI/2), north=x=>face(x,0,PI/2);
function hip(m,x,z,w,d,base,top,cut = Math.min(w,d)/2,across = w>=d, farCut=cut) {
  const [a,b,c,e]=rect(x,z,w,d,base), l=across?w/2-cut:0, t=across?0:d/2-cut;
  const p=[x-l,top,z+t],q=[x+l+(across?cut-farCut:0),top,z-t+(across?0:farCut-cut)];
  if (across) {quad(m,a,b,q,p); tri(m,b,c,q);quad(m,c,e,p,q);tri(m,e,a,p);}
  else {tri(m,a,b,p);quad(m,b,c,q,p);tri(m,c,e,q);quad(m,e,a,p,q);}
  if (hypot(t,l)>.05) bar(cap,p,q,.13);
  for (const [v,k] of [[a,p],[b,across?q:p],[c,q],[e,across?p:q]]) bar(cap,v,k,.085);
  box(dark,x,z,w,d,base-.22,base);
}
function course(x,z,w,d,from,to) {
  box(plaster,x,z,w,d,from,to);
  if(from<1) {
    box(plinth,x,z,w+.09,d+.09,from,2.05);
    box(brick,x,z,w+.22,d+.22,1.87,2.18);
    box(trim,x,z,w+.34,d+.34,2.14,2.24);
  }
  for(const y of [4.7,6.46,8.86,10.16,12.08]) if(y+.22<to && y>from) {
    box(brick,x,z,w+.12,d+.12,y-.12,y+.15);
    box(trim,x,z,w+.2,d+.2,y-.12,y-.035);
  }
  for(const i of [-1,1]) for(const j of [-1,1])
    box(brick,x+i*(w/2-.22),z+j*(d/2-.22),.51,.51,Math.max(2.15,from),to);
  box(brick,x,z,w+.16,d+.16,to-.55,to-.23);
  box(trim,x,z,w+.33,d+.33,to-.23,to);
}
function awning(f,u,y,w) {
  const {p,line}=f, l=u-w/2,r=u+w/2;
  for(let i=0;i<11;i++) {
    const a=l+i*w/11,b=a+w/11, mat=i%2===0?"paint #335548":i%4===1?"paint #d89758":cream;
    quad(mat,p(a,y-.59,.89),p(b,y-.59,.89),p(b,y,.16),p(a,y,.16));
    quad(mat,p(a,y-.73,.89),p(b,y-.73,.89),p(b,y-.59,.89),p(a,y-.59,.89));
  }
  for(const x of [l+.04,r-.04]) line(iron,[x,y-.98,.12],[x,y-.62,.86],.03);
}
function windowBay(f,u,l,h,w=1.05,awningTop=false) {
  const {panel,block}=f, split=h-(h-l)*.41;
  panel(brick,u,.115,w+.38,l-.14,h+.15);
  panel(dark,u,.137,w+.1,l,h);
  panel(glass,u,.151,w-.065,l+.1,h-.1);
  panel(cream,u,.17,w-.04,split-.037,split+.037);
  for (const dx of [-.24,0,.24]) panel(cream,u+w*dx,.169,.028,split+.04,h-.08);
  block(trim,u,.15,w+.38,.22,l-.13,l+.02);
  if (awningTop) awning(f,u,h+.08,w+.29);
}
function pair(f,u,l=6.52,h=8.83,cover=true) {
  for (const du of [-.72,.72]) windowBay(f,u+du,l,h,1.07,cover);
}
function doors(f,u,n=2,w=1.04,h=3.95) {
  const {panel,block}=f;
  block(brick,u,.08,n*w+.62,.25,.02,h+.22);
  panel(dark,u,.225,n*w+.21,.06,h+.06);
  series(n,u-(n-1)*w/2,w,t=>{
    panel(brass,t,.25,w-.035,.08,h);
    panel(glass,t,.26,w-.16,.5,2.64);
    panel(shade,t,.26,w-.16,2.83,h-.09);
    panel(brass,t,.28,.037,2.81,h);
    block(brass,t,.3,w-.07,.083,1,1.09);
  });
  block(stone,u,.34,w*n+.42,.75,-.33,.16);
}
function dormer(x,z,w,y,sign=1) {
  const d=3.2;
  box(red,x,z-sign*d/2,w,d,y-.72,y+1.46);
  hip(roof,x,z-sign*d/2,w+.35,d+.45,y+1.52,y+2.28,1.07,false);
  const f=sign===1?front(z):back(z);
  if(w>3.6) pair(f,sign*x,y+.04,y+1.33,false);
  else windowBay(f,sign*x,y+.04,y+1.33,Math.min(w-.35,1.65));
}
function curve(x,z,r,y,a) { return [x+r*sin(a),y,z+r*cos(a)]; }
function fan(x,z,r,y,rr,h,m,n=36) {
  const q=(i,b,l)=>curve(x,z,b,l,(i/n-.5)*PI);
  for(let i=0;i<n;i++){
    if(rr)quad(m,q(i,r,y),q(i+1,r,y),q(i+1,rr,h),q(i,rr,h));
    else tri(m,q(i,r,y),q(i+1,r,y),[x,h,z]);
  }
}
function apse(x,z,r,h) {
  fan(x,z,r,-.5,r,h,plaster);
  fan(x,z,r,h,0,h,stone);
  fan(x,z,r+.05,-.4,r+.05,2.12,plinth);
  for(const y of [2.13,4.8,6.46,8.86,10.16,12.08,h-.36]) if(y<h){
    fan(x,z,r+.125,y-.18,r+.125,y+.14,brick);
    fan(x,z,r+.15,y+.14,r,y+.19,trim);
  }
}
// Main hall. The last 180 degrees of the roof are conical.
const hall=-24.12, nose=16.8, radius=9.65;
course(hall,.65,19.3,32.3,-.6,12.92);
apse(hall,nose,radius,12.92);
hip(roof,hall,.15,20.58,33.6,13.03,20.41,10.32,false);
const peak=[hall,20.41,nose], start=[hall,20.41,6.5];
for(const j of [-1,1]) {
  const a=[hall+j*10.29,13.03,nose], b=[a[0],13.03,6.5];
  if(j===1)quad(roof,a,b,start,peak); else quad(roof,b,a,peak,start);
}
bar(cap,start,peak,.14);
fan(hall,nose,10.29,13.03,0,20.41,roof);
fan(hall,nose,10.29,12.79,10.29,13.03,dark);
series(17,-PI/2,PI/16,a=>bar(cap,curve(hall,nose,10.29,13.03,a),peak,.066));
series(7,-3*PI/7,PI/7,a=>{
  const f=face(hall+radius*sin(a),nose+radius*cos(a),-a);
  pair(f,0,2.22,4.67,false);pair(f,0);pair(f,0,10.19,12.02);
  f.block(trim,0,.105,2.95,.18,9.08,9.8);
  for(const k of [-.72,.72]) {
    f.arch(rim,k,9.43,.24,.247,.162,2*PI);
    for(const s of [-1,1])for(let n=0;n<3;n++)
      f.stroke(rim,k+s*.15,9.49-n*.079,k+s*(.61-n*.095),9.61-n*.084,.23,.047);
  }
});
for(const [f,sign] of [[end(hall+radius),-1],[north(hall-radius),1]]) {
  for (const z of [7.35,11.15,14.95]) {pair(f,sign*z);pair(f,sign*z,10.19,12.02);}
}
series(6,17.35,2.72,x=>{windowBay(back(-15.5),x,6.52,8.85);windowBay(back(-15.5),x,10.16,12.05);});
dormer(hall,-13.3,2.15,14.74,-1);
box(brick,-12.92,12.1,3.4,8.4,-.5,5.25);
for (const z of [10.14,14.12]) doors(end(-11.22),-z,3,1.03,4.12);


// North wing, setback above the baggage room and the smaller shop roofs.
course(-49.8,-4.73,34.1,19.1,-.6,8.92);
// Hips only at exposed ends. Run each ridge into the adjacent roof.
hip(roof,-46.54,-4.73,41.97,20.52,9.02,16.49,9.93,true,.22);
series(6,-58.9,4.42,x=>{
  pair(front(4.82),x,6.18,8.53,false);
  dormer(x,3.85,3.18,10.55);
});
dormer(-36.6,4.12,4.25,10.55);
series(6,36.5,4.35,x=>{
  pair(back(-14.28),x,6.18,8.53,false);
  dormer(-x,-13.35,3.32,10.55,-1);
});
course(-62.6,-11.1,8.2,7.9,-.6,9.0);
hip(roof,-62.6,-11.1,9.48,9.12,9.04,13.96,4.35);
dormer(-62.6,-14.15,3.6,10.03,-1);
for (const x of [-63.85,-60.8]) pair(back(-15.05),-x,6.2,8.55,false);
for (const z of [-12,-7,-2,2]) pair(north(-66.85),z,6.2,8.5,false);
course(-50.72,13.36,33.75,17.8,-.52,5.78);
box("metal #8d8776",-50.72,13.36,33.9,17.8,5.7,5.83);
box(brick,-72.2,1.88,10.9,6.4,-.38,5.18);
box("metal #827c72",-72.2,1.88,11,6.5,5.18,5.82);
box(brick,-50.72,22.2,33.9,.36,5.6,6.05);
box(stone,-50.72,22.2,34,.44,6.05,6.14);
for(const [x,z] of [[-56.1,9.1],[-46.55,9.1],[-56.1,17.7],[-46.55,17.7],[-63.55,13.4],[-35.8,13.4]]) {
  hip(glass,x,z,2.5,3.6,5.96,6.67,x===-35.8?0:1);
  for(const k of [-.65,0,.65]) bar(iron,[x-1.25,6,z+k],[x,6.69,z+k],.05);
}
series(8,-64.8,4.05,(x,i)=>i===2||i===6?doors(front(22.26),x):pair(front(22.26),x,2.24,4.57,false));
course(-73,10.65,9,11,-.5,5.35);
course(-86.2,7.7,17.7,16.9,-.55,4.28);
hip(roof,-85.1,11.6,18.65,9.4,4.32,8.19,0,true);
box("metal #827c72",-85.6,3.12,19.0,8.2,4.17,6.15);
series(3,-91.5,5.5,x=>box(glass,x,3.0,2.24,1.6,6.15,6.38));
series(4,-92.5,4.18,x=>pair(front(16.15),x,2.15,3.95,false));
hip(roof,-71.6,12,10.1,26.0,5.04,8.52,0,false);
for(const x of [-75.95,-67.3])for(const z of [17.75,23.6]){
  box(iron,x,z,.24,.24,-.3,5.18);
  bar(iron,[x,3.5,z],[-71.6,6.8,z],.145);
}

// South wing. A narrow third storey wraps the tower, with a transverse bay
// where the roof drops down to the two-storey restaurant wing.
course(3.23,-8.05,36.25,12.72,-.65,12.72);
hip(roof,-.68,-8.05,45.32,13.95,12.88,17.76,.2,true,.57);
course(-9.1,1.03,11.18,5.34,-.55,12.74);
hip(roof,-10.6,-2.77,15.48,14.51,12.86,17.76,6.65,false,1.61);
for(const x of [-12.47,-8.95,-5.52]){pair(front(3.7),x);pair(front(3.7),x,10.19,12.03);}
for(const x of [6.4,10.85,15]) {
  if(x===10.85) doors(front(-1.69),x,2,1.65); else pair(front(-1.69),x,2.21,4.63,false);
  pair(front(-1.69),x);pair(front(-1.69),x,10.19,12.03);
}
series(7,-12.1,4.2,x=>{pair(back(-14.41),-x,6.52,8.83,false);pair(back(-14.41),-x,10.19,12.03,false);});
dormer(.4,-13.25,2.3,13.64,-1);
course(22.0,-5.58,10.65,19.4,-.6,12.74);
hip(roof,22.0,-5.58,11.85,20.62,12.87,17.17,5.87,false);
for (const x of [19.32,24.54]) {
  pair(front(4.12),x,2.22,4.65);pair(front(4.12),x);pair(front(4.12),x,10.16,12.13);
}
for(const x of [-23.65,-22,-20.35]) for(const [l,h] of [[2.2,4.65],[6.5,8.86],[10.16,12.12]])
  windowBay(back(-15.28),x,l,h);
course(38.38,-5.42,23.92,17,-.6,8.8);
hip(roof,35.78,-5.76,29.85,18.18,8.93,15.42,.15,true,8.59);
for (const x of [30,35.2,40.3,45.65,48.43]){
  if(x<48) pair(front(3.08),x);
  else windowBay(front(3.08),x,6.53,8.82,1.04,true);
  if(x===35.2) doors(front(3.08),x,2,1.13);
  else if(x<33)pair(front(3.08),x,2.17,4.68);
  if(x<48) pair(back(-13.92),-x,6.52,8.83,false);
  else windowBay(back(-13.92),-x,6.51,8.83);
  if(x===30||x===45.65)doors(back(-13.92),-x);
  else windowBay(back(-13.92),-x,2.16,4.66);
}
for(const x of [32.1,42.3]) dormer(x,1.55,2.35,10.12);
dormer(37.35,-12.28,2.5,10.13,-1);
apse(43.26,3.02,5.01,6.24);
fan(43.26,3.02,5.15,6.24,0,6.24,stone);
for (const a of [-PI/3,0,PI/3]) pair(face(43.26+5.01*sin(a),3.02+5.01*cos(a),-a),0,1.18,4.89);
box("paint #3f5146",35.16,9.55,3.86,12.92,3.44,3.68);
for(const x of [33.39,36.93])for(const z of [5,10.4,15.6])box(black,x,z,.104,.104,-.22,3.47);
course(56.1,-5.1,12,17.3,-.46,4.14);
for(const z of [-10,0]){
  hip(roof,56.1,z,13.15,8.36,4.2,6.99,3.1,true);
}
box(iron,56,-5,12.3,4.1,4.1,5.18);
for (const z of [-11.35,-8.9,-2.12,.25,2.15]) windowBay(end(62.1),-z,2.31,3.92);
doors(end(62.1),5.25,2,1.07,3.84);
for(const x of [52,54.72,57.44,60.16])windowBay(back(-13.75),-x,2.23,3.88);
const cx=50.13, cz=-6.78;
box(plaster,cx,cz,2.19,2.16,5,21.5);
for(const i of [-1,1])for (const j of [-1,1])box(brick,cx+i*.94,cz+j*.94,.42,.42,5,21.44);
for (const h of [17.96,20.73,21.25,21.59])box(brick,cx,cz,2.56,2.56,h-.2,h+.16);
for(let j=0;j<4;j++){
  const f=face(cx,cz,j*PI/2);
  for(const x of [-.4,.4]){
    f.panel(brick,x,1.105,.64,18.3,20.1); f.arch(brick,x,20.1,1.105,.32);
    f.panel(dark,x,1.13,.4,18.4,20.07); f.arch(dark,x,20.07,1.13,.2);
  }
}
box(brick,61.76,-2.86,1.04,.91,4.9,9.46);
box(trim,61.76,-2.86,1.24,1.12,9.3,9.57);


// The four faces share a clock mechanism. Individual painted sign channels
// and thin neon strokes leave sky visible between the letters.
const letters={
  G:["54451504011040515232"], O:["154554514010010415"],
  B:["00053544433303","3342413010","1000"], Y:["0523","4523","2320"],
  T:["0545","2520"], R:["00053544433303","2340"], A:["002540","1232"],
  I:["0040","2025","0545"],N:["00054045"],U:["050110304145"],
  S:["453515040313334241301000"],
};
function sign(f,word,neon) {
  const width=word==="GO BY TRAIN" ? .586 : .484, gap=.205;
  const pitch=width+gap;
  for (const y of [40.39,41.44])f.block(black,0,4.56,9.08,.055,y,y+.055);
  for(let i=-4;i<=4;i++)f.line(black,[i,39.96,4.54],[i,41.63,4.54],.045);
  for(const [i,ch] of [...word].entries())for(const path of letters[ch]??[]) {
    const points=path.match(/../g).map(([x,y])=>[(i-(word.length-1)/2)*pitch+(Number(x)/(ch==="O"||ch==="G"?5:4)-.5)*width,40.31+Number(y)*.25]);
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j-1],[a,b]=points[j];
      f.line(iron,[x,y,4.66],[a,b,4.66],.115,.135);
      const distance=hypot(x-a,y-b),dx=(a-x)*.038/distance,dy=(b-y)*.038/distance;
      f.line(neon,[x-dx,y-dy,4.784],[a+dx,b+dy,4.784],.091,.091);
    }
  }
}
// Preserve the dial at both mesh resolutions. The rings, chapter marks,
// Roman type and tapered hands are constructed here without a font or photo.
async function dialArt() {
  const art=['<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="-500 -500 1000 1000"><rect x="-500" y="-500" width="1000" height="1000" fill="#fbf7e9"/><g fill="#13181c" stroke="#13181c">'];
  const line=(x,y,u,v,w)=>art.push('<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke-width="'+w+'"/>');
  const turn=a=>art.push('<g transform="rotate('+a+')">');
  for (const r of [314,449,490])art.push('<circle fill="none" stroke-width="5" r="'+r+'"/>');
  series(60,0,6,(a,i)=>{turn(a);line(0,-489,0,i%5?-462:-447,i%5?4:10);art.push('</g>');});
  ["XII","I","II","III","IIII","V","VI","VII","VIII","IX","X","XI"].forEach((word,i)=>{
    const width=c=>c==="I"?33:73;
    let x=-[...word].reduce((s,c)=>s+width(c),0)/2;
    turn(i*30);
    for(const c of word) {
      const a=width(c)/2;x+=a;
      if(c==="I")line(x,-433,x,-330,15);
      else {
        line(x-29,-434,c==="X"?x+27:x,-329,14);
        line(x+29,-434,c==="X"?x-29:x,-329,6);
      }
      for(const y of [-435,-329])line(x-a+2,y,x+a-2,y,4);
      x+=a;
    }
    art.push('</g>');
  });
  for(const [a,h,w] of [[305,390,1.15],[60,459,.87]]){
    turn(a);
    art.push('<path transform="scale('+w+' 1)" d="M-12 87 L-9 -235 L-18 -305 L0 -'+h+' L18 -305 L9 -235 L12 87Z"/>',
      '<circle cy="-279" r="19"/><circle cy="77" r="17"/></g>');
  }
  art.push('<circle r="34"/><circle r="13" fill="#bc8052"/></g></svg>');
  return kit.addPicture(await sharp(Buffer.from(art.join(""))).png().toBuffer(),"lamp");
}
const dial=await dialArt();
function clock(f) {
  const mid=35.69;
  for(const [m,r,d] of [[trim,2.43,4.53],[rim,2.26,4.57],[dark,2.12,4.61],[brass,2.01,4.65],[black,1.94,4.69]])
    f.arch(m,0,mid,d,r,0,2*PI,48);
  const disk=Array.from({length:64},(_,i)=>[1.8288*cos(i*PI/32),1.8288*sin(i*PI/32)]);
  kit.picture(dial,{at:f.p},[0,mid],4.74,disk,[3.66,3.66]);
}
box(plaster,0,.13,8.42,8.42,-.62,31.87);
box(brick,0,.13,8.57,8.57,-.62,2.24);
box(brick,0,.13,8.67,8.67,31.37,39.94);
for (const [h,w,t,m] of [[4.81,8.68,.3,brick],[6.46,8.63,.32,brick],[8.9,8.66,.35,brick],
  [10.1,8.69,.31,brick],[12.13,8.66,.41,brick],[13.6,8.74,.38,trim],[14.08,8.99,.26,brick],
  [24.62,8.77,.25,trim],[30.19,8.8,.29,brick],[30.71,8.92,.38,trim],[31.26,9.24,.29,clay],
  [31.6,9.53,.23,stone],[31.83,9.76,.2,dark],[32.08,9.53,.2,rim],[32.35,9.01,.27,brick],
  [38.95,9,.22,trim],[39.36,9.22,.28,brick],[39.74,9.46,.19,rim],[39.92,9.97,.19,dark]])
  box(m,0,.13,w,w,h,h+t);
for(let j=0;j<4;j++){
  const f=face(0,.13,j*PI/2);
  for(const sign of [-1,1]){
    f.block(brick,sign*3.73,4.223,1.06,.205,.12,31.19);
    f.block(clay,sign*3.8,4.346,.29,.07,2.24,30.4);
    series(55,2.35,.51,y=>f.block(trim,sign*3.54,4.283,.95,.132,y,y+.232));
    f.block(clay,sign*3.85,4.351,.79,.26,32.1,39.62);
    f.block(trim,sign*3.85,4.515,.4,.095,32.8,38.87);
    f.block(brick,sign*1.26,4.25,.39,.18,18.3,23.32);
    f.block(brick,sign*1.45,4.25,.45,.18,25.22,29.12);
    if(j===0||j===3){
      const base=face(-sin(j*PI/2)*4.21,.13+cos(j*PI/2)*4.21,j*PI/2);
      if(j===3||sign===1) doors(base,sign*1.36,1,1.24,4.66);
      else windowBay(base,-1.36,2.25,4.65,1.3);
      if (j===3||sign===1) {
        windowBay(base,j===3?sign*1.36:0,6.53,8.91,1.22,true);
        windowBay(base,j===3?sign*1.36:0,10.15,12.09,1.22,true);
      }
    }
  }
  f.arch(brick,0,23.22,4.34,1.47);
  f.arch(shade,0,23.22,4.37,.84);
  f.arch(trim,0,23.22,4.4,1.12,.89);
  f.panel(brick,0,4.327,2.61,18.35,23.23);
  f.panel(glass,0,4.35,1.66,18.84,23.24);
  for(const i of [-1,1])f.panel(cream,i*.272,4.38,.057,18.86,23.65);
  for(const h of [19.9,21.02,22.11,23.19])f.panel(cream,0,4.39,1.67,h,h+.056);
  f.block(trim,0,4.31,3.05,.44,18.3,18.63);
  f.panel(brick,0,4.34,3.12,25.21,29.55);
  f.panel(shade,0,4.371,2.05,25.57,29.18);
  for(const x of [-.64,0,.64])f.panel(cream,x,4.409,.061,25.6,29.1);
  for(const h of [26.72,27.6,28.38])f.panel(cream,0,4.42,2,h,h+.051);
  f.block(brick,0,4.69,3.59,1.19,25.28,25.63);
  f.block(stone,0,4.7,3.72,1.23,25.58,25.72);
  for (const x of [-1.33,-.47,.47,1.33]) f.line(trim,[x,24.18,4.2],[x,25.47,5.17],.26);
  for (const y of [25.84,26.58,26.76]) f.block(black,0,5.18,3.44,.068,y,y+.061);
  series(15,-1.67,.239,x=>f.block(black,x,5.18,.048,.048,25.7,26.8));
  for(const x of [-1.67,1.67])f.line(black,[x,26.77,4.25],[x,26.77,5.18],.065);
  for(const y of [30.97,39.03])series(17,-3.98,.497,x=>f.block(trim,x,4.52,.204,.26,y,y+.27));
  clock(f);
  sign(f,j%2?"UNION STATION":"GO BY TRAIN",j%2?"neon #479fff":"neon #ffbb38");
}
skin(roof,[rect(0,.13,9.88,9.88,40.11),rect(0,.13,.81,.81,44.17)]);
for(const i of [-1,1])for(const j of [-1,1])bar(copper,[i*4.94,40.13,.13+j*4.94],[0,44.61,.13],.118);
skin(copper,[[.73,44.04],[.68,44.54],[.45,44.68],[.41,45.54],[.59,45.69],[.35,45.97],[.1,46.31]].map(([r,y])=>round(r,y,12,0,.13)));
skin(cream,[round(.104,46,10,0,.13),round(.064,55.47,10,0,.13)]);
skin(brass,[round(.102,55.4,10,0,.13),round(.067,55.5,10,0,.13)]);


// Street canopy. A sloping fascia follows the wall around the apse,
// then steps out over the bronze doors and returns to the south wing.
function porchPost(x,z,h=4.59) {
  for (const [r,l,t,m] of [[.25,-.48,.42,stone],[.184,.42,.75,black],[.108,.75,h-.46,black],[.155,h-.52,h-.19,black],[.23,h-.19,h,black]])
    skin(m,[round(r,l,8,x,z),round(r,t,8,x,z)]);
  for(const dx of [-.73,.73])bar(black,[x,h-.9,z],[x+dx,h-.04,z],.066);
}
function pendant(x,z,y){
  bar(brass,[x,y,z],[x,y-.47,z],.042);
  skin(brass,[round(.3,y-.65,10,x,z),round(.105,y-.45,10,x,z)]);
  skin(lamp,[round(.09,y-.94,10,x,z),round(.222,y-.78,10,x,z),round(.205,y-.64,10,x,z)],{base:true});
}
function sheet(a,b,c,d,m=canopy,soffit=cream,edge=dark,depth=.18) {
  const down=([x,y,z])=>[x,y-depth,z];
  quad(m,a,b,c,d);quad(soffit,...[d,c,b,a].map(down));
  [a,b,c,d].forEach((p,i,list)=>{const q=list[(i+1)%4];quad(edge,down(p),down(q),q,p);});
}
series(28,-PI/2,PI/28,(a,i)=>{
  const q=(rad,y,k=0)=>curve(hall,nose,rad,y,a+k*PI/28);
  sheet(q(14.38,4.84),q(14.38,4.84,1),q(9.49,5.76,1),q(9.49,5.76));
  bar(cap,q(14.38,4.87),q(9.49,5.78),.046);
  if(!(i%4)){const [x,,z]=q(13.65,0);porchPost(x,z,4.84);}
  if(i%4===2){const [x,,z]=q(11.91,0);pendant(x,z,5.2);}
});
sheet([-64.4,4.54,25.1],[-36.28,4.54,25.1],[-33.8,5.04,22.2],[-64.4,5.04,22.2]);
sheet([-48.8,4.54,25.1],[-35.15,4.83,28.01],[-33.8,4.98,22.23],[-36.28,4.98,22.23]);
sheet([-14.59,4.89,19.65],[-3.1,4.89,19.65],[-3.1,5.66,3.4],[-14.59,5.66,3.4]);
sheet([-3.1,4.89,19.65],[5.32,4.89,9.19],[5.32,5.66,-1.91],[-3.1,5.66,3.4]);
sheet([5.32,4.89,9.19],[17.21,4.89,9.19],[17.21,5.66,-1.9],[5.32,5.66,-1.9]);
for(const [x,z] of [[-10.31,18.95],[-4.05,18.95],[.34,13.48],[4.86,8.55],[10.64,8.55],[16.5,8.55]])porchPost(x,z,4.77);
for(const x of [-9.1,-4.21,1.18,6.57,12.08])pendant(x,6.71,4.98);
for(const z of [10.08,14.12,17.87])pendant(-8,z,5.58-.047*(z-3.4));
for(const z of [8.4,12.1,15.8,19.05])bar(dark,[-11.15,5.19-.047*(z-3.4),z],[-3.43,5.19-.047*(z-3.4),z],.16,.22);
for(const z of [10.14,14.12]){
  const f=end(-11.22);
  f.block(brass,-z,.27,3.52,.21,4.13,4.29);
  for(const dx of [-1.03,0,1.03]){
    f.block(brass,-z+dx,.29,.051,.054,1.03,2.65);
    f.block(brass,-z+dx,.282,.96,.04,3.43,3.49);
    f.block(brass,-z+dx,.295,.78,.105,.26,.4);
  }
}
series(9,-63,3.2,x=>bar(black,[x,3.61,22.27],[x,4.45,24.92],.083));

// Trackside glazed passage and the high transverse shed. Leave all five
// tracks, platforms and train paths in rails.json exactly where they are.
box(stone,-23.2,-17.86,69.9,7.15,-.61,.88);
box(glass,-23.2,-17.86,69.9,7.15,.88,3.74);
for(const y of [.92,2.94,3.59])box(cream,-23.2,-21.49,70.15,.117,y-.075,y+.065);
series(24,-58.14,3.036,x=>{
  box(stone,x,-21.5,.183,.22,.7,3.81);
  if(x<11)for(const d of [1.012,2.024])box(cream,x+d,-21.47,.071,.1,.91,3.72);
});
for(const x of [-24,-17.51,4.47])doors(back(-21.48),-x,3,1.39,3.64);
box(plaster,15.3,-16.33,7.1,4.22,-.52,3.95);
box(stone,15.3,-16.33,7.32,4.42,3.94,4.13);
pair(back(-18.44),-15,1.06,3.41,false);
sheet([-69.31,5.8,-14.2],[12.42,5.8,-14.2],[12.42,3.63,-22.96],[-69.31,3.63,-22.96]);
for(const x of [-68.4,-63.1,-58.6])box(iron,x,-21.35,.173,.21,-.5,3.96);
const shed=-24.12;
for (const s of [-1,1]) {
  const a=shed+s*9.39,l=Math.min(a,shed),r=Math.max(a,shed),h=x=>11.68-Math.abs(x-shed)*.401;
  sheet([l,h(l),-20.67],[r,h(r),-20.67],[r,h(r)-.24,-46.87],[l,h(l)-.24,-46.87],roof,iron);
  series(30,-46.82,.9,z=>bar(cap,[a,7.95+(z+21)*.009,z],[shed,11.72+(z+21)*.009,z],.057));
}
for(const z of [-21.52,-33.69,-46.02]) {
  for(const s of [-1,1]){
    const x=shed+s*8.95;
    box(iron,x,z,.34,.38,-.64,7.77);
    bar(iron,[x,6.2,z],[x-s*1.68,7.47,z],.19);
    bar(iron,[x,7.56,z],[shed,11.23,z],.205);
    series(5,0,1.79,(a,i)=>{
      const u=x-s*a, v=x-s*(a+1.79),top=7.49+(i+1)*.731;
      bar(iron,[u,7.43,z],[v,top,z],.092);
      bar(iron,[v,7.43,z],[v,top,z],.116);
    });
  }
  bar(iron,[shed-9.23,7.43,z],[shed+9.23,7.43,z],.225);
}
for(const x of [shed-8.95,shed,shed+8.95]) {
  const h=x===shed?10.99:7.53;
  bar(iron,[x,h,-46.85],[x,h,-20.8],.209);
}
for(const z of [-21.25,-46.7]) {
  const f=face(shed,z,z===-21.25?0:PI);
  tri(red,f.p(-9.15,7.67),f.p(9.15,7.67),f.p(0,11.32));
  for(let i=-8;i<=8;i++)f.block(trim,i,.03,.04,.06,7.67,11.32-Math.abs(i)*.399);
}
// Central columns follow the slight skew of the two islands. Stop at
// their mapped ends, and leave the opening beneath the high shed.
function umbrella(x0,x1,b,skew) {
  const mid=x=>b+skew*x, half=2.27, y=3.65, ridge=4.54;
  for(const s of [-1,1]){
    const v=x=>[x,y,mid(x)+s*half], top=x=>[x,ridge,mid(x)];
    const a=x0+1.92,t=x1-1.92;
    const q=[v(x0),v(x1),top(t),top(a)];
    sheet(...(s===1?q:q.reverse()),canopy,iron,cap,.104);
    bar(cap,v(x0),v(x1),.145);
  }
  for(const [x,s] of [[x0,1],[x1,-1]])tri(canopy,[x,y,mid(x)-s*half],[x,y,mid(x)+s*half],[x+s*1.92,ridge,mid(x+s*1.92)]);
  const n=Math.floor((x1-x0)/6.55);
  series(n+1,x0+1.96,(x1-x0-3.92)/n,(x,i)=>{
    const z=mid(x);
    box(stone,x,z,.56,.56,-.52,1.24);
    box(iron,x,z,.18,.205,1.15,4.41);
    for(const s of [-1,1]){
      bar(iron,[x,2.48,z],[x,3.51,z+s*2.14],.106);
      bar(iron,[x,4.39,z],[x,3.51,z+s*2.14],.092);
      bar(iron,[x,1.23,z+s*.201],[x,1.9,z],.084);
    }
    bar(iron,[x,3.51,z-2.19],[x,3.51,z+2.19],.093);
    if(i<n)box(lamp,x+1,z,.98,.17,3.81,3.915);
  });
  bar(iron,[x0+1.96,3.97,mid(x0)],[x1-1.96,3.97,mid(x1)],.16);
}
for(const [left,right,b,skew] of [[-190,147,-33.67,.0039],[-198,153,-46.33,.00355]]) {
  umbrella(left,-33.06,b,skew);umbrella(-15.16,right,b,skew);
}


// A single hull around both platforms would close the tracks to pedestrians
// and place the tour camera far away. Only enclosed rooms get solid outlines.
const spot=(x,z)=>{
  const c=cos(50*deg),s=sin(50*deg);
  return [place.center[0]+(991-x*s-z*c)/111320,place.center[1]+(108+x*c-z*s)/(111320*cos(place.center[0]*deg))].map(v=>+v.toFixed(7));
};
const rooms=[[0,.13,8.4,8.4],[hall,.65,19.3,32.3],[-49.8,-4.73,34.1,19.1],
  [-50.72,13.36,33.75,17.8],[-73,10.65,9,11],[-72.2,1.88,10.9,6.4],[-86.2,7.7,17.7,16.9],
  [3.23,-8.05,36.25,12.72],[-9.1,1.03,11.18,5.34],[22,-5.58,10.65,19.4],
  [38.38,-5.42,23.92,17],[56.1,-5.1,12,17.3],[-23.2,-17.86,69.9,7.15],
  [15.3,-16.33,7.1,4.22],[-12.92,12.1,3.4,8.4]];
const outlines=rooms.map(d=>rect(...d,0).map(([x,,z])=>spot(x,z)));
for (const [x,z,r] of [[hall,nose,radius],[43.26,3.02,5.01]]) outlines.push(
  Array.from({length:15},(_,i)=>spot(x+r*sin((i/14-.5)*PI),z+r*cos((i/14-.5)*PI)))
);
const buildingFile="buildings/"+id+".json", original=read(buildingFile);
const record="https://github.com/william-wei-zhu/opencities/blob/43d5d7edeae26f33fb85776eabebeb764878ffe6/places/us/portland/buildings/w156423744.json";
if (original.by!=="zhou-boxuan" || (original.sections && (original.sections.length!==16 || original.sections[11].top!==55.5)))
  throw Error("Reconcile the changed station contribution before replacing it.");
const scene=read("scene.json");
const previous=scene.models.find(m=>m.id===id);
if(previous ? previous.name!=="portland-union-station" || read("models/"+previous.name+".json").by!==by :
    !original.sections || scene.parts.filter(p=>p[9]===id).length!==2)
  throw Error("Reconcile station models first.");
const out=mkdtempSync(join(tmpdir(),"pearl-station-"));
try {
  const file=join(out,"station.glb");
  kit.turn(-50);
  for (const [m,points] of g.sets) if(!points.every(Number.isFinite))throw Error("Invalid coordinates in "+m);
  writeFileSync(file,kit.save());
  if(exportFile)copyFileSync(file,exportFile);
  // Stage the conversion away from the source tree. The builder cannot load
  // two sets of geometry for the same map id.
  for(const f of ["place.json","scene.json","facts.json"]) copyFileSync(join(folder,f),join(out,f));
  const model=await addLandmark(out,file,{
    id:"portland-union-station",name:original.name,building:id,at:spot(0,0),by,
    source:"https://www.openstreetmap.org/way/156423744",credit:"OpenStreetMap contributors",license:"ODbL-1.0",
    notes:"Refines zhou-boxuan’s surveyed station. Built by site/scripts/art/portland-union-station.mjs from 2019 Metro lidar, existing floor plans and historic documentation. The tower’s four dials are 12 feet across. Fixed hands, ornamental details, colors, window spacing and trusses are estimates. Canopies stop at the mapped platforms. See SOURCES.md.",
  },console.log);
  model.houses=outlines.map(outline=>({building:id,outline}));
  // Retain the survey credit, source list, height and all unrelated facts.
  if(original.sections){
    delete original.sections;
    original.facts={...original.facts,height:{value:55.5,source:record,checked:"2026-12-27"}};
    original.notes="The original 2019 scan estimate includes the flagpole. The detailed landmark now supplies the shape. The earlier sections and measurements are linked in SOURCES.md.";
    writeFileSync(join(folder,buildingFile),JSON.stringify(original,null,1)+"\n");
  }
  for(const dir of ["near","models"])mkdirSync(join(folder,dir),{recursive:true});
  for (const suffix of [".bin","-small.bin"]) {
    const f="near/"+model.id+suffix;copyFileSync(join(out,f),join(folder,f));
  }
  saveModel(folder,model);
  writeFileSync(join(folder,"scene.json"),JSON.stringify(addToScene(scene,model,place.center)));
  writeFileSync(join(folder,"place.json"),withLandmarks(readFileSync(join(out,"place.json"),"utf8"),place.landmarks));
  copyFileSync(join(out,"facts.json"),join(folder,"facts.json"));
} finally {
  rmSync(out,{recursive:true});
}
