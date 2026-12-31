// node site/scripts/art/portland-occ-plaza.mjs
// Oregon Convention Center public paths north and east of the hall.
// Node 24 at repository root. Measured plan in metres east / north of Portland's center.
/*
## Oregon Convention Center public paths

Rebuild with Node 24 from the repository root using `node site/scripts/art/portland-occ-plaza.mjs`. The offsets in
[the local plan](./portland-occ-paths.json) are metres east and north of the Portland center. Convert degrees at
111,320 metres per degree, multiplying longitude by cos(45.52°). The model uses the city's triangular ground.
Walking strips follow that surface across the lawn, sidewalks and last approach to the doors.

Sources checked December 29, 2026

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL
1.0](https://opendatacommons.org/licenses/odbl/1-0/). [NE Holladay and MLK
extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=-122.66455,45.52825,-122.66160,45.53023). The
[Holladay sidewalk](https://www.openstreetmap.org/way/1490064580), MLK way 1217006019, 1217006020, plaza ways
1217006024 and 1217006026–30 locate the public paths. The hall's existing arc sets the inside limit. Planted areas
160949703, 223614782 and 943055765–68 supply the six outlines. Those same six block shrubs in gardens.json give
way to beds in the model.
- Crossing ways [125785918](https://www.openstreetmap.org/way/125785918) and
[125785935](https://www.openstreetmap.org/way/125785935) give the alignment and paving stones on Holladay. Nodes
2324964242 and 2324964238 locate lowered tactile kerbs and 11218865618 the lowered MLK kerb. The drinking fountain
is node 13263707202. Bicycle areas [450687910](https://www.openstreetmap.org/way/450687910) and
[450687909](https://www.openstreetmap.org/way/450687909) have capacity for 20 and 12 bicycles. Only the north end
of the second is in the model.
- [Mayer/Reed](https://www.mayerreed.com/portfolio/oregon-convention-center-renovation/) describes the outdoor
terrace, wood, basalt, weathering steel, landscaping and MLK rain garden.
[LMN](https://lmnarchitects.com/lmn-completes-the-oregon-convention-center-renovation) dates the renovation.
[Oregon Convention Center venue guide, Outdoor
Plazas](https://www.oregoncc.org/sites/default/files/documents/occ_venueguide.pdf#page=14) identifies the open
gathering area and planting strips. General landscaping only. Joint spacing, curb slope, panel pattern, furniture,
lighting, poles, species, tree locations, stones, rail details and the stepped lawn within the large planted area
are estimates. No signs, logos, artworks, images or textures were copied.
- [2019 Metro survey](https://www.fisheries.noaa.gov/inport/item/71982), Oregon Lidar Consortium and USGS 3DEP,
[point cloud](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/OR_OLCMetro_2019/ept.json), NAVD88 metres.
Ground returns check the slope between the northeast corner and the doors. They predate the finished landscape. No
station, transit data or building is replaced by this layer.
*/
import { existsSync,readFileSync,writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import {ShapeUtils,Vector2} from 'three'
import {groundFrom} from '../../../packages/opencities/src/builder/bridges.mjs'
import {soup,packNear,lightShape} from '../../../packages/opencities/src/builder/detail.mjs'
import {addToScene,saveModel} from '../../../packages/opencities/src/builder/landmark.mjs'
import {checkModel,outlinesOf} from '../../../packages/opencities/src/check.mjs'
const root=new URL('../../../places/us/portland/',import.meta.url)
const read=f=>JSON.parse(readFileSync(new URL(f,root)))
const save=(f,b)=>writeFileSync(new URL(f,root),b)
const id='occ-plaza',building='w1490064580',name='Oregon Convention Center plaza',source='https://www.openstreetmap.org/way/1490064580'
const ways=JSON.parse(readFileSync(new URL('./portland-occ-paths.json',import.meta.url)))
const scene=read('scene.json'),place=read('place.json'),gardens=read('gardens.json')
const prior=scene.models.find(m=>m.name===id)
assert.equal(existsSync(new URL('models/'+id+'.json',root)),Boolean(prior),'Check existing plaza first')
if(prior){
 const m=read('models/'+id+'.json')
 assert(m.by==='modeselektr' && m.building===building && m.source===source && m.id===id,'Check plaza authorship and location')
}else{
 for(const suffix of ['.bin','-small.bin'])assert(!existsSync(new URL('near/'+id+suffix,root)))
}
const {sin,cos,PI,hypot,max,min,ceil,round,floor,abs}=Math
const X=1200,Y=1050,lat=111320,lon=lat*cos(45.52*PI/180)
assert.deepEqual(place.center,[45.52,-122.678])
const at=[45.52+Y/lat,-122.678+X/lon].map(n=>+n.toFixed(7))
const terrain=groundFrom(scene.hills,true)
const grade=([x,y])=>terrain([2*x,2*y])
const foot=round(groundFrom(scene.hills)([2*X,2*Y])*10)/10
// Feather the new surface into the raised sidewalk along the two streets.
function pad(x,y){
 const r=Math.min(1,Math.max(0,(x-1256.65)/2.15,(y-1103.4)/2.1))
 return .176*r
}
const lift=([x,y],z=0)=>[x,y,grade([x,y])+z+pad(x,y)],plus=(a,b)=>a.map((v,i)=>v+b[i]),diff=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,r)=>a.map(v=>v*r)
const dist=(a,b)=>hypot(...diff(a,b)),mix=(a,b,r)=>plus(a,mul(diff(b,a),r))
const unit=a=>mul(a,1/(hypot(...a)||1)),cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const near=soup(),far=soup(),mobile=soup()
let smallDetail=true,extra=false
let target=near,seed=1989
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pick=a=>a[floor(rand()*a.length)]
function tri(a,b,c,color,kind=7,up=false){
 let n=unit(cross(diff(b,a),diff(c,a)))
 if(hypot(...n)<.9)return
 if(up&&n[2]<0){[c,b]=[b,c];n=mul(n,-1)}
 const out=target
 for(const target of out===near&&smallDetail?[near,mobile]:[out]){
 for(const [x,y,z] of [a,b,c]){
  target.position.push(x-X,z-foot,Y-y)
  target.color.push(color);target.normal.push(n[0],n[2],-n[1]);target.uv.push(0,0)
 }
 target.kind.push(kind);target.under.push(kind);target.picture.push(0);target.flat.push(color)
 }
}
function quad(a,b,c,d,color,k=7,up=false){tri(a,b,c,color,k,up);tri(a,c,d,color,k,up)}
function beam(a,b,w,h,col,k=5){
 const u=unit(diff(b,a)),v=mul(unit(cross(abs(u[2])>.99?[1,0,0]:[0,0,1],u)),w/2),t=mul(unit(cross(u,v)),h/2)
 const side=p=>[plus(v,t),diff(t,v),mul(plus(v,t),-1),diff(v,t)].map(s=>plus(p,s))
 const l=side(a),r=side(b)
 quad(...l.slice().reverse(),col,k);quad(...r,col,k)
 for(let j=0;j<4;j++){const i=(j+1)%4;quad(l[j],l[i],r[i],r[j],col,k)}
}
function lathe([x,y,z],profile,col,k=7,N=8,rag=0){
 // A separate lightweight phone mesh keeps posts, curbs and pavers intact.
 const plant=k===15,stud=col===0x9e6c34
 if(plant||stud)smallDetail=false
 const rings=profile.map(([h,r])=>Array.from({length:N},(_,i)=>{
  const angle=i*2*PI/N,q=r*(1+rag*(rand()-.5));return [x+cos(angle)*q,y+sin(angle)*q,z+h]
 }))
 for(let l=1;l<rings.length;l++)for(let i=0;i<N;i++){
  const a=rings[l-1],b=rings[l],j=(i+1)%N
  quad(a[i],a[j],b[j],b[i],Array.isArray(col)?pick(col):col,k)
 }
 if(plant&&!extra){
  // Keep low planting distinct from the tree silhouettes on small screens.
  target=mobile
  const [h,r]=profile[1],peak=profile.at(-1)[0],a=x*5+y*2
  const pts=Array.from({length:4},(_,i)=>[x+r*cos(a+i*PI/2),y+r*sin(a+i*PI/2),z-.045])
  const cap=pts.map(q=>[x+.72*(q[0]-x),y+.72*(q[1]-y),z+.74*peak])
  for(let i=0;i<4;i++){
   const j=(i+1)%4,c=Array.isArray(col)?col[i%col.length]:col
   quad(pts[i],pts[j],cap[j],cap[i],c,15)
   tri(cap[i],cap[j],[x,y,z+peak],c,15,true)
  }
  target=near
 }
 smallDetail=true
}
// Subdivide the longest edge until triangles follow the same terrain the player stands on.
function carpet(r,h,color,kind=7,step=3.5){
 const f=(a,b,c)=>{
  const L=[dist(a,b),dist(b,c),dist(c,a)],i=L.indexOf(max(...L))
  const rim = max(a[0],b[0],c[0])>1255.7 || max(a[1],b[1],c[1])>1103.2
  if(L[i]<=(rim?min(1.8,step):step)){tri(lift(a,h),lift(b,h),lift(c,h),color,kind,true);return}
  const p=[a,b,c],u=p[i],v=p[(i+1)%3],w=p[(i+2)%3],m=mix(u,v,.5)
  f(u,m,w);f(m,v,w)
 }
 for(const [a,b,c]of ShapeUtils.triangulateShape(r.map(p=>new Vector2(...p)),[]))f(r[a],r[b],r[c])
}
function line(a,b,w,z,col,h=0,k=7,spacing=1.8){
 const [x,y]=unit(diff(b,a)),off=[-y*w/2,x*w/2],n=ceil(dist(a,b)/spacing)
 for(let i=0;i<n;i++){
  const l=mix(a,b,i/n),r=mix(a,b,(i+1)/n)
  if(h)beam(lift(l,z),lift(r,z),w,h,col,k)
  else quad(lift(diff(l,off),z),lift(diff(r,off),z),lift(plus(r,off),z),lift(plus(l,off),z),col,k,true)
 }
}
const path=(r,...opts)=>r.slice(1).forEach((p,i)=>line(r[i],p,...opts))
const close=r=>[...r,r[0]],iron=0x343b3a,clay=0xab7257,cream=0xd8cfb9,basalt=0x696862,rust=0x894b32
const arc=scene.parts.find(p=>p[9]==='w25667700'&&p[10]===2467)
assert(arc && arc.length>=70,"Recheck the hall perimeter")
const wall=Array.from({length:30},(_,j)=>[arc[10+j*2]/2-.3,arc[11+j*2]/2-.4])
// Separate curb cuts and the open space in front of the two door lines.
const edge=[[1107.7,1109.1],[1196.7,1109.3],[1208,1109.5],[1259.4,1109.2],[1262.5,1109.2],[1264.9,1108.15],[1264.9,1105.15],[1262.6,1098],[1262.4,1050],[1264.7,1000],[1265,977],[1263.1,971.2],[1263,955.5]]
// Conforming grid at the shoulder of the sidewalk. Clip only the cells on
// the perimeter. Long, thin triangles across the plaza can open seams on a slope.
const border=[...wall,[1107.7,1076],...edge,[1230,955.5]]
const clip=(r,i,a,k)=>{
 const out=[]
 for(let j=0;j<r.length;j++){
  const u=r[j],v=r[(j+1)%r.length],in1=(u[i]-a)*k>=0,in2=(v[i]-a)*k>=0
  if(in1)out.push(u)
  if(in1!==in2)out.push(mix(u,v,(a-u[i])/(v[i]-u[i])))
 }
 return out
}
const axis=(a,b,d,extra=[])=>[...new Set([...Array.from({length:ceil((b-a)/d)},(_,j)=>a+j*d),b,...extra])].sort((a,b)=>a-b)
const xs=axis(1107,1265,2.5,[1256.65,1258.8]),ys=axis(955,1110,2.5,[1103.4,1105.5])
for(let j=1;j<ys.length;j++){
 const row=clip(clip(border,1,ys[j-1],1),1,ys[j],-1)
 for(let i=1;i<xs.length;i++){
  const cell=clip(clip(row,0,xs[i-1],1),0,xs[i],-1)
  if(cell.length<3)continue
  const color=pick([0xbbb9b1,0xbab8b0,0xb9b7ae,0xbcbab2])
  for(const t of ShapeUtils.triangulateShape(cell.map(q=>new Vector2(...q)),[])){
   const [a,b,c]=t.map(k=>lift(cell[k],.092))
   tri(a,b,c,color,7,true)
  }
 }
}
// Large concrete joints, contrasting diagonal bands and curb stones.
// The artwork on Holladay and at the northeast corner is deliberately absent.
// Rectangular scoring across the open gathering space. Keep it away from the road.
const seam=0x969287
for(let x=1120;x<1257;x+=3.38){
 const hits=[]
 for(let i=0;i<wall.length-1;i++){
  const [a,b]=wall[i],[c,d]=wall[i+1]
  if(x>=min(a,c)&&x<max(a,c))hits.push(b+(x-a)*(d-b)/(c-a))
 }
 if(x>1245.5 || hits.length){
  const y=x>1245.5?958:Math.max(...hits)
  line([x,y],[x,1103.55],.041,.147,0xa39f97)
 }
}
for(let y=957.25;y<1104;y+=3.38){
 const hits=[]
 for(let i=0;i<wall.length-1;i++){
  const [a,b]=wall[i],[c,d]=wall[i+1]
  if(y>=min(b,d)&&y<max(b,d))hits.push(a+(y-b)*(c-a)/(d-b))
 }
 if(y>1090.1 || hits.length)line([y>1090.1?1109:Math.max(...hits),y],[1256.9,y],.04,.148,0xa39f97)
}

function rule(a,b,z=.132){line(a,b,.034,z,seam)}
for(let i=0;i<edge.length-1;i++){
 const a=edge[i],b=edge[i+1]
 // Interrupt the curb at the five approaches. Don't run stone under a pad.
 const wall=(a,b)=>line(a,b,.26,.049,cream,.252,1,2.7)
 if(i===0){
  wall(a,[1121,1109.13])
  wall([1124,1109.14],[1195.15,1109.29])
 }else if(i===1)wall([1198.25,1109.33],b)
 else if(i===10)wall(a,[1263.61,972.75])
 else if(i===11)wall([1263.1,969.65],b)
 else if(i!==3&&i!==5)wall(a,b)
}
for(let x=1109;x<1258;x+=2.43)rule([x,1109],[x,1103.9])
for(let n=1105;n<1109;n+=1.95)rule([1108,n],[1259.5,n])
for(let x=1110;x<1250;x+=9.7)for(const a of [-1,1]){
 const y=x<1198?1102:1104
 line([x,1109.05],[x+a*(1109-y),y],.37,.175,clay)
}
const curb=y=>y>=1098?1262.6:y>=1050?1262.4+(y-1050)*.2/48:y>=1000?1264.7-(y-1000)*2.3/50:y>=977?1265-(y-977)*.3/23:1263.05
for(let y=956;y<1104;y+=2.45)rule([curb(y)-5.65,y],[curb(y)-.2,y])
for(let y=960;y<1099;y+=9.8)for(const a of [-1,1])line([curb(y)-.25,y],[curb(y+a*4.9)-5.55,y+a*4.9],.36,.17,clay)
for(const x of [2.05,4.1])path(edge.slice(6).map(([a,b])=>[a-x,b]),.046,.139,seam)
for(const k of [1217006024,1217006026,1217006027,1217006028,1217006029,1217006030]){
 const r=ways[k]
 assert(r?.length>=2,"Check the public path "+k)
 path(r,.21,.133,0x9f8874)
}
// Kerbs at nodes 2324964242 and 2324964238 have tactile paving.
// Western crossings 125785935 and 125785920, MLK at 11218865618.
// Geometry is approximate, in particular the apron over the stock sidewalk.
for(const [x,y,rot]of [[1261,1109.2,0],[1264.88,1106.65,1],[1263.1,971.15,1],[1196.7,1109.3,0],[1122.5,1109.13,0]]){
 const p=(a,b)=>rot?[x-b,y+a]:[x+a,y-b]
 const strip=(u,v,r,t,h,col)=>quad(lift(p(u,r),h),lift(p(v,r),h),lift(p(v,t),h),lift(p(u,t),h),col,7,true)
 // Lowered apron and cheeks. Colour-coded, flush warning panels.
 for(const side of [-1,1]){
  const a=side*1.31,b=side*1.54
  quad(lift(p(a,0),.103),lift(p(b,0),.17),lift(p(b,1.4),.115),lift(p(a,1.4),.104),cream,1,true)
  line(p(a,.01),p(a,1.5),.048,.117,seam)
  rule(p(b,1.5),p(0,1.5))
 }
 strip(-1.32,1.32,-.04,1.49,.104,0xc7c1b5)
 strip(-1.32,1.32,.12,.85,.113,0x94734e)
 for(let t=-3;t<3;t++)strip(t*.433+.009,(t+1)*.433-.009,.14,.83,.124,0xc09446)
 for(let i=-12;i<=12;i++)for(let j=0;j<6;j++){
  const q=p(i*.102,.215+.107*j)
  lathe(lift(q,.124),[[0,.036],[.023,.027],[.023,0]],0x9e6c34,7,5)
 }
}
// Two stone crossings (OSM 125785918, 125785935) span the lane to
// the station. End at the refuge, clear of the railway and its markings.
for(const [x,start,end] of [[1196.69,1109.31,1115.2],[1261,1109.21,1115.2]]){
 const pt=(u,v)=>[x+u,v,grade([x+u,v])+.063]
 const band=(l,r,y,b,col)=>quad(pt(l,y),pt(r,y),pt(r,b),pt(l,b),col,7,true)
 for(const side of [-1,1])band(1.42*side,1.57*side,start,end,0xbdb5a4)
 for(let j=0;j<22;j++){
  const a=start+j*(end-start)/22,b=start+(j+1)*(end-start)/22
  const off=(j%2)*.355
  for(let i=-3;i<2;i++){
   const l=max(-1.41,i*.71+off),r=min(1.41,(i+1)*.71+off)
   if(r-l>.01)band(l+.004,r-.004,a+.004,b-.004,[0x916e58,0x96745d,0x9a7961,0x946d59][(i+3+j*3)%4])
  }
 }
}
// Pavement scoring ends at the sidewalk. Keep the corner open.
for(const [u,v]of [[1257.9,1108.9],[1264.53,1103.3],[1193.5,1108.8]]){
 for(const d of [-1,1])line([u-1.22,v+d*.23],[u+1.22,v+d*.23],.05,.133,seam)
}
// Bands of contrasting pavers and recessed warm markers along the last approach.
for(const [x,y,dx,dy] of [[1242,974.6,16,0],[1129.5,1087,0,20]]){
 const len=dx+dy
 const p=(a,b)=>[x+(dx*a-dy*b)/len,y+(dy*a+dx*b)/len]
 for(const s of [-1,1]){
  line(p(0,s*4.35),p(len,s*4.35),.36,.168,clay)
  for(let i=2;i<len;i+=2.2)lathe(lift(p(i,s*3.45),.137),[[0,.145],[.029,.145],[.029,0]],0xffd995,9,9)
 }
 for(let t=0;t<len;t+=2.25)rule(p(t,-4.2),p(t,4.2))
 for(let t=-2.3;t<4;t+=2.3)rule(p(0,t),p(len,t))
}
function bench(a,b){
 const [x,y]=unit(diff(b,a)),p=(t,r,z)=>lift(plus(mix(a,b,t),[-y*r,x*r]),z)
 for(const i of [.12,.88]){
  beam(p(i,-.26,.303),p(i,.26,.303),.2,.53,basalt,1)
  beam(p(i,-.285,.536),p(i,.285,.536),.24,.055,iron,5)
 }
 // A thin shadow rail below the seats and pairs of recessed fasteners.
 for(const side of [-1,1])beam(p(.07,side*.182,.49),p(.93,side*.182,.49),.064,.082,iron,5)
 for(let i=-2;i<=2;i++)beam(p(0,i*.12,.605),p(1,i*.12,.605),.103,.105,i%2?0x98603b:0xaa7546,7)
 smallDetail=false
 for(let i=-2;i<=2;i++)for(const j of [.12,.88])lathe(p(j,i*.12,.654),[[0,.016],[.008,.016],[.008,0]],0x534738,5,5)
 smallDetail=true
}
function lamp(p){
 const [x,y,b]=lift(p,.025),q=(u,h)=>[x+u,y,b+h]
 lathe(q(0,0),[[0,.23],[.19,.23],[.31,.15],[.96,.14],[1.09,.078],[3.98,.065],[4.18,.11],[4.3,0]],iron,5,9)
 for(const sign of [-1,1]){
  beam(q(0,3.69),q(.49*sign,3.99),.072,.07,iron)
  lathe(q(.51*sign,3.96),[[0,.065],[.11,.16],[.15,.16],[.165,0]],iron,5)
  lathe(q(.51*sign,4.105),[[0,.122],[.15,.205],[.37,.155],[.48,.058],[.5,0]],0xffeed4,9,9)
  lathe(q(.51*sign,4.56),[[0,.09],[.13,0]],iron,5)
 }
}
for(const p of [[1139,1108.3],[1177,1108.1],[1209,1108.7],[1244.95,1108.55],[1262.15,1092],[1261.7,1069],[1262.5,1040],[1263.45,1013],[1264.1,985],[1256,982.1],[1255.5,966.9],[1194.6,1091],[1239.7,1059.6]])lamp(p)
for(const x of [1239,1244]){
 const p=lift([x,1098.6],.06)
 lathe(p,[[0,.27],[.5,.27],[.6,.103],[12,.064],[12.19,0]],0xbbc0be,5,9)
}
// OSM stands 450687910 (20 spaces) and the northern end of
// 450687909 (12). A hoop has two sides. Anchor each at both feet.
const hoops=[...Array.from({length:10},(_,j)=>[1149.25+j*1.6,1101.63-.22*j,false]),
 ...Array.from({length:3},(_,j)=>[1255.07,[961.05,957.5,956][j],true])]
for(const [x,y,turn] of hoops){
 const p=lift([x,y],.082)
 const ring=[[0,-.39,0],[0,-.39,.67],[0,-.31,.81],[0,-.16,.89],[0,.16,.89],[0,.31,.81],[0,.39,.67],[0,.39,0]]
 const at=([,s,h])=>plus(p,turn?[s,0,h]:[0,s,h])
 ring.slice(1).forEach((v,j)=>beam(at(ring[j]),at(v),.057,.057,0x525859))
 for(const side of [-1,1]){
  const foot=at([0,.39*side,.012])
  beam(plus(foot,[-.082,0,0]),plus(foot,[.082,0,0]),.14,.055,iron)
 }
}
// The drinking fountain is mapped at OSM node 13263707202.
lathe(lift([1205.5,1100],.06),[[0,.27],[.12,.23],[.85,.14],[.98,.34],[1.04,.34],[1,.08],[1.1,0]],0x506563,5,12)
// Use each surveyed outline only once in the local near layer. Retain all unrelated beds.
const beds=[160949703,223614782,943055765,943055766,943055767,943055768]
const replaced=new Set(beds.map(x=>'w'+x))
const keep=gardens.plants.filter(([id])=>!replaced.has(id))
const removed=gardens.plants.filter(([key])=>replaced.has(key))
assert.deepEqual(removed.map(([key])=>key).sort(),prior?[]:[...replaced].sort(),'Reconcile planted areas')
assert(removed.every(([,kind])=>kind==='block'))
const inside=([x,y],r)=>r.reduce((ok,[a,b],j)=>{
 const [u,v]=r[(j+1)%r.length]
 return ((b>y)!=(v>y)&&x<a+(u-a)*(y-b)/(v-b))?!ok:ok
},false)
function dot([x,y],h=0,r=.5){
 const colors=pick([[0x5e753a,0x637739,0x566831],[0x83833f,0x737838,0x84894a],[0x485f43,0x556d4b,0x4f6346]])
 lathe(lift([x,y],h),[[-.09,r*.38],[.22*r,r],[r*.65,r*.64],[r*.92,0]],colors,15,6,.71)
}
function reeds(p,h){
 const q=lift(p,h)
 for(let i=0;i<6;i++){
  const a=rand()*PI*2,t=.21+.28*rand(),s=sin(a),c=cos(a),v=plus(q,[t*c,t*s,.29+.45*rand()])
  const k=pick([0xb39452,0xa48c46,0xb2a75e]),a1=plus(q,[-s*.078,c*.078,0]),a2=plus(q,[s*.078,-c*.078,0])
  tri(a1,a2,v,k,15);tri(a2,a1,v,k,15)
 }
}
function bed(r,d=.49){
 carpet(r,d,0x564738,7,2.8)
 path(close(r),.18,(d+.065)/2,rust,d+.09,5)
 path(close(r),.212,d+.083,0xa96643,.044,5)
 const x=r.map(p=>p[0]),y=r.map(p=>p[1])
 for(let j=min(...y)+.58;j<max(...y);j+=1.47)for(let i=min(...x)+.5;i<max(...x);i+=1.43){
  const p=[i+.52*rand(),j+.55*rand()]
  if(!inside(p,r))continue
  const radius=.36+.46*rand()
  if(![[1,0],[-1,0],[0,1],[0,-1]].every(d=>inside(plus(p,mul(d,radius*.88)),r)))continue
  dot(p,d,radius)
  const sprig=plus(p,[.37*rand()+.22,rand()-.5])
  if(inside(sprig,r)){
   smallDetail=false;extra=true
   if(rand()<.5)reeds(sprig,d)
   else lathe(lift(sprig,d),[[-.03,.20],[.17,.37],[.38,0]],pick([0x8e5436,0x8b7930,0x70603b,0x75924b,0x4d6438]),15,5,.6)
   smallDetail=true;extra=false
  }
 }
}
for(const k of beds.slice(0,-1))bed(ways[k].slice(0,-1),k===943055767?.4:.48)
// The broad OSM shrubbery polygon also contains a stepped lawn and trees.
// Keep the paths on either side clear. Low grass tiers follow grade toward the plaza.
const big=ways[943055768].slice(0,-1)
bed([big[3],...big.slice(4,8),[1205.2,1093.9],[1211.1,1101.6],[1246.5,1101.4],[1246.3,1096],[1255.3,1087.4]])
bed([big[8],...big.slice(9),big[0],big[1],big[2],[1256,1086],[1248,1093.5],[1246,1085.9],[1223.6,1085.6]])
const lo=[[1205.9,1093.1],[1219.7,1083.9],[1235.5,1085.2],[1244.2,1086.15]]
const hi=[[1210.7,1101.05],[1221.3,1101],[1237.1,1100.94],[1245.6,1100.9]]
const row=t=>lo.map((p,i)=>mix(p,hi[i],t))
for(let i=0;i<4;i++){
 const p=row(i/4),b=row((i+1)/4),h=.18+.13*i
 carpet([...p,...b.reverse()],h,0x759249,14,2.9)
 path(p,.52,h-.052,0xc1bdaa,.255,1)
 // Thin dark reveal immediately below the pale seat cap.
 path(p.map(([x,y])=>[x,y-.212]),.139,h-.016,0x888475,.054,1,2.8)
}
// Straight concrete treads across the west end of the grass. Heights are
// visual estimates. Model a shallow walking surface under the whole lawn,
// including both rails. The stock walker adds 0.8 m to either side of a strip.
const floors=[]
// These lines are in the opening scene even when the plaza is out of view.
// Skip intermediate samples on straight grades only. In half-metre units
// .001 is half a millimetre. Keep every turn and both rounded ends.
function floorStrip(points,width,straight=false){
 const path=points.map(p=>p.map(v=>round(v*2000)/1000))
 // Keep all samples on the diagonal terrace strips. Their rounded edges
 // overlap and merging segments can change which strip wins a tie.
 if(!straight){floors.push([width,...path.flat()]);return}
 const axis=path[0][0]===path.at(-1)[0]?1:0
 assert(path.every(p=>p[1-axis]===path[0][1-axis]))
 const kept=[path[0]]
 for(let i=0;i<path.length-1;){
  const start=path[i]
  let end=i+1
  while(end+1<path.length){
   const stop=path[end+1]
   const level=path.slice(i+1,end+1).every(p=>{
    const t=(p[axis]-start[axis])/(stop[axis]-start[axis])
    return t>0&&t<1&&abs(start[2]+(stop[2]-start[2])*t-p[2])<.001
   })
   if(!level)break
   end++
  }
  kept.push(path[end])
  i=end
 }
 floors.push([width,...kept.flat()])
}
const stair=(u,v)=>mix(row(v)[0],row(v)[1],u)
for(let j=0;j<4;j++){
 const u=j/4,v=(j+1)/4,z=.29+.13*j
 const a=stair(.045,u),b=stair(.215,u),c=stair(.215,v),d=stair(.045,v)
 carpet([a,b,c,d],z,0xc2beb1,1,1.55)
 line(a,b,.106,z-.042,0xaaa99e,.134,1)
 for(const side of [.045,.215])line(stair(side,u),stair(side,v),.14,z-.057,cream,.16,1)
}
for(const s of [.068,.189]){
 const rail=(v,z)=>lift(stair(s,v),z+.52*v)
 for(const t of [.01,.26,.51,.76,.99]){
  beam(rail(t,.09),rail(t,1.19),.052,.052,0x5e6564)
  beam(rail(t,.24),rail(t,.31),.126,.126,basalt)
 }
 for(const h of [.81,1.19])for(let j=0;j<4;j++)beam(rail(j/4,h),rail((j+1)/4,h),.067,.067,0x747f7f)
 for(const v of [0,1]){
  const end=rail(v?1.04:-.04,1.19)
  beam(rail(v,1.19),end,.067,.067,0x747f7f)
  beam(end,plus(end,[0,0,-.17]),.067,.067,0x747f7f)
 }
}
for(let i=0;i<3;i++){
 const length=dist(lo[i],lo[i+1]),count=ceil(length/2.5)
 for(let j=0;j<count;j++){
  const t=(j+.5)/count,points=[]
  for(let k=0;k<=8;k++){
   const v=k/8,r=row(v),p=mix(r[i],r[i+1],t)
   points.push(lift(p,.16+.45*v))
  }
  floorStrip(points,2)
 }
}
// Provide a ground sample along both main sidewalk runs. Stop short of the
// street. No walking strip, wall or furniture crosses a lane or track.
function walkway(a,b,width){
 const n=ceil(dist(a,b)/3)
 floorStrip(Array.from({length:n+1},(_,i)=>lift(mix(a,b,i/n),.061)),width,true)
}
walkway([1110,1106.45],[1260.7,1106.45],3.55)
walkway([1259.85,1106.45],[1259.85,958.5],3.72)
for(const y of [971.55,974.65,977.75]){
 const pts=Array.from({length:15},(_,i)=>lift([1246+i,y],.088))
 floorStrip(pts,2,true)
}
const insideSite=f=>f[1]/2>1107&&f[1]/2<1265&&f[2]/2>955&&f[2]/2<1110
const earlier=(scene.floors??[]).filter(insideSite)
if(prior)assert.deepEqual(earlier,floors,'Reconcile plaza walking strips')
else{
 assert.equal(earlier.length,0,'Preserve pre-existing walking surfaces')
 scene.floors=[...(scene.floors??[]),...floors]
}
bed([[1255.7,1009],[1254.6,1036.2],[1251.4,1034.6],[1253.25,1010]],.39)
bed([[1255.7,983],[1257.3,1002],[1255.4,999],[1253,982]],.39)
bed([[1257.8,957],[1258.8,966],[1256.5,966.25],[1255.8,957]],.32)
// Small informal stone groups along the sheltered edge, out of the paths.
for(const [x,y] of [[1228.3,1084.25],[1231.6,1084.41],[1236.8,1083.4],[1240.2,1083.7],[1245.1,1079.8]]){
 for(let i=0;i<4;i++){
  const a=[x+.46*i,y+.17*sin(i*8)],r=.19+.13*rand()
  if(!inside(a,[big[8],...big.slice(9),big[0],big[1],big[2],[1256,1086],[1248,1093.5],[1246,1085.9],[1223.6,1085.6]]))continue
  lathe(lift(a,.47),[[-.07,.84*r],[.37*r,r],[.91*r,.56*r],[r,0]],i%2?0x777465:0x665e55,1,5,.44)
 }
}
for(const [a,b] of [[[1224,1081.25],[1227.1,1081.45]],[[1231,1081.4],[1234.2,1081.35]],[[1247.4,1067.1],[1250.3,1068.6]],[[1212,1079.3],[1209.2,1081.4]],[[1219.3,1063.8],[1221.6,1061.5]],[[1238.4,1034.4],[1239.7,1031.6]],[[1252.2,991],[1252.5,994]]])bench(a,b)
// Position and height are illustrative. The 2019 scan predates the finished planting.
// Preserve the order of Portland's existing trees for stable crown variation.
import {withShape,CONE,ROUND,OVAL,OPEN} from '../../../packages/opencities/src/engine/tree-shapes.mjs'

const trees=[
 [1215,1097,67,OVAL],[1217,1092.5,84,CONE],[1221,1096,106,CONE],[1225,1090,73,OVAL],
 [1231,1096,65,OPEN],[1246.5,1097,67,OVAL],[1248,1086,52,ROUND],
 [1254.5,1066,54,OVAL],[1253.5,1056.5,59,OVAL],[1253.5,1028.5,64,OPEN],[1255.5,995,58,ROUND],
 [1160,1096,66,ROUND],[1170,1097,87,CONE],[1175,1091.5,68,OVAL],[1183,1087,80,CONE],[1206.5,1081.5,44,OPEN]
]
const forest=readFileSync(new URL('trees.bin',root)),old=new Int16Array(forest.buffer.slice(forest.byteOffset,forest.byteOffset+forest.length))
assert.equal(old.length,place.counts.trees*3)
const add=[]
for(const [x,y,h,style]of trees){
 let exists=false
 for(let i=0;i<old.length;i+=3)if(abs(x-old[i]/2)<1.5&&abs(y-old[i+1]/2)<1.5){exists=true;break}
 if(!exists)add.push(2*x,2*y,withShape(h,style))
}
// Only a post and the two globes need to travel with the city at a distance.
// The full cast-iron fittings remain in both close-up files.
target=far
const post=lift([1244.95,1108.55],.025)
lathe(post,[[0,.14],[4.05,.1]],iron,5,4)
beam(plus(post,[-.51,0,4]),plus(post,[.51,0,4]),.1,.12,iron)
for(const side of [-1,1])lathe(plus(post,[.51*side,0,4.05]),[[0,.1],[.22,.21],[.56,0]],0xffeed4,9,4)
const model={id,building,name,source,license:'ODbL-1.0',by:'modeselektr',at,open:true,partly:true,terrainFit:true,replaces:[],near:true,
 notes:'2026-12-29. Holladay and NE MLK public paths from OpenStreetMap, fitted to Portland ground. General 2019 plaza materials from Mayer/Reed. Estimated paving, curb heights, plantings, lamps, furniture and lawn terraces. No art or graphics.',
 ...await lightShape(far)}
const data=addToScene(scene,model,place.center)
assert.equal(data.models.find(m=>m.name===id).foot,foot*10)
assert.deepEqual(data.parts,scene.parts)
assert.deepEqual(data.buildings,scene.buildings)
assert.deepEqual(checkModel(model,id+'.json',{center:place.center,reach:scene.reach,outlines:outlinesOf(data)}),[])
for(const mesh of [near,mobile,far]){
 assert(mesh.position.every(Number.isFinite)&&mesh.normal.every(Number.isFinite))
 assert.equal(mesh.position.length,9*mesh.kind.length)
}
const {full,faces}=await packNear(near,{spots:[]})
const {full:small,faces:smallFaces}=await packNear(mobile,{spots:[]})
console.log('phone',mobile.kind.length,smallFaces,small.length)
assert(smallFaces<=45000)
console.log({faces,smallFaces,raw:near.kind.length,desktop:full.length,phone:small.length,foot,newTrees:add.length/3})
assert(full.length<=1200*1024&&small.length<=600*1024)
// Keep the city's hand formatting, especially Pioneer Square's floor pieces.
// Validate the edited text before writing any assets.
const raw=f=>readFileSync(new URL(f,root),'utf8')
const gardenText=raw('gardens.json').split('\n').filter(line=>!removed.some(([key])=>line.startsWith('["'+key+'",'))).join('\n')
assert.deepEqual(JSON.parse(gardenText),{...gardens,plants:keep})
const count=(old.length+add.length)/3
let placeText=raw('place.json').replace('"trees": '+place.counts.trees+',','"trees": '+count+',')
place.counts.trees=count
const credit={name:'OpenStreetMap contributors',license:model.license,url:source,used:'Holladay sidewalk, Oregon Convention Center plaza paths and planted areas'}
const existingCredit=place.sources.find(s=>s.url===source)
if(existingCredit)assert.deepEqual(existingCredit,credit)
else{
 place.sources.unshift(credit)
 placeText=placeText.replace('  "sources": [', '  "sources": [\n'+JSON.stringify(credit,null,2).split('\n').map(l=>'    '+l).join('\n')+',')
}
assert.deepEqual(JSON.parse(placeText),place)
const newForest=Buffer.concat([forest,Buffer.from(Int16Array.from(add).buffer)])
assert.equal(newForest.length,place.counts.trees*6)
saveModel(root.pathname,model)
save('near/'+id+'.bin',full);save('near/'+id+'-small.bin',small)
save('scene.json',JSON.stringify(data))
save('gardens.json',gardenText)
save('trees.bin',newForest)
save('place.json',placeText)
