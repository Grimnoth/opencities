// node site/scripts/art/portland-pittock-mansion.mjs places/us/portland modeselektr [file.glb]
// See Portland SOURCES.md. Heights below are 2019 Metro survey elevations.
// Plan coordinates are metres along the perpendicular wings, rotated at export.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import sharp from "sharp";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import { masonry, sides, grow, lift, box } from "./masonry.mjs";
import { round, plus, unit, sub, cross, dot } from "./tools.mjs";

const [folder, by, exportFile] = process.argv.slice(2);
if (!folder || !by) throw Error("Give the Portland folder and a GitHub username.");
const read = f => JSON.parse(readFileSync(join(folder, f), "utf8"));
const place = read("place.json"), scene = read("scene.json"), id = "w73908289";
const record = "buildings/" + id + ".json", original = read(record), old = scene.models.find(m => m.id === id);
if (place.id !== "us/portland" || original.by !== "zhou-boxuan" ||
    (old ? old.name !== "pittock-mansion" || read("models/pittock-mansion.json").by !== by || original.sections :
      original.sections?.length !== 8 || original.sections[3].top !== 18.2 || scene.buildings.filter(b => b[0] === id).length !== 1))
  throw Error("Reconcile the changed Pittock contribution first.");

const { PI, sin, cos, hypot, max, min } = Math, deg = PI/180, r = Math.SQRT1_2;
const k = masonry(), g = k.s, { quad, tri, skin } = g;
// Orient the square rail and ridge extrusions outward, including the end caps.
function bar(m,...args){
  const start=g.sets.get(m)?.length??0;
  g.bar(m,...args);
  const v=g.sets.get(m);
  for(let i=start;i<v.length;i+=9)for(let j=i;j<i+3;j++)[v[j],v[j+3]]=[v[j+3],v[j]];
}
const ash = "ashlar #bdb7a9", plinth = "ashlar #a19b8e", trim = "stone #b9b09f", edge = "stone #d0c6b4",
  joint = "stone #847b6c", soffit = "stone #807567", wood = "paint #573725", sash = "paint #f3f0e3",
  iron = "metal #353c39", patina = "copper #608b81", flash = "metal #486361", bronze = "brass #876443",
  pane = "glass #364750", sky = "lamp #526769", lamp = "lamp #ffd898", ridge = "tile #98503e",
  terrace = "brick #ae6248", railing = "stone #948a7b", drive = "concrete #888680";
const bearing = 19.68, datum = 283.45; // 282.80 m map foot plus 0.65 m local grade correction
const spot = ([x,y]) => {
  const a = bearing*deg;
  return [place.center[0]+(580-x*sin(a)+y*cos(a))/111320,
    place.center[1]+(-2986+x*cos(a)+y*sin(a))/(111320*cos(place.center[0]*deg))].map(v => +v.toFixed(7));
};
// A facade points along its outward normal, with u increasing to the viewer's right.
function face(x,y,angle) {
  const c = cos(angle*deg), s = sin(angle*deg);
  const plan = (u,d=0) => [x-s*u+c*d,y+c*u+s*d];
  return {plan,at(u,h,d=0){const [e,n]=plan(u,d);return [e,h,-n];}};
}
const east = face(.275,-.275,45), west = face(.275,-.275,225), diag = east.plan;
const rect = (f,u,d,w,t) => [[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>f.plan(u+i*w/2,d+j*t/2));
const prism = (m,p,a,b,base=false) => {
  skin(m,[lift(p,a),lift(p,b)],{cap:false});
  k.lid(m,p,b);
  if(base) k.lid(m,p,a,true);
};
function block(f,m,u,w,a,b,d,t) { k.block(m,f,u-w/2,u+w/2,a,b,d,d+t); }
const panel = (f,m,u,w,a,b,d) => k.pane(m,f,u-w/2,u+w/2,a,b,d);
const arc = (x,y,R,a,b,n) => Array.from({length:n+1},(_,i)=>{
  const t=(a+(b-a)*i/n)*deg;return [x+R*cos(t),y+R*sin(t)];
});
const pole = (m,p,profile,n=10) => k.turned(m,...p,profile,n);
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const northTower=[1.495,10.177],southTower=[10.674,.938],radius=2.02;
const towers=[southTower,northTower];
const gallery = [[-5.65,0],[-5.65,-2.22],[-1.89,-5.98],[.56,-5.98]];
const ends = [[-14.14,0],...gallery,[.56,-14.98],[10.94,-14.98]];
// The diagonal between the two towers meets the wall over the music room.
// Continue the turret arcs through the two inside corners.
const northArc=arc(...northTower,radius,-19.5,169.36,24), southArc=arc(...southTower,radius,-82.43,109.5,24);
const walls=[...ends,...southArc,...northArc,[-14.14,10.55]];
const room=[diag(4.37,8.68),diag(-4.37,8.68),diag(-4.37,10.62),diag(-2.53,12.31),diag(2.53,12.31),diag(4.37,10.62)];
// The roof over the stair hall is flat. Its parapet obscures the three inner dormers from below.
const stairRoof=[...gallery,[.56,.25],[-5.65,.25]];

// Two small procedural repeats. Tile shading follows each roof's own slope,
// including the individual radial gores of the candle-snuffer roofs.
async function repeat(width,height,draw,kind) {
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+draw+'</svg>';
  return k.addPicture(await sharp(Buffer.from(svg)).png().toBuffer(),kind,false);
}
let tiles='<rect width="256" height="256" fill="#66382c"/>';
for(let j=0;j<8;j++)for(let i=-1;i<8;i++){
  const x=i*32+(j%2)*16,y=j*32,v=((i+8)*13+j*7+i*j*3)%15;
  tiles+='<rect x="'+x+'" y="'+(y+3)+'" width="31" height="29" fill="rgb('+(154+v)+','+(70+v)+','+(55+v)+')"/>'+
    '<path stroke="#c47d60" stroke-width="2.5" d="M'+x+' '+(y+30)+'h32"/>';
}
const clay=await repeat(256,256,tiles,"tile");
const fret=await repeat(128,64,'<rect width="128" height="64" fill="#b2a793"/><path d="M-1 54H52V10H12V38H36V25H28 M52 10H117V54H68V25H100V39H87 M117 54H129" stroke="#897d69" stroke-width="5" fill="none"/>',"stone");
function picture(index,at,points,w,h) {
  k.picture(index,{at:(u,v)=>plus(at(u,v),[0,-datum,0])},[0,0],0,points,[w,h]);
}
// Each convex roof face is ordered eave first. Project u along the eave and
// v up the pitch to keep the same tile size on the wings and the pavilion.
function tile(points){
  const a=points[0],u=unit(sub(points[1],a)),n=unit(cross(u,sub(points.at(-1),a))),v=cross(n,u);
  if(n[1]<0)throw Error("Inverted slope");
  picture(clay,(x,y)=>plus(plus(a,u,x),v,y),points.map(p=>[dot(sub(p,a),u),dot(sub(p,a),v)]),1.86,1.48);
}
const pt=([x,y],h)=>[x,h,-y];
// Across the valley the whole house is a few pixels wide. Build its
// silhouette from the same plans and pitches, keeping the large GLB near.
const distant=masonry();
function mass(plan,low,high){
  distant.s.skin(ash,[lift(plan,low),lift(plan,high)],{cap:false});
  distant.lid(trim,plan,high);
}
// Stop the inside ends under the diagonal pavilion. The full wing planes
// would emerge again on the other side of the ridge.
function hip(a,b,c,d,p,q,h,H,open=false){
  const [A,B,C,D]=lift([a,b,c,d],h),P=pt(p,H),Q=pt(q,H);
  for(const face of [[A,B,Q,P],...open?[]:[[B,C,Q]],[C,D,P,Q],[D,A,P]]){
    tile(face);
    if(face.length===3)distant.s.tri(ridge,...face);
    else distant.s.quad(ridge,...face);
  }
  bar(ridge,P,Q,.125);
  for(const [v,w] of [[A,P],[D,P],...open?[]:[[B,Q],[C,Q]]])bar(ridge,v,w,.083);
}
const eave=293.22;
hip([-14.76,-.32],[1.55,-.32],[1.55,10.9],[-14.76,10.9],[-9.12,5.29],[1.55,5.29],eave,299.44,true);
hip([11.33,-15.32],[11.33,1.0],[.17,1.0],[.17,-15.32],[5.76,-9.66],[5.76,1.0],eave,299.45,true);
hip(diag(-6.67,9.55),diag(6.67,9.55),diag(6.67,-1.57),diag(-6.67,-1.57),diag(-3.29,3.99),diag(3.29,3.99),eave,300.86);
for(const p of towers){
  distant.turned(ridge,...p,[[2.52,293.2],[.08,297.3]],10);
  const n=32, rows=[[2.52,293.2],[2.22,293.52],[1.03,295.53],[.12,297.09]];
  for(let j=1;j<rows.length;j++){
    const ring=([R,h])=>round(R,h,n,p[0],-p[1]),a=ring(rows[j-1]),b=ring(rows[j]);
    for(let i=0;i<n;i++)tile([a[i],a[(i+1)%n],b[(i+1)%n],b[i]]);
  }
  pole(patina,p,[[.17,297.02],[.09,297.24],[.064,297.26],[.035,297.46],[.01,297.52]]);
}
// The two outer stacks are much lower than the central cap.
function stack(x,y,w,t,h,H,angle=270) {
  const f=face(x,y,angle),plan=rect(f,0,0,w,t);
  mass(plan,h,H);
  prism(ash,plan,h,H-.29);
  k.ledge(trim,plan,[[0,H-.34],[.075,H-.25],[.09,H-.19],[.14,H-.135]]);
  prism(joint,grow(plan,.14),H-.135,H-.055);
  prism(edge,grow(plan,.16),H-.055,H);
  prism(soffit,grow(plan,-.04),H,H+.015);
  const q=plan.map(([X,Y])=>max(min(293.03+X*1.11,305.86-X*1.11,310.08+Y*1.1),min(293.58+Y*1.11,305.3-Y*1.11,309.43+X*1.1),min(306.34-.971*(X+Y),295.38+.971*(X+Y))));
  skin(patina,[-.38,.16].map(d=>grow(plan,.045).map((p,i)=>pt(p,q[i]+d))),{cap:false});
}
stack(-11.7,3.98,.82,.79,294,299.39);
stack(-6.1,6.6,.86,1.73,295,300.47);
stack(7.1,-6.56,1.73,.85,295,300.55);
stack(7.4,-14.72,1.66,.84,292.95,299.29);
stack(...diag(0,4.41),1.82,.74,297,301.67,45);

// Window types follow the photographed elevations. The mullion widths,
// rebates and ornamental profiles are estimates. No interior geometry.
function light(f,u,w,a,b,d,n=2,type="window"){
  const french=type==="french",hall=type==="hall",attic=type==="attic",picture=type==="picture";
  const rail=attic||french||picture?b:b-(hall?.58:.465),t=attic?.065:.084;
  // Use a continuous light for broad single panes. The ordinary city
  // glass shader divides a window this wide into unrelated rooms at night.
  panel(f,picture?sky:french?"lamp #414748":pane,u,w,a,b,d);
  if(picture){
    // Broad single shade behind the picture window. Darken the deep reveal.
    for(const s of [-1,1]){
      panel(f,flash,u+s*(w/2-.118),.068,a,b,d+.01);
      panel(f,iron,u+s*(w/2-.089),.029,a,b,d+.014);
    }
    panel(f,flash,u,w-.19,b-.19,b-.08,d+.011);
    panel(f,iron,u,w-.19,b-.13,b-.08,d+.015);
  }
  const strip=(x,width,lo,hi)=>block(f,sash,x,width,lo,hi,d+.006,.052);
  for(const h of [a,b-t,...rail===b?[]:[rail-.05]])strip(u,w,h,h+t);
  for(let i=0;i<=n;i++){
    const offset=hall?[0,.268,.732,1][i]:french&&n===4?[0,.20,.5,.80,1][i]:i/n;
    const x=u+(w-t)*(offset-.5);
    strip(x,t,i>0&&i<n?a+t:a,(!french&&((n===2&&i===1)||(n===4&&i===2)))?rail:b);
  }
  if(french||hall){
    const count=french?6:17;
    for(let i=1;i<count;i++)panel(f,sash,u,w-.06,a+(rail-a)*i/count-.011,a+(rail-a)*i/count+.011,d+.031);
    for(let i=1;i<n*(hall?4:2);i++)if(i%(hall?4:2))
      panel(f,sash,u+(i/(n*(hall?4:2))-.5)*w,.019,a,rail,d+.034);
  }
}
function windowAt(f,u,w,a,b,n=2,type="window"){
  const h={u0:u-w/2,u1:u+w/2,y0:a,y1:b,deep:.205,side:joint,
    fill:(_,d)=>light(f,u,w,a,b,d,n,type)};
  if(type!=="attic"){
    block(f,trim,u,w+.18,a-.105,a,-.02,.14);
    block(f,edge,u,w+.205,a-.052,a,-.014,.168);
    for(const s of [-1,1])panel(f,joint,u+s*(w/2+.051),.019,a,b+.043,.018);
    panel(f,joint,u,w+.12,b+.026,b+.056,.016);
    if(b>291.2){
      k.slab(trim,f,[[u-.115,b],[u+.115,b],[u+.19,292.58],[u-.19,292.58]],0,.075);
      for(const v of [-.075,0,.075])panel(f,joint,u+v,.027,b+.14,292.48,.09);
    }
  }
  return h;
}
const topWindow=(f,x,w,n)=>windowAt(f,x,w,289.74,291.86,n);
const lowerWindow=(f,x,w,n)=>windowAt(f,x,w,285.24,287.97,n);
function lampAt(f,u,h) {
  const p=fPoint(f,u,.368);
  block(f,iron,u,.08,h-.25,h+.09,0,.322);
  block(f,bronze,u,.074,h-.26,h-.19,.29,.115);
  pole(bronze,p,[[.05,h-.34],[.06,h-.18],[.12,h-.14]],6);
  pole(lamp,p,[[.115,h-.15],[.164,h+.14]],6);
  pole(iron,p,[[.18,h+.14],[.1,h+.2],[.028,h+.31]],6);
}
function balcony(f,u,w) {
  const a=288.86;
  for (const s of [-1,1]){
    const x=u+s*(w/2-.27);
    k.mould(trim,f,x-.095,x+.095,[[0,a-1.01],[.15,a-.91],[.2,a-.63],[.45,a-.44],[.5,a-.22],[.06,a-.11]]);
    block(f,trim,x,.17,a-.88,a-.15,-.03,.22);
    block(f,edge,x,.26,a-.49,a-.2,-.03,.47);
    k.hoop(joint,f,[x,a-.36],[[.104,.457],[.07,.472]],10);
  }
  block(f,joint,u,w+.12,a-.2,a-.08,-.03,.66);
  block(f,trim,u,w,a-.08,a+.38,-.02,.6);
  block(f,edge,u,w+.08,a+.38,a+.445,-.01,.64);
  for(let j=-2;j<=2;j++)k.hoop(joint,f,[u+j*w*.177,a+.14],[[.128,.593],[.09,.605]],8);
}
function doorway(f,main) {
  const a=284.87,b=287.14,R=.736;
  const hole={u0:-R,u1:R,y0:a,y1:b+R,deep:.21,side:joint,arch:true,fill:(_,d)=>{
    for(let j=0;j<14;j++){
      const p=i=>f.at(R*cos(i*PI/14),b+R*sin(i*PI/14),d);
      tri(pane,f.at(0,b,d),p(j),p(j+1));
    }
    k.hoop(sash,f,[0,b],[[R,d+.02],[R-.068,d+.045]],16,0,.5);
    if(main){
      panel(f,wood,0,R*2,a,b,d);
      panel(f,pane,0,.91,a+.29,b-.22,d+.022);
      for(let i=-4;i<=4;i++)block(f,flash,.102*i,.025,a+.29,b-.22,d+.039,.018);
      for(const s of [-1,1]){
        block(f,flash,s*.305,.219,b-.48,b-.451,d+.044,.018);
        block(f,flash,s*.218,.031,b-.478,b-.25,d+.044,.018);
        block(f,flash,s*.268,.123,b-.34,b-.309,d+.038,.018);
      }
      for(const x of [-.52,.52])block(f,bronze,x,.04,a+.22,b-.14,d+.032,.06);
      for(const h of [a+.23,b-.22])block(f,bronze,0,1.05,h,h+.055,d+.032,.06);
      block(f,bronze,-.61,.045,a+.93,a+1.17,d+.056,.06);
    }else light(f,0,1.47,a,b,d,2,"french");
    block(f,sash,0,1.49,b-.032,b+.046,d,.06);
  }};
  k.hoop(edge,f,[0,b],[[.882,.189],[.853,.198]],22,0,.5);
  k.hoop(trim,f,[0,b],[[.954,-.015],[.954,.115],[.882,.18],[.79,.105],[R,.05],[R,-.06]],22,0,.5);
  if(main){
    k.hoop(bronze,f,[0,286.42],[[.267,-.177],[.278,-.128],[.22,-.106],[.196,-.126]],18);
    k.hoop(flash,f,[0,286.42],[[.221,-.12],[.158,-.094],[.132,-.1],[.126,-.081],[.013,-.085]],18);
  }
  for(const s of [-1,1]){
    const x=s*1.02;
    k.hoop(joint,f,[x,287.79],[[.151,.323],[.125,.379],[.064,.358]],14);
    k.hoop(trim,f,[x,287.79],[[.064,.358],[.014,.398]],12);
    block(f,trim,x,.31,a-.04,287.98,-.31,.56);
    block(f,edge,x,.2,a+.19,287.74,.18,.135);
    for(const t of [-1,0,1])panel(f,joint,x+t*.055,.017,a+.27,287.52,.326);
    block(f,trim,x,.32,a+.065,a+.24,-.16,.50);
    block(f,edge,x,.33,287.491,287.569,-.145,.486);
    block(f,joint,x,.39,287.86,288.01,.01,.38);
    block(f,trim,x,.43,288,288.12,-.02,.45);
    block(f,edge,s*.818,.136,a,b,-.055,.184);
    block(f,sash,s*.697,.073,a,b,-.201,.054);
    if(main)lampAt(f,s*1.02,287.14);
  }
  block(f,trim,0,2.57,288.09,288.23,-.14,.62);
  k.slab(trim,f,[[-1.34,288.2],[1.34,288.2],[0,288.76]],-.18,.4);
  k.slab(joint,f,[[-.99,288.275],[.99,288.275],[0,288.68]],.4,.419);
  for(const s of [-1,1]){
    bar(edge,f.at(0,288.8,.4),f.at(s*1.39,288.2,.4),.17,.105);
    bar(trim,f.at(0,288.626,.454),f.at(s*.88,288.267,.454),.068,.057);
  }
  block(f,edge,0,2.73,288.18,288.25,.34,.15);
  return hole;
}
// The photographed faces of the towers have curved stone courses and
// three narrow upper openings. Segment at the reveals to keep the stone round.
for(const [j,p] of towers.entries()){
  const angle=j?90:0;
  const left=((j?-19.5:-82.43)-angle)*radius*deg,right=((j?169.36:109.5)-angle)*radius*deg;
  const curved={...face(...p,angle),at(u,h,d=0){
    const t=angle*deg+u/radius;return [p[0]+(radius+d)*cos(t),h,-p[1]-(radius+d)*sin(t)];
  },plan(u,d=0){const [x,,z]=this.at(u,0,d);return [x,-z]}};
  // Seat each arched door in a flat chord between two stone jambs.
  const front=face(...curved.plan(0,radius*(cos(.86/radius)-1)),angle);
  k.wall(ash,front,-.837,.837,284.46,288.91,0,[doorway(front,j===1)]);
  // Three upper casements around each circular room. The central one
  // aligns with the door, parallel to the long wing (museum plan).
  const cuts=[left,-2.23,-.79,.79,2.23,right];
  for(let i=1;i<cuts.length;i++){
    const u=(i-3)*PI*radius/4;
    if(i===1||i===5){
      const mid=(cuts[i-1]+cuts[i])/2;
      k.pane(ash,curved,cuts[i-1],mid,288.91,292.82,0);
      k.pane(ash,curved,mid,cuts[i],288.91,292.82,0);
    }else k.wall(ash,curved,cuts[i-1],cuts[i],288.91,292.82,0,[topWindow(curved,u,1.07,2)]);
  }
  for(const [a,b] of [[left,-.86],[.86,right]]){
    for(let i=0;i<5;i++)k.pane(ash,curved,a+(b-a)*i/5,a+(b-a)*(i+1)/5,284.46,288.91,0);
  }
  k.pane(ash,curved,-.86,.86,288.78,289.02,0);
}
// Long elevations and the open porte-cochère below the north sunroom.
const outsideN=face(0,10.55,90),outsideS=face(10.94,0,0);
function longSide(f,l,h,pairs,mid,small,porch) {
  const upper=[],lower=[];
  for(const u of pairs){
    upper.push(topWindow(f,u,2.05,4));balcony(f,u,2.59);
    if(!porch||u<9)lower.push(lowerWindow(f,u,2.07,4));
  }
  for(const s of [-1,1])upper.push(windowAt(f,mid+s*.52,.615,290.31,291.86,1));
  lower.push(windowAt(f,small,.8,285.93,287.59,1));
  const pipe=porch?6.08:-6.43;
  bar(flash,f.at(pipe,284.83,.082),f.at(pipe,292.68,.082),.076);
  block(f,flash,pipe,.185,292.18,292.44,0,.145);
  block(f,patina,pipe,.244,292.39,292.47,0,.17);
  k.wall(ash,f,l,h,288.12,292.8,0,upper);
  k.wall(ash,f,l,porch?9.6:h,284.49,288.12,0,lower);
}
longSide(outsideN,.42,14.14,[3.55,11.34],7.33,7.23,true);
longSide(outsideS,-14.98,-1.06,[-11.74,-3.86],-7.67,-7.72,false);
const nEnd=face(-14.14,0,180),sEnd=face(0,-14.98,270),courtN=face(0,0,270),courtS=face(.56,0,180);
k.wall(ash,nEnd,-10.55,0,288.12,292.8,0,[topWindow(nEnd,-8.25,2.11,3),topWindow(nEnd,-2.23,1.72,2)]);
k.wall(ash,courtN,-14.14,-5.65,288.12,292.8,0,[topWindow(courtN,-11.77,2.4,3),topWindow(courtN,-7.56,1.12,1)]);
k.wall(ash,courtN,-9.6,-5.65,284.09,288.12,0,[windowAt(courtN,-7.29,1.05,285.32,287.21,1)]);
k.wall(ash,courtS,5.98,14.98,284.09,292.83,0,[topWindow(courtS,8.07,1.34,2),
  topWindow(courtS,12.21,2.58,3),lowerWindow(courtS,8.06,2.17,4),
  ...[11.52,13.79].map(u=>windowAt(courtS,u,.93,285.89,287.74,1))]);
k.wall(ash,sEnd,.56,10.94,284.49,292.8,0,[topWindow(sEnd,2.74,2.02,3),
  windowAt(sEnd,5.85,1.14,289.17,291.86,2)]);
// The south service porch supports a balcony, distinct from the kitchen.
const southBay=box(2.36,9.19,-17.45,-14.93);
for(const [i,f] of sides(southBay).entries()){
  const w=f.long/2;
  k.wall(plinth,f,-w,w,276.4,284.6,0,i===0?[cellar(f,1.47,1.04),cellar(f,.12,.95)]:[]);
}
k.ledge(trim,southBay,[[0,284.24],[.083,284.43],[.083,284.52],[0,284.6]]);
for(const [i,f] of sides(southBay).entries()){
  if(i===2)continue;
  const w=f.long/2, openings=i===0?[windowAt(f,.36,2.27,285.29,287.81,3)]:
    i===3?[windowAt(f,0,.76,285.45,287.48,1)]:[];
  k.wall(ash,f,-w,w,284.6,289.09,0,openings);
}
k.ledge(trim,southBay,[[0,288.67],[.16,288.85],[.16,289.12]]);
k.lid(terrace,grow(southBay,.16),289.12);
rail([southBay[3],...southBay.slice(0,3)],289.11,.745);
// Under the sleeping porch the lobby opens near the court end. A second
// opening serves the cloakroom. Keep the drive open past all three piers.
const under=face(-9.6,0,180);
k.wall(ash,under,-10.55,0,284.09,288.16,0,[windowAt(under,-1.81,1.81,284.82,287.59,2,"french"),
  windowAt(under,-5.26,1.07,285.54,287.42,1)]);
for(const u of [-3.08,-.56])lampAt(under,u,286.63);
for(let j=0;j<4;j++)prism(trim,rect(under,-1.78,.29+.165*j,3,.64+.33*j),283.25,284.81-.17*j);
const porch=box(-14.14,-9.58,0,10.55);
prism(soffit,porch,288.1,288.24,true);
for(const y of [.47,5.22,10.06]){
  const p=box(-14.14,-13.08,y-.47,y+.47);
  prism(ash,p,281,288.21);k.ledge(trim,p,[[.1,284.09],[.1,284.41],[0,284.54],[0,287.79],[.085,287.94],[.085,288.16]]);
  for(const x of [-13.02,-14.21])pole(trim,[x,y],[[.26,284.12],[.2,284.38],[.165,287.83],[.235,288.09]]);
}
// The approach grade is lower than the main floor. The center opening is a
// stair landing, not a pair of normal windows separated by a string course.
for(const [i,f] of sides(gallery).slice(0,3).entries()){
  const w=f.long/2,doors=i===1?[windowAt(f,0,2.95,284.14,286.36,4,"french"),
      windowAt(f,0,2.97,287.96,291.85,3,"hall")]:
    [topWindow(f,0,1.05,2),windowAt(f,0,.88,285.12,286.79,1)];
  k.wall(ash,f,-w,w,284.09,292.83,0,doors);
  if(i===1){for(const s of [-1,1])lampAt(f,s*1.98,286.16)}
  else k.mould(trim,f,-w,w,[[0,288.76],[.13,288.9],[.13,289.06],[0,289.16]]);
}
// Drawing room and the terrace outside the center suite.
const eastWall=face(...diag(0,9.105),45);
k.pane(ash,eastWall,-4.79,4.79,284.49,288.98,0);
k.wall(ash,eastWall,-4.8,4.8,288.98,292.81,0,[-3.35,-1.66,0,1.66,3.35].map((u,i)=>
  windowAt(eastWall,u,i%2?.69:i===2?1.77:1.44,289.2,291.86,i%2?1:2)));
for(const [i,f] of sides(room).entries()){
  if(i===0)continue;
  const w=f.long/2,holes=i===2||i===4?[windowAt(f,0,1.22,284.94,287.93)]:
    i===3?[windowAt(f,0,3.91,285.31,287.97,1,"picture")]:[];
  k.wall(ash,f,-w,w,284.66,289.2,0,holes);
  if(i>=2&&i<=4) {
    // Low relief scrolls over the music-room lights between paired shafts.
    const n=i===3?11:4;
    for(let j=0;j<n;j++)
      k.hoop(joint,f,[(j-(n-1)/2)*.34,288.327],[[.072,.025],[.049,.042]],9);
    block(f,trim,0,.147,288.125,288.57,-.012,.1);
  }
  if(i>=2&&i<=4)for(const s of [-1,1]) {
    pole(trim,fPoint(f,s*(w-.317),.09),[[.215,284.8],[.215,285.09],[.165,285.2],[.142,288.51],[.216,288.62],[.216,288.74]]);
  }
}
function fPoint(f,u,d){const [x,,z]=f.at(u,0,d);return [x,-z];}
k.lid(terrace,room,289.2);
k.ledge(edge,room,[[0,288.59],[.1,288.71],[.1,288.78],[.18,288.9],[.2,289.18],[0,289.2]]);
const solid=[[-9.6,0],...walls.slice(1,-1),[-9.6,10.55]];
prism(plinth,solid,277.1,284.09);
prism(plinth,[[-9.6,.02],[.58,.02],...solid.slice(5)],284.09,284.49);
prism(ash,room,281,284.66);
for(const f of sides(solid).slice(5,-1))
  k.mould(trim,f,-f.long/2,f.long/2,[[.025,284.36],[.12,284.51],[.12,284.65],[0,284.79]]);
for(const [i,f] of sides(walls).entries()){
  if(i>=1&&i<=3)continue;
  k.mould(trim,f,-f.long/2,f.long/2,[[0,288.75],[.125,288.87],[.125,289.03],[0,289.13]]);
}
k.lid(soffit,walls,292.74);

const upper=grow(walls,.67);
k.ledge(trim,walls,[[-.07,292.56],[.12,292.69],[.15,292.78],[.64,292.96],[.67,293.17]]);
k.ledge(flash,walls,[[.67,293.14],[.705,293.16],[.705,293.23],[.63,293.24]]);
// Inside the raised cornice the court roof sits 0.4 m below the eaves.
const well=grow(stairRoof,-.08);
k.lid(terrace,well,292.84);
skin(joint,[lift([...well].reverse(),292.84),lift([...well].reverse(),293.22)],{cap:false});
k.lid(soffit,[upper[0],upper[1],well[0],well[5],well[4],well[3],...upper.slice(4)],293.195);
for(let i=0;i<3;i++)quad(trim,pt(upper[i+1],293.22),pt(upper[i+2],293.22),pt(well[i+1],293.22),pt(well[i],293.22));
for(const [i,f] of sides(walls).entries()){
  const w=f.long/2;
  if(f.long>.1){
    picture(fret,(u,v)=>f.at(u,292.414+v,.013),[[-w,-.129],[w,-.129],[w,.129],[-w,.129]],.517,.258);
    k.mould(trim,f,-w,w,[[0,292.23],[.043,292.26],[.046,292.29]]);
  }
  // The cornice continues around the tower. Give each small chord
  // one modillion and keep the long runs evenly spaced.
  k.row(soffit,f,-w,w,.47,.163,292.72,292.966,.085,.49);
}


// Fourteen hipped dormers. Each wing carries five, the pavilion four.
function dormer(x,y,angle,w=1.80,count=2,depth=2.98){
  const f=face(x,y,angle), a=w/2, b=295.18, h=296.40;
  const opening=windowAt(f,0,w-.42,293.62,294.935,count,"attic");
  opening.deep=.095;
  k.wall(patina,f,-a,a,293.12,b,0,[opening]);
  for(const s of [-1,1]){
    const cheek=[f.at(s*a,293.13),f.at(s*a,293.13,-depth),f.at(s*a,b,-depth),f.at(s*a,b)];
    quad(flash,...(s>0?cheek:cheek.reverse()));
    block(f,flash,s*(a-.053),.106,293.2,b,0,.055);
  }
  block(f,flash,0,w+.40,b-.13,b,-depth,depth+.24);
  const t=a+.20, m=count>2 ? a-.84 : 0;
  const A=f.at(-m,h,-1.02),B=f.at(m,h,-1.02),C=f.at(m,h,-depth),D=f.at(-m,h,-depth);
  const l=f.at(-t,b,.24),q=f.at(t,b,.24);
  tile(m?[l,q,B,A]:[l,q,A]);
  tile([q,f.at(t,b,-depth),C,B]);tile([f.at(-t,b,-depth),l,A,D]);
  if(m){tile([A,B,C,D]);bar(ridge,A,B,.072);bar(ridge,B,C,.072)}
  bar(ridge,l,A,.079);bar(ridge,q,B,.079);bar(ridge,A,D,.079);
}
for(const x of [-11.34,-3.53])dormer(x,10.79,90,2.08,4);
dormer(-14.65,5.23,180,1.83);
dormer(-9.43,-.18,270,2.78,4);
dormer(-3.63,-.18,270);
for(const y of [-11.71,-3.89])dormer(11.24,y,0,2.10,4);
dormer(5.8,-15.22,270);
dormer(.27,-10.02,180,2.76,4);
dormer(.27,-4.2,180);
for(const u of [-3.52,0,3.52])dormer(...diag(u,9.45),45,1.72,2,2.48);
dormer(...diag(0,-1.56),225,2.46,3,2.79);
// Elliptical copper lights and the much shallower eyebrow on the court pitch.
function oval(f,u,h,d,w,H){
  const q=(i,s,v)=>f.at(u+w*s*cos(i*PI/10),h+H*s*sin(i*PI/10),v);
  for(let i=0;i<20;i++){
    const band=(m,a,b,v,z)=>quad(m,q(i,a,v),q(i+1,a,v),q(i+1,b,z),q(i,b,z));
    band(flash,1.47,1.47,d-.94,d-.03);band(patina,1.49,1.15,d,d+.08);
    band(sash,1.15,.96,d+.08,d+.055);band(flash,.96,.92,d+.055,d+.02);
    tri(pane,f.at(u,h,d+.019),q(i,.92,d+.02),q(i+1,.92,d+.02));
  }
  block(f,patina,u,1.02,h-.52,h-.408,d-.5,.6);
  k.hoop(patina,f,[u,h],[[H*1.26,d-.08],[H*1.19,d+.09]],16,0,.5);
  for(const t of [-1,1])k.hoop(patina,f,[u+.35*t,h-.31],[[.108,d+.055],[.038,d+.096]],9);
}
for(const u of [-1.68,0,1.68])oval(east,u,297.52,6.795,.241,.343);
const brow=Array.from({length:15},(_,i)=>[-.91+.13*i,297.08+.32*sin(PI*i/14)]);
k.slab(iron,west,brow,-1.75,-.99);
for(let j=1;j<brow.length;j++)bar(patina,west.at(...brow[j-1],-.97),west.at(...brow[j],-.97),.065);
block(west,patina,0,1.91,297.01,297.09,-1.6,.64);

// Balusters between low square piers. Keep the open spaces as real gaps.
function rail(points,h,scale=1,posts=true) {
  const at=(p,v)=>pt(p,h+scale*v);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=hypot(...sub(a,b)),n=max(1,Math.round(len/(.245*scale)));
    bar(railing,at(a,.081),at(b,.081),.277*scale,.17*scale);
    bar(railing,at(a,.722),at(b,.722),.291*scale,.134*scale);
    for(let j=0;j<n;j++){
      // Bury the ends in the stone rails so each turned spindle needs
      // only three bands. Leave out both hidden caps.
      const [x,y]=mix(a,b,(j+.5)/n);
      skin(railing,[[.081,.138],[.099,.25],[.048,.43],[.085,.679]].map(
        ([r,v])=>round(r*scale,h+scale*v,5,x,-y)),{cap:false});
    }
  }
  if(posts)for(const p of points){
    k.square(railing,...p,[[.2,h],[.2,h+.17*scale],[.165,h+.19*scale],[.165,h+.67*scale],[.21,h+.73*scale],[.21,h+.835*scale]],-45);
  }
}
rail([...room.slice(1),room[0]],289.175,.72);
// The basement windows in the March 2012 view are in the veranda wall,
// not in the rooms behind it. The visitor map gives the order of the bays.
// The small window chords separate the circular parts of the parapet.
const sBend=[-47,-33,-14,-5,8,26,37,48].map(a=>face(12.42,1.09,a).plan(0,3.85));
const nBend=[42,55,66,84,96,108,126,139].map(a=>face(1.49,11.98,a).plan(0,3.86));
const rim=[[14.18,-9.97],[14.18,-2.42],...sBend,[14.09,4.56],[14.09,7.62],
  diag(-4.02,15.35),diag(4.02,15.35),[7.12,13.74],[4.94,13.74],...nBend,
  [-1.88,13.74],[-7.4,13.74],[-8.41,12.61],[-8.41,10.55]];
const deck=[[10.43,-9.97],...rim,[-8.41,9.9],[0,9.9],[8,1.1],[10.43,0]];
function cellar(f,u,w){
  const a=282.83,b=284.01;
  block(f,trim,u,w+.1,a-.1,a,-.03,.145);
  return {u0:u-w/2,u1:u+w/2,y0:a,y1:b,deep:.176,side:joint,fill:(_,d)=>{
    panel(f,"paint #20292b",u,w,a,b,d);
    for(const v of [-.42,0,.42])block(f,trim,u+v*w,.058,a,b,d,.06);
    for(const h of [a+.1,b-.13])panel(f,iron,u,w,h,h+.035,-.041);
    for(let j=-3;j<=3;j++)panel(f,iron,u+j*w*.134,.024,a,b,-.037);
  }};
}
const openings=new Map([
  [0,[[.57,1.03]]],[1,[[-1.81,1.14],[1.85,1.15]]],
  [4,[[0,.96]]],[7,[[0,.99]]],[11,[[0,1.13]]],[15,[[0,1.04]]],
  [19,[[0,1.01]]],[22,[[0,1.03]]],[25,[[-1.49,1.15],[1.49,1.12]]],
  [27,[[0,1.04]]]
]);
for(const [i,f] of sides(deck).entries()){
  const h=(openings.get(i)??[]).map(([u,w])=>cellar(f,u,w));
  if(h.some(o=>Math.max(o.u1,-o.u0)>f.long/2))throw Error("Check terrace bay "+i);
  k.wall(plinth,f,-f.long/2,f.long/2,277.28,284.74,0,h);
}
prism(terrace,grow(deck,.04),284.74,284.84);
k.ledge(railing,deck,[[0,284.47],[.14,284.56],[.14,284.78],[.04,284.82]]);
rail([[10.94,-9.97],...rim.slice(0,3)],284.84);
rail(sBend,284.84,1,false);
rail([...rim.slice(9,13),diag(-2.75,15.35)],284.84);
rail([diag(2.75,15.35),...rim.slice(13,17)],284.84);
rail(nBend,284.84,1,false);
rail(rim.slice(23),284.84);
// Split upper flights wind around the middle pier, followed by a fan of
// broad steps. Lower risers meet the local hill, without changing scene.hills.
const stair=(t,R)=>diag(R*sin(t),15.35+R*cos(t));
const fan=(from,to,R,n)=>Array.from({length:n+1},(_,i)=>stair(from+(to-from)*i/n,R));
const middle=fan(-PI/2,PI/2,1.115,14);
prism(plinth,middle,281,284.84);
rail(middle,284.84,1,false);
for(const s of [-1,1]){
  for(let j=0;j<4;j++){
    const t=PI/2-j*.2,u=t-.2,H=284.6775-.1625*j;
    const p=[stair(s*t,1.08),stair(s*t,2.68),stair(s*u,2.68),stair(s*u,1.08)];
    prism(trim,s===1?p.reverse():p,281,H);
    const a=stair(s*t,2.735),b=stair(s*u,2.735);
    bar(railing,pt(a,H+.25),pt(b,H+.09),.31,.17);
    bar(plinth,pt(a,H-.3),pt(b,H-.46),.284,.98);
  }
}
for(let i=0;i<5;i++){
  const R=2.82+i*.34,h=284.18-i*.188;
  const p=fan(-.84,.84,R,18);
  prism(joint,[...p,diag(0,15.28)],280.2,h);
  prism(trim,[...p,diag(0,15.28)],h-.04,h+.033);
}
// Fit the pictured drive and the toe of the steps into the coarser
// Portland ground. Interpolate from measured thresholds to map grade.
function apron(a,b,c,d){
  if(cross(sub(b,a),sub(c,a))[1]<=0)throw Error("Inverted landing");
  quad(drive,a,b,c,d);
  for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])
    quad(plinth,[p[0],279,p[2]],[q[0],279,q[2]],q,p);
}
const track=(y,h)=>[pt([-14.13,y],h),pt([-9.575,y],h)];
const lanes=[track(-3.1,284.04),track(-.35,284.13),track(5.7,284.13),track(10.65,282.65),
  [pt([-14.13,12],281.97),pt([-9.575,12],282.30)]];
for(let i=1;i<lanes.length;i++)apron(...lanes[i-1],...[...lanes[i]].reverse());
const toe=fan(-.837,.837,4.14,16),end=fan(-.837,.837,5.88,16);
for(let i=1;i<toe.length;i++){
  const v=j=>pt(end[j],282.96-.115*(end[j][1]-end[j][0]+.55)*r);
  apron(pt(toe[i-1],283.31),v(i-1),v(i),pt(toe[i],283.31));
}
// Low plantings immediately against the veranda and the west court. The
// 2019 low returns and Commons views give the extents, not individual shrubs.
// Sample both triangles of the map cell to keep the margins on the hill.
const {half,across,steps}=scene.hills;
let z=0;
const levels=steps.map(delta=>(z+=delta)/10);
function grade([x,y]){
  const c=cos(bearing*deg),s=sin(bearing*deg),t=(across-1)/(2*half);
  const a=(half-2986+x*c+y*s)*t,b=(half-580+x*s-y*c)*t;
  const i=Math.floor(a)+Math.floor(b)*across,u=a%1,v=b%1;
  const A=levels[i],B=levels[i+1],C=levels[i+across],D=levels[i+across+1];
  return datum-282.8+(u+v<=1?A+u*(B-A)+v*(C-A):D+(1-u)*(C-D)+(1-v)*(B-D));
}
// Small forecourt outside the stair hall. Follow crossfall on the slopes.
// The landing rises gently away from the threshold where the terrain does.
const pad=[5.49,5.94,6.62,7.36,8.11,9.04,10.15,11.14,11.75].map((d,i)=>{
  const w=1.97-.055*i,offset=.28*sin((d-5.49)*.75);
  return Array.from({length:7},(_,j)=>{
    const p=west.plan((3-j)*w/3+offset,d);
    return pt(p,i===0?284.13:grade(p)+(i===8?-.048:.058));
  });
});
for(let i=1;i<pad.length;i++){
  const a=pad[i-1],b=pad[i];
  for(let j=1;j<a.length;j++)quad(drive,a[j-1],a[j],b[j],b[j-1]);
  for(const [p,q] of [[b[0],a[0]],[a[6],b[6]]])quad(joint,[p[0],283,p[2]],[q[0],283,q[2]],q,p);
}

const earth="dull #63503b", turf="dull #74854b";
const green=["dull #465e37","dull #596f38","dull #607943","dull #435731"];
let seed=1914;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function shrub(p,w,h,base=grade(p)){
  const m=green[Math.floor(rand()*green.length)];
  const a=[[.7,-.15],[1,.46],[.77,.84],[.31,1]].map(([r,t])=>
    round(w*r,base+h*t,7,p[0],-p[1]).map(([x,y,z])=>
      [x+w*(rand()-.5)*.2,y+h*(rand()-.5)*.12,z+w*(rand()-.5)*.2]));
  skin(m,a,{cap:true});
  // Break up the silhouette of the clipped shrubs with two lower lobes.
  for(const s of [-1,1]){
    const dx=w*.58*s,dy=w*.38*sin(p[1]*2);
    const row=round(w*.61,base+.32*h,6,p[0]+dx,-p[1]-dy);
    for(let i=0;i<6;i++){
      const b=row[i],c=row[(i+1)%6];
      tri(m,b,c,pt([p[0]+dx*1.12,p[1]+dy],base+.72*h));
      tri(m,c,b,pt([p[0]+dx,p[1]+dy],base-.21*h));
    }
  }
}
// Build a tapered margin below the windows. The last strip runs into
// grade rather than leaving an exposed vertical edge at the bed.
function border(nodes){
  const rows=nodes.map(([p,q,rise],i)=>{
    const h=grade(p)+rise;
    return [pt(p,h),pt(mix(p,q,.52),h-.08),pt(q,grade(q)+(i===0||i===nodes.length-1?-.05:.045)),
      pt(mix(p,q,1.24),grade(mix(p,q,1.24))-.065)];
  });
  for(let i=1;i<rows.length;i++){
    const P=rows[i-1],Q=rows[i];
    for(let j=0;j<3;j++)quad(j===2?turf:earth,P[j],P[j+1],Q[j+1],Q[j]);
    const n=max(1,Math.round(hypot(...sub(Q[1],P[1]))/1.22));
    for(let j=0;j<n;j++){
      const t=(j+.48)/n,q=mix(mix(P[0],Q[0],t),mix(P[1],Q[1],t),.77+rand()*.35);
      shrub([q[0],-q[2]],.47+rand()*.28,.54+rand()*.44,q[1]-.09);
    }
  }
}
border([
  [[14.1,-9.86],[14.9,-10.3],-.05],[[14.1,-7],[15.92,-7.29],.53],
  [[14.1,-2.6],[17.1,-2.96],.38],[[15.8,-.78],[18.1,-1.2],.29],
  [[16.13,1.15],[18.5,1.15],.2],[[15.41,3.29],[17.77,4.88],.22],
  [[14.0,4.53],[16.57,6.49],.13],[[14,7.55],[15.19,8.81],-.035]
]);
border([
  [[7.63,13.66],[8.25,15.12],-.045],[[4.9,13.65],[6.56,16.14],.35],
  [[3.79,14.96],[4.92,17.28],.5],[[1.54,15.83],[1.61,18.63],.51],
  [[-.88,14.9],[-2.2,17.92],.47],[[-1.88,13.65],[-3.43,17.42],.46],
  [[-6.9,13.65],[-7.28,16.28],.36],[[-8.33,12.54],[-9.13,13.58],-.04]
]);
for(const [x,y,w,h] of [[14.91,4.65,.68,2.81],[5.11,14.51,.63,2.77],
  [14.24,8.9,.67,1.05],[14.99,8.15,.78,1.11],[15.83,7.52,.71,.96],
  [8.18,14.67,.65,1.08],[9.22,13.91,.74,1.1],[-6.52,-1.31,.82,1.53],
  [-6.64,-2.61,.71,1.06],[-6.34,-3.85,.73,1.68],[-5.83,-4.64,.67,.97],
  [-1.91,-6.87,.63,1.44],[-.95,-7.15,.91,1.63],[-.41,-8.39,.69,1.24],
  [-.55,-9.58,.74,1.15],[-.76,-10.81,.93,1.5],[-.47,-12.32,.83,1.27],
  [-.42,-13.87,.77,1.34]])shrub([x,y],w,h);

// The open drive and piers should read even before close detail loads.
const everyFourth=(_,i)=>i%4===0;
mass([solid[0],...ends.slice(1),...southArc.filter(everyFourth),...northArc.filter(everyFourth),solid.at(-1)],277.1,eave);
mass(room,281,289.2);
mass(southBay,276.4,289.2);
mass(porch,288.1,eave);
for(const y of [.47,5.22,10.06])mass(box(-14.14,-13.08,y-.47,y+.47),281,288.1);
for(const data of distant.s.sets.values())for(let i=1;i<data.length;i+=3)data[i]-=datum;
distant.turn(-bearing);

// Export on the station's terms. Only the edited ID is removed from the
// ordinary buildings. The original contributor and shape sources stay put.
for(const [name,data] of g.sets){
  if(!data.every(Number.isFinite))throw Error("Non-finite coordinate in "+name);
  for(let i=1;i<data.length;i+=3)data[i]-=datum;
}
k.turn(-bearing);
const temp=mkdtempSync(join(tmpdir(),"pittock-"));
try{
  const file=join(temp,"pittock.glb");
  const plain=join(temp,"pittock-silhouette.glb");
  writeFileSync(plain,distant.save());
  writeFileSync(file,k.save());
  if(exportFile)copyFileSync(file,exportFile);
  for(const f of ["place.json","scene.json","facts.json"])copyFileSync(join(folder,f),join(temp,f));
  const model=await addLandmark(temp,file,{
    id:"pittock-mansion",name:original.name,building:id,at:spot([0,0]),by,terrainFit:true,plain,
    source:"https://www.openstreetmap.org/way/73908289",credit:"OpenStreetMap contributors",license:"ODbL-1.0",
    notes:"Refines zhou-boxuan’s eight sections using the 2019 Metro scan, historic inventory, museum floor plans and photographs. Wing and pavilion roof slopes, both cones and five chimney caps fitted to returns. Wall offsets, glazing, ornament, colors, steps and grade transitions are estimates. See SOURCES.md and site/scripts/art/portland-pittock-mansion.mjs."
  },console.log);
  model.houses=[solid,room,southBay,...[.47,5.22,10.06].map(y=>box(-14.14,-13.08,y-.47,y+.47))].map(p=>({building:id,outline:p.map(spot)}));
  if(original.sections){
    const source="https://github.com/william-wei-zhu/opencities/blob/43d5d7edeae26f33fb85776eabebeb764878ffe6/places/us/portland/"+record;
    original.facts={...original.facts,height:{value:original.sections[3].top,source,checked:"2026-12-28"}};
    delete original.sections;
    original.notes="Retains the original estimated 18.2 m overall height. The detailed landmark replaces the eight sections. The central stack reaches about 301.7 m above sea level in the 2019 scan, with nearby grade about 283.5 m. See SOURCES.md for the survey, sloping site and original approximation.";
    writeFileSync(join(folder,record),JSON.stringify(original,null,1)+"\n");
  }
  for(const dir of ["near","models"])mkdirSync(join(folder,dir),{recursive:true});
  for(const suffix of [".bin","-small.bin"]){
    const f="near/"+model.id+suffix;copyFileSync(join(temp,f),join(folder,f));
  }
  saveModel(folder,model);
  writeFileSync(join(folder,"scene.json"),JSON.stringify(addToScene(scene,model,place.center)));
  writeFileSync(join(folder,"place.json"),withLandmarks(readFileSync(join(temp,"place.json"),"utf8"),place.landmarks));
}finally{
  rmSync(temp,{recursive:true});
}
