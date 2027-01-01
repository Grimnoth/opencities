// node site/scripts/art/portland-powells.mjs places/us/portland
// Rebuild only the two entrances. The four building shapes live in
// buildings/w681305111.json through w681305114.json. See SOURCES.md.
// Coordinates are metres east and north from the map center, heights NAVD88.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Vector3} from 'three';

const folder=process.argv[2];
assert(folder,'Provide the Portland place folder.');
const read=file=>JSON.parse(readFileSync(join(folder,file),'utf8'));
const place=read('place.json'),scene=read('scene.json');
assert.equal(place.id,'us/portland');
assert.deepEqual(place.center,[45.52,-122.678]);
const ring=id=>scene.buildings.find(b=>b[0]===id)?.slice(2);
assert.deepEqual(ring('w681305114'),[-566,681,-506,683,-507,744,-568,742]);
assert.deepEqual(ring('w681305112'),[-568,742,-569,804,-630,803,-628,740]);

// The open surfaces have no pick target of their own. The sections behind
// them keep the original roof IDs and stop a walker at each pair of doors.
const se=(x,y)=>[-283+x*30/30.2-(1-.5*x/30.2)*y/30.5,340.5+x/30.2+y];
const nw=(x,y)=>[-315+x+y/30.5,401.5+.5*x/30.5-(31.5-.5*x/30.5)*y/30.5];
function kit(project,foot,name){
  const corners=[],byMaterial=new Map(),points=new Map(),previous=[0,0,0];
  function vertex([x,y,h]){
    const [east,north]=project(x,y);
    // Keep mm precision at the treads and rail bends. The scene stores decimetres.
    const p=[east,h,north].map(n=>Math.round(n*1000)),key=p.join('/');
    if(!points.has(key)){
      points.set(key,corners.length/3);
      for(let j=0;j<3;j++){corners.push((p[j]-previous[j])/100);previous[j]=p[j]}
    }
    return points.get(key);
  }
  function quad(color,a,b,c,d,kind='plain'){
    const key=color+kind;
    if(!byMaterial.has(key))byMaterial.set(key,[color,kind]);
    const ids=[a,b,c,d].map(vertex);
    if(project===nw)ids.reverse();
    const [i,j,k,l]=ids;
    byMaterial.get(key).push(i,j,k,i,k,l);
  }
  // Extrude a flat or sloped polygon with a continuous soffit.
  function prism(poly,base,top,side,cap=side,under=side){
    const layer=f=>poly.map(([x,y])=>[x,y,typeof f==='number'?f:f(x,y)]);
    const lo=layer(base),hi=layer(top);
    assert(hi.every((v,i)=>v[2]>lo[i][2]));
    quad(cap,...hi);quad(under,...lo.toReversed());
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(side,lo[i],lo[j],hi[j],hi[i]);
    }
  }
  function box(l,b,r,t,...args){prism([[l,b],[r,b],[r,t],[l,t]],...args)}
  // Round steel rail. A mitred change of direction keeps the two runs joined.
  function bar(path,r,color){
    const v=path.map(p=>new Vector3(...p)),n=6;
    const slices=v.map((a,i)=>{
      const tangent=v[Math.min(v.length-1,i+1)].clone().sub(v[Math.max(0,i-1)]).normalize();
      const left=new Vector3(0,1,0),other=tangent.clone().cross(left).normalize();
      return Array.from({length:n},(_,k)=>{
        const theta=2*Math.PI*k/n;
        return a.clone().addScaledVector(left,r*Math.cos(theta)).addScaledVector(other,r*Math.sin(theta)).toArray();
      });
    });
    for(let i=1;i<v.length;i++)for(let j=0;j<n;j++){
      const l=slices[i-1],h=slices[i],k=(j+1)%n;
      quad(color,l[j],l[k],h[k],h[j]);
    }
  }
  function finish(){
    const faces=[...byMaterial.values()];
    console.log(name,points.size,'vertices,',faces.reduce((s,f)=>s+(f.length-2)/3,0),'triangles');
    return {name,open:true,foot:Math.round(foot*10),corners,faces};
  }
  return {box,prism,bar,quad,finish};
}

function approaches(){
  const {box,bar,finish}=kit(se,16.49,'portland-powells-steps');
  const top=17.05,concrete='#cbbfb0',face='#a3978e',trim='#968a80',rail='#c8c3b7';
  // Burnside meets the higher west end of the pavement. The exact grade
  // under the canopy is an estimate. Leave the landing level at the doors.
  const rise=x=>16.91+.14*Math.max(0,Math.min(1,(x-20.86)/(22.52-20.86)));
  box(19.085,.018,20.86,3.89,16.63,16.91,face,concrete);
  box(20.86,.018,22.52,3.89,16.62,rise,face,concrete);
  box(22.52,.018,29.12,3.89,16.37,top,face,concrete);
  // Plain threshold at the two door leaves.
  box(21.88,3.48,25.66,3.86,16.73,17.064,'#79716a','#a4a19d');
  // Three concrete risers approach from 10th, with the landing as the
  // highest tread. The first riser follows the falling sidewalk.
  const y0=.445,y1=3.72;
  for(const [x0,x1,h] of [[29.12,29.55,16.90],[29.55,29.98,16.75]]){
    box(x0,y0,x1,y1,16.4,h,face,concrete);
  }
  for(const [x,h] of [[29.12,top],[29.55,16.90],[29.98,16.75]]){
    box(x-.029,y0,x+.014,y1,h-.038,h+.002,trim,'#ddd1bc');
  }
  // Return wall under the window on the north side of the flight.
  box(27.76,3.72,30.15,7.05,16.33,17.075,'#908b85','#b9b2a8');
  box(29.13,.036,29.71,.444,16.4,16.77,'#8a837c','#aeaaa3');
  // Handrails flank the steps. The Burnside side stops short of the western
  // approach and the inner rail returns along the landing near the window.
  for(const [y,start] of [[.54,24.74],[3.556,26.47]]){
    const end=y<1?29.935:30.085;
    bar([[start,y,top+.80],[start,y,top+.875],[start+.015,y,top+.91],
         [start+.055,y,top+.925],[28.91,y,top+.925],[29.00,y,top+.91],
         [end-.028,y,17.58],[end,y,17.56],[end,y,17.505]],.029,rail);
    for(const x of (y<1?[start,26.81,28.925]:[start,28.925])){
      bar([[x,y,top-.01],[x,y,top+.897]],.024,rail);
      box(x-.046,y-.046,x+.046,y+.046,top,top+.025,'#716e6b');
    }
    bar([[end,y,16.50],[end,y,17.536]],.025,rail);
  }
  // A walkable surface is separate from the canopy. The engine tests
  // buildings against the highest roof over a point, even under an overhang.
  // Floor lines have round end caps padded by 0.8 m. Keep them inside
  // the threshold and the east stair line. Their ends soften the step edges.
  const deck=(...v)=>[2.06,...v.flatMap(([x,y,h])=>[...se(x,y),h].map(n=>+(2*n).toFixed(5)))];
  const floors=[
    deck([20.94,1.947,16.885],[22.52,1.947,top],[27.286,1.947,top]),
    deck([27.36,1.947,16.9],[27.717,1.947,16.9]),
    deck([27.79,1.947,16.75],[28.15,1.947,16.75])];


  // A simple unlettered awning over the diagonal doorway at 11th and Couch.
  // The two fabric planes meet at a single hip. A level valance, a narrow
  // frame and an exposed underside replace the default tile material.
  const back=kit(nw,16.8,'portland-powells-awning'),edge='#ae3832',cloth='#ba5148',dark='#742c2d';
  for(const flip of [false,true]){
    const shape=[[.04,.04],[7.65,.04],[7.30,1.46],[1.46,1.46]];
    if(flip)shape.forEach(p=>p.reverse());
    if(flip)shape.reverse();
    const h=(x,y)=>20.39+.63*((flip?x:y)-.04);
    back.prism(shape,(x,y)=>h(x,y)-.075,h,dark,cloth,dark);
    const rail=(a,b,c,d,...args)=>flip?back.box(b,a,d,c,...args):back.box(a,b,c,d,...args);
    rail(.026,.022,7.66,.116,20.117,20.394,edge);
    rail(.08,.08,7.62,.14,20.075,20.134,dark);

  }
  return {floors,models:[finish(),back.finish()]};
}

// Approximate unlettered corner housing measured in the 2019 point cloud.
function marquee(){
  const corner=[-253,341.5]; // SE corner of the original map polygon
  const xDir=[30/Math.hypot(30,1),1/Math.hypot(30,1)], yDir=[-.5/Math.hypot(.5,30.5),30.5/Math.hypot(.5,30.5)];
  const {width,depth,height,offset,low}={width:10.4,depth:9.9,height:2.5,offset:.25,low:20.60};
  const hi=height+low;
  const frame='#262930',cap='#43474c',shade='#353638',paper='#fff9df';
  // u west along Burnside, v north along 10th, both measured from the outer mitre.

  const project=(u,v)=>corner.map((c,j)=>c+(offset-u)*xDir[j]+(v-offset)*yDir[j]);
  const {quad,finish}=kit(project,16.69,'portland-powells-fascia');
  // Mitred, shallow cases. Both visible planes meet on the original corner bisector.
  // Draw only the outward surfaces and underside. One warm white sheet per face.
  for(const [east,length] of [[false,width],[true,depth]]){
   function surface(points,paint,kind){
    const oriented=east?points.map(([u,v,z])=>[v,u,z]):points.toReversed();
    quad(paint,...oriented,kind);
   }
   function front(a,b,x,l,h,color,kind){
    surface([[a,x,l],[b,x,l],[b,x,h],[a,x,h]],color,kind);
   }
   const d=.32, lip=.065, inset=.032;
   surface([[0,0,hi],[length,0,hi],[length,d,hi],[d,d,hi]],cap);
   surface([[d,d,low],[length,d,low],[length,0,low],[0,0,low]],shade);
   surface([[length,0,low],[length,d,low],[length,d,hi],[length,0,hi]],frame);
   front(length,d,d,low,hi,shade);
   front(0,length,0,low,low+lip,frame);
   front(0,length,0,hi-lip,hi,frame);
   front(0,lip,0,low+lip,hi-lip,frame);
   front(length-lip,length,0,low+lip,hi-lip,frame);
   const u=length-lip;
   surface([[lip,0,low+lip],[u,0,low+lip],[u,inset,low+lip],[lip,inset,low+lip]],cap);
   surface([[lip,inset,hi-lip],[u,inset,hi-lip],[u,0,hi-lip],[lip,0,hi-lip]],shade);
   surface([[lip,0,low+lip],[lip,inset,low+lip],[lip,inset,hi-lip],[lip,0,hi-lip]],shade);
   surface([[u,inset,low+lip],[u,0,low+lip],[u,0,hi-lip],[u,inset,hi-lip]],shade);
   front(lip,u,inset,low+lip,hi-lip,paper,'lit');
  }
  return finish();
}

const {models,floors}=approaches();
models.push(marquee());
// Keep other model and floor records in their original order on reruns.
const names=new Set(models.map(m=>m.name)), own=new Set(floors.map(line=>JSON.stringify(line)));
scene.models=[...(scene.models??[]).filter(m=>!names.has(m.name)),...models];
scene.floors=[...(scene.floors??[]).filter(d=>!own.has(JSON.stringify(d))),...floors];
writeFileSync(join(folder,'scene.json'),JSON.stringify(scene));
