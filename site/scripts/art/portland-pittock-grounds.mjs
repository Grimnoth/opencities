// From the repo root: node site/scripts/art/portland-pittock-grounds.mjs
// Build the house first. Run with Python 3, Shapely 2.1 and NumPy on PATH.
// The two-metre samples and OSM lines are local to the house (see SOURCES.md).
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import sharp from 'sharp';
import { checkModel, outlinesOf } from '../../../packages/opencities/src/check.mjs';
import { groundFrom } from '../../../packages/opencities/src/builder/bridges.mjs';
import { lightShape, packNear, sheetOf, soup } from '../../../packages/opencities/src/builder/detail.mjs';
import { addToScene, saveModel } from '../../../packages/opencities/src/builder/landmark.mjs';
import { withLandmarks } from '../../../packages/opencities/src/builder/tour.mjs';
import { withShape } from '../../../packages/opencities/src/engine/tree-shapes.mjs';

const local = file => new URL(file, import.meta.url);
const root = local('../../../places/us/portland/').pathname;
const read = file => JSON.parse(readFileSync(join(root,file),'utf8'));
const scene=read('scene.json'), place=read('place.json'), facts=read('facts.json');
const id='pittock-grounds', building='w130708133', name='Pittock Acres Park';
const source='https://www.openstreetmap.org/way/130708133';
const { fine, paths }=JSON.parse(readFileSync(local('portland-pittock-survey.json')));
const plan=JSON.parse(execFileSync('python3',[local('portland-pittock-plan.py').pathname],{maxBuffer:8e6}));
const { cos, sin, PI, hypot, min, max, ceil, round, floor, sqrt }=Math;
const east=-2986, north=580, at=[45.52521,-122.716283];
assert.deepEqual(place.center,[45.52,-122.678]);
assert.equal(scene.hills.half,6300);
assert.equal(scene.hills.across,395);
const mansion=scene.models.find(m=>m.id==='w73908289');
assert.equal(mansion.foot,2828);
assert.deepEqual(mansion.near,[east*10,north*10]);
if(scene.hills.fine)assert.deepEqual(scene.hills.fine,fine,'Check for another terrain refinement.');
scene.hills.fine=fine;
const smooth=groundFrom(scene.hills), mesh=groundFrom(scene.hills,true);
const height=([x,y])=>mesh([(x+east)*2,(y+north)*2]);
const foot=round(10*smooth([(at[1]-place.center[1])*222640*cos(place.center[0]*PI/180),(at[0]-place.center[0])*222640]))/10;
assert.equal(foot,282.8);
let seed=1914;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const pick=items=>items[floor(random()*items.length)];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const add=(p,v)=>p.map((n,i)=>n+v[i]);
const sub=(p,v)=>p.map((n,i)=>n-v[i]);
const scale=(p,t)=>p.map(v=>v*t);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const unit=p=>scale(p,1/(hypot(...p)||1));
const up=[0,0,1], lift=(p,z)=>[p[0],p[1],z];
const near=soup(), far=soup();
// Reserve phone detail for the visitor's line of sight. The automatic
// reduction of dense blooms can otherwise take the slats off the benches.
const mobile=soup();
let dest=near, includeOnPhone=true;
function triangle(color,a,b,c,kind=7,uv=null,picture=0,normals=null) {
  const n=unit(cross(sub(b,a),sub(c,a)));
  if(hypot(...n)<.9)return;
  for(const target of dest===near&&includeOnPhone?[near,mobile]:[dest]){
    for(const [i,[x,y,z]] of [a,b,c].entries()){
      const [dx,dy,dz]=normals?normals[i]:n;
      target.position.push(x,z-foot,-y);
      target.normal.push(dx,dz,-dy);
      target.color.push(uv?0xffffff:color);
      target.uv.push(...(uv?uv[i]:[0,0]));
    }
    target.kind.push(uv?11:kind);
    target.under.push(kind);target.picture.push(picture);target.flat.push(color);
  }
}
function quad(m,a,b,c,d,k){
  triangle(m,a,b,c,k);triangle(m,a,c,d,k);
}
function beam(color,a,b,width,depth=width,k=7){
  const u=unit(sub(b,a)), v=scale(unit(cross(Math.abs(u[2])>.9999?[1,0,0]:up,u)),width/2);
  const w=scale(unit(cross(u,v)),depth/2);
  const ring=p=>[add(v,w),sub(w,v),scale(add(v,w),-1),sub(v,w)].map(q=>add(q,p));
  const l=ring(a),r=ring(b);
  quad(color,...l.slice().reverse(),k);quad(color,...r,k);
  for(let j=0;j<4;j++){const i=(j+1)%4;quad(color,l[j],l[i],r[i],r[j],k)}
}

// Procedural aggregate, turf and bark. Pixel values have no source imagery.
const materials={paving:[0x646469,5],stone:[0xb1a999,3],slab:[0xaaa599,3],grass:[0x698741,9],mulch:[0x664737,4]};
const pictures=[];
for(const [type,[color]] of Object.entries(materials)){
  const w=type==='grass'||type==='mulch'?512:320;
  const pixels=Buffer.alloc(w*w*3);
  const fields=[3,8,21,54].map(n=>Array.from({length:n*n},()=>random()-.5));
  function noise(field,x,y){
    const n=sqrt(field.length),i=floor(x*=n),j=floor(y*=n);
    const sample=(i,j)=>field[(j%n)*n+i%n];
    const row=l=>sample(i,l)*(1-x+i)+sample(i+1,l)*(x-i);
    return row(j)*(1-y+j)+row(j+1)*(y-j);
  }
  for(let i=0;i<w*w;i++){
    const x=i%w/w,y=floor(i/w)/w,grass=type==='grass',bark=type==='mulch';
    const f=fields.reduce((s,g)=>s+noise(g,x,y),0);
    const shade=(random()-.5)*(grass?49:bark?66:25)+f*(grass?23:bark?19:8)
      +(grass?4*sin((2*x+y)*2*PI):0)+(bark&&random()<.06?34:0);
    for(let j=0;j<3;j++)pixels[i*3+j]=min(255,max(0,((color>>(16-8*j))&255)+shade));
  }
  pictures.push({w,h:w,data:await sharp(pixels,{raw:{width:w,height:w,channels:3}}).png().toBuffer()});
}
const normal=([x,y])=>unit([height([x-.9,y])-height([x+.9,y]),height([x,y-.9])-height([x,y+.9]),1.8]);
for (const [i,[type,tris]] of Object.entries(plan.ground).entries()){
  const [m,size]=materials[type];
  for(const tri of tris){
    const pts=tri.map(p=>lift(p,height(p)+.064));
    if(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))[2]<0)pts.reverse();
    const uv=pts.map(([x,y])=>[(x+74)/size,(y+71)/size]);
    const offset=[0,1].map(j=>floor(min(...uv.map(p=>p[j]))));
    triangle(m,...pts,7,uv.map(p=>sub(p,offset)),i,pts.map(normal));
  }
}

// The clipped greens below the veranda, taller loose shrubs in the border,
// and small groups of blossoms in the exposed parts of each crown.
function crown(x,y,z,r,h,m,n=7){
  const phase=random()*PI, bottom=[x,y,z-h*.85],top=[x+r*.11,y-r*.13,z+h];
  const ring=(w,b)=>Array.from({length:n},(_,i)=>{
    const a=phase+i*2*PI/n,d=w*r*(.83+.29*random());
    return [x+cos(a)*d,y+sin(a)*d,z+(b+random()*.24-.12)*h];
  });
  const a=ring(.98,-.18),b=ring(.77,.56);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const norm=p=>unit([(p[0]-x)/r,(p[1]-y)/r,(p[2]-z)/h]);
    const soft=(...q)=>triangle(m,...q,7,null,0,q.map(norm));
    soft(bottom,a[j],a[i]);soft(a[i],a[j],b[j]);soft(a[i],b[j],b[i]);soft(b[i],b[j],top);
  }
}
const leaves=[0x455e34,0x3b5836,0x374f39,0x657d36,0x566d3a,0x3b624a,0x6f7f3e,0x617950];
const petals=[0xe9aeab,0xdd737c,0xc75470,0xf1e5c8,0xb5aad4,0xf6cb93];
function shrub(x,y,w,h){
  const base=height([x,y])+.04, green=pick(leaves),flower=petals[Math.abs(floor(x/3.4)+floor(y/4.8))%petals.length];
  const floral=random()<.48 || (x<19&&x>0&&y>4);
  crown(x,y,base+h*.34,w*1.09,h*.73,green,6);
  for(let k=0;k<3;k++){
    const a=(random()*.4+k)*PI*2/3,r=w*(.48+random()*.18);
    const u=x+cos(a)*r,v=y+sin(a)*r,top=base+h*(.62+random()*.43);
    includeOnPhone=k===1;
    crown(u,v,base+h*.42,w*.62,top-base-h*.32,k===1?pick(leaves):green,5);
    if(floral) for(let j=0;j<5;j++){
      includeOnPhone=j<2;
      const t=random()*2*PI,d=w*random()*.33;
      const e=u+cos(t)*d,f=v+sin(t)*d,g=top+h*.119-d*.32,r=min(.155,w*.22)*(.77+.48*random());
      const bud=[e,f,g+r*.75],rim=Array.from({length:5},(_,l)=>[e+r*cos(t+l*1.257),f+r*sin(t+l*1.257),g+random()*.055]);
      for(let l=0;l<5;l++)triangle(l%2?flower:flower+0x080502,bud,rim[l],rim[(l+1)%5]);
    }
  }
  includeOnPhone=true;
}
for(const b of plan.shrubs)shrub(...b);
// Two rows of low blossoms between the clipped shrubs at the terrace.
for(const [x,y,w,h] of [[11.7,13.4,.67,1.05],[9.8,15.4,.81,1.09],[8.5,16.1,.64,.96],[5.8,16.3,.72,1.12],[2,16.9,.64,1.04],[16.8,3.4,.66,1.05],[17.3,.9,.7,1.28],[17,-2,.76,.8]])shrub(x,y,w,h);
const dark=0x34433a, wood=0xa5825a, iron=0x293632;
function frame(x,y,a){
  const t=a*PI/180,z=height([x,y])+.072;
  return (u,d,h)=>[x+cos(t)*u-sin(t)*d,y+sin(t)*u+cos(t)*d,z+h];
}
// Weathered dark enamel for the slender furniture frames. Retain the
// painted faces on phones, where simplification can break a metal stay.
const paint=mobile.kind.length;
// The slatted park seat uses the open Portland Station forecourt pattern.
// The two picnic table tops follow the long axis of the survey clusters.
// All joinery, colors and the tilt of the three mapped boards are estimates.
function bench(x,y,a){
  const p=frame(x,y,a);
  for(const i of [-.83,.83]){
    beam(iron,p(i,-.21,-.22),p(i,-.16,.42),.073);
    beam(iron,p(i,.21,-.22),p(i,.29,.95),.072);
    beam(iron,p(i,.22,.408),p(i,-.25,.408),.065);
    beam(iron,p(i,.26,.674),p(i,-.143,.674),.053);
    beam(iron,p(i,-.143,.674),p(i,-.22,.583),.053);
    beam(iron,p(i,-.22,.583),p(i,-.22,.458),.051);
  }
  for(let j=0;j<5;j++){
    const slat=(d,h,w,t)=>beam(wood,p(-1.04,d,h),p(1.04,d,h),w,t);
    slat(.175-j*.095,.47,.077,.055);
    slat(.204+.019*j,.567+.087*j,.055,.071);
  }
}
for(const b of [[74.81,18.51,30],[70.86,16.45,30],[74.81,32.56,94],
                [67.65,43.97,0],[43.87,3.56,223]])bench(...b);
for(const y of [36.21,32.55]){
  const p=frame(84.82,y,90);
  for(const i of [-.77,.77]){
    for(const side of [-1,1])beam(iron,p(i,side*.72,-.22),p(i,side*.18,.72),.08);
    beam(iron,p(i,-.8,.37),p(i,.8,.37),.08);
    beam(iron,p(i,-.38,.69),p(i,.38,.69),.07);
  }
  for(const d of [-.72,-.57,.57,.72])beam(0x627058,p(-1.17,d,.435),p(1.17,d,.435),.14,.06);
  for(let j=-2;j<=2;j++)beam(0x58674e,p(-1.17,j*.15,.74),p(1.17,j*.15,.74),.14,.06);
}
function board(x,y,a){
  const p=frame(x,y,a);
  for(const i of [-.36,.36])beam(iron,p(i,0,-.39),p(i,0,.91),.066);
  beam(dark,p(-.68,0,.9),p(.68,0,.9),.5,.06);
  const panel=(x,y)=>p(x,y,1.015+y*.34);
  quad(0xddd4b6,panel(-.635,-.22),panel(.635,-.22),panel(.635,.22),panel(-.635,.22));
  for(const [l,r] of [[-.64,.64],[-.64,-.64],[.64,.64]])
    beam(dark,panel(l,-.225),panel(r,l===r ? .225 : -.225),.03,.045);
  beam(dark,panel(-.64,.22),panel(.64,.22),.036,.048);
  for(const i of [-.36,.36])beam(iron,p(i,0,.83),panel(i,.18),.04);
}
board(95.59,37.96,-90);
board(2.31,23.16,5);
board(73.88,36.28,100);
const enamel=Buffer.alloc(64*64*3);
for(let i=0;i<4096;i++){
  const t=3*sin(i*7.614)+4*cos(i*.098);
  enamel.set([41+t,54+t,50+t],3*i);
}
for(let i=paint;i<mobile.kind.length;i++){
  if(mobile.flat[i]!==iron)continue;
  mobile.kind[i]=11;
  mobile.picture[i]=pictures.length;
  mobile.color.fill(0xffffff,i*3,i*3+3);
  for(let j=0;j<3;j++){
    const [x,z,y]=mobile.position.slice(i*9+j*3,i*9+j*3+3);
    mobile.uv[i*6+j*2]=.5+.082*(x%4);
    mobile.uv[i*6+j*2+1]=.5+.04*(z+y%4);
  }
}
// A low crown about 4 m across in the scan. The branches are illustrative.
{
  const p=frame(70,27.8,0), bark=0x534134;
  beam(bark,p(0,0,-.38),p(0,0,1.55),.36,.32);
  for(let j=0;j<7;j++){
    const a=j*2.4,r=1.1+random()*.5;
    const top=p(r*cos(a),r*sin(a),2.9+random()*1.2);
    beam(bark,p(0,0,1.05),top,.13);
    crown(...top,1.04,1.1,pick(leaves),8);
  }
  crown(...p(0,0,4),1.3,1.07,pick(leaves),8);
}
function fence(points,high){
  let prev;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],n=ceil(hypot(...sub(a,b))/2.35);
    for(let j=i===1?0:1;j<=n;j++){
      const p=mix(a,b,j/n),h=height(p),t=lift(p,h+high);
      beam(iron,lift(p,h-.42),t,.066);
      if(prev){
        beam(iron,prev,t,.054);
        // The scan gives the outer line, too sparse to resolve the infill.
        if(p[0]>90)beam(iron,add(prev,[0,0,-high*.45]),add(t,[0,0,-high*.45]),.024);
        beam(iron,add(prev,[0,0,-high+.22]),add(t,[0,0,-high+.22]),.028);
      }
      prev=t;
    }
  }
}
fence([[68,45.1],[80,46.4],[90,46],[95.7,43.1],[96.54,40.8],[96.45,32.4],[95.3,29.3],[89,25.6],[80,21.5],[72.4,17.4],[57,8.6],[44,-1.9],[32,-14.1],[23,-27.8]],1.06);
fence([[-10.3,15.1],[-6.6,19.4],[-1.5,22.45],[4,23.45],[11,23.3],[19,22.42],[25,22.9],[32,26.2],[49,37.3]],.95);
// Short straight runs between the two turns of the lower stair. Set each
// tread across grade, including both edges on the steep cross-slope.
// The engine follows smooth floor strips through the actual treads.
// Use the house generator's 19.68 degree frame and its 0.65 m correction.
const strip=(points,width=2.04)=>[width,...points.flatMap(([x,y,h])=>[(east+x)*2,(north+y)*2,h*2].map(v=>round(v*1000)/1000))];
const axis=(45-19.68)*PI/180;
const veranda=(u,d,h)=>[.275*(cos(19.68*PI/180)-sin(19.68*PI/180))+d*cos(axis)-u*sin(axis),
  -.275*(sin(19.68*PI/180)+cos(19.68*PI/180))+d*sin(axis)+u*cos(axis),h];
// Follow the terrace rim around both turrets in the mansion's unrotated plan.
// The walking surface extends 0.8 m past each side of a strip. Keep the
// 1.8 m radius inside the first riser at d=15.35, including the round bends.
const bearing=19.68*PI/180;
const wing=points=>points.map(([x,y])=>[x*cos(bearing)+y*sin(bearing),y*cos(bearing)-x*sin(bearing),284.19]);
// Follow the middle pier between the curved flights. Leave a millimetre at
// the thresholds for rounding when the coordinates are packed.
const threshold=15.35-1.8-.001;
const landing=(u,d=threshold)=>veranda(u,d,284.19);
const terrace=strip([
  ...wing([[11.66,-8.54],[13.01,-8.73],[12.47,-7.64],[12.47,-1.51],[13.67,-.88],
    [14.54,.16],[14.57,.83],[14.36,1.22],[14.56,1.62],[13.93,2.73],[12.42,3.67],
    [10.55,4.25],[12.42,4.7],[12.42,6.15]]),
  landing(-3.68,13.72),landing(-2.84,13.52),landing(-2.4),landing(-1.16),landing(-.86,13.46),
  landing(0,13.84),
  landing(.86,13.46),landing(1.16),landing(2.4),landing(2.84,13.52),landing(3.68,13.68),
  ...wing([[6.95,12.08],[5.65,12.08],[4.85,10.14],[4.15,12.12],[3.3,13.37],[1.91,14.14],
    [1.58,13.93],[1.04,14.14],[0,13.78],[-1.01,12.04],[-6.96,12.08],[-7.01,11.48]])
],2);
function flight(side,original=false){
  const turn=[veranda(side*1.87,13.94,284.19),veranda(side*1.87,15.02,284.19)];
  for(let j=0;j<=4;j++){
    const t=PI/2-.2*j;
    // Descend from the actual threshold to the landing in four equal rises.
    const h=original ? 284.13-.15*j : 284.19-(284.19-283.56)*j/4;
    turn.push(veranda(side*1.87*sin(t),15.35+1.87*cos(t),h));
  }
  // Fan the two runs out to the shoulders. Continue past the toe so a
  // rounded end cannot hold the walker above the last risers.
  if(original)turn.push(veranda(side*.82,17.31,283.56),veranda(side*.48,17.55,283.56),
    veranda(side*.48,17.99,283.56),veranda(side*.48,19.46,282.80),veranda(side*.48,20.03,282.73));
  else turn.push(veranda(side*1.32,17.65,283.56),veranda(side*1.56,19.10,282.80),veranda(side*1.56,19.9,282.67));
  return strip(turn);
}
const fan=width=>strip([veranda(0,17.53,283.56),veranda(0,17.99,283.56),veranda(0,19.46,282.80),veranda(0,20.03,282.73)],width);
const lower=[];
const steps=paths.w233466330;
for(let i=1;i<steps.length;i++){
  const a=steps[i-1],b=steps[i],v=sub(b,a),n=ceil(hypot(...v)/.38);
  const edge=scale(unit([-v[1],v[0]]),.92);
  let prev;
  for(let j=0;j<=n;j++){
    const p=mix(a,b,j/n),high=max(...[-1,0,1].map(k=>height(add(p,scale(edge,k)))));
    const fade=min(1,hypot(...sub(p,steps[0]))/1.8,hypot(...sub(p,steps.at(-1)))/2);
    const h=height(p)+(high-height(p))*fade+.082;
    if(i===1||j)lower.push(lift(p,h));
    const rail=lift(add(p,edge),h+.84);
    if(prev)beam(dark,prev,rail,.06);
    prev=rail;
    if(j%3===0||j===n)beam(dark,add(rail,[0,0,-1.26]),rail,.05);
    if(j===n)continue;
    const q=mix(a,b,(j+.5)/n);
    beam(0xaca699,lift(sub(q,edge),h-.38),lift(add(q,edge),h-.38),hypot(...v)/n+.015,.76,1);
  }
}
const floors=[terrace,flight(-1),flight(1),fan(2),strip(lower)];
// Upgrade only the exact five strips from #1292, in place. Preserve all
// other floors and reject conflicting edits on subsequent runs.
const own=f=>f[1]/2-east>-35&&f[1]/2-east<27&&Math.abs(f[2]/2-north)<50;
const previous=scene.floors.filter(own);
const oldVeranda=strip([veranda(-3.6,13.91,284.19),veranda(3.6,13.91,284.19)],2.13);
if(!previous.length)scene.floors.push(...floors);
else if(isDeepStrictEqual(previous,[oldVeranda,flight(-1,true),flight(1,true),fan(3.5),strip(lower)]))
  previous.forEach((f,i)=>{scene.floors[scene.floors.indexOf(f)]=floors[i]});
else assert.deepEqual(previous,floors,'Reconcile other floor strips at Pittock.');
// The distant model is only the information panel. It can't cover the
// mansion or turn its paths into a solid collision box.
dest=far;
board(95.59,37.96,-90);
const model={id,name,building,by:'modeselektr',at,source,license:'ODbL-1.0',near:true,partly:true,open:true,
  terrainFit:true,replaces:[],notes:'Pittock garden and overlook from OpenStreetMap paths, 2019 Metro laser survey and mapped amenities. Paths follow the refined ground. Estimated widths, plantings, retaining edges, stairs, furnishings and colors. See SOURCES.md and site/scripts/art/portland-pittock-grounds.mjs.',
  ...await lightShape(far)};
const outlines=outlinesOf(scene);outlines.set(building,[]);
const bad=checkModel(model,id+'.json',{center:place.center,reach:scene.reach,outlines});
if(bad.length)throw Error(bad.join('\n'));
const data=addToScene(scene,model,place.center);
assert.deepEqual(data.buildings,scene.buildings);
assert.deepEqual(data.models.find(m=>m.id===mansion.id),mansion);
assert.equal(data.models.find(m=>m.id===building).open,true);
assert(near.position.every(Number.isFinite));
const textures=await sheetOf(pictures);
const {full,faces}=await packNear(near,textures);
const enamelTile={w:64,h:64,data:await sharp(enamel,{raw:{width:64,height:64,channels:3}}).png().toBuffer()};
const {small,smallFaces}=await packNear(mobile,await sheetOf([...pictures,enamelTile]));
assert(smallFaces<=45000 && small.length<=580*1024);
// Reuse misplaced trees' slots so the rest of the city's tree variations
// keep the same array indices. Additional surveyed crowns are appended.
const forest=readFileSync(join(root,'trees.bin'));
const trees=new Int16Array(forest.buffer.slice(forest.byteOffset,forest.byteOffset+forest.length));
const displaced=[[40.5,16.5],[66,33.5],[64,25],[80.5,24],[-31.5,-6],[-39.5,-12],[-40,-7],[41,23.5],[71,30.5],[-18.5,7.5]];
let inserted=0,reused=0;
const added=[];
for(const [x,y,h,s] of plan.trees){
  const tree=[(x+east)*2,(y+north)*2,withShape(h*10,s)];
  const old=displaced[inserted++];
  let found=false;
  for(let i=0;i<trees.length;i+=3){
    if(trees[i]===tree[0]&&trees[i+1]===tree[1]){trees.set(tree,i);found=true;break}
    if(old&&trees[i]/2-east===old[0]&&trees[i+1]/2-north===old[1]){
      trees.set(tree,i);found=true;reused++;break;
    }
  }
  if(!found)added.push(...tree);
}
assert(!reused||reused===displaced.length);
place.counts.trees=(trees.length+added.length)/3;
if(!place.sources.some(q=>q.url===source))
  place.sources.push({name:'OpenStreetMap contributors',license:model.license,url:source,used:'Pittock Acres Park paths, lawn and viewpoint'});
facts[building]??={name};
saveModel(root,model);
const save=(file,data)=>writeFileSync(join(root,file),data);
save('near/'+id+'.bin',full);save('near/'+id+'-small.bin',small);
save('scene.json',JSON.stringify(data));
save('trees.bin',Buffer.concat([Buffer.from(trees.buffer),Buffer.from(Int16Array.from(added).buffer)]));
save('facts.json','{\n'+Object.entries(facts).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
// Preserve the compact Pioneer Square floor coordinates on a Pittock rebuild.
if(!isDeepStrictEqual(place,read('place.json')))
  save('place.json',withLandmarks(JSON.stringify(place,null,2)+'\n',place.landmarks));
console.log({faces,smallFaces,desktop:full.length,phone:small.length,foot,viewpoint:height([95.55,35.87]),areas:plan.areas,shrubs:plan.shrubs.length,reused,added:added.length/3});
