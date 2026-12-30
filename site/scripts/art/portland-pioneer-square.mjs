// node site/scripts/art/portland-pioneer-square.mjs places/us/portland
// Metres along Morrison and down Broadway from the NW corner. Third coordinate
// of a survey point is NAVD88. Drawing tools take [across, up, down the block].

/* Survey and references checked December 28, 2026. See places/us/portland/SOURCES.md.
- [Portland City Code 20.12.230](https://www.portland.gov/code/20/12/230) and [Portland
Parks](https://www.portland.gov/parks/pioneer-courthouse-square) identify the block and its public use.
The park area and the span between mapped pedestrian paths describe different boundaries. The fitted
ground includes the walks up to the platform lips. [Parks renovation
notice](https://www.portland.gov/parks/news/2017/1/26/pioneer-courthouse-square-renovations-begin-january-30)
covers the brick work. [TriMet station list](https://trimet.org/max/stations.htm) identifies the Morrison
and Yamhill stops.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL
1.0](https://opendatacommons.org/licenses/odbl/1-0/). The
[Square](https://www.openstreetmap.org/relation/11590670) runs about 67 m by 65 m between ways 705857560,
126670477, 705857559 and 126670474. The [block
extract](https://api.openstreetmap.org/api/0.6/map.json?bbox=-122.68004,45.51837,-122.67860,45.51940)
locates the fountain pools (392891379 and 392891380), walls (1091493456, 1091493457 and 1205678130),
shelters (441087884–441087886), café (39453286), trees, benches (6450869928–6450869931) and tables
(12308502018–12308502021). The actual rails and platform edges come from this map's existing rails.json.
- [Oregon Lidar Consortium, Metro 2019](https://www.fisheries.noaa.gov/inport/item/71982), public-domain
[USGS 3DEP EPT](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/OR_OLCMetro_2019/ept.json). The local
origin is 122 m west and 82 m south of the Portland map center. Rotate the axes 21 degrees clockwise, with
x along Morrison toward 6th and z along Broadway toward Yamhill. Heights in metres use NAVD88 and the map
zero of 0. In 2.6 m square samples, the lower tenth percentiles near NW, NE, SW and SE were 18.43, 16.07,
20.25 and 17.54 m. The old interpolated ground there was 18.54, 16.17, 20.05 and 17.62 m.
- Median returns by the open floor (38, 32) and fountain (26, 32) were 16.41 and 16.06 m, against 16.77
and 17.99 m on the map. At x = 34 the south seats climb from about 16.6 m through a 17.9 m landing to 19.4
m. The smaller north bank drops from about 17.9 to 16.3 m at x = 30. The Broadway stair drops from about
19.2 to 16.1 m. The water sits near 15.7 m and the walk between the pools near 16 m. The existing MAX
platform heights take precedence over the survey at the two outer edges. The ramps absorb that difference.
- The [Square's feature guide](https://www.thesquarepdx.org/art-features/) identifies the stoa, the small
theatre, the waterfall entrance and the Portland Hotel ironwork. [Portland's design guidelines, p.
37](https://www.portland.gov/sites/default/files/2019-07/central_city_plan_fundamental_dg_2001.pdf#page=44)
document the hotel gate. The arch and lantern are a simplified interpretation at the north break of the
east wall, near (65, 14.8). The scan resolves the wall much better than the iron. The broad opening
opposite the courthouse stays clear. The survey puts the column tops near 26.4 m on Morrison and 28.1 m on
Yamhill. Shaft profiles, tile joints, the rhythm of individual steps, coping, lighting, shade structures,
railings and furniture dimensions are estimates.

Open photographs used for visual checks only, with no image textures. All links point to the original
credit and license pages on Wikimedia Commons.

- Steve Morgan, [west
half](https://commons.wikimedia.org/wiki/File:Pioneer_Courthouse_Square_-_west_half.jpg), CC BY-SA 3.0.
Ac530, [fountain
entrance](https://commons.wikimedia.org/wiki/File:TriMet_Pioneer_Courthouse_Square_customer_support_center.jpg),
CC BY 4.0.
- Another Believer, November 2026,
[studio](https://commons.wikimedia.org/wiki/File:Portland,_Oregon_-_November_2026_-_164.jpg) and
[waterfall at night](https://commons.wikimedia.org/wiki/File:Portland,_Oregon_-_November_2026_-_167.jpg),
CC BY-SA 4.0.
- Truflip99, [south platform, February
2025](https://commons.wikimedia.org/wiki/File:Pioneer_Square_South_station,_Feb_2025.jpg), CC BY 4.0.
TriMet,
[paving](https://commons.wikimedia.org/wiki/File:7-2-18_Pioneer_Courthouse_Square_%2810_of_13%29.jpg) and
[stoa](https://commons.wikimedia.org/wiki/File:7-2-18_Pioneer_Courthouse_Square_%2812_of_13%29.jpg), CC BY
4.0.
- Kingofthedead, [seating](https://commons.wikimedia.org/wiki/File:Pioneer_Square_steps.jpg) and [east
walk](https://commons.wikimedia.org/wiki/File:Pioneer_Courthouse_and_Square.jpg), CC BY-SA 4.0. Jrozwado,
[6th
Avenue](https://commons.wikimedia.org/wiki/File:Portland,_OR_-_Pioneer_Courthouse_Square_-_Pioneer_Courthouse_%282%29.jpg),
CC BY-SA 4.0. Parker Knight from Portland, Oregon, USA, [east
sightline](https://commons.wikimedia.org/wiki/File:View_of_Pioneer_Courthouse_from_Pioneer_Courthouse_Square.jpg),
CC BY 2.0.
- Kingofthedead, [chess surface and platform
side](https://commons.wikimedia.org/wiki/File:Chess_board_at_Pioneer_Courthouse_Square_-_Portland,_Oregon.jpg),
CC BY-SA 4.0. Steve Morgan, [plaza
paving](https://commons.wikimedia.org/wiki/File:Pioneer_Courthouse_Sq_-_imprinted_bricks,_main_plaza.jpg),
CC BY-SA 3.0.

[Will Martin’s walking
tour](https://www.thesquarepdx.org/wp-content/uploads/2018/06/Will-Martin-Tour-of-Pioneer-Square-1.pdf)
describes the water outlets and the eastward sightline. Along z = 32.6 the survey rises from about 19.27
to 19.88 m between x = 13 and 15. The model uses four 15 cm risers and a level landing at the Keystone
Lectern. The incline underneath carries the walker. The local slopes match the platform lips even where
the point cloud is lower.

Checks against the block extract, point cloud and open photographs on December 29, 2026.
Coordinates below use the same local x, z axes as the survey above. Heights are metres NAVD88.

- Morrison pedestals. [OSM node 3698844526](https://www.openstreetmap.org/node/3698844526)
  locates the chess area. The operator credits Soderstrom Architects P.C. for three boards on the
  fallen column. Kingofthedead's chess photo shows the tiled support and the low stone seat beyond.
  Scan medians within 0.43 m of (16.79, 4.02) and (14.02, 2.48) are 19.06 and 19.45 m. Paving 1 m
  north is at 18.15 and 18.23 m. The raised diagonal follows z = 3.32 + 0.54(x - 15.5) for x from
  15.5 to 18. The block length of 3.3 m and board spacing are estimates. The taller pedestal stays
  plain because the survey cannot identify a surface pattern. Low returns above the paving near
  (19, 4.9) and (20.1, 4.9) locate the two short bases. Their profiles are approximate.
- [Buzzlovestravel, March 2019](https://commons.wikimedia.org/wiki/File:PioneerCourthouseSquare4.jpg),
  CC BY-SA 4.0, shows the low stone seats at left, the iron frame over the small theatre and a square
  metal plate on its curved brick ledge at right. [The Oregon Encyclopedia](https://www.oregonencyclopedia.org/articles/pioneer_courthouse_square/)
  describes chessboards on seating. The fourth plain grid interprets that plate. Its pattern and size
  are estimates. The scan picks up the ledge near 18.20 m, about 8 m from (28.45, 12.35) at 192 to
  214 degrees. Allow for the slope of the map underneath when placing the brick cap.
- Upper terrace. The OSM tree nodes 3960879835, 3960879838, 3960879841, 3960879844, 3960879847,
  3960879957 and 3960879967 locate the southwest grove. Within 1.75 m of each trunk the scan shows
  raised rims roughly 1 m above the paving. Steve Morgan's west-half photo shows the pale planters
  above the south stairs. The model centers them on the existing trees. The octagonal rims are
  approximate. OSM benches 6450869928 through 6450869931 all have backs. Nodes 12308502018 through
  12308502021 mark metal tables. The first bench is offset along its axis to clear a planter.
- Steve Morgan's west-half photo also shows the dark pergola above the waterfall. The scan gives
  two diagonal frames on the Broadway walk. Median heights along the eight spans are 23.08 to
  23.12 m (within 0.65 m of each beam, returns between 22.7 and 23.4 m). The small theatre frame
  in the March 2019 photo has corresponding returns near 22.2 m. The iron fittings are estimates.

The operator identifies the Echo Chamber and Mile Post Sign. [OSM](https://www.openstreetmap.org/node/9226594397)
and high returns near (65.2, 36.7) inform the position of the unlettered signpost.
The grids, insets and vanes are original geometry. No sculptural sheets, pieces, figures, reliefs,
logos or temporary displays are included. The waterfall and lights are static. The entrance has no interior.
*/

import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { packNear, sheetOf, lightShape, repeated, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { shape, rect, round, cross, unit, sub, along } from "./tools.mjs";

const dir = process.argv[2], read = f => readFileSync(join(dir, f), "utf8");
const scene = JSON.parse(read("scene.json")), place = JSON.parse(read("place.json"));
assert.deepEqual(place.center, [45.52, -122.678]);
assert.equal(scene.hills.low, 0);
assert.equal(place.landmarks[3].id, "w31732583");
assert.deepEqual(scene.buildings.find(b => b[0] === "w39453286").slice(2),
  [-250,-213,-248,-218,-222,-206,-234,-180,-243,-184,-240,-193,-256,-200]);
const { PI, cos, sin, hypot, abs, max, min } = Math, rad = PI / 180;
const C = cos(21 * rad), S = sin(21 * rad), ky = 111320, kx = ky * cos(45.52 * rad);
const local = (x,z) => [-122 + C*x - S*z, -82 - S*x - C*z];
const ll = ([x,z,h]) => {
  const [e,n] = local(x,z);
  const pair = [45.52 + n/ky, -122.678 + e/kx].map(v => +v.toFixed(8));
  return h == null ? pair : [...pair, +h.toFixed(3)];
};
const name = "Pioneer Courthouse Square", id = "portland-pioneer-square", building = "r11590670";
const source = "https://www.openstreetmap.org/relation/11590670";
const at = ll([18,32.5]), east = (at[1]+122.678)*kx, north = (at[0]-45.52)*ky;
const foot = Math.round(groundFrom(scene.hills)([east*2,north*2])*10)/10;
const ground = groundFrom(scene.hills,true), existing = (x,z) => ground(local(x,z).map(a=>a*2));
const g = shape(), far = shape(), { box, bar, skin, quad } = g;
const series = (n,fn) => Array.from({length:n}, (_,i)=>fn(i));
const between = (p,q,t) => p.map((v,i)=>v+(q[i]-v)*t);
const segment = (r,f) => { for(let i=1;i<r.length;i++)f(r[i-1],r[i],i-1); };
const rev = a => [...a].reverse();
const polar = (x,z,a,r,h) => [x+r*cos(a*rad),z+r*sin(a*rad),h];
const point = ([x,z,h], lift=0) => [x,h+lift,z];
const delta = ([x,z],[u,v],[s,t]) => (u-x)*(t-z)-(v-z)*(s-x);
const brick = "brick #a95038", lip = "stone #bb674a", dark = "metal #332e2b";
const brass = "brass #aa804d", stone = "stone #c5bbb0", granite = "stone #aba39e";
const glass = "glass #3d5556", lamp = "lamp #fce3bb";
const pieces = [], treads = [], paving = [], risers = [], lift = .054;

// The pit carries the walker, the near model supplies the wearing surface.
// Use the same diagonal for the two. Only the landing changes direction halfway
// up the main bank. A flight is a slope under individual horizontal treads.
function triangle(a,b,c,draw=true) {
  if(abs(delta(a,b,c))<1e-6)return;
  if(delta(a,b,c)>0)[b,c]=[c,b];
  pieces.push([a,b,c]);
  if(draw)paving.push([a,b,c].map(p=>point(p,lift)));
}
function patch(ring) {
  for(const [i,j,k] of ShapeUtils.triangulateShape(ring.map(([x,z])=>new Vector2(x,z)),[]))
    triangle(ring[i],ring[j],ring[k]);
}
function fan(origin,edge) { segment(edge,(a,b)=>triangle(origin,a,b)); }
function strip(lo,hi,count=0) {
  assert.equal(lo.length,hi.length);
  segment(lo,(a,b,i)=>{
    const c=hi[i+1],d=hi[i];
    triangle(a,b,c,!count); triangle(a,c,d,!count);
    if(!count)return;
    const n=typeof count==="function"?count(i):count;
    for(let k=0;k<n;k++){
      const t=k/n, s=(k+1)/n;
      const l=between(a,d,t),r=between(b,c,t),p=between(a,d,s),q=between(b,c,s);
      const L=point(l,p[2]-l[2]+lift),R=point(r,q[2]-r[2]+lift);
      const T=point(p,lift),U=point(q,lift);
      // The outside of each riser looks down the flight.
      const back=delta(l,r,p)>0;
      const top=back?[L,T,U,R]:[R,U,T,L];
      const front=back?[point(l,lift-.04),L,R,point(r,lift-.04)]:[point(r,lift-.04),R,L,point(l,lift-.04)];
      // Adjacent quadrants share a side except at the two changes of pitch.
      if(!i||(typeof count==="function"&&count(i-1)!==n)) {
        const v=point(l,lift-.018);
        g.tri(brick,...(back?[T,L,v]:[L,T,v]));
      }
      if(i===lo.length-2||(typeof count==="function"&&count(i+1)!==n)) {
        const v=point(r,lift-.018);
        g.tri(brick,...(back?[R,U,v]:[U,R,v]));
      }
      treads.push(top);
      risers.push(front);
    }
  });
}
// Rim intersections with both axes and the dividing diagonal of each terrain
// cell. The two long boarding edges meet the platforms as drawn in rails.json.
const cell = scene.hills.half*2/(scene.hills.across-1);
function side(x) {
  const cuts=new Set([0,4,20,32.5,48,60,65.2]);
  for(const f of [(e,n)=>e,(e,n)=>n,(e,n)=>e-n]){
    const a=f(...local(x,0))/cell,b=f(...local(x,65.2))/cell;
    for(let j=Math.ceil(min(a,b));j<max(a,b);j++)cuts.add(65.2*(j-a)/(b-a));
  }
  return [...cuts].sort((a,b)=>a-b).map(z=>[x,z,existing(x,z)]);
}
const west=side(1.1),eastSide=side(66.4);
const xs=[1.1,5.9,10,18,26,32,37,42,52,57,61.8,66.4];
const edge=(south)=>xs.map((x,i)=>{
  if(i===0||i===xs.length-1)return (i?eastSide:west).at(south?-1:0);
  const d=x-(south?5.8878:5.5355);
  return [x,(south?65.0318:-.1137)+d*.2307/56.3237,(south?21.1:19.5)-d*1.9/56.3237-lift-.018];
});
// Tuck 24 mm under the platform. Rounded map coordinates can otherwise
// expose a hairline of the old ground between the two walkable surfaces.
const N=edge(false),Y=edge(true);
const rim=[...N,...eastSide.slice(1,-1),...rev(Y),...rev(west.slice(1,-1))];
const row=(z,hs)=>xs.map((x,i)=>[x,z,hs[i]??existing(x,z)]);
const M=row(4,[null,18.64,18.45,18.1,17.82,17.6,17.42,16.77,16.52,16.43,16.32,null]);
const B=row(60,[null,20.26,20.15,20.06,19.94,19.72,19.04,18.94,18.93,18.9,18.26,null]);
strip(M,N); strip(B,Y);

// Sections through the two banks of seats, sampled along rays from (36,28).
// Angle, toe, lower landing, upper landing, back, and three survey heights.
const profiles=[
  [54,19.4,20.1,21.8,24.3,16.83,17.2,18.83],
  [66,18.95,20.1,21.9,24.25,16.74,17.22,18.82],
  [80,18.89,20.62,22.4,24.93,16.68,17.51,18.86],
  [91,18.85,21.43,23.05,25.94,16.55,17.85,19.15],
  [102,18.8,21.97,23.66,27,16.46,18.14,19.80],
  [115,18.46,22.5,24.1,27,16.35,18.46,19.8],
  [129,17.7,22.78,24.5,26.5,16.22,18.83,19.7],
  [142,16.66,22.71,24.46,25.35,16.09,19.13,19.59],
  [149,16.3,22.38,23.84,24.67,16.05,19.25,19.46]
];
const bearing=series(35,i=>54+95*i/34);
const bank=(radius,height)=>bearing.map(a=>{
  const value=j=>along(profiles.map(p=>[p[0],p[j]]),a);
  const shift = (radius-2.5)/1.5;
  const theta = a + shift*6*max(0,1-(a-54)/25);
  const q = polar(36,28,theta,value(radius),value(height));
  if (a>127) {
    const t=(a-127)/22;
    q[1]+=t*(38.55-(28+profiles.at(-1)[radius]*sin(149*rad)));
    if(radius===1)q[0]+=t*1.43;
  }
  return q;
});
const toe=bank(1,5),landing=bank(2,6),walk=bank(3,6),crest=bank(4,7);
toe[34]=[23.45,38.55,16.04];
for(const [k,r] of [landing,walk,crest].entries()) {
  r[34][0]=[18.2,17.2,16.8][k];
  for(let i=29;i<34;i++)r[i][0]+=(i-28)/6*[1.38,1.63,1.95][k];
}
landing[0]=between(toe[0],crest[0],.17);
walk[0]=between(toe[0],crest[0],.5);
// The landing fans out. Drop steps in pairs as each bank runs out of rise.
strip(toe,landing,i=>i<7?3:i<13?6:i<19?9:i<25?12:16);
strip(landing,walk);
strip(walk,crest,i=>i<22?10:i<26?8:i<30?5:2);

// The smaller theatre under the iron pergola. A broad step in the centre
// divides into two risers on either side, giving the two paths to Morrison.
const theatre=[28.45,12.35,16.28];
const sweep=series(25,i=>150+161*i/24);
const small=sweep.map(a=>polar(theatre[0],theatre[1],a,3.63,16.27+.07*cos(a*rad)));
const high=sweep.map(a=>polar(theatre[0],theatre[1],a,6.65,17.81-.36*cos(a*rad)));
strip(small,high,i=>i<6||i>=18?10:5);
const nFoot=[37.75,11.6,16.51],nTop=[35.24,7.3,17.44];
strip([small.at(-1),nFoot],[high.at(-1),nTop],7);
patch([nTop,M[6],M[7],nFoot]);
const northEdge=[nFoot,...M.slice(7),...eastSide.filter(p=>p[1]>4&&p[1]<=32.5)];
const middle=[38,32.5,16.36],northFloor=[42,19,16.53];
fan(northFloor,northEdge);
fan(northFloor,[northEdge.at(-1),middle,[25.9,26.45,16.02],small[0]]);
fan(theatre,[...small,nFoot,northFloor,small[0]]);
const nw=[23.45,24.35,16.07],w1=[23.45,18.4,16.16];
patch([[25.9,26.45,16.02],nw,w1]);
const balcony=[22.45,18.4,19.21],corner=[22.45,24.35,19.16];
// Turn the last flight back into the brick retaining wall by the cafe.
// A sliver across the corner would read as an almost vertical paved slope.
const sideFoot=[24.53,17.36,16.18],sideTop=[22.45,17.36,18.13];
strip([small[0],sideFoot],[high[0],sideTop],10);
patch([sideFoot,small[0],[25.9,26.45,16.02],w1]);
patch([w1,sideFoot,[22.45,17.36,16.16],[22.45,18.4,16.16]]);
const stairLow=[[23.45,24.35,16.07],[23.45,26.45,16.01]];
const stairHigh=[[16.8,24.35,19.19],[16.8,26.45,19.16]];
strip(stairLow,stairHigh,19);
patch([nw,[22.45,24.35,16.07],w1]);
const lowWall=[22.45,18.4,16.16];
patch([w1,lowWall,[22.45,24.35,16.07]]);
const topWest=west.filter(p=>p[1]>=4&&p[1]<=32.5);
// The four short steps onto the lectern rise 0.60 m. Keep the ramp
// and landing in the pit itself, bounded on both sides by the stone cheeks.
const approach=[[13.38,31.4,19.23],[13.38,33.6,19.23]];
const dais=[[14.64,31.4,19.83],[14.64,33.6,19.83]];
const front=[[16.8,31.4,19.83],[16.8,33.6,19.83]];
strip(approach,dais,4);
strip(dais,front);
const back=[13.38,32.5,19.23];
const cheek=(k)=>[front[k],dais[k],approach[k],back];
patch([...M.slice(0,7),nTop,...rev(high),sideTop,balcony,corner,stairHigh[0],stairHigh[1],...cheek(0),...rev(topWest.slice(1))]);

// The lower entrance stays open along the east-west axis. Slightly recessed
// pools flank the dry walk. The door and coping close the tall west face.

const apron=[[25.9,26.45,16.02],[25.9,31.1,16.03],[25.9,33.9,16.03],[25.9,38.55,16.07]];
fan(middle,apron);
patch([nw,stairLow[1],apron[0]]);
for(const [a,b,y] of [[26.45,31.1,15.64],[31.1,33.9,15.91],[33.9,38.55,15.64]]){
  const water=a!==31.1;
  strip([[16.8,a,y],[16.8,b,y]],[[25,a,water?y:16.01],[25,b,water?y:16.01]]);
  patch([[25,a,16.01],[25,b,16.01],[25.9,b,16.03],[25.9,a,16.03]]);
}

const southwest=west.filter(p=>p[1]>=32.5&&p[1]<=60);
patch([...rev(cheek(1)),crest.at(-1),...rev(crest.slice(13,-1)),B[5],...rev(B.slice(0,5)),...rev(southwest.slice(0,-1))]);

const studio=[58.85,55,17.21], head=[55.6,58.2,18.91];
patch([crest[13],...rev(crest.slice(0,13)),head,B[8],B[7],B[6],B[5]]);
strip([toe[0],studio],[crest[0],head],12);
patch([studio,head,B[8],...B.slice(9)]);
const eastEnd=eastSide.filter(p=>p[1]>=32.5&&p[1]<=60);
const open=[49,32.8,16.67];
fan(open,[middle,northEdge.at(-1),...eastEnd.slice(1),studio,...toe.slice(0,22),middle]);
patch([middle,...toe.slice(21),apron[3]]);

// Split a long edge wherever a shorter one ends against it. A straight
// segment and its two halves can round to different lines in map coordinates.
// A gap even a millimetre wide can drop the walker onto the wrong floor.
// Keep each side's own height where the edge is a retaining wall.
const cornersXZ=[...new Map(pieces.flat().map(([x,z])=>[x+","+z,[x,z]])).values()];
function joinFloor(a,b,c){
  for(const [p,q,r] of [[a,b,c],[b,c,a],[c,a,b]]){
    const dx=q[0]-p[0],dz=q[1]-p[1],length2=dx*dx+dz*dz;
    for(const [x,z] of cornersXZ){
      const u=x-p[0],v=z-p[1];
      if(abs(dx*v-dz*u)>1e-8)continue;
      const t=(dx*u+dz*v)/length2;
      if(t<=1e-7||t>=1-1e-7)continue;
      const m=[x,z,p[2]+t*(q[2]-p[2])];
      joinFloor(p,m,r);
      joinFloor(m,q,r);
      return;
    }
  }
  pieces.push([a,b,c]);
}
for(const t of pieces.splice(0))joinFloor(...t);

// Paving texture. Herringbone in 200 x 100 mm modules with a course of
// darker headers and diagonal bands. No photographs or individual names.
async function clay(w,rows,cols,field,bands=true) {
  const h=field?w:w/2, pixels=Buffer.alloc(w*h*3);
  let seed=1984;
  const random=()=> (seed=Math.imul(16807,seed)>>>0)/4294967296;
  const tint=series(rows,()=>series(cols,()=>random()*19-9));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*cols/w,v=y*rows/h;
    let i=Math.floor(u),j=Math.floor(v);
    const bond=(i-j+rows)%4;
    if(field&&bond===1)i--;
    if(field&&bond===2)j--;
    const du=min(u-i,(field&&bond<2?2:1)-(u-i))*w/cols;
    const dv=min(v-j,(field&&bond>=2?2:1)-(v-j))*h/rows;
    const joint=min(du,dv)<.66;
    const stripe=field&&bands&&(v<2||u<2||(x+y)%w<6);
    const shade=tint[(j+rows)%rows][(i+cols)%cols]+random()*4-2-(stripe?21:0);
    const rgb=joint?[124,84,68]:field?[183,93,66]:rows===2?(v<.26?[207,121,87]:v>1.62?[131,54,38]:[159,72,51]):v>.86?[193,105,73]:v<.2?[120,55,40]:[152,64,46];
    for(let k=0;k<3;k++)pixels[3*(y*w+x)+k]=max(0,rgb[k]+shade);
  }
  return {w,h,data:await sharp(pixels,{raw:{width:w,height:h,channels:3}}).png().toBuffer()};
}
// Repeating glazed tiles. One tile across each side of the octagon.
// Fade to warm clay on the distant model and use the same seams on phones.
const panels=[],boards=[];
// The phone simplifies small triangles. Put the alternating squares on one
// surface so all eight rows keep their shape on the angled Morrison block.
async function grid(){
  const w=128, pixels=Buffer.alloc(w*w*3);
  const light=[208,169,95];
  const dark=[70,62,45];
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const ring=min(i,j,w-1-i,w-1-j);
    const check=(Math.floor((i-16)/12)+Math.floor((j-16)/12))%2;
    const border=ring<2 ? dark : ring<7 ? light : [135,101,60];
    const color=ring<16 ? border : check ? light : dark;
    pixels.set(color,3*(j*w+i));
  }
  return {w,h:w,data:await sharp(pixels,{raw:{width:w,height:w,channels:3}}).png().toBuffer()};
}
async function tile(){
  const w=128, pixels=Buffer.alloc(w*w*3);
  for(let i=0;i<w*w;i++){
    const x=i%w,y=Math.floor(i/w), edge=min(x,y,w-1-x,w-1-y);
    const shade=edge<2?-60:edge===2?12:3*sin(13*x+y)*cos(3*y+x)+2*sin(.13*x+.07*y);
    pixels.set([223+shade,193+shade,161+shade],3*i);
  }
  return {w,h:w,data:await sharp(pixels,{raw:{width:w,height:w,channels:3}}).png().toBuffer()};
}
function mesh(draw,detail=false) {
  const out=soup();
  function add(verts,color,kind,uv=null,pic=0) {
    const p=verts.map(([x,h,z])=>{const [e,n]=local(x,z);return [e-east,h-foot,north-n];});
    const normal=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));
    if(hypot(...normal)<.99)return;
    for(let i=0;i<3;i++){
      out.position.push(...p[i]);out.normal.push(...normal);
      out.uv.push(...(uv?uv[i]:[0,0]));out.color.push(uv?0xffffff:color);
    }
    out.kind.push(kind);out.picture.push(pic);out.flat.push(color);out.under.push(uv?7:kind);
  }
  for(const [mat,points] of draw.sets){
    const [name,color]=mat.split(" ");
    for(let i=0;i<points.length;i+=9)
      add(series(3,j=>points.slice(i+j*3,i+j*3+3)),parseInt(color.slice(1),16),surfaceOf({name}));
  }
  if(detail){
    // Wrap the texture at a full repeat. Limit each family to 2500 triangles
    // so the phone retains the brickwork as well as the joints on the risers.
    for(const t of paving){
      const bridge=t.every(([x,,z])=>x>=14.64&&x<=25.9&&z>=31.1&&z<=33.9);
      const repeat=bridge?1.6:6.4;
      const uv=repeated(t.map(([x,,z])=>[(x-2.4)/repeat,(z-32.5)/repeat]));
      assert(uv);add(t,0xb35a3e,11,uv,bridge?3:0);
    }
    for(const [face,uv] of panels){
      for(const k of [[0,1,2],[0,2,3]])add(k.map(i=>face[i]),0xdfc1a1,11,k.map(i=>uv[i]),4);
    }
    for(const face of boards){
      const uv=[[0,0],[1,0],[1,1],[0,1]];
      for(const k of [[0,1,2],[0,2,3]])add(k.map(i=>face[i]),0x927242,11,k.map(i=>uv[i]),5);
    }
    for(const t of treads){
      const width=hypot(t[0][0]-t[3][0],t[0][2]-t[3][2]);
      const uv=[[0,0],[0,1],[width/1.6,1],[width/1.6,0]];
      for(const k of [[0,1,2],[0,2,3]])add(k.map(i=>t[i]),0xa34834,11,k.map(i=>uv[i]),2);
    }
    for(const f of risers){
      const width=hypot(f[0][0]-f[3][0],f[0][2]-f[3][2]);
      const uv=[[0,.015],[0,.985],[width/1.6,.985],[width/1.6,.015]];
      for(const t of [[0,1,2],[0,2,3]])add(t.map(i=>f[i]),0x9e4932,11,t.map(i=>uv[i]),1);
    }
  }
  return out;
}

// The walkable surface is also the setting-out table for posts, rails and sills.
function level(x,z) {
  const p=[x,z];
  for(const [a,b,c] of pieces){
    const det=delta(a,b,c), u=delta(b,c,p)/det, v=delta(c,a,p)/det;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)return a[2]*u+b[2]*v+c[2]*(1-u-v)+lift;
  }
  return existing(x,z);
}
function wall(mat,a,b,w,low,top) {
  const dx=b[0]-a[0],dz=b[1]-a[1],r=.5*w/hypot(dx,dz);
  skin(mat,[low,top].map(h=>[...[[a,1],[b,1],[b,-1],[a,-1]]].map(([p,s])=>[p[0]-dz*r*s,h,p[1]+dx*r*s])),{base:true});
}
function rail(mat,path,h=1.01,w=.06) {
  segment(path,(a,b)=>bar(mat,point(a,h),point(b,h),w));
  for(const p of path)bar(mat,point(p,-.05),point(p,h),w*.79);
}
function post(mat,x,z,r,y,t,n=10){
  skin(mat,[y,t].map(l=>round(r,l,n,x,z)));
}

// Retain the upper cafe terrace. Neither the building nor the street shop
// changes. The outer cheek of the stair also supports the first falls.
for(let j=0;j<10;j++){
  const p=between(sideFoot,sideTop,(j+.5)/10), y=between(sideFoot,sideTop,(j+1)/10)[2]+lift;
  box(brick,p[0],17.36,.209,.12,16.076,y-.017);
  box(lip,p[0],17.36,.209,.121,y-.017,y+.008);
}
box(brick,22.35,20.88,.28,7.2,15.95,19.97);
box(lip,22.35,20.88,.34,7.26,19.97,20.05);
box(brick,19.57,24.22,5.84,.27,16,19.98);
box(lip,19.57,24.22,5.91,.32,19.98,20.05);
box("metal #785438",22.502,21.27,.04,2.9,16.12,18.21);
box(stone,22.62,21.27,.49,3.14,18.18,18.32);
rail(brass,series(5,i=>between([16.95,24.51,19.22],[23.39,24.51,16.18],i/4)),.88,.044);
wall(brick,[15.8,11.1],[22.42,17.9],.31,17.3,19.93);
wall(lip,[15.8,11.1],[22.42,17.9],.35,19.93,20.01);

// Keep only the entrance lintel as the distant pick shape, following Saski.
// With the entire square in the light model, a click anywhere would select it.
far.box(stone,16.92,32.5,1.4,5.2,18.47,20.20);
// Twin stepped falls. Short granite partitions fan around the two pools.
// Water is a static curtain with a broken bright edge over the still basin.
let seed=1984;
const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
const wet="glass #4b777d", pale="dull #bfd3ce", foam="flood #c1ded9";
const metal="metal #65513b", frame="metal #253639";
function knob(mat,x,z,y,r){
  const around=r>.4?12:6;
  skin(mat,[-1,-.68,0,.68,1].map(t=>round(r*Math.sqrt(1-t*t),y+t*r,around,x,z)),{cap:false});
}
function falls(sign) {
  const v=d=>32.5+d*sign;
  const reach=(x,w)=>[x,v(w)];
  const fins=series(10,i=>{
    const t=i/9;
    return [...reach(17.45+6.48*t,2.42+2.4*sin(t*1.92)),19.84-.16*i-.013*i*i];
  });
  // Dry curb, lower basin, and a second rail above the drain.
  const basin=series(11,i=>[25.82-1.87*(i/10)**2,v(1.4+i*.344),16.045]);
  const path=series(6,i=>[17.17+i*1.73,v(1.4),15.978+i*.02]);
  rail(brass,path,.975,.072);rail(metal,path,.37,.03);
  const outer=basin.filter((_,i)=>i%2===0);
  rail(brass,outer,.993,.069);
  for(const [x,z,h] of [...path,...outer.slice(1)])post(metal,x,z,.081,h-.097,h+.069,8);
  for(const [x,z,h] of [path.at(-1),outer.at(-1)])knob(brass,x,z,h+.98,.092);
  for(let j=0;j<6;j++){
    const a=17.15+1.44*j,b=a+1.44;
    const edge=x=>level(x,v(1.28))+.016;
    const top=[[a,edge(a),v(1.43)],[b,edge(b),v(1.43)],[b,edge(b),v(1.227)],[a,edge(a),v(1.227)]];
    treads.push(sign>0?top:rev(top));
    bar(lip,[a,edge(a)-.061,v(1.344)],[b,edge(b)-.061,v(1.344)],.2,.114);
  }
  segment(basin,(a,b)=>{
    bar(metal,point(a,.10),point(b,.10),.064);
    bar(dark,point(a,.026),point(b,.026),.18,.033);
    wall(brick,a,b,.14,15.46,16.07);
  });
  wall(brick,path[0],path.at(-1),.17,15.5,15.97);
  box("stone #768783",20.89,v(3.61),8.19,4.44,15.43,15.746);
  box(wet,20.89,v(3.61),8.17,4.42,15.746,15.785);
  box(granite,20.75,v(5.93),8.2,.33,15.38,16.1);
  for(const [i,[x,z,h]] of fins.entries()){
    const p=[x,z],q=[x-.67+1.21*i/9,v(6.14)];
    wall(i%3===0?stone:granite,p,q,.28,15.5,h);
    wall(stone,p,q,.36,h,h+.095);
    if(i===9)wall(granite,p,q,.58,15.5,h-.1);
  }
  segment(fins,(p,q,i)=>{
    const a=between(p,q,.15),b=between(p,q,.85),top=q[2]-.11;
    wall(stone,[p[0],v(5.72)],[q[0],v(5.72)],.88,15.43,top);
    wall(granite,p,q,.31,15.4,top);
    wall(stone,p,q,.42,top,top+.095);
    const sheet=(s,t,y0,y1,d,mat)=>{
      const pos=(u,y)=>{const [x,z]=between(a,b,u);return [x+d*.31,y,z-sign*(.21+d+.15*((top-y)/(top-15.8))**3)]};
      const corners=[pos(s,y0),pos(t,y0),pos(t,y1),pos(s,y1)];
      quad(mat,...(sign>0?rev(corners):corners));
    };
    const slot=(p,h)=>[p[0]+.012,h,p[1]-sign*.208];
    bar(frame,slot(a,top-.01),slot(b,top-.01),.082,.082);
    sheet(0,1,15.77,top-.046,.013,"glass #739298");
    for(let j=0;j<9;j++){
      const t=j/9;
      sheet(t,t+.048+rand()*.061,15.8,top-.05-rand()*.075,.025+rand()*.024,
        ["dull #83a5ac","flood #99b6bb","dull #69949d","dull #aec4c4"][j%4]);
      sheet(t,t+.081,15.8,min(top,16.13+rand()*.86),.159,"neon #75a4af");
      sheet(t,t+.03,15.8,15.83+.2*rand(),.08,pale);
      if(j%3===0)sheet(t,t+.017,top-rand()*.7-.09,top-.048,.08,foam);
      const [x,z]=between(a,b,t);
      // Two sloping faces suggest foam without boxes under the water.
      const edge=z-sign*(.43+rand()*.14),splash=15.81+rand()*.075;
      g.tri(j%2?foam:pale,[x-.04,15.79,edge+.17],[x+.137,15.8,edge],[x,splash,edge-.13]);
    }
    bar(pale,slot(a,top-.065),slot(b,top-.065),.047);
    // Low pool lights. Retain the daylight colour of the water.
    box("neon #c2e5e9",(a[0]+b[0])/2,v(abs(a[1]-32.5)-.73),.33,.07,15.79,15.81);
  });
  const end=fins.at(-1);
  wall(stone,end,[24.48,v(5.87)],.63,15.64,17.03);
  box(granite,17.1,v(4.05),.7,4.32,15.38,19.77);
  box(stone,17.18,v(2.16),1.01,.75,15.65,19.93);
  box(lamp,17.71,v(1.83),.048,.12,16.23,17.96);
  // Return coping along the stairs, stepping down to the outside.
  for(let i=0;i<10;i++){
    const h=19.65-i*.28;
    box(granite,17.12+i*.72,v(5.97),.73,.38,15.64,h);
    box(stone,17.12+i*.72,v(5.97),.74,.44,h,h+.08);
  }
}
falls(-1);falls(1);
// The trench follows the front curve across the mouth of the bridge.
const drain=series(29,i=>{
  const d=i/14-1,x=25.82+.164*(1-d*d);
  return [x,16.107,32.5+d*1.4];
});
segment(drain,(a,b)=>{
  bar(frame,a,b,.193,.022);
  for(const d of [-.093,.093])bar(metal,[a[0]+d,16.12,a[2]],[b[0]+d,16.12,b[2]],.017);
  for(const t of [0,.5]){
    const [x,,z]=between(a,b,t);
    bar("metal #706e62",[x-.084,16.121,z],[x+.084,16.121,z],.019,.012);
  }
});
box(frame,16.91,32.5,.25,4.3,15.6,18.57);
for(let i=0;i<4;i++){
  const z=31.015+i*.99;
  box(glass,17.07,z,.08,.937,16.15,18.34);
  box(brass,17.13,z,.052,.96,16.02,16.21);
  box(brass,17.14,z,.052,.96,17.88,17.94);
  if(i===1||i===2)box(brass,17.16,32.5+(i===1?-.125:.125),.093,.045,16.77,17.28);
}
box(stone,17.06,32.5,1.52,5.58,18.41,19.94);
box("metal #60574b",17.85,32.5,.11,4.2,18.41,18.58);
box(lamp,17.85,32.5,.16,3.98,18.38,18.42);
box(dark,17.43,32.5,.765,4.13,18.326,18.41);
for(const z of [30.96,32.5,34.04])box(lamp,17.43,z,.26,.27,18.309,18.33);
skin(stone,[[18.72,1.84],[20.88,2.97]].map(([y,d])=>
  [[16.5,y,32.5+d/2],[18.24,y,32.5+d/2],[18.24,y,32.5-d/2],[16.5,y,32.5-d/2]]));
box(granite,17.35,32.5,1.89,3.1,20.88,20.97);
const face=[[19.04,1.23],[20.49,2.06]].map(([y,d])=>
  [[18.22,y,32.5+d/2],[18.31,y,32.5+d/2],[18.31,y,32.5-d/2],[18.22,y,32.5-d/2]]);
skin(granite,face,{base:true});

// Flared terra cotta piers and the three glazed Yamhill roofs. The survey
// gives the top elevations along each street more clearly than the bases.
const ivory="stone #e2d0b7", ochre="brass #ad8654";
function tiled(a,b,across,rows){
  a.forEach((p,i)=>{
    const j=(i+1)%a.length, count=Array.isArray(across)?across[i]:across;
    panels.push([[p,a[j],b[j],b[i]],[[0,0],[count,0],[count,rows],[0,rows]]]);
  });
}
const south=[9.35,14.22,19.03,23.87,28.72,33.6,37.42,42.23,47.1,51.95,56.8,61.64];
const northLine=[9.08,33.42,37.08,61.3];
function pier(x,z,top){
  const y=level(x,z),shoulder=top-.77;
  box(stone,x,z,1.39,1.39,y-.48,y+.18);
  const plinth=h=>rect(x,z,1.16,1.16,h);
  tiled(plinth(y+.18),plinth(y+1.63),3,4);
  box(ivory,x,z,1.19,1.19,y+1.63,y+1.72);
  // Alternating trapezoids and triangular facets ease the square into the shaft.
  const lower=plinth(y+1.72), ring=(r,h)=>series(8,i=>{
    const a=(2.5-i)*PI/4;
    return [x+r*cos(a),h,z+r*sin(a)];
  });
  const neck=ring(.564,y+2.05), shaft=ring(.49,y+3.21);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(ivory,lower[i],lower[j],neck[i*2+1],neck[i*2]);
    g.tri(ivory,lower[j],neck[j*2],neck[i*2+1]);
  }
  tiled(neck,shaft,1,3);
  tiled(shaft,ring(.49,shoulder),1,Math.round((shoulder-y-3.21)/.398));
  skin(ivory,[ring(.49,shoulder),ring(.73,top-.49)],{cap:false});
  skin(ochre,[ring(.73,top-.49),ring(.73,top-.095)],{cap:false});
  skin(ivory,[ring(.75,top-.095),ring(.75,top)],{cap:false,base:true});
  skin("metal #827968",[ring(.75,top),ring(.055,top+.136)]);
}
for(const x of south)pier(x,62.13,28.13);
for(const x of northLine)pier(x,2.69,26.39);
function shelter(a,b,y,wide){
  const z=62.13;
  for(const sign of [-1,1]){
    const edge=z+sign*wide;
    const p=x=>[x,y,z],q=x=>[x,y-.84,edge];
    const corners=[p(a),p(b),q(b),q(a)];
    quad(glass,...corners);quad(glass,...rev(corners).map(([u,h,v])=>[u,h-.05,v]));
    bar(dark,q(a),q(b),.155);
    const n=Math.ceil((b-a)/.86);
    for(let k=0;k<=n;k++){
      const x=a+(b-a)*k/n;
      bar(frame,p(x),q(x),.067,.128);
    }
    for(const x of south.filter(x=>a<=x&&x<=b)){
      bar(dark,[x,y-1.87,z],q(x),.128);
      bar(dark,p(x),q(x),.15);
    }
    bar(lamp,[a+.45,y-.89,edge-sign*.19],[b-.45,y-.89,edge-sign*.19],.042,.035);
  }
  bar(dark,[a,y,z],[b,y,z],.19);
}
shelter(14.14,28.76,23.75,2.0);
shelter(33.52,37.5,24.99,1.57);
shelter(42.1,56.9,23.43,2.0);

// Open pergolas above the broad walk and around the little theatre. Avoid the
// existing tree by the cafe, which stands within the mapped small steps.
const uprights=new Set();
function pergola(points,y) {
  for(const [x,z] of points){
    if(uprights.has(x+","+z))continue;
    uprights.add(x+","+z);
    const b=level(x,z);
    box(dark,x,z,.54,.54,b-.28,b+.14);
    post(dark,x,z,.226,b+.12,y-.41,12);
    skin(dark,[[.23,y-.48],[.41,y-.23],[.43,y-.13]].map(([r,h])=>round(r,h,8,x,z)));
    post(frame,x,z,.24,y-.13,y+.29);
    post(ochre,x,z,.273,y+.29,y+.36);
    for(let j=0;j<4;j++){
      const a=j*PI/2;
      // A shallow disk in the sloping iron face, seen from the walk.
      const rim=series(8,k=>{
        const u=.096*sin(k*PI/4),v=.096*cos(k*PI/4),d=.356+.62*v;
        return [x+d*cos(a)-u*sin(a),y-.29+v,z+d*sin(a)+u*cos(a)];
      });
      for(let k=2;k<8;k++)g.tri(ochre,rim[0],rim[k],rim[k-1]);
    }
  }
  segment(points,([x,z],[u,v])=>{
    bar(dark,[x,y,z],[u,y,v],.32,.245);
    bar(frame,[x,y+.141,z],[u,y+.141,v],.366,.063);
    const a=between([x,z],[u,v],.19),b=between([x,z],[u,v],.81);
    bar(dark,[x,y-.73,z],point([...a,y]),.14);
    bar(dark,[u,y-.73,v],point([...b,y]),.14);
  });
}
pergola([[22.63,16.34],[20.4,13.63],[19.87,9.1],[23.02,5.98],[26.16,2.88],[29.52,6.1],[32.91,9.47]],22.1);
pergola([[14.17,24.87],[9.35,29.61],[14.12,34.46],[9.42,39.29],[4.61,34.5],[9.35,29.61]],22.78);
pergola([[9.35,29.61],[4.63,24.88],[9.42,20.13],[14.17,24.87]],22.78);
post("stone #ddd2bd",theatre[0],theatre[1],.46,16.31,level(...theatre)+.023,24);

// Plain inlaid grids locate the chess spots. Leave the sculpted sheets and
// figures out. The long block follows a raised diagonal in the Morrison scan.
const patina="metal #443e31";
function chess(x,z,y,a){
  const p=(u,v,h)=>[x+u*cos(a)-v*sin(a),y+h,z+u*sin(a)+v*cos(a)];
  const edge=(r,h)=>[p(-r,r,h),p(r,r,h),p(r,-r,h),p(-r,-r,h)];
  skin(patina,[edge(.327,0),edge(.327,.018),edge(.32,.026)],{cap:false});
  boards.push(edge(.32,.026));
}
const tilt=Math.atan(.54), axisOfBlock=(u,v,h)=>
  [16.79+u*cos(tilt)-v*sin(tilt),h,4.02+u*sin(tilt)+v*cos(tilt)];
function blockRing(r,w,h){
  return [[-r,w],[r,w],[r,-w],[-r,-w]].map(([u,v])=>axisOfBlock(u,v,h));
}
const baseRing=blockRing(1.65,.451,17.95),rimRing=blockRing(1.65,.451,19.076);
tiled(baseRing,rimRing,[8,2,8,2],2);
skin(ivory,[rimRing,blockRing(1.601,.402,19.131)],{cap:false});
for(let j=0;j<8;j++){
  const a=-1.6+j*.4,b=a+.4,p=axisOfBlock;
  panels.push([[p(a,.402,19.131),p(b,.402,19.131),p(b,-.402,19.131),p(a,-.402,19.131)],[[0,0],[1,0],[1,1],[0,1]]]);
}
for(const d of [-1.068,0,1.068]){
  const [x,,z]=axisOfBlock(d,0,0);
  chess(x,z,19.131,tilt);
}
// The survey resolves the higher square base beside the platform.
const pillar=h=>rect(14.02,2.48,1.168,1.168,h);
tiled(pillar(18.23),pillar(19.415),3,3);
skin(ivory,[pillar(19.415),rect(14.02,2.48,1.108,1.108,19.49)]);
for(const [x,z,r,h] of [[18.98,4.86,.47,18.66],[20.13,4.87,.47,18.62]]){
  skin(ivory,[[r,level(x,z)-.18],[r,h-.037],[r-.035,h]].map(([w,t])=>round(w,t,8,x,z)));
}

// The separate ledge board is an estimate on the west lip of the small
// theatre. Leave access on either side and keep the marble circle clear.
const rimPoint=(a,r,h)=>point(polar(theatre[0],theatre[1],a,r,h));
function coping(start,end,n,r,w,b,y,insets){
  for(let i=0;i<n;i++){
    const a=start+i*(end-start)/n,c=start+(i+1)*(end-start)/n;
    const ring=(width,h)=>[rimPoint(a,r+width,h),rimPoint(a,r-width,h),rimPoint(c,r-width,h),rimPoint(c,r+width,h)];
    skin(brick,[ring(w,b),ring(w,y-.089)],{cap:false});
    const upper=ring(w+.016,y);
    skin(lip,[ring(w+.016,y-.089),upper],{cap:false});
    treads.push(upper);
    if(insets)bar(patina,rimPoint(a+.19,r-w-.012,y-.237),rimPoint(c-.19,r-w-.012,y-.237),.027,.215);
  }
}
// Fit the measured step above the locally sloping walk, keeping the plate level.
const ledgeRadius=8.04, ledgeAngle=202;
const [bx,bz]=polar(theatre[0],theatre[1],ledgeAngle,ledgeRadius);
const ledgeTop=level(bx,bz)+.16;
coping(192,215,12,ledgeRadius,.431,17.69,ledgeTop,false);
chess(bx,bz,ledgeTop,(ledgeAngle-90)*rad);
coping(228,254,12,7.04,.213,17.33,18.39,true);
coping(283,303,9,7.04,.213,17.01,18.19,true);

// The southeast studio is tucked into the diagonal end of the seats.
// Keep the later building a simple recess with a broad, blank parapet.
const studA=[49.7,45.6],studB=[57.93,53.92];
wall(glass,studA,studB,.23,16.24,18.53);
for(const [x,z] of [studA,studB]){
  wall(brick,[x,z],[x-1.83,z+1.83],.27,16.32,19.75);
  wall(lip,[x,z],[x-1.83,z+1.83],.33,19.75,19.84);
}
wall(brick,studA,studB,.42,18.52,19.75);
wall(lip,studA,studB,.49,19.75,19.84);
wall(stone,[49.92,45.38],[58.15,53.7],.65,18.35,18.62);
for(let i=0;i<10;i++){
  const [x,z]=between(studA,studB,i/9);
  post(frame,x,z,.097,16.7,18.48,6);
}
for(const [x,z] of [studA,studB])box(brick,x,z,.57,.57,16.46,19.78);
rail(dark,series(5,i=>between([58.85,55,17.26],[55.6,58.2,18.95],i/4)),.91,.052);

// SW 6th. The narrow arch is in the north length of wall. Keep the wide
// approach opposite the courthouse open. The fine ironwork is schematic.
const iron="metal #232626",axis=65.04,gateZ=14.83;
function benchWall(a,b,y) {
  box(brick,axis,(a+b)/2,1.11,b-a,y-1.06,y-.083);
  box(lip,axis,(a+b)/2,1.18,b-a+.04,y-.083,y);
}
const sill=level(axis,gateZ)+.66;
benchWall(11.3,gateZ-.55,sill);
benchWall(gateZ+.55,21.2,sill);
benchWall(21.2,24.78,sill+.16);
benchWall(39.87,46.25,17.7);
benchWall(46.25,49.34,17.9);
benchWall(50.33,53.07,17.9);
function fence(a,b,y) {
  const l=b-a, n=Math.round(l/.148);
  for(const h of [.12,.98,1.12])bar(iron,[axis,y+h,a],[axis,y+h,b],.04,.037);
  for(let i=1;i<n;i++){
    const z=a+i*l/n;
    // Rail intersections hide the ends of the pickets.
    skin(iron,[y+.114,y+(i%5?.99:1.128)].map(h=>round(.018,h,4,axis,z)),{cap:false});
  }
}
function standard(z,y,outer){
  for(const s of [-1,1])for(const t of [-1,1])
    box(iron,axis+s*.115,z+t*.138,.042,.042,y,y+1.41);
  for(const h of [.14,1.35,1.43])box(iron,axis,z,.36,.39,y+h-.057,y+h);
  for(const d of [-.117,.117]){
    const line=series(10,i=>[axis+d,y+.14+i*.133,z+(i%2?.126:-.126)]);
    for(const side of [1,-1])segment(line,([x,h,w],[u,k,v])=>
      bar(iron,[x,h,z+side*(w-z)],[u,k,z+side*(v-z)],.025));
  }
  if(outer)skin(iron,[[.068,1.43],[.068,1.53],[.117,1.61],[.084,1.698],[.014,1.727]].map(([r,h])=>round(r,y+h,8,axis,z)));
}
fence(11.64,gateZ-1,sill);fence(gateZ+1,21.2,sill);fence(21.2,24.47,sill+.16);
for(const z of [11.64,gateZ-1,gateZ+1,21.2,24.47])standard(z,sill+(z>=21.2?.16:0),abs(z-gateZ)>1.1);
const spring=sill+1.43;
const curve=(pts,w)=>segment(pts,(a,b)=>bar(iron,a,b,w));
curve(series(25,i=>[axis,spring+1.02*sin(i*PI/24),gateZ+cos(i*PI/24)]),.046);
for(const s of [-1,1]){
  const p=(d,h)=>[axis,spring+h,gateZ+s*d];
  curve([p(.777,.64),p(.941,.425),p(1.107,.28),p(1.156,.143),p(1.09,.046),p(.967,.046)],.037);
  for(const [d,h,r] of [[1.04,.155,.12],[.096,.929,.094],[.141,1.107,.074]])
    curve(series(13,i=>{const a=i*PI/5,k=r*(1-i/18);return p(d+k*sin(a),h+k*cos(a))}),.026);
}
const cap=spring+1.59;
box(iron,axis,gateZ,.08,.08,spring+.88,cap-.43);
box(iron,axis,gateZ,.35,.35,cap-.45,cap-.408);
box(lamp,axis,gateZ,.26,.26,cap-.408,cap-.061);
for(const s of [-1,1])for(const t of [-1,1])
  box(iron,axis+s*.14,gateZ+t*.14,.032,.032,cap-.42,cap);
box(iron,axis,gateZ,.37,.37,cap-.061,cap);
skin(iron,[[.22,cap],[.04,cap+.122],[.022,cap+.19]].map(([r,h])=>round(r,h,4,axis,gateZ)));
for(const z of [25.98,27.95,29.9,31.65,33.61,35.57,37.52,39.24]){
  const y=level(axis,z);
  skin(iron,[[.085,y-.06],[.065,y+.84],[.084,y+.87],[.05,y+.94]].map(([r,h])=>round(r,h,8,axis,z)));
}

// The southwest grove. Existing trees come from Portland's tree layer.
const soil="dull #514132",oak="dull #88543a";
for(const [x,z] of [[4.3,55.5],[7.6,52.4],[10.7,49.2],[4.4,49.1],[7.6,45.7],[11.2,42.3],[4.4,42.4]]){
  const y=level(x,z);
  post("stone #966658",x,z,.876,y-.18,y+.182,8);
  skin(ivory,[[.87,y+.182],[.87,y+.69],[.94,y+.71],[.94,y+.806],[.73,y+.806],[.73,y+.695]].map(([r,h])=>round(r,h,8,x,z)),{cap:false});
  post(soil,x,z,.735,y+.655,y+.697,8);
}
for(const [x,z] of [[6.6,42.9],[8.9,45.9],[5.4,48.3],[3.9,53.7]]){
  const y=level(x,z);
  post(frame,x,z,.2,y-.072,y+.048);
  post(iron,x,z,.075,y,y+.73);
  post(stone,x,z,.413,y+.69,y+.77,12);
}
function seat(x,z,side=1){
  const y=level(x,z);
  for(const s of [-1,1])box(iron,x+.43*s,z-.43*s,.225,.225,y-.125,y+.409);
  for(let i=-1;i<=1;i++)
    bar(oak,[x-.662+.11*i,y+.443,z+.662+.11*i],[x+.662+.11*i,y+.443,z-.662+.11*i],.138,.092);
  for(const s of [-1,1]){
    const u=x+s*.43,v=z-s*.43;
    bar(iron,[u+.107*side,y+.402,v+.107*side],[u+.21*side,y+.879,v+.21*side],.06);
  }
  for(const t of [.668,.81]){
    const d=(t-.402)*.21*side+.107*side;
    bar(oak,[x-.662+d,y+t,z+.662+d],[x+.662+d,y+t,z-.662+d],.052,.114);
  }
}
seat(5.23,54.38);seat(8.76,51.86);seat(13.3,47.1);seat(13.8,47.7,-1);
for(const [x,z] of [[41.3,59],[63.84,40.4],[11.4,48.4]]){
  const y=level(x,z);
  post(iron,x,z,.277,y-.05,y+.91,12);
  skin(frame,[[.295,.87],[.307,.946],[.173,.952]].map(([r,h])=>round(r,y+h,12,x,z)),{cap:false});
}

// Return the roof over the inset studio, leaving both sets of stairs clear.
const studioBack=[[47.91,47.4],[56.16,55.71]];
wall(brick,...studioBack,.3,16.32,19.09);
wall(brick,[48.8,46.5],[57.03,54.82],2.54,18.49,19.09);
wall(lip,[48.8,46.5],[57.03,54.82],2.54,19.09,19.15);
wall(frame,[49.7,45.6],[57.93,53.92],.12,19.86,19.96);
wall(lamp,[49.96,45.34],[58.19,53.66],.057,18.32,18.38);

// Canopy of the upper terrace. The cafe itself stays in the map, behind it.
const roofEdge=[[10.57,23.84],[15.86,23.84],[21.89,17.82],[16.2,12.1]];
const roofY=22.46;
for(const [i,[x,z]] of roofEdge.entries()){
  const [u,v]=roofEdge[(i+1)%4];
  const roof=series(3,j=>[roofEdge[i],roofEdge[(i+1)%4],[16,18.67]][j]);
  g.tri(frame,...roof.map(([a,b])=>[a,roofY,b]));
  g.tri(dark,...rev(roof).map(([a,b])=>[a,roofY-.26,b]));
  wall(frame,[x,z],[u,v],.26,roofY-.34,roofY+.1);
  bar(dark,[x,roofY+.134,z],[u,roofY+.134,v],.43,.095);
  if(i<3){
    bar(lamp,[x,roofY-.36,z],[u,roofY-.36,v],.065,.053);
    for(const k of [0,.5]){
      const [a,b]=between([x,z],[u,v],k);
      post(frame,a,b,.128,level(a,b)-.13,roofY-.26,8);
      post(dark,a,b,.207,roofY-.55,roofY-.28,8);
    }
  }
}
const canvas="dull #205557";
for(const [x,z] of [[18.82,21.91],[20.37,19.12]]){
  const y=level(x,z);
  post(frame,x,z,.068,y-.1,y+2.46,8);
  post(oak,x,z,.499,y+.76,y+.827);
  skin(canvas,[[1.21,y+2.18],[.43,y+2.48],[.02,y+2.54]].map(([r,h])=>round(r,h,8,x,z)),{base:true});
}
for(const z of [19.33,23.07]){
  box(frame,22.54,z,.19,.22,17.83,18.36);
  box(lamp,22.65,z,.09,.146,17.89,18.27);
}
for(const z of [20.59,21.95]){
  box(brass,22.539,z,.048,1.325,16.22,16.32);
  box(brass,22.539,z+(z<21?.53:-.53),.058,.04,16.99,17.34);
}
box(frame,22.534,21.27,.054,.032,16.18,18.22);
box(iron,22.58,21.27,.105,3.12,18.32,18.41);
// A short speaking platform looks down the centreline. Plain granite
// and brick stand in for the lettering, mosaic and other decoration.
for(const sign of [-1,1]){
  const v=d=>32.5+sign*d;
  rail(iron,series(4,i=>[16.21,v(1.45+i*1.536),level(16.21,v(1.45+i*1.536))]),.98,.058);
  box(granite,15.04,v(1.23),3.34,.325,19.04,20.412);
  box(stone,15.04,v(1.23),3.38,.35,20.412,20.458);
  box(granite,15.64,v(1.22),2.11,.324,20.44,20.88);
  box(stone,15.64,v(1.22),2.15,.35,20.88,20.941);
  box(frame,13.343,v(1.23),.05,.176,19.52,19.65);
  box(lamp,13.308,v(1.23),.027,.127,19.55,19.614);
  const z=v(.994);
  segment([[13.23,19.29,z],[13.23,20.13,z],[13.39,20.24,z],[14.66,20.814,z],[14.96,20.814,z],[14.96,20.814,v(1.095)]],(a,b)=>bar(brass,a,b,.058));
  for(const [x,y] of [[13.55,20.31],[14.25,20.628]])bar(brass,[x,y,z],[x,y,v(1.119)],.044);
}
for(const z of [18.77,23.82]){
  box(frame,22.507,z,.066,.288,16.349,16.574);
  box(lamp,22.546,z,.022,.191,16.399,16.488);
}

// The granite parapet beside the lectern is at 20.37 m in the survey.
box(granite,15.42,34.148,1.85,.733,19.16,20.32);
box(stone,15.42,34.148,1.89,.772,20.32,20.387);

// Unlettered vanes at the opening toward Sixth.
function milePost(){
  const sx=65.18,sz=36.73,base=level(sx,sz);
  post(iron,sx,sz,.083,base-.058,base+3.61,8);
  post(iron,sx,sz,.128,base-.058,base+.305,8);
  knob(ochre,sx,sz,base+3.716,.135);
  for(let i=0;i<12;i++){
    const a=i*2.4,h=base+1.82+.145*i,len=.84+.12*(i%4);
    const p=(d,t)=>[sx+d*cos(a),h+t,sz+d*sin(a)];
    bar(iron,p(.045,0),p(len,0),.038,.136);
    const head=[p(len,.068),p(len,-.068),p(len+.106,0)];
    g.tri(iron,...head);g.tri(iron,...rev(head));
  }
}
milePost();
for(const [x,z] of [[14.56,28.18],[10.17,32.43],[14.57,36.77]]){
  const y=level(x,z);
  post(metal,x,z,.14,y-.062,y+.25);
  post("metal #a4a49c",x,z,.055,y+.25,28.67);
  knob(ochre,x,z,28.72,.084);
}

// Finish and install. Keep other contributors' generated shapes and cuts.
const {corners,faces}=await lightShape(mesh(far));
const model={id,name,building,by:"modeselektr",at,source,license:"ODbL-1.0",
  near:true,open:true,land:true,terrainFit:true,replaces:[],
  notes:"Original geometry from the 2019 Metro point cloud and mapped paths, pools and platforms. The entrance lintel locates the square. See SOURCES.md for the survey sections, visual estimates and rebuild command.",corners,faces};
const next=addToScene(scene,model,place.center);
assert.deepEqual(next.buildings,scene.buildings);
assert.deepEqual(next.parts,scene.parts);
const bad=checkModel(model,id+".json",{center:place.center,reach:scene.reach,outlines:outlinesOf(next)});
assert.deepEqual(bad,[]);
const near=mesh(g,true);
const packed=await packNear(near,await sheetOf([await clay(768,64,64,true),await clay(256,1,14,false),await clay(256,2,16,false),await clay(256,16,16,true,false),await tile(),await grid()]));
assert(panels.length*2<=2500&&paving.length<=2500&&treads.length*2<=2500&&risers.length*2<=2500);
// Use the same millimetres as site/scripts/place.mjs. Keep every vertex on
// the floor, but spare the terrain shader and each footstep the extra tests
// along straight streets. A shortcut must stay inside the floor by 0–1 mm.
const mm=([lat,lon])=>[Math.round((lon+122.678)*kx*1000),Math.round((45.52-lat)*ky*1000)];
function streetCut(){
  const outline=rim.map(p=>ll(p.slice(0,2))), path=[...outline,outline[0]].map(mm);
  const keep=[];
  for(let i=0;i<outline.length;){
    keep.push(outline[i]);
    const a=path[i];
    let j=outline.length;
    for(;j>i+1;j--){
      const b=path[j], dx=b[0]-a[0], dz=b[1]-a[1], length=hypot(dx,dz);
      if(length&&path.slice(i+1,j).every(p=>{
        const offset=delta(a,p,b), along=(p[0]-a[0])*dx+(p[1]-a[1])*dz;
        return offset>=0&&offset<=length&&along>0&&along<length*length;
      }))break;
    }
    i=j;
  }
  return keep;
}
// pit.ts searches each 8 m cell in file order. Lead with pieces covering
// more of each cell they touch. Keep the original fallback in first place.
function coverage(t){
  const points=t.map(mm);
  const span=i=>{
    const v=points.map(p=>p[i]);
    return 1+Math.floor((max(...v)+10)/8000)-Math.floor((min(...v)-10)/8000);
  };
  return abs(delta(...points))/(span(0)*span(1));
}
const [first,...rest]=pieces.map(t=>t.map(ll));
const ranked=rest.map(t=>({t,score:coverage(t)})).sort((a,b)=>b.score-a.score);
const pit={name,edge:streetCut(),floor:[first,...ranked.map(p=>p.t)]};
const pits=[...(place.pits??[]).filter(p=>p.name!==name),pit];
const cuts=pits.map(p=>'    {\n      "name": '+JSON.stringify(p.name)+',\n      "edge": '+JSON.stringify(p.edge)+',\n      "floor": [\n'+
  p.floor.map(f=>'        '+JSON.stringify(f)).join(',\n')+'\n      ]\n    }').join(',\n');
let text=read("place.json").replace(/  "pits": \[\n[^]*?\n  \],\n/,"").replace('  "sources": [','  "pits": [\n'+cuts+'\n  ],\n  "sources": [');
if(!place.sources.some(s=>s.url===source)) {
  const record={name:"OpenStreetMap contributors",license:"ODbL-1.0",url:source,used:"Shape of "+name};
  text=text.replace('\n  ],\n  "measured"',',\n    '+JSON.stringify(record,null,2).replaceAll('\n','\n    ')+'\n  ],\n  "measured"');
}
assert(JSON.parse(text).sources.some(s=>s.url===source));
writeFileSync(join(dir,"place.json"),text);
saveModel(dir,model);
writeFileSync(join(dir,"scene.json"),JSON.stringify(next));
writeFileSync(join(dir,"near",id+".bin"),packed.full);
writeFileSync(join(dir,"near",id+"-small.bin"),packed.small);
console.log({foot,planes:pieces.length,steps:risers.length,paving:paving.length,faces:packed.faces,bytes:packed.full.length,phoneFaces:packed.smallFaces,phoneBytes:packed.small.length});
