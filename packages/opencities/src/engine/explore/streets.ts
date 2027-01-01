import * as THREE from "three";
import { pairs } from "../facades.ts";
import type { Place } from "../data.ts";
import type { Ground } from "../hills.ts";
import { UNOPENED, UNPAVED } from "../paved.ts";
import { inPit, type Pit } from "../pit.ts";
import { drape } from "./drape.ts";
import type { Solid } from "../pick.ts";
import type { RoadFacts, Sides } from "../road-facts.ts";
import { type Bed, bedGeometry, bedOf } from "./beds.ts";
import { type Piece, type Roads, roadsOf } from "./roads.ts";
import type { Post } from "./things.ts";
import type { Junctions } from "./boxes.ts";
import { FREEWAY, sidesOf, type Walks } from "../freeways.ts";
import { nearRoad, sidewalkEnds, sidewalkWidth } from "./sidewalk-width.ts";
import { lieOf, mirrorOf, nearbyLights, nightSources, type NightSource } from "./puddles.ts";
import type { Lights } from "../neon.ts";
import type { VehicleSpot } from "../lanes.ts";
import { type Marks, markUniforms, PLAIN } from "../road-marks.ts";
import { streetFragment, streetVertex, type StreetLook } from "../shaders.ts";
import { darkens } from "../tunnel-light.ts";

type Road = [width: number, ...line: number[]];
/** With `setts`, stones lie in rows across each street instead of facing north. That many of the first walking streets and squares are small setts, and the rest are slabs. */
export type Paths = { walk: Road[]; plazas: number[][]; cycles: Road[]; blue: Road[]; setts?: [walk: number, plazas: number] };
export type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform>; localPaving?: boolean };
/** How far streets are drawn in detail, how far someone walks before they are drawn again, and how long each piece is. */
const REACH = 280, AGAIN = 70, STEP = 3;
/** How far from a person trunks have soil around them, and how far someone walks before they are looked up again. */
const BEDS = { far: 110, phone: 60, again: 20 };
/** A finished layer, and where it goes. */
type Laid = { geometry: THREE.BufferGeometry; at: THREE.Vector3; scale: THREE.Vector3 };

/** Added to how far a crossing is, which is at most 99 m, so that one number also says that the street is cobbled. `streetFragment` in `shaders.ts` tells the two apart. */
const COBBLED = 150;

type Sidewalk = Sides & { quay?: boolean };
// The older, coarse grid blends both levels into one slope. Clipping the
// pavement there would expose a strip of bare ground across the road.
export function mappedSidewalk(quays: ReadonlySet<string> | undefined, road?: Pick<RoadFacts, "name" | "sidewalk">): Sidewalk | undefined {
  return road?.name && quays?.has(road.name) ? { ...road.sidewalk, quay: true } : road?.sidewalk;
}

const key = (x: number, y: number) => `${x},${y}`;
type Arms = { n: number; half: number; /** Two main streets cross here, so there are traffic lights. */ signals?: boolean; main?: [road: Road, x: number, y: number][]; /** The spots that come after the first or the last one of a street. */ next?: [x: number, y: number][] };
/** Where three or more arms meet is a crossing. A street that only changes its name isn't. */
export function armsOf(roads: Road[]) {
  const arms = new Map<string, Arms>();
  for (const l of roads) for (let i = 1; i < l.length; i += 2) { const w=l[0]
    const k = key(l[i], l[i + 1]), a: Arms = arms.get(k) ?? { n: 0, half: 0 };
    const first = i === 1, last = i === l.length - 2;
    if (first !== last) { const j = first ? 3 : i - 2; (a.next ??= []).push([l[j], l[j + 1]]); }
    a.n += first || last ? 1 : 2; a.half = Math.max(a.half, w / 2);
    // The same rule as the traffic lights in posts.ts: main streets, but no freeways, that really cross.
    if (w >= 9 && w !== FREEWAY && !a.signals) {
      const from = i > 1 ? i - 2 : i, to = i + 3 < l.length ? i + 2 : i, x = l[to] - l[from], y = l[to + 1] - l[from + 1], long = Math.hypot(x, y) || 1, way: [Road, number, number] = [l, x / long, y / long];
      if (a.main?.some(([road, X, Y]) => road !== l && Math.abs(X * way[2] - Y * way[1]) >= 0.5)) a.signals = true;
      else (a.main ??= []).push(way);
    }
    arms.set(k, a);
  }
  return arms;
}
/** Where a street goes on under another name, both parts end along the same line, so no wedge of bare ground is left on the outside of a bend. This is the direction there, for the end at a spot whose own neighbor is `own`. */
export function throughAt(at: readonly [x: number, y: number], own: readonly [x: number, y: number], arm?: { n: number; next?: [x: number, y: number][] }) {
  if (arm?.n !== 2 || arm.next?.length !== 2) return;
  const i = arm.next.findIndex(([x, y]) => x === own[0] && y === own[1]), other = arm.next[1 - i];
  if (i < 0) return;
  const a = new THREE.Vector2(own[0] - at[0], own[1] - at[1]).normalize(), b = new THREE.Vector2(at[0] - other[0], at[1] - other[1]).normalize();
  // A hairpin has no such line.
  return a.dot(b) > 0.2 ? a.add(b).normalize() : undefined;
}

/** Real streets around a person: asphalt or concrete, sidewalks, lines and crossings. The map alone has only a picture of the ground. The widths come from the map, and the markings are the usual ones of the place, from `road-marks.ts`. `single` holds the one-way roads. */
export function streetsOf(scene: THREE.Scene, roads: Road[], green: number[][], ground: Ground, skin: Skin, country = false, pits: Pit[] = [], arms = armsOf(roads), small = false, junctions: (x: number, z: number) => Junctions = () => ({ boxes: new Map(), middles: [] }), marks: Marks = PLAIN, single: ReadonlySet<Road> = new Set(), walks: Walks = [], concrete = false, style?: StreetLook) {
  const cut = inPit(pits), mirror = mirrorOf(small), painted = markUniforms(marks);
  // Islamabad RC3: one shared, repeatable 256px mipmapped channel for road aggregate.
  let chips: THREE.DataTexture | undefined;
  if (skin.localPaving) {
    const side = 256, pixels = new Uint8Array(side * side);
    let seed = 72631;
    for (let i = 0; i < pixels.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      pixels[i] = seed >>> 24;
    }
    chips = new THREE.DataTexture(pixels, side, side, THREE.RedFormat);
    chips.wrapS = chips.wrapT = THREE.RepeatWrapping;
    chips.generateMipmaps = true;
    chips.minFilter = THREE.LinearMipmapLinearFilter;
    chips.magFilter = THREE.LinearFilter;
    chips.anisotropy = 4;
    chips.needsUpdate = true;
  }
  const parks = green.map((g) => { const ring = pairs(g); return { ring, box: new THREE.Box2().setFromPoints(ring) }; });
  const inPark = (p: THREE.Vector2) => parks.some(({ ring, box }) => { if (!box.containsPoint(p)) return false; let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) is = !is; } return is; });
  // One look for every cobbled street of a place, walking streets included. Without a look of its own, a stone is 14 cm and gray.
  const stones = { uSett: { value: new THREE.Vector2(0.14, 0.14) }, uSettDark: { value: new THREE.Vector3(0.40, 0.40, 0.405) }, uSettLight: { value: new THREE.Vector3(0.62, 0.60, 0.57) } };
  // A place's own curbs and medians. Without them, the program is the one that every place shares.
  const tone = (hex?: string) => { const n = parseInt(hex?.slice(1) ?? "0", 16); return new THREE.Vector4((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, hex ? 1 : 0); };
  const own = style?.curb || style?.median ? { uCurb: { value: tone(style.curb) }, uMedian: { value: tone(style.median) } } : null;
  const mesh = (order: number, walk: number) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ defines: { ...skin.defines, ...darkens(skin.uniforms), ...(small && { SMALL: 1 }), ...(concrete && { CONCRETE: 1 }), ...(own && walk === 1 && { LOCAL_STREET: 1 }), ...(chips && walk === 0 && { LOCAL_PAVING: 1 }) }, vertexShader: streetVertex, fragmentShader: streetFragment, uniforms: { ...skin.uniforms, ...mirror.uniforms, ...painted, ...stones, ...(own && walk === 1 && own), uWalk: { value: walk } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: walk===1?0:-2, polygonOffsetUnits: -8, ...(walk === 1 ? UNOPENED : UNPAVED) }));
    if (chips && walk === 0) m.material.uniforms.uAggregate = { value: chips };
    m.renderOrder = order; m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const sides = mesh(5.1, 1), asphalt = mesh(5.2, 0);
  const layers = [sides, asphalt];
  let paths: Paths | undefined;
  let sidewalks: Map<Road, Sidewalk> | undefined;
  let beds: ReturnType<typeof mesh> | undefined, bx = Infinity, bz = Infinity, growing: unknown, laid = 0, built = -1;
  const freeways = new Map(walks.map(([i, left, right]) => [roads[i], { left: !!left, right: !!right }]));
  const beside = (road: Road): Sidewalk | undefined => sidesOf(road[0], sidewalks?.get(road) ?? freeways.get(road));
  let cobbled: Set<Road> | undefined, walked: ((road: Road) => boolean) | undefined;
  // Where the paving on the screen was laid around, and the next one while it is being laid. After a change of the streets it is laid again.
  let cx = Infinity, cz = Infinity, next: { x: number; z: number; work: Generator<void, void> } | undefined, changed = false, mirrored: Solid[] | undefined;
  const again = () => { changed = true; next = undefined; };
  let sourceFile: Lights | null = null, sources: NightSource[] = [], fixed: NightSource[] = [], lastLights = -Infinity;

  // Index the actual triangles people stand on: sidewalks, with the lowered crossings and rounded corners, and the asphalt and paving, which lie 3 cm over the ground and would cover their soles.
  // Store just their index offsets, for each layer. Heights come from the same packed vertices we draw.
  let cells: Map<number, number[]>[] = [];
  const cell = (v: number) => Math.floor(v / 8);
  function* index({ geometry: g, at, scale }: Laid, cx: number, cz: number, reach: number) {
    const cells = new Map<number, number[]>(), ids = g.index!.array, pos = g.getAttribute("position");
    const x = (i: number) => cell(at.x + pos.getX(ids[i]) * scale.x);
    const z = (i: number) => cell(at.z + pos.getZ(ids[i]) * scale.z);
    for (let i = 0; i < ids.length; i += 3) {
      if (i % 1500 === 0) yield;
      const a = x(i), b = x(i+1), c = x(i+2), u = z(i), v = z(i+1), w = z(i+2);
      if (Math.max(a,b,c) < cell(cx - reach) || Math.min(a,b,c) > cell(cx + reach) || Math.max(u,v,w) < cell(cz - reach) || Math.min(u,v,w) > cell(cz + reach)) continue;
      for (let j = Math.min(a,b,c); j <= Math.max(a,b,c); j++) for (let k = Math.min(u,v,w); k <= Math.max(u,v,w); k++) {
        const key = j * 65536 + k, list = cells.get(key);
        if (list) list.push(i); else cells.set(key, [i]);
      }
    }
    return cells;
  }
  /** Lays the paving around a spot, a little at a time. Nothing changes on the screen until all of it is there. */
  function* build(cx: number, cz: number): Generator<void, void> {
    const sets = layers.map(() => ({ position: [] as number[], road: [] as number[], lie: [] as number[], way: [] as number[], mark: [] as number[], index: [] as number[] }));
    const bevel=0;
    // A T can end on a long edge without a shared node. Work only in the walking neighborhood.
    type V=THREE.Vector2
    type Edge={id:Road,o:V,d:V,len:number,at:number,h:number,wide:number}
    type Hole={side:number,lo:number,hi:number}
    const gaps=new Map<Road,Hole[]>(),edges:Edge[]=[],ends:{edge:Edge,sign:number}[]=[]
    const vec=(x:number,y:number)=>new THREE.Vector2(x,y)
    const offset=(p:V,n:V,d:number)=>p.clone().addScaledVector(n,d)
    const normal=(d:V)=>vec(-d.y,d.x)
    const center=vec(cx,-cz)
    // A single broad pass keeps each original road object for junction keys.
    const close = (line: Road) => nearRoad(line, cx, cz, REACH);
    const local=roads.filter((r) => close(r) && !walked?.(r)), { boxes, middles } = junctions(cx, cz);
    // On the quays, long stretches of the two carriageways run side by side
    // at different heights. Stop the paving at the next roadway on each side.
    // This index is just for the streets being drawn, in their original order.
    const nearby = sidewalks && roadsOf(local);
    const widest = nearby && local.reduce((max, r) => Math.max(max, r[0] / 2), 0);
    let around: V | undefined, candidates: Set<Piece>;
    const read = (road: number) => beside(local[road]);
    function fit(road: number, p: V, side: V, widths: number[]) {
      if (!nearby || !widest) return;
      // Reuse a search for several sections, allowing for bends up to twice
      // the ordinary width and for the half-width of the next roadway.
      if (!around || around.distanceToSquared(p) > 16 * 16) {
        around = p;
        candidates = nearby.near(p.x, -p.y, 16 + 2 * (widest + 2 * sidewalkWidth(2 * widest)) + widest);
      }
      const width = local[road][0], curb = width / 2;
      const { left, right } = sidewalkEnds(road, width, p.x, -p.y, side.x, -side.y, candidates, read);
      widths[0] = -right;
      widths[1] = -(right + curb) / 2;
      widths[6] = (left + curb) / 2;
      widths[7] = left;
    }
    for(const id of local){
      let at=0
      for(let j=1;j+3<id.length;j+=2){
        const x=id[j]/2,y=id[j+1]/2,X=id[j+2]/2,Y=id[j+3]/2,len=Math.hypot(X-x,Y-y)
        if(len>0&&Math.min(x,X)<cx+112&&Math.max(x,X)>cx-112&&Math.min(y,Y)<112-cz&&Math.max(y,Y)>-112-cz){
          const edge={id,o:vec(x,y),d:vec((X-x)/len,(Y-y)/len),len,at,h:id[0]/2,wide:sidewalkWidth(id[0])}
          edges.push(edge)
          if(j===1&&edge.o.distanceTo(center)<105)ends.push({edge,sign:1})
          if(j+4===id.length&&Math.hypot(X-cx,Y+cz)<105)ends.push({edge,sign:-1})
        }
        at+=len
      }
    }
    function addGap(e:Edge,side:number,lo:number,hi:number){
      const list=gaps.get(e.id)??[]
      list.push({side,lo:e.at+lo,hi:e.at+hi})
      gaps.set(e.id,list)
    }
    const pavement=sets[0]
    // Corners bend away from straight lamp rows. Keep terrain reflections only.
    function cornerVertex(layer: (typeof sets)[number], x: number, z: number, lift: number, along: number, across: number, half: number) {
      layer.position.push(x, ground(x,z) + .03 + lift, z);
      layer.road.push(along, across, half, -1);
      layer.lie.push(...lieOf(ground, x, z));
      layer.way.push(0, 0, 0);
      layer.mark.push(0, 0, 0);
    }
    // Where the roadway of f lies across one sidewalk of e. It is cut to that sidewalk's strip, so any angle works.
    function across(e:Edge,side:number,f:Edge){
      const u=(p:V)=>(p.x-e.o.x)*e.d.x+(p.y-e.o.y)*e.d.y,v=(p:V)=>side*((p.y-e.o.y)*e.d.x-(p.x-e.o.x)*e.d.y)
      const end=offset(f.o,f.d,f.len),out=normal(f.d)
      let shape=[offset(f.o,out,f.h),offset(end,out,f.h),offset(end,out,-f.h),offset(f.o,out,-f.h)].map(p=>[u(p),v(p)])
      for(const [axis,limit,sign] of [[1,e.h,1],[1,e.h+e.wide,-1],[0,0,1],[0,e.len,-1]]){
        shape=shape.flatMap((p,i)=>{
          const q=shape[(i+1)%shape.length],a=(p[axis]-limit)*sign,b=(q[axis]-limit)*sign
          const cut=a*b<0?[p.map((n,k)=>n+(q[k]-n)*a/(a-b))]:[]
          return a>=0?[p,...cut]:cut
        })
      }
      if(!shape.length)return null
      const along=shape.map(p=>p[0]),lo=Math.min(...along),hi=Math.max(...along)
      return hi-lo>.05?{e,side,lo,hi}:null
    }
    type Entry={a:Edge,b:Edge,sign:number,s:number,off:number,cuts:NonNullable<ReturnType<typeof across>>[]}
    const entries:Entry[]=[]
    function join({a,b,sign,s,off,cuts}:Entry){
      const t=sign===1?0:b.len,dir=b.d.clone().multiplyScalar(sign),side=Math.sign(a.d.cross(dir))
      // The rounded pair needs both corners. Otherwise keep a plain opening
      // on each mapped side, including where the side street has no sidewalk.
      const main = beside(a.id), branch = beside(b.id);
      if (main?.[side > 0 ? "left" : "right"] === false || branch?.left === false || branch?.right === false) return false;
      const n=normal(a.d).multiplyScalar(side),origin=offset(a.o,a.d,s)
      const reach=b.h+Math.max(a.wide,b.wide)+3,depth=a.h+Math.max(a.wide,b.wide)+3
      if(off>.45||s<reach+.1||s>a.len-reach-.1||b.len<depth+.1||Math.abs(a.d.dot(dir))>.13)return false
      if(gaps.get(a.id)?.some(h=>h.side===side&&a.at+s+reach>h.lo&&a.at+s-reach<h.hi))return false
      if(gaps.get(b.id)?.some(h=>Math.abs(h.lo-b.at-t)<depth||Math.abs(h.hi-b.at-t)<depth))return false
      // A rounded corner would lie on another road that enters here, along either of its two legs. It takes both sides of b.
      const legs=[{id:a.id,side,lo:a.at+s-reach,hi:a.at+s+reach},...[-1,1].map(side=>({id:b.id,side,lo:b.at+Math.min(t,t+sign*depth),hi:b.at+Math.max(t,t+sign*depth)}))]
      if(entries.some(o=>o.cuts!==cuts&&o.cuts.some(c=>legs.some(l=>l.id===c.e.id&&l.side===c.side&&l.hi>c.e.at+c.lo&&l.lo<c.e.at+c.hi))))return false
      if((pits.length&&cut(origin.x,-origin.y))||inPark(origin))return false
      addGap(a,side,s-reach,s+reach)
      for(const turn of [-1,1]){
        const m=normal(b.d).multiplyScalar(-turn*side*sign)
        addGap(b,-turn*side*sign,Math.min(t,t+sign*depth),Math.max(t,t+sign*depth))
        const start=offset(origin,a.d,turn*reach),end=offset(b.o,b.d,t+sign*depth)
        const R=1.55
        const c=offset(offset(origin,n,a.h+R),a.d,(b.h+R-origin.clone().sub(b.o).dot(m)-(a.h+R)*n.dot(m))/a.d.dot(m))
        let prev=-1
        function section(p:V,out:V,width:number,along:number){
          const i=pavement.position.length/3
          for(const u of [0,bevel,.36,width]){
            const x=p.x+out.x*u,z=-p.y-out.y*u
            cornerVertex(pavement, x, z, pavement.position.length/3 === i ? 0 : .16, along, u, 0);
          }
          if(prev>=0)for(let k=0;k<3;k++)pavement.index.push(prev+k,prev+k+1,i+k,i+k,prev+k+1,i+k+1)
          prev=i
        }
        const p=offset(start,n,a.h),q=offset(end,m,b.h)
        const outer=pavement.position.length/3+3
        section(p,n,a.wide,0)
        const pre=p.distanceTo(offset(c,n,-R)),arc=R*Math.acos(n.dot(m))
        const road=sets[1],base=road.position.length/3
        const toe=offset(c,n.clone().add(m),-R/(1+n.dot(m)))
        cornerVertex(road, toe.x, -toe.y, 0, 0, a.h-.6, a.h);
        for(let i=0;i<=8;i++){
          const out=n.clone().lerp(m,i/8).normalize()
          const edge=offset(c,out,-R)
          cornerVertex(road, edge.x, -edge.y, 0, pre+arc*i/8, a.h, a.h);
          if(i)road.index.push(base,base+i,base+i+1)
          section(edge,out,R,pre+arc*i/8)
        }
        section(q,m,b.wide,pre+arc+q.distanceTo(offset(c,m,-R)))
        const corner=offset(offset(origin,n,a.h+a.wide),a.d,(b.h+b.wide-origin.clone().sub(b.o).dot(m)-(a.h+a.wide)*n.dot(m))/a.d.dot(m))
        const j=pavement.position.length/3
        cornerVertex(pavement, corner.x, -corner.y, .16, pre, a.wide, 0);
        pavement.index.push(outer,outer+4,j,j,outer+4,j-1)
      }
      return true
    }
    if(!country&&ends.length){
      const parts=new Map<Road,Edge[]>()
      for(const e of edges){const list=parts.get(e.id);if(list)list.push(e);else parts.set(e.id,[e])}
      for(const {edge:b,sign} of ends){
        yield
        const tip=offset(b.o,b.d,sign===1?0:b.len)
        for(const [id,own] of parts){
          if(id===b.id)continue
          // The road enters when its tip lies on this roadway. Around a shared node the curb is already lowered.
          let a:Edge|undefined,s=0,off=own[0].h
          for(const e of own){
            const x=tip.x-e.o.x,y=tip.y-e.o.y,along=x*e.d.x+y*e.d.y,away=Math.abs(x*e.d.y-y*e.d.x)
            if(away<=off&&along>=-.45&&along<=e.len+.45){a=e;s=along;off=away}
          }
          if(!a||own.some(e=>Math.min(tip.distanceTo(e.o),tip.distanceTo(offset(e.o,e.d,e.len)))<.01))continue
          const cuts=own.flatMap(e=>parts.get(b.id)!.flatMap(f=>[-1,1].flatMap(side=>[across(e,side,f),across(f,side,e)].filter(c=>c!==null))))
          entries.push({a,b,sign,s,off,cuts})
        }
      }
      // Corners go first, because they need a sidewalk without other openings.
      const plain:Entry[]=[]
      for(const entry of entries){yield;if(!join(entry))plain.push(entry)}
      for(const {cuts} of plain)for(const {e,side,lo,hi} of cuts)addGap(e,side,lo,hi)
    }
    // How wide the strip on this side of a main street is, when another roadway of the same street lies behind it, or 0.
    const main = style?.median ? edges.filter((e) => e.h >= 4.5) : [];
    const between = (id: Road, p: THREE.Vector2, out: THREE.Vector2) => main.reduce((least, e) => {
      if (e.id === id || Math.abs(e.d.dot(out)) > .25) return least;
      const x = p.x - e.o.x, y = p.y - e.o.y, along = x * e.d.x + y * e.d.y;
      if (along < 0 || along > e.len) return least;
      const gap = (e.o.x + e.d.x * along - p.x) * out.x + (e.o.y + e.d.y * along - p.y) * out.y - id[0] / 2 - e.h;
      return gap > 1.5 && gap < (least || 24) ? gap : least;
    }, 0);
    function* draw(lines: Road[], layer: number, stone?: number) {
      for (const [road, id] of lines.entries()) { if(layer!==1&&!close(id))continue; const [w,...flat]=id; const holes=layer===1?gaps.get(id):undefined;
        // Reject distant paths before allocating vectors for their bends.
        let near = false;
        for (let i = 0; i + 3 < flat.length; i += 2) {
          const x = flat[i] / 2 - cx, z = -flat[i + 1] / 2 - cz, dx = (flat[i + 2] - flat[i]) / 2, dz = (flat[i + 1] - flat[i + 3]) / 2;
          const t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x + dx * t, z + dz * t) < REACH) { near = true; break; }
        }
        if (!near) continue;
        yield;
        const line = pairs(flat);
        const meets: [at: number, half: number, stop: number][] = [], points: { p: THREE.Vector2; side: THREE.Vector2; s: number; lie?: ReturnType<typeof lieOf> }[] = [];
        let s = 0;
        line.forEach((p, i) => {
          const a = layer === 1 && arms.get(key(flat[i * 2], flat[i * 2 + 1]));
          if (a && a.n > 2 && a.half >= 3 && !country) meets.push([s, a.half, a.signals ? 2 : w / 2 < a.half ? 1 : 0]);
          const next = line[i + 1], prev = line[i - 1], j = next ? i + 1 : i - 1, on = layer === 1 && !(next && prev) && line.length > 1 ? throughAt([flat[i * 2], flat[i * 2 + 1]], [flat[j * 2], flat[j * 2 + 1]], a || undefined) : undefined, d = on ? (next ? on : on.negate()) : (next ?? p).clone().sub(prev ?? p), one = next ? next.clone().sub(p) : p.clone().sub(prev);
          // Corners are widened, so a bend keeps its width.
          const turn = Math.max(0.5, Math.abs(d.clone().normalize().dot(one.clone().normalize()))), side = new THREE.Vector2(-d.y, d.x).normalize().divideScalar(turn);
          points.push({ p, side, s });
          if (!next) return;
          const long = one.length(), n = Math.floor(long / STEP), square = new THREE.Vector2(-one.y, one.x).normalize();
          for (let k = 1; k <= n; k++) { const t = (k * STEP) / long; if (t < 0.98) points.push({ p: p.clone().lerp(next, t), side: square, s: s + k * STEP }); }
          s += long;
        });
        if(meets.length||holes){
          const marks=meets.flatMap(([j,h])=>[j-h-6,j-h-5,j-h-4,j+h+4,j+h+5,j+h+6]).concat(holes?.flatMap(h=>[h.lo,h.hi])??[]).sort((a,b)=>a-b)
          const rows: typeof points=[]
          let m=0
          for(const [i,a] of points.entries()){
            rows.push(a)
            const b=points[i+1]
            if(!b)break
            while(m<marks.length&&marks[m]<b.s){
              const hit=marks[m++]
              if(hit-rows[rows.length-1].s<.02||b.s-hit<.02)continue
              const f=(hit-a.s)/(b.s-a.s)
              rows.push({p:a.p.clone().lerp(b.p,f),side:a.side.clone().lerp(b.side,f),s:hit})
            }
          }
          points.length=0
          for(const a of rows)points.push(a)
        }
        // Between the carriageways of a divided road there is only asphalt.
        const inner = layer === 1 && !country ? boxes.get(id) : undefined;
        const mapped = layer === 1 ? beside(id) : undefined;
        const oneWay = single.has(id);
        const strip = (into: (typeof sets)[number], half: number) => {
          const curb=into===sets[0], stepCount=Math.max(2,Math.ceil(half/3))*2
          const widths=curb?[-half,-(half+w/2)/2,-w/2-bevel,-w/2,w/2,w/2+bevel,(half+w/2)/2,half]:null
          const across=widths?7:stepCount;
          const long = layer === 1 && !country ? s : 0;
          let before = -1,lastAt=0;
          let hadRight = false, hadLeft = false;
          for (const point of points) {
            const { p, side, s: at } = point;
            if (Math.hypot(p.x - cx, -p.y - cz) > REACH + 20) { before = -1; continue; }
            const next = meets.reduce<(typeof meets)[number] | undefined>((m, j) => (!m || Math.abs(at - j[0]) - j[1] < Math.abs(at - m[0]) - m[1] ? j : m), undefined);
            const free = Math.min(inner?.reduce((m, [from, to]) => Math.min(m, Math.max(from - at, at - to)), 99) ?? 99, next ? Math.abs(at - next[0]) - next[1] : 99), start = into.position.length / 3;
            const [east, south, sunken] = (point.lie ??= lieOf(ground, p.x, -p.y)), turn = Math.hypot(side.x, side.y) || 1;
            // Below -1 the curbs' strip is a median, so a junction, where `free` is negative too, stops there.
            const lawns = curb && main.length && w >= 9 && free > 7 ? [-1, 1].map((k) => between(id, p, vec(side.x / turn * k, side.y / turn * k))) : null;
            if (nearby && widths) fit(road, p, side, widths);
            // A strip that falls a storey would run down the retaining wall.
            const level = mapped?.quay && w >= 9 ? ground(p.x, -p.y) : undefined;
            if (widths && level !== undefined) {
              const drops = (d: number) => level - ground(p.x + side.x * d, -p.y - side.y * d) > 1.5;
              if (drops(widths[0])) widths[0] = widths[1] = -w / 2;
              if (drops(widths[7])) widths[7] = widths[6] = w / 2;
            }
            const right = !!widths && mapped?.right !== false && widths[0] < -w / 2;
            const left = !!widths && mapped?.left !== false && widths[7] > w / 2;
            const rise = 0.16 * Math.min(1, Math.max(0, (free - 4) / 2));
            for (let k = 0; k <= across; k++) {
              const u = widths ? widths[k] / half : (k / across) * 2 - 1;
              const x = p.x + side.x * half * u, z = -(p.y + side.y * half * u);
              const curbRise = (right && k <= 2) || (left && k >= 5) ? rise : 0;
              // The opposite mistake below: an outer vertex behind the wall
              // can pull a whole triangle of asphalt up across the lower lane.
              let y = ground(x, z);
              if (!curb && level !== undefined && (u < 0 ? mapped?.right : mapped?.left) === false) y = Math.min(y, level + 0.2);
              into.position.push(x, y + 0.03 + curbRise, z);
              into.lie.push(east, south, sunken);
              into.way.push(side.y / turn, side.x / turn, long);
              if (layer === 1 && !curb) into.mark.push(next?.[2] ?? 0, next && next[0] < at ? -1 : 1, Number(oneWay));
              if(layer<=2)into.road.push(at,u*half,w/2,lawns?.[k<=3?0:1]?-2-lawns[k<=3?0:1]/2:stone??(curb?own?Math.max(free,-1):free:cobbled?.has(id)?free+COBBLED:free))
              else into.road.push(at,u*half,w/2)
             }
            // A street isn't draped down the walls of a pit, whose own floor is drawn.
            const open = (...corners: number[]) => !pits.length || !corners.some((c) => cut(into.position[c * 3], into.position[c * 3 + 2]));
            if (before >= 0) for (let k = 0; k < across; k++) {
              if (curb) {
                if (k === 3 || !(k < 3 ? right || hadRight : left || hadLeft)) continue;
                if (holes?.some(h => h.side === (k < 3 ? -1 : 1) && (at + lastAt) / 2 > h.lo && (at + lastAt) / 2 < h.hi)) continue;
              }
              if (open(before + k, before + k + 1, start + k, start + k + 1)) into.index.push(before + k, before + k + 1, start + k, start + k, before + k + 1, start + k + 1);
            }
            hadRight = right;
            hadLeft = left;
            before = start;lastAt=at;
          }
        };
        strip(sets[layer], w / 2);
        if (layer === 1 && !country && (mapped?.left !== false || mapped.right !== false) && !inPark(line[line.length >> 1])) strip(sets[0], w / 2 + sidewalkWidth(w));
      }
    }
    yield* draw(local, 1);
    if (!country) for (const [a, b, c, d] of middles) {
      if (Math.hypot(a[0] - cx, a[1] - cz) > REACH) continue;
      yield;
      // Small squares follow the ground. The middle is far from any curb, and plain.
      const n = Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[0] - d[0], a[1] - d[1])) / STEP), { position, road, lie, way, mark, index } = sets[1], first = position.length / 3;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
        const u = i / n, v = j / n, [x, z] = [0, 1].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v);
        position.push(x, ground(x, z) + 0.03, z);
        road.push(0, 0, 60, 0);
        lie.push(...lieOf(ground, x, z));
        way.push(0, 0, 0);
        mark.push(0, 0, 0);
        const k = first + i * (n + 1) + j;
        if (i && j) index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
      }
    }
    if (paths) {
      const rows = paths.setts;
      if (rows) { yield* draw(paths.walk.slice(0, rows[0]), 2, 0); yield* draw(paths.walk.slice(rows[0]), 2, 1); }
      else yield* draw(paths.walk, 2);
      yield* draw(paths.cycles, 3);
      yield* draw(paths.blue, 4);
      // A mapped pedestrian area covers its interior, not just its perimeter.
      const fill = sets[2];
      for (const [n, flat] of paths.plazas.entries()) {
        const ring = pairs(flat);
        if (!ring.some((v) => Math.hypot(v.x - cx, v.y + cz) < REACH)) continue;
        yield;
        const triangles = THREE.ShapeUtils.triangulateShape(ring, []), before = fill.position.length / 3;
        // Rows run along the longest side of a square. A cut to a lawn inside it runs both ways, so it isn't a side.
        let from = ring[0], side = new THREE.Vector2(1, 0), longest = 0;
        if (rows) ring.forEach((a, i) => {
          const b = ring[(i + 1) % ring.length], long = a.distanceToSquared(b);
          if (long > longest && !ring.some((c, j) => c.equals(b) && ring[(j + 1) % ring.length].equals(a))) { longest = long; from = a; side = b.clone().sub(a).normalize(); }
        });
        for (const { x, y } of ring) {
          fill.position.push(x, ground(x, -y) + 0.03, -y);
          if (rows) fill.road.push((y - from.y) * side.x - (x - from.x) * side.y, (x - from.x) * side.x + (y - from.y) * side.y, 0, n < rows[1] ? 0 : 1);
          else fill.road.push(y,x,0,0);
          fill.lie.push(...lieOf(ground, x, -y));
          fill.way.push(0, 0, 0);
        }
        for (const [a, b, c] of triangles) fill.index.push(before + a, before + b, before + c);
      }
    }
    const { folds } = ground;
    const laid: Laid[] = [];
    for (const [i, own] of sets.entries()) {
      yield;
      if (folds) yield* drape(own, [[own.road, i < 3 ? 4 : 3], [own.lie, 3], [own.way, 3], ...(i === 1 ? [[own.mark, 3] as [number[], number]] : [])], folds);
      yield;
      const values=sets[i].position,packed=new Int16Array(values.length)
      const ox=Math.round(cx),oz=Math.round(cz),oy=Math.round(values[1]??0)
      let fits=true
      for(let j=0;j<values.length;j+=3){
        const a=Math.round((values[j]-ox)*100),b=Math.round((values[j+1]-oy)*500),c=Math.round((values[j+2]-oz)*100)
        if(Math.abs(a)>32767||Math.abs(b)>32767||Math.abs(c)>32767){fits=false;break}
        packed[j]=a;packed[j+1]=b;packed[j+2]=c
      }
      // Rebuilds move the origin. An oversized layer uses its original world coordinates.
      const at=fits?new THREE.Vector3(ox,oy,oz):new THREE.Vector3(),scale=fits?new THREE.Vector3(1/100,1/500,1/100):new THREE.Vector3(1,1,1)
      const xyz=fits?new THREE.BufferAttribute(packed,3):new THREE.Float32BufferAttribute(values,3)
      // Keep along at full precision for pavers and continuous lane markings.
      const data=sets[i].road, stride=[4,4,4,3,3][i], n=data.length/stride
      const along=new Float32Array(n), details=new Int16Array(n*(stride-1))
      let ok=true
      for(let j=0;j<n;j++){
        along[j]=data[j*stride]
        for(let k=1;k<stride;k++){
          const q=Math.round(data[j*stride+k]*(k===3?128:512))
          if(Math.abs(q)>32767)ok=false
          details[j*(stride-1)+k-1]=q
        }
      }
      // Long approaches and wide roads must not wrap.
      let valuesOf:Float32Array|Int16Array=details
      if(!ok){
        valuesOf=new Float32Array(details.length)
        for(let j=0;j<n;j++)for(let k=1;k<stride;k++)valuesOf[j*(stride-1)+k-1]=data[j*stride+k]*(k===3?128:512)
      }
      const axis=new THREE.BufferAttribute(along,1)
      const geometry=new THREE.BufferGeometry().setAttribute("position",xyz).setAttribute("aAlong",axis)
        .setAttribute("aRoad",new THREE.BufferAttribute(valuesOf,stride-1))
        .setAttribute("aLie", new THREE.Float32BufferAttribute(sets[i].lie, 3))
        .setAttribute("aWay", new THREE.Float32BufferAttribute(sets[i].way, 3)).setIndex(sets[i].index);
      if (i === 1) geometry.setAttribute("aMark", new THREE.Float32BufferAttribute(sets[i].mark, 3));
      laid.push({ geometry, at, scale });
    }
    // Sidewalks everywhere. The rest only as far as someone goes before the paving is laid again.
    const found: typeof cells = [];
    for (const [i, own] of laid.entries()) found.push(yield* index(own, cx, cz, i ? AGAIN + 20 : REACH + 20));
    for (const [i, { geometry, at, scale }] of laid.entries()) {
      layers[i].geometry.dispose();
      layers[i].geometry = geometry; layers[i].position.copy(at); layers[i].scale.copy(scale);
    }
    cells = found;
  }
  return {
    // Fit a plane once per tree, including the rim. Reject missing or lowered paving.
    treeBed(x: number, z: number, dx: number, dz: number, radius: number) {
      const sample = (u: number, v: number) => {
        const a = x + u * dx - v * dz, b = z + u * dz + v * dx;
        const base = ground(a, b), top = this.floor(a, base, b);
        return Math.abs(top - base - 0.19) < 0.015 ? top : NaN;
      };
      const center = sample(0, 0);
      if (!Number.isFinite(center)) return null;
      const r = radius, along = (sample(r, 0) - sample(-r, 0)) / (2*r);
      const across = (sample(0, r) - sample(0, -r)) / (2*r);
      const height = (u: number, v: number) => center + along*u + across*v;
      for (const u of [-r, r]) for (const v of [-r, r]) {
        if (!(Math.abs(sample(u, v) - height(u, v)) < 0.01)) return null;
      }
      return height;
    },
    /** Whether a sidewalk as drawn now covers a spot, or comes within `near` meters of it. */
    paved(x: number, z: number, near = 0) {
      for (const [u, v] of near ? [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near]] : [[0, 0]]) {
        if (!cells[0]?.has(cell(x + u) * 65536 + cell(z + v))) continue;
        const base = ground(x + u, z + v);
        if (this.floor(x + u, base, z + v, true) > base + 0.01) return true;
      }
      return false;
    },
    /** With `walks`, only sidewalks count, not asphalt or paving. */
    floor(x: number, base: number, z: number, walks = false) {
      if (!cells.length || Math.abs(base - ground(x,z)) > 0.05) return base;
      const key = cell(x) * 65536 + cell(z);
      let top = base;
      for (const [n, own] of cells.entries()) {
        if (walks && n) break;
        const list = own.get(key);
        if (!list) continue;
        const { geometry, position: at, scale } = layers[n], pos = geometry.getAttribute("position"), ids = geometry.index!.array;
        const px = (x - at.x) / scale.x, pz = (z - at.z) / scale.z;
        for (const i of list) {
          const a = ids[i], b = ids[i+1], c = ids[i+2];
          const ax = pos.getX(a), az = pos.getZ(a), bx = pos.getX(b)-ax, bz = pos.getZ(b)-az;
          const cx = pos.getX(c)-ax, cz = pos.getZ(c)-az, det = bx*cz-bz*cx;
          if (Math.abs(det) < 1e-8) continue;
          const u = ((px-ax)*cz-(pz-az)*cx)/det, v = (bx*(pz-az)-bz*(px-ax))/det;
          if (u < -1e-6 || v < -1e-6 || u+v > 1.000001) continue;
          const y = at.y + scale.y * (pos.getY(a)*(1-u-v) + pos.getY(b)*u + pos.getY(c)*v);
          // A sidewalk may be a step. The rest lies on the ground, and where the edge of an upper road leans over a wall, nobody is lifted onto it.
          if (y <= base + (n ? 0.05 : 0.6)) top = Math.max(top, y);
        }
      }
      return top;
    },
    materials: () => layers.map((m) => m.material),
    /** Leaves out the streets that are only for walking, where the footpaths draw their paving. Otherwise a plaza would get asphalt and curbs. */
    walking(is: (road: Road) => boolean) { walked = is; again(); },
    hasSidewalk(road: Road, side: "left" | "right") {
      if (country || walked?.(road) || beside(road)?.[side] === false) return false;
      const mid = 1 + 2 * (road.length >> 2);
      return !inPark(new THREE.Vector2(road[mid] / 2, road[mid + 1] / 2));
    },
    sidewalks(read: (i: number) => Sidewalk | undefined) {
      sidewalks = new Map();
      for (const [i, road] of roads.entries()) {
        const sides = read(i);
        if (sides) sidewalks.set(road, sides);
      }
      again();
    },
    /** Draws these streets in cobbles instead of asphalt, all with the same look. */
    cobbles(is: (i: number) => boolean, { size, colors }: NonNullable<Place["cobbles"]>) {
      cobbled = new Set(roads.filter((_, i) => is(i)));
      if (size) stones.uSett.value.fromArray(size);
      if (colors) [stones.uSettDark, stones.uSettLight].forEach(({ value }, i) => { const n = parseInt(colors[i].slice(1), 16); value.set(n >> 16, (n >> 8) & 255, n & 255).divideScalar(255); });
      again();
    },
    paths(data: Paths) {
      if (!paths) layers.push(mesh(5.15, data.setts ? 5 : 2), mesh(5.25, 3), mesh(5.3, 4));
      paths = data;
      again();
    },
    /** Lays the paving around someone. With `time`, in milliseconds, it does so over several frames, and takes more of each the farther they went. Without, it is all there at once. */
    follow(x: number, z: number, solids: Solid[], time = Infinity) {
      const away = Math.hypot(x - cx, z - cz);
      if (!next && (changed || away >= AGAIN)) { next = { x, z, work: build(x, z) }; changed = false; }
      let moved = false;
      if (next) {
        // Far from the last paving there is nothing to look at meanwhile.
        if (away >= REACH - AGAIN) { time = Infinity; if (Math.hypot(x - next.x, z - next.z) >= AGAIN) next = { x, z, work: build(x, z) }; }
        const end = performance.now() + time * Math.max(1, (away - AGAIN) / 8);
        do moved = !!next.work.next().done; while (!moved && performance.now() < end);
        if (moved) { cx = next.x; cz = next.z; next = undefined; laid++; }
      }
      if (moved || solids !== mirrored) { mirrored = solids; mirror.draw(solids, cx, cz); }
    },
    /** Cuts a square of soil into the paving around each trunk that stands in it. `trees` gives those around a spot, and `version` changes when they do. */
    plant(x: number, z: number, version: unknown, net: Roads, trees: (x: number, z: number, far: number) => Post[]) {
      if (country || (version === growing && built === laid && Math.hypot(x - bx, z - bz) < BEDS.again)) return;
      bx = x; bz = z; growing = version; built = laid;
      const top = (a: number, b: number) => this.floor(a, ground(a, b), b);
      // The curb rises 16 cm, and is lower at a crossing.
      const paved = (a: number, b: number) => top(a, b) - ground(a, b) > 0.12;
      const all = trees(x, z, small ? BEDS.phone : BEDS.far).map((t) => bedOf(t, net, paved)).filter((b): b is Bed => b !== null);
      beds ??= mesh(5.12, 6);
      beds.geometry.dispose();
      beds.geometry = bedGeometry(all, top, ground);
      beds.visible = all.length > 0;
    },
    /** Whether the streets mirror lights now: only after dark in the rain, and never on a phone. */
    shiny() {
      const is = !small && skin.uniforms.uNight.value >= 0.05 && skin.uniforms.uRain.value * (1 - skin.uniforms.uSnow.value) >= 0.01;
      if (!is) mirror.dark();
      return is;
    },
    /** The signs, screens and shop windows that shine after dark. Shop windows change rarely, so this looks again four times a second. */
    signs(file: Lights | null, shops: () => NightSource[], spot: (at: [number, number]) => readonly [number, number]): readonly NightSource[] {
      if (file !== sourceFile) { sourceFile = file; sources = file ? nightSources(file, spot, ground) : []; lastLights = -Infinity; }
      const now = performance.now();
      if (now - lastLights >= 250) { lastLights = now; fixed = [...sources, ...shops()]; }
      return fixed;
    },
    /** Chooses the lights to mirror around a spot. Cars move, so this runs every frame. */
    lights(signs: readonly NightSource[], cars: readonly VehicleSpot[], x: number, z: number) { mirror.lights(nearbyLights(signs, cars, x, z)); },
    dispose() { next = undefined; cells = []; chips?.dispose(); mirror.dispose(); for (const m of beds ? [...layers, beds] : layers) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
  };
}
