// Station coordinates and absolute elevations match portland-station-annex.mjs.
// Existing-condition plan 4.2-1, figures 28, 29, 50 and 60 of the eligibility
// study, and the 2019 Metro point cloud. See Portland's SOURCES.md.
import {ShapeUtils,Vector2} from "three";
import {round} from "./tools.mjs";

export function forecourt(g,grade) {
  const {quad,tri,box,bar,skin}=g, {PI,cos,sin,hypot}=Math;
  const concrete="stone #b7af9d",curb="stone #cebfaa",paver="stone #ac9380",
    walk="stone #c5b7a4",pale="paint #f4e8c3",ash="stone #646566",joint="stone #776e60",
    yellow="paint #edbb43",iron="metal #253832",green="paint #345047",glow="lamp #ffe3af",
    slat="paint #ae6a37",turf="dull #74874f",earth="dull #5c4432",bark="dull #584632";
  let seed=1896;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const times=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
  const polar=(x,z,r,a)=>[x+r*sin(a),z+r*cos(a)];
  const arc=(x,z,r,a,b,n)=>Array.from({length:n+1},(_,i)=>polar(x,z,r,a+(b-a)*i/n));
  const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
  const length=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const at=([x,z],h)=>[x,grade(x,z)+h,z];
  const loop=pts=>[...pts,pts[0]];
  function segments(pts,fn) {
    for(let i=1;i<pts.length;i++) {
      const a=pts[i-1],b=pts[i],n=Math.ceil(length(a,b)/3.8);
      for(let j=0;j<n;j++)fn(mix(a,b,j/n),mix(a,b,(j+1)/n));
    }
  }
  // Subdivide long paving faces over the sloping terrain. No edits to terrain
  // or the traffic network. The existing drive remains open at Station Way.
  function tile(m,h,a,b,c) {
    const l=length(a,b),v=length(b,c),w=length(c,a);
    if(Math.max(l,v,w)>5.2) {
      if(l<v||l<w)return v>w?tile(m,h,b,c,a):tile(m,h,c,a,b);
      const d=mix(a,b,.5);
      tile(m,h,a,d,c);tile(m,h,d,b,c);return;
    }
    tri(m,at(a,h),at(b,h),at(c,h));
  }
  function surface(m,pts,h,edge=null) {
    const points=pts.map(p=>new Vector2(...p));
    for(const [a,b,c] of ShapeUtils.triangulateShape(points,[]))tile(m,h,pts[a],pts[c],pts[b]);
    if(edge)segments(loop(pts),(a,b)=>quad(edge,at(a,-.09),at(b,-.09),at(b,h),at(a,h)));
  }
  function band(m,path,width,h) {
    segments(path,(a,b)=>{
      const r=.5*width/length(a,b),dx=(b[1]-a[1])*r,dz=(a[0]-b[0])*r;
      const q=(p,i)=>at([p[0]+dx*i,p[1]+dz*i],h);
      quad(m,q(a,-1),q(b,-1),q(b,1),q(a,1));
    });
  }
  function rail(m,path,w,h,t=w){segments(path,(a,b)=>bar(m,at(a,h),at(b,h),w,t));}
  function cylinder(m,x,z,steps,n=12) { skin(m,steps.map(([r,h])=>round(r,h,n,x,z))); }
  const terminal=[[-50,22],[-34,21],[-15,13],[-14,4],[28,3],[35,3],[39,14],[67.9,40.8],
    [61,49.1],[46,45.6],[-43,46.5],[-49.7,45.6]];
  surface(ash,terminal,.073,ash);
  const front=[[-49,26.35],[-37.7,26.35],...arc(-24.12,16.8,15.38,-.822,.735,16),
    [-2.46,20.47],[5.97,10.47],[30.96,10.47],[31.62,15.08],[36.8,18.9],[39.51,17.24]];
  surface(concrete,[...front,[39,3.12],[16,-1.3],[2,1],[-17,3],[-49,20]],.216,curb);
  rail(curb,front,.23,.209,.082);
  band(yellow,front.slice(0,21),.135,.263);
  for(let i=-5;i<6;i++){
    const p=a=>polar(-24.12,16.8,a,i*.144);
    band(joint,[p(10.1),p(15.12)],.034,.241);
  }
  for(let x=6.9;x<30;x+=2.34)band(joint,[[x,4.2],[x,10.21]],.031,.24);
  const island=[[1.8,27.96],[6.92,22.24],[10.6,20.23],[15.29,19.49],[19.17,20.16],
    [22.1,21.6],[38.15,34.6],[40.1,37.62],[41.01,40.67],[40.88,45.62],[-5.4,46.22],[-5.32,40.17],[-4.05,35.87]];
  surface(walk,island,.204,curb);
  rail(curb,loop(island),.22,.21,.12);
  band(yellow,[...island.slice(0,9)],.142,.286);
  // Circular planted seat wall. The mapped flower bed stays within its rim.
  const cx=14.85,cz=25.65;
  const circle=r=>arc(cx,cz,r,0,2*PI,56);
  const plant=circle(4.25).slice(0,-1);
  surface(earth,plant,.691,"brick #985740");
  rail("brick #a35c40",circle(4.32),.34,.44,.50);
  rail(curb,circle(4.33),.464,.738,.123);
  for(const r of [4.85,5.31])band(paver,circle(r),.18,.24);
  // The radiating walks come out between six fan palms. Low outer hedges
  // leave the view of the tower open from Station Way.
  const gardenArc=(r,a,b)=>arc(cx,cz,r,a,b,7);
  band(paver,gardenArc(10.82,-1.13,1.12),.55,.234);
  for(let i=0;i<6;i++){
    const a=(i-3)*.39+.109,b=a+.272;
    const bed=[...gardenArc(11.45,a,b),...gardenArc(16.01,b,a)];
    surface(turf,bed,.263,curb);
    rail("dull #4b633c",loop(bed),.384,.51,.56);
    for(const r of [11.5,15.96])for(let j=0;j<9;j++)
      bush(...polar(cx,cz,r,a+(b-a)*j/8),.37,.38,.8);
    for(const t of [a,b])for(let j=1;j<=8;j++)bush(...polar(cx,cz,11.47+.495*j,t),.31,.34,.79);
  }
  for(const [x,z,h] of [[3.69,33.36,5.51],[8.03,36.87,5.35],[12.98,39.02,5.04],
    [18.25,38.91,4.51],[24.41,36.48,4.28],[27.83,33.25,5.66]])palm(x,z,h);
  for(let i=-3;i<=3;i++){
    const a=i*.39+.051;
    const p=r=>polar(cx,cz,r,a);
    band(paver,[p(10.8),p(Math.min(19.4,16.48/cos(a)))],.124,.235);
  }
  for(const sign of [-1,1]) {
    const p=[cx+sign*16.8,41.37];
    surface(turf,[p,[cx+sign*14.55,38.51],[cx+sign*10.51,41.41]],.262,curb);
  }
  // Concrete strips, lane separators, short crosswalks and direction arrows.
  for(let x=-4;x<=38;x+=2.22)band(joint,[[x,42.18],[x,45.5]],.038,.229);
  for(const z of [42.15,44.08])band(paver,[[-4.62,z],[40.6,z]],.128,.228);
  const lanes=[[-18,45],[-14,37],[-10.3,32.8],[1.4,19.73],[4.6,16.86],[8,15.65],
    [16,15.28],[21.6,15.6],[25,16.9],[28.6,19.7],[45.7,34.1],[48.08,37.8],[48.3,45.4]];
  band(pale,lanes,.11,.108);
  function crossing(a,b) {
    const n=length(a,b),dx=(b[1]-a[1])/n,dz=(a[0]-b[0])/n;
    for(const f of [-1.58,1.58])band(pale,[a,b].map(([x,z])=>[x+dx*f,z+dz*f]),.172,.116);
    for(let i=.61;i<n-.37;i+=1.04) {
      const [x,z]=mix(a,b,i/n);
      band(pale,[[x-dx*1.24,z-dz*1.24],[x+dx*1.24,z+dz*1.24]],.392,.121);
    }
  }
  crossing([-3.41,21.4],[3.11,26.84]);
  crossing([22.95,21.6],[30.74,12.72]);
  function arrow(x,z,t) {
    const p=(u,v)=>[x+u*cos(t)-v*sin(t),z+u*sin(t)+v*cos(t)];
    surface(pale,[[0,-1.99],[.64,-.16],[.19,-.43],[.19,1.8],[-.19,1.8],[-.19,-.43],[-.64,-.16]].map(q=>p(...q)),.116);
  }
  arrow(36.81,23.11,-.857);arrow(41.2,32.91,2.28);arrow(-11.25,37.67,.72);
  // The rose garden sits on the opposite side of the drive from the palms.
  const sidewalk=[[31.2,10.11],[37.26,9.43],[38.17,14.45],[69.27,37.17],[73.03,33.55],
    [77.34,11.7],[83.77,9.05],[104.7,5.8],[110.52,.76],[112.9,2.4],[92.7,28.4],
    [86.4,36.83],[76.15,53.9],[68.94,54.47],[58.18,42.12],[34.59,21.42],[29.46,17.5]];
  surface(concrete,sidewalk,.205,curb);
  const garden=[[36.91,3.16],[48.08,3.1],[61.65,3.34],[63.12,.12],[69.92,.12],[74.12,3.36],
    [81.71,10.07],[80.77,27.49],[78.02,32.28],[72.22,40.05],[37.89,14.44]];
  surface(turf,garden,.227,earth);
  surface(turf,[[47.87,35.14],[51.24,37.32],[60.12,45.41],[51.03,45.43],[50,39.23]],.212,curb);
  const entry=[[32.31,3.14],[37.59,3.14],[37.74,14.66],[35.9,16.3],[32.62,14.83]];
  surface(walk,entry,.255,curb);
  for(let i=1;i<=11;i++){
    const p=mix([37.1,15.55],[71.49,41.62],i/12);
    band(joint,[p,[p[0]-2.05,p[1]+2.69]],.042,.247);
  }
  // Set out the paved yard, accessible thresholds and the row of parking
  // spaces in front of the annex. Stop short of the eastern rail spur.
  surface(ash,[[62.64,-19.67],[81.96,-21.51],[83.1,-13.1],[112.94,-12.01],[118.28,-10.27],
    [115.03,-5.12],[108.34,2.1],[100.69,5.1],[81.15,6.92],[73.66,.3],[62.68,-.73]],.091,ash);
  surface(concrete,[[79.61,-22.14],[82.64,-22.27],[82.76,-11.49],[115.5,-12.45],
    [117.25,-10.49],[114.66,-9.67],[101.31,-9.45],[81.37,-9.02],[79.61,-9.78]],.195,curb);
  surface(concrete,[[68.35,-.99],[71.48,-2.69],[82.84,5.92],[104.46,4.86],[109.36,.38],
    [111.82,1.06],[105.86,7.12],[84.14,10.34],[81.29,29.7],[77.56,33.01],[80.07,10.3]],.243,curb);
  surface(turf,[[84.35,10.39],[103.31,7.96],[85.4,29.59],[83.02,29.78]],.278,earth);
  for(let i=0;i<9;i++) {
    const x=83.12+2.935*i;
    band(pale,[[x,3.91],[x-.37,-1.46]],.11,.123);
    if(i<8)box(curb,x+1.4,3.42,1.69,.19,grade(x,3.42)+.085,grade(x,3.42)+.242);
  }
  // Lawn edge against the south sidewalk.
  surface(turf,[[38,13.64],[72.53,39],[70.96,40.95],[38.17,14.57]],.214,earth);
  // Slender lamp posts, cast bases, rolled necks and suspended lights.
  function lamp(x,z,t,twin=false) {
    const y=grade(x,z)+.165,h=y+(twin?5.92:4.65);
    const p=(u,v)=>[x+u*cos(t),v,z+u*sin(t)];
    cylinder(iron,x,z,[[.22,y-.12],[.21,y+.15],[.13,y+.22],[.12,y+.68],[.074,y+.86],[.062,h]],9);
    if(twin) {
      for(const a of [-1,1]) {
        const [u,,v]=p(.76*a,h);
        bar(iron,p(0,h-.91),p(.77*a,h-.38),.077);
        bar(iron,p(0,h-.38),p(.83*a,h-.38),.081);
        cylinder(iron,u,v,[[.13,h-.42],[.24,h-.2],[.21,h-.11]],8);
        cylinder(glow,u,v,[[.18,h-.12],[.24,h+.11],[.17,h+.4],[.052,h+.51]],8);
        cylinder(iron,u,v,[[.112,h+.45],[.036,h+.605]],8);
      }
    }else{
      times(9,i=>{
        const q=j=>p(.61-.61*cos(j*PI/9),h+.61*sin(j*PI/9));
        bar(iron,q(i),q(i+1),.064);
      });
      const [u,,v]=p(1.22,h);
      bar(iron,p(1.22,h),p(1.22,h-.36),.065);
      cylinder(iron,u,v,[[.304,h-.49],[.23,h-.395],[.084,h-.27]],10);
      cylinder(glow,u,v,[[.038,h-.87],[.159,h-.77],[.205,h-.48]],10);
      cylinder(iron,u,v,[[.04,h-.96],[.124,h-.82]],8);
    }
  }
  for(const [x,z,t] of [[6.64,28.64,.55],[22.41,28.17,2.68],[15.9,35.61,-1.57],
    [43.1,16.72,2.28],[59.18,29.34,2.23],[78.23,13.03,.07],[98.42,-9.94,1.62]])lamp(x,z,t);
  for(const [x,z,t] of [[-28.7,44.28,0],[-2.78,44.48,0],[36.8,44.38,0],[66.8,51.45,.66],[92.6,19.8,2.22]])lamp(x,z,t,true);
  function bench(x,z,t) {
    const y=grade(x,z)+.204;
    const p=(a,b,h)=>[x+a*cos(t)-b*sin(t),y+h,z+b*cos(t)+a*sin(t)];
    for(const i of [-1,1]) {
      const a=i*.83;
      bar(iron,p(a,.21,-.035),p(a,.16,.42),.073);
      bar(iron,p(a,-.21,-.035),p(a,-.29,.95),.072);
      bar(iron,p(a,-.22,.408),p(a,.25,.408),.065);
      bar(iron,p(a,-.26,.674),p(a,.143,.674),.053);
      bar(iron,p(a,.143,.674),p(a,.22,.583),.053);
      bar(iron,p(a,.22,.583),p(a,.221,.458),.051);
    }
    for(let j=0;j<5;j++) {
      const sl=(b,h)=>bar(slat,p(-1.04,b,h),p(1.04,b,h),.077,.055);
      sl(j*.095-.175,.47);
      const back=a=>p(a,-.204-.019*j,.567+.087*j);
      bar(slat,back(-1.04),back(1.04),.055,.071);
    }
  }
  for(const a of [-.95,-.33,.33,.95])bench(...polar(cx,cz,9.64,a),PI-a);
  bench(-7.3,5.12,0);bench(-13.27,18.34,PI/2);
  for (const [x,z] of [[-4.79,19.08],[-14.54,29.54],[10.9,34.45],[21.35,32.99],[33.48,17.93]]) {
    const y=grade(x,z)+.2;
    cylinder(iron,x,z,[[.26,y],[.314,y+.11],[.31,y+.86],[.35,y+.9],[.24,y+.99]],12);
    cylinder("paint #161e20",x,z,[[.168,y+.99],[.168,y+1.01]],12);
    times(12,i=>{const [u,v]=polar(x,z,.31,i*PI/6);bar(green,[u,y+.12,v],[u,y+.85,v],.029);});
  }
  function bollard(x,z) {
    const h=grade(x,z);
    cylinder(iron,x,z,[[.142,h+.115],[.111,h+.48],[.089,h+.98],[.134,h+1.07],[.082,h+1.17]],8);
    cylinder(pale,x,z,[[.102,h+.884],[.102,h+.943]],8);
  }
  for(const [x,z] of [[-7.83,23.86],[-5.51,21.71],[.83,17.47],[2.88,14.88],[31.25,15.3],[34.72,17.91]])bollard(x,z);
  // Two-sided fan leaves on fibrous, ringed trunks. Positions and heights
  // approximate groups of returns, including the six short plaza palms.
  function palm(x,z,h) {
    const base=grade(x,z)+.265,neck=base+h-1.34;
    cylinder(bark,x,z,[[.28,base-.21],[.203,neck-.48],[.294,neck]],9);
    for(let v=base+.32;v<neck;v+=.264)cylinder("dull #795d3f",x,z,[[.239,v],[.214,v+.089]],8);
    times(22,i=>{
      const a=i*2.4,rad=.68+1.04*Math.sqrt(i/22),dy=1.45-i*.115;
      const p=(l,u,v)=>[x+rad*l*sin(a)+u*cos(a),neck+dy*l+v,z+rad*l*cos(a)-u*sin(a)];
      const center=p(.44,0,.19);
      bar("dull #657442",p(0,0,0),center,.05);
      const m=["dull #456436","dull #687b38","dull #839146","dull #597634"][i%4];
      times(7,j=>{
        const offset=(j-3)/3,reach=.84+.15*rand()-.128*offset**2;
        const tip=p(reach,offset*.638,-.12-offset**2*.21),a=p(.76,offset*.475-.082,.1),b=p(.76,offset*.475+.082,.1);
        tri(m,center,a,b);tri(m,a,tip,b);
      });
    });
  }
  // Deterministic, uneven clusters for summer foliage. Use open gaps in the
  // crowns so the rail side and steam stack stay visible between branches.
  function tuft(x,y,z,w,h,m,n=6){
    const ring=round(w,y,n,x,z);
    for(const p of ring){p[0]+=w*.33*(rand()-.5); p[1]+=h*.5*(rand()-.5);p[2]+=w*.33*(rand()-.5);}
    const top=[x+w*(rand()-.5)*.44,y+h*.57,z+w*(rand()-.5)*.53];
    for(let i=0;i<n;i++){
      const a=ring[i],b=ring[(i+1)%n];
      tri(m,a,b,top);tri(m,b,a,[x,y-h*.48,z]);
    }
  }
  function bush(x,z,w,h,level){
    const m=["dull #536a3b","dull #667942","dull #465d36","dull #658046"][Math.floor(rand()*4)];
    const y=grade(x,z)+level;
    tuft(x,y,z,w,h,m);
    if(w>.41)times(5,j=>{
      const [u,v]=polar(x,z,.61*w,j*2.4);
      tuft(u,y+rand()*.26*h,v,.48*w,.61*h,m,5);
    });
  }
  function tree(x,z,r,h){
    const y=grade(x,z)+.2;
    const trunk=(u,v,l)=>[x+u,y+l,z+v];
    cylinder(bark,x,z,[[r*.105,y-.15],[r*.057,y+.72],[r*.048,y+h*.47],[.082,y+h*.71]],8);
    times(9,i=>{
      const a=i*2.4,rr=(.34+.3*rand())*r,dx=rr*cos(a),dz=rr*sin(a),top=h*(.54+.26*i/9);
      bar(bark,trunk(0,0,h*(.23+.24*i/9)),trunk(dx,dz,top),r*.064);
      const m=["dull #3b5934","dull #516c39","dull #4b6838","dull #688046"][i%4];
      tuft(x+dx,y+top,z+dz,r*.62,h*.31,m,8);
      times(14,j=>{
        const a=j*2.4+i,d=r*rand()*.68,py=top+h*(rand()-.42)*.25;
        const tint=py>h*.75?"dull #788941":j%2?m:"dull #587638";
        tuft(x+dx+d*cos(a),y+py,z+dz+d*sin(a),r*(.18+rand()*.197),h*(.12+rand()*.126),tint,6);
      });
    });
    tuft(x,y+h*.838,z,.57*r,h*.287,"dull #6c8445",8);
  }
  for(const q of [[65.32,4.93,4.46,11.3],[67.09,19.43,4.39,7.73],[70.61,29.21,4.51,11.87],
      [77.49,14.43,4.61,9.69],[82.9,14.98,3.87,10.12],[88.16,28.52,2.67,6.98],
      [94.47,21.19,2.24,5.72],[98.92,15.63,2,5.44]])tree(...q);
  function roses(path,spread=.89) {
    band(earth,path,spread*1.61,.295);
    segments(path,(a,b)=>{
      const n=Math.ceil(length(a,b)/.576);
      times(n,i=>{
        const [x,z]=mix(a,b,(i+.5)/n),h=.73+rand()*.36;
        bush(x,z,spread*.587,h,h*.65);
        times(6,j=>{
          const [u,v]=polar(x,z,rand()*spread*.49,rand()*2*PI);
          tuft(u,grade(u,v)+h*(.89+rand()*.31),v,.064+rand()*.069,.14,
            ["dull #a8313b","dull #d45c58","dull #e9b299","dull #bf4141"][j%4],4);
        });
      });
    });
  }
  roses([[39.14,9.38],[41,10.64],[44.29,11.32],[47.71,10.46],[51.54,8.96],[54.68,8.81],[57,9.87]]);
  roses([[39.43,13.42],[44.87,16.38],[49.05,16.62],[51.37,15.02],[54.71,12.96]],.72);
  roses([[52.28,23.04],[59.02,27.9],[65.59,32.79],[71.51,36.87]],.84);
  roses([[20.14,5.37],[24.02,5.37],[28.97,4.49],[31.12,4.51]],.61);
  for(const [x,z,w] of [[49.46,6.71,1.87],[52.21,7.21,1.54],[60.15,14.17,1.67],[76.11,21.82,1.69],[78.12,26.99,1.37]]) {
    for(let i=0;i<15;i++)bush(...polar(x,z,rand()*w,i*2.399),w*.52,w*.85,.79+rand()*.55);
  }
  times(38,i=>{
    const [x,z]=polar(cx,cz,3.81*Math.sqrt(rand()),i*2.4);
    const h=.96+rand()*.93;
    bush(x,z,.84,h,.74+h*.37);
    times(6,j=>{
      const [u,v]=polar(x,z,.68*rand(),j*2.4);
      tuft(u,grade(u,v)+.66+h*.8,v,.145,.135,j%2?"dull #c9634a":"dull #ebd29a",4);
    });
  });
}
