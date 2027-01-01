// The tuff cutting and figs below St John's. From the repository root:
//   node --experimental-strip-types site/scripts/art/brisbane-adelaide-cliff.mjs
import { plan, put, structure, terrain } from "./brisbane-southbank-kit.mjs";
import { roll } from "./ribbon.mjs";
import { shrub } from "./sao-paulo/plants.mjs";
import { along, mix, round } from "./tools.mjs";

// OpenStreetMap w186248015. Metres from the western bend along the
// cliff towards the Deanery and back from the footpath towards Ann Street.
const at = [-27.46419135,153.03041085], length = 128.31;
const { flat } = plan(at,42.058), ground = terrain(at);
const xy = (s,d) => flat([s-length/2,d]);
const level = (s,d) => ground(...xy(s,d));
const point = (s,d,h) => { const [x,y] = xy(s,d); return [x,h,-y]; };
const { ceil, cos, floor, max, min, sin } = Math;
const range = (n) => Array.from({ length: n }, (_,i) => i);
const rock = ["#4b4437","#5e5044","#584c42","#5c5446","#524939","#695447","#4e4b40"];
const bark = ["#806a50","#634833","#917a5c","#4e3f2f","#a38b70","#6e5740"];
const green = ["#496634","#38552c","#637e3b","#708d4b","#345633","#7a8c43"];
const pick = (list,i,j) => list[floor(roll(i,j)*list.length)];
const bed = (s) => level(s,0)+1.09;
const church = level(56.43,43.91);
const lip = (s) => along([[0,bed(0)+4.7],[8,bed(8)+6.37],[16,bed(16)+6.69],[41,church-0.64],
  [56,church-0.32],[69,church-0.58],[97,church-1.36],[119,church-2],[length,church-3.6]],s);
const step = 8.1;
const foot = (s) => 1.54+0.25*sin(s*0.77)+0.21*cos(s*1.51)+max(0,min(2.45,step+2.12-s));
const face = (s,v) => foot(s)+v*(2.45+0.34*sin(s*0.59))+0.19*cos(v*16+s*0.8);

// A low wall of mixed blocks with a dark coping. It steps back for the
// car park next door. Leave the footpath in front of it clear.
function wall(m,far,a,b) {
  const l = Math.hypot(b[0]-a[0],b[1]-a[1]), n = ceil(l/3.2);
  const at = (u,d,z) => {
    const x = mix(a[0],b[0],u/l)-(b[1]-a[1])*d/l, y = mix(a[1],b[1],u/l)+(b[0]-a[0])*d/l;
    return point(x,y,level(x,y)+z);
  };
  for (const i of range(n)) {
    const x = i*l/n, y = (i+1)*l/n;
    m.quad("stone #514945",at(x,0,-0.35),at(y,0,-0.35),at(y,0,1.1),at(x,0,1.1));
    m.quad("planting #54452d",at(x,0,1.1),at(y,0,1.1),at(y,3.5,0.94),at(x,3.5,0.94));
    if (!far) m.bar("stone #554e40",at(x,0.16,1.134),at(y,0.16,1.134),0.48,0.112);
  }
  if (far) return;
  const stones = ["#775746","#aa906f","#705a50","#867961","#776459","#906959","#85765b","#544b3e","#64654a"];
  for (const j of range(4)) {
    for (let u = 0; u < l-0.04;) {
      const next = min(l,u+0.26+roll(j+10,u)*0.54);
      const d = -0.014-0.031*roll(j,u), h = 0.25+j*0.215;
      const stone = "stone "+pick(stones,j+8,u);
      m.quad(stone,at(u,d,h),at(next-0.016,d,h),at(next-0.016,d,h+0.199),at(u,d,h+0.199));
      if (roll(u,j)>0.68) {
        const mid = mix(u,next,0.45);
        m.tri("stone "+pick(stones,u,j),at(u,d-0.008,h),at(mid,d-0.008,h),at(u+0.044,d-0.008,h+0.17));
      }
      u = next;
    }
  }
}

function cliff(far) {
  const m = structure(), n = far ? 24 : 223;
  const layers = far ? [0,1] : [0,0.11,0.17,0.26,0.36,0.42,0.55,0.62,0.73,0.81,0.91,1];
  const section = (i) => {
    const s = length*i/n;
    const profile = layers.map((v,j) => {
      const x = s+(v && v < 1 && i && i < n ? (roll(i,j)-0.5)*0.44 : 0);
      const d = face(x,v)+0.43*(roll(j,i+97)-0.5);
      const h = mix(bed(x)-0.54,lip(x),v)+(v===1 ? 0.18 : 0.39)*(roll(i+301,j)-0.5);
      return point(x,d,h);
    });
    // Close the lawn against the original hillside. The level of the
    // apse is already right. Only its deep foundation should disappear.
    profile.push(point(s,8.3,lip(s)+0.18),point(s,17,lip(s)+0.43),point(s,33,level(s,33)-0.29));
    return profile;
  };
  let a = section(0);
  for (let i = 1; i <= n; i++) {
    const b = section(i);
    for (let j = 1; j < a.length; j++) {
      const top = j>=layers.length, color = top ? "planting #586135" : "stone "+pick(rock,floor(i/2),j);
      m.tri(color,a[j-1],b[j-1],b[j]);
      m.tri(!top && roll(i,j)>0.68 ? "stone "+pick(rock,i,2*j) : color,a[j-1],b[j],a[j]);
    }
    a = b;
  }
  // Both ends turn into the hill.
  for (const [i,x,y] of [[0,-4,11.33],[n,129.5,18.92]]) {
    const p = section(i), s = i ? length : 0, tip = point(x,y,lip(s)-0.35);
    if (!i) p.reverse();
    p.slice(1).forEach((b,j) => m.tri("stone #6a5747",p[j],b,tip));
    m.tri("stone #584a39",p[i ? 0 : p.length-1],point(x,y,level(x,y)-0.6),tip);
  }
  const edge = [[-1.1,2.6],[step,2.6],[step,0],[length,0],[129.6,1.86]];
  edge.slice(1).forEach((b,i) => wall(m,far,edge[i],b));
  if (far) return m;

  // Fluted buttresses divide into strands of different ages. They splay
  // over the lip and follow the rock down to the bed, some in loose loops.
  for (const [s,origin,count,spread] of [[7.4,6.9,37,3.3],[13.6,5.4,52,4.4],[19.5,5.2,34,3.8],
    [23.4,4.1,12,3.3],[39.5,4.6,7,2],[68,5.4,8,2.5],[93,6,5,3.7]]) {
    const top = lip(s);
    for (const i of range(count)) {
      const seed = i+s*67.3, trunk = i%12===0, loose = i%12>6;
      // Adjacent strands twist around the same large descending root.
      const fork = floor(i/12), groups = ceil(count/12), phase = s+4.1*fork;
      const core = spread*((fork+0.5)/groups*2-1);
      const reach = loose ? spread*(roll(seed,1)*2-1) : core;
      const bend = roll(seed,2)*6.28, offset = trunk || loose ? 0 : roll(seed,11)-0.5;
      const r = trunk ? 0.139+0.069*roll(seed,4) : 0.024+0.05*roll(seed,3);
      const bottom = loose && i%3===2 ? 0.12+roll(seed,5)*0.45 : -0.04;
      const spine = range(19).map((k) => {
        const v = mix(bottom,1,k/18), wave = sin(v*9+phase)*0.29+sin(v*16+phase)*0.108;
        const x = s+reach*(1-0.63*v**4)+wave+offset*(1.04+0.56*sin(v*14+bend))+0.063*sin(v*23+seed);
        const d = max(x<step ? 2.74 : 0.27,face(x,v)-0.32-r-0.32*roll(seed,7)+0.14*cos(13*v+phase));
        return [x,d,mix(bed(x),lip(x),v),r*(0.63+0.55*v+0.18*roll(k,seed))];
      });
      const [,d] = spine.at(-1);
      spine.push([s+0.28*reach,mix(d,origin,0.34),top+0.34,r*1.34],
        [s+0.13*reach,mix(d,origin,0.7),top+0.59,r*1.5],
        [s+0.025*reach,origin,top+1.33+roll(seed,8)*0.64,r*1.41]);
      const tube = (p) => p.map(([x,d,h,w]) => {
        const [e,y] = xy(x,d);
        return round(w,h,trunk ? 7 : 4,e,-y);
      });
      const color = "paint "+pick(bark,seed,9);
      m.skin(color,tube(spine),{ cap: false });
      if (i%3===0) {
        const branch = spine.slice(0,9).map(([x,d,h,w],k) =>
          [x+(1-k/8)*(i%2 ? -0.77 : 0.77),d+sin(k)*0.12,h,w*0.62]);
        m.skin(color,tube(branch),{ cap: false });
      }
      // Thin aerial roots hang straight from branches above the lip.
      if (i%6===1 && s<24) {
        const x = s+reach*0.83, y = origin-1.52-roll(seed,41)*1.18;
        const low = top-0.33-roll(seed,47)*1.86;
        m.skin(color,tube([[x,y,low,0.014],[x+0.08,y-0.07,top+0.72,0.027],
          [x+0.15,y,top+1.86,0.043],[mix(x,s,0.46),mix(y,origin,0.46),top+2.55,0.069],
          [s,origin,top+2.94,0.085]]),{ cap:false });
      }
    }
  }

  // Patches of low foliage interrupt the edge and hang over exposed rock.
  for (const i of range(449)) {
    const s = i<186 ? 72*roll(i,41) : i<341 ? length*roll(i,41)
      : i<407 ? 42+25*roll(i,41) : 0.55+23*roll(i,41);
    const deep = s>32 && s<79;
    const v = i>=407 ? 0.87+0.17*roll(i,31) : i>=341 ? 0.09+0.58*roll(i,30)
      : 1-roll(i,30)**2*(deep ? 0.76 : 0.48);
    const low = mix(bed(s),lip(s),v);
    const radius = deep ? 0.66+1.08*roll(i,33) : 0.23+0.62*roll(i,33);
    const d = face(s,v)-(deep ? 0.48 : 0.25);
    for (let j=0; j<3; j++) {
      const [x,y] = xy(s+(j-1)*radius*0.66,d+radius*roll(i,j)*0.49);
      const r = radius*(0.41+0.56*roll(i,j+6));
      shrub({ s:m,phone:true },x,y,low-r*roll(i,j+3),r,r*(1.29+roll(i,j)),"planting "+pick(green,i,j+66),i+j);
    }
    // Trailing leaf sprays break the silhouette of the darker clumps.
    for (let j=0; j<6; j++) {
      const x = s+(roll(i,j)*2-1)*radius, f = d-radius*0.54, h = low+0.3*radius;
      const tip = x+0.38*sin(i+j), down = 0.14+radius*(0.25+0.51*roll(j+2,i));
      const color = "planting "+pick(green,i+3,j);
      m.quad(color,point(x-0.15,f,h),point(tip-0.086,f-0.37,h-down),
        point(tip+0.061,f-0.45,h-down-0.12),point(x+0.17,f-0.19,h));
    }
  }
  return m;
}

await put("brisbane-adelaide-cliff",cliff,{
  id:"adelaide-street-cliff",building:"w186248015",name:"Adelaide Street cliff",at,
  land:true,hollow:true,terrainFit:true,
  notes:"The cliff follows OpenStreetMap and rises to the cathedral floor on the map. The shape of the rock, tree roots, low wall and colours are estimates from street photos.",
});
