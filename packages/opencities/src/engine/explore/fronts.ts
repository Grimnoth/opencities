// Adapted from Jetpack City, src/scene/materials.ts, src/shared/locals.ts and src/worker/trim.ts. Copyright (c) 2026 dannomayernotabot, MIT (see DATA-LICENSE.md).
import * as THREE from "three";
import type { Solid } from "../pick.ts";
import type { World } from "./collide.ts";
import type { Plate } from "./plates.ts";
import type { Roads } from "./roads.ts";
import type { Shop, Sign } from "./shops.ts";

export const TALL = 0.75, SEEN = 95;
const OUT = 1.1, DROP = 0.45, HEM = 0.26, INSET = 0.15;
const CLOTHS = [0x1f4a38, 0x2a3a5e, 0x8a2a22, 0x33363a, 0xa9702a, 0x1f5f66, 0x6d1f33];
export const WARES = { any: 0, table: 1, goods: 2, dress: 3, desk: 4, cafe: 5, bar: 6, books: 7, salon: 8, gallery: 9, market: 10, bicycle: 11 } as const;
const trades = new Map<string, number>();
function sells(room: number, names: string) { for (const key of names.split(" ")) trades.set(key, room); }
sells(WARES.table, "restaurant fast_food deli food_court sushi");
sells(WARES.cafe, "cafe bakery ice_cream coffee tea confectionery pastry chocolate dessert");
sells(WARES.bar, "bar pub beer biergarten nightclub");
sells(WARES.books, "books stationery newsagent sheet_music");
sells(WARES.salon, "hairdresser beauty nail_salon nails barber salon");
sells(WARES.gallery, "art_gallery art gallery gift jewelry watches furniture interior_decoration antiques florist kitchen bed carpet lighting frame framing pottery bathroom_furnishing flooring fireplace souvenir");
sells(WARES.dress, "clothing_store clothes shoes boutique fashion fashion_accessories bag leather fabric cosmetics perfumery second_hand wedding baby_goods household_linen curtain wigs accessories");
sells(WARES.desk, "lodging hotel bank cinema theatre massage spa yoga tattoo piercing laundry dry_cleaning travel_agency estate_agent insurance optician copyshop car car_repair motorcycle motorcycle_repair storage_rental tailor funeral_directors ticket telecommunication mobile_phone locksmith hearing_aids pawnbroker repair shoe_repair money_lender gold_buyer rental printing photo_studio");
sells(WARES.market, "grocery supermarket greengrocer market farm");
sells(WARES.goods, "convenience alcohol_shop alcohol wine beverages butcher seafood frozen_food kiosk paint photo camera hifi garden_centre wholesale toys hardware doityourself pharmacy chemist drugstore electronics computer sports outdoor pet variety_store department_store music video_games tobacco cannabis variety general houseware cheese e-cigarette musical_instrument craft health_food nutrition_supplements spices pasta video anime hobby sewing trade medical_supply mall car_parts games rice food spice dairy honey kitchenware hairdresser_supply herbalist appliance electrical collector wool household tableware art_supplies retail mobile_phone_accessories");
sells(WARES.bicycle, "bicycle bicycle_rental");
const NAMED: [number, RegExp][] = [
  [WARES.cafe, /\b(coffee|caf[eéè]|espresso|bagels?|tea|donuts?|pastry|bakery|creamery|gelato|chocolates?|juice)(?!\p{L})/iu],
  [WARES.salon, /\b(nails?|salon|hair|barber(shop)?)\b/i],
  [WARES.bar, /\b(bar|pub|tavern|taproom|brewery|brewing)\b/i],
  [WARES.table, /\b(restaurant|diner|taverna|pizza|pizzeria|grill|kitchen|sushi|pho|burgers?|tacos?|taqueria|bistro)\b/i],
  [WARES.books, /\b(books?|bookstore|bookshop|stationery)\b/i],
  [WARES.desk, /\b(spa|clinic|dental|bank|credit union|tattoo|optical|vision|massage|cleaners|laundromat|cinema|theat(re|er)|law offices?|lawyers?|architects?|architecture|title company|repair|insurance|realty|studio|hotel)\b/i],
  [WARES.dress, /\b(boutique|vintage|consignment|shoes?|leathers?|apparel|clothing|fashion)\b/i],
  [WARES.gallery, /\b(jewel(l?ery|ers?)|gifts?|flowers?|florist|antiques?|furniture|mattress(es)?|interiors|gallery)\b/i],
  [WARES.market, /\b(market|grocery|foods?)\b/i],
  [WARES.bicycle, /\b(bikes?|bicycles?)\b/i],
  [WARES.goods, /\b(hardware|pharmacy|remedies|trading company|drugs?|toys?|liquor|wines?|music|games?|sports?|mart|supply|store)\b/i],
];
export function waresOf({ kind, name }: Pick<Shop, "kind" | "name">) {
  return trades.get(kind.split(";")[0]) ?? NAMED.find(([, r]) => r.test(name))?.[0] ?? WARES.any;
}
function seedOf(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return (Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0) / 4294967296;
}

export const inside = (ring: THREE.Vector2[], x: number, z: number) => { let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > -z !== b.y > -z && x < ((b.x - a.x) * (-z - a.y)) / (b.y - a.y) + a.x) is = !is; } return is; };
const solidWall = (w: Solid) => !w.rough && !w.open && !w.gates?.length;
/** How far a level ray goes before it meets a wall. A shop window needs that wall down to the ground. */
export function reach(solids: Solid[], x: number, y: number, z: number, dx: number, dz: number, ground?: number) {
  let near = Infinity, hit: Solid | undefined;
  for (const s of solids) if (s.low <= y && s.high >= y) {
    for (let i = 0; i < s.ring.length; i++) {
      const a = s.ring[i], b = s.ring[(i + 1) % s.ring.length], ex = b.x - a.x, ez = a.y - b.y, det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-9) continue;
      const wx = a.x - x, wz = -a.y - z, k = (wx * ez - wz * ex) / det, along = (wx * dz - wz * dx) / det;
      if (k > 0 && k < near && along >= 0 && along <= 1) { near = k; hit = s; }
    }
  }
  return ground !== undefined && hit && (!solidWall(hit) || hit.low > ground) ? Infinity : near;
}

type Front = { left: number; right: number; sill: number; floor: number; top: number; awning: boolean };
// Reserve the full possible span before the async fitting pass trims it to the wall.
export function frontReach(shop: Shop, wide: number, seed = seedOf(shop.id)) {
  const kind = waresOf(shop);
  const big = kind === WARES.market || kind === WARES.table || kind === WARES.bicycle;
  return Math.max(wide + 0.3, (big ? 5.7 : 4.2) + 1.8 * (seed * 17 % 1)) / 2 + 0.6;
}

/** Left is negative. Only the signs, never another window's size, decide where two shops meet. A window also stops short of a street plate that hangs as low as its glass. */
export function fitFront(world: World, roads: Roads, sign: Sign, neighbors: Sign[], plates: Plate[] = []): Front | null {
  const { shop, wall, x, y, z, nx, nz, wide } = sign;
  if (!solidWall(wall)) return null;
  const seed = seedOf(shop.id), top = y - TALL / 2;
  const limit = frontReach(shop, wide, seed);
  // Reach a little further to meet the next shop, so no strip of wall is left between them.
  let left = -limit, right = limit;
  for (const other of neighbors) {
    if (other === sign) continue;
    const dx = other.x - x, dz = other.z - z, along = dx * nz - dz * nx, off = dx * nx + dz * nz;
    const turn = nz * other.nx - nx * other.nz, across = dx * other.nx + dz * other.nz;
    if (Math.abs(turn) < 0.15 && Math.min(Math.abs(off), Math.abs(across)) < 1.5) {
      const end = (Math.abs(along) + (wide - other.wide) / 2) / 2 - 0.01;
      if (along < 0) left = Math.max(left, -end); else right = Math.min(right, end);
    } else if (Math.abs(turn) >= 0.15 && Math.abs(off / turn) <= 4.05) {
      const corner = across / turn;
      if (corner < 0) left = Math.max(left, corner + 0.3); else right = Math.min(right, corner - 0.3);
    }
  }
  for (const o of plates) {
    const dx = o.x - x, dz = o.z - z, along = dx * nz - dz * nx, end = Math.abs(along) - o.wide / 2 - 0.1;
    if (o.nx * nx + o.nz * nz < 0.7 || Math.abs(dx * nx + dz * nz) > 1.5 || o.y - o.tall / 2 > top + 0.05) continue;
    if (along < 0) left = Math.max(left, -end); else right = Math.min(right, end);
  }
  if (left === -limit) left += 0.6;
  if (right === limit) right -= 0.6;
  if (left >= 0 || right <= 0 || right - left < 2.2) return null;
  const walls = world.near(x, z, 6).filter(({ box }) => box.min.x <= x + 6 && box.max.x >= x - 6 && box.min.z <= z + 6 && box.max.z >= z - 6);
  const ground = (d: number, out = 0.06) => world.ground(x + nz * d + nx * out, z - nx * d + nz * out);
  const backed = (d: number) => {
    const px = x + nz * d, pz = z - nx * d, base = ground(d);
    for (const h of [base + 0.6, base + 3]) {
      for (const w of walls) if (w.low <= h && w.high >= h && (inside(w.ring, px + nx * 3, pz + nz * 3) || inside(w.ring, px + nx * 1.5, pz + nz * 1.5))) return false;
      if (Math.abs(reach(walls, px + nx * 3, h, pz + nz * 3, -nx, -nz, base) - 3) > 0.04) return false;
    }
    return true;
  };
  if (wall.low > ground(0) || !backed(0)) return null;
  // Look past each end, so the last quarter meter stays bare even on a short wall.
  const end = (limit: number) => {
    const side = Math.sign(limit), far = Math.abs(limit) + 0.25;
    for (let at = 0; at < far; at += 0.5) {
      let hi = Math.min(at + 0.5, far), lo = at;
      if (backed(side * hi)) continue;
      while (hi - lo > 0.01) {
        const mid = (hi + lo) / 2;
        if (backed(side * mid)) lo = mid; else hi = mid;
      }
      return side * Math.max(0, lo - 0.25);
    }
    return limit;
  };
  left = end(left); right = end(right);
  if (right - left < 2.2) return null;

  // Keep the widest stretch containing the center that one level floor can serve.
  const grades = (limit: number) => {
    let sill = ground(0), floor = sill;
    const n = Math.ceil(Math.abs(limit) / 0.25);
    return Array.from({ length: n + 1 }, (_, i) => {
      const d = limit * i / (n || 1), h = ground(d);
      sill = Math.min(sill, h); floor = Math.max(floor, h);
      return { d, sill, floor };
    });
  };
  const l = grades(left), r = grades(right);
  let best: Front | null = null, j = r.length - 1;
  for (const a of l) {
    while (j >= 0 && Math.max(a.floor, r[j].floor) - Math.min(a.sill, r[j].sill) > 0.8) j--;
    if (j < 0) break;
    const b = r[j], span = b.d - a.d;
    if (span < 2.2) continue;
    // On an even slope several stretches fit. Prefer the one centered under the sign.
    if (best) {
      const gain = span - (best.right - best.left);
      if (gain < -0.001 || (gain < 0.001 && Math.abs(a.d + b.d) >= Math.abs(best.left + best.right))) continue;
    }
    best = { left: a.d, right: b.d, sill: Math.min(a.sill, b.sill), floor: Math.max(a.floor, b.floor), top, awning: false };
  }
  if (!best || top - best.floor < 2.5) return null;
  if (seed >= 0.45 || /^(bank|theatre|cinema|hotel|lodging|car|motorcycle|storage|tyres)(_|$)/.test(shop.kind)) return best;
  const low = top - 0.02 - DROP - HEM, a = best.left + INSET, b = best.right - INSET;
  if (low - best.floor < 2.4) return best;
  for (const d of [a, (a + b) / 2, b]) if (roads.edge(x + nz * d + nx * OUT, z - nx * d + nz * OUT) <= 0.35) return best;
  const steps = Math.ceil(b - a) * 2;
  for (let i = 0; i <= steps; i++) {
    const d = a + (b - a) * i / steps;
    for (const out of [OUT / 2, OUT]) {
      if (low - ground(d, out) < 2.4) return best;
      for (const w of walls) if (w.low <= top && w.high >= low && inside(w.ring, x + nz * d + nx * out, z - nx * d + nz * out)) return best;
    }
  }
  best.awning = true;
  return best;
}

const vertex = /* glsl */ `
  attribute vec4 aLocal, aShop;
  attribute vec3 aPaint; attribute float aOpen;
  varying float vOpen;
  varying vec3 vWorld; varying vec4 vLocal; varying float vAway, vDist;
  flat varying vec4 vShop; flat varying vec3 vN, vPaint;
  void main() {
    vWorld = position; vN = normal; vLocal = aLocal; vShop = aShop;
    vPaint = aPaint; vOpen = aOpen;
    vAway = distance(cameraPosition, position);
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;

const fragment = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon, uSky, uMid, uGlare, uDisc;
  uniform float uNight, uStorm, uSnow, uRain, uFar;
  varying vec3 vWorld; varying vec4 vLocal; varying float vAway, vDist;
  flat varying vec4 vShop; flat varying vec3 vN, vPaint; varying float vOpen;

  float h21(vec2 p) {
    vec3 a = fract(p.xyx * .1031);
    a += dot(a, a.zyx + 31.32);
    return fract((a.x + a.y) * a.z);
  }
  float slab_(vec2 p, vec2 r, float s) { vec2 a = abs(p) - r; return 1. - smoothstep(-s, s, max(a.x, a.y)); }
  float oval_(vec2 p, vec2 r, float s) { return 1. - smoothstep(-s, s, (length(p / r) - 1.) * min(r.x, r.y)); }
  float limb_(vec2 p, vec2 a, vec2 b, float r, float s) {
    vec2 d = b - a, q = p - a;
    return 1. - smoothstep(-s, s, length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r);
  }
  vec3 cloth_(float k) {
    return k < .25 ? vec3(.03,.035,.045) : k < .46 ? vec3(.065,.115,.16) : k < .62 ? vec3(.18,.19,.12)
      : k < .77 ? vec3(.26,.08,.05) : k < .88 ? vec3(.38,.23,.12) : vec3(.54,.48,.38);
  }
  #define PUT(colour, much) o = mix(o, vec4(colour, 1.), much)

  // Books, jars and cartons on shelves. From across the street only the case shows.
  vec3 goods_(vec2 p, float k, float s, bool books, bool bottles) {
    vec3 average = bottles ? vec3(.34,.17,.06) : vec3(.165,.12,.085);
    float fade = max(smoothstep(.014,.066,s), smoothstep(17.,27.,vAway));
    if (fade >= 1.) return average;
    float pitch = (books ? .31 : .39) + .1 * k, row = floor(p.y / pitch), y = fract(p.y / pitch);
    float u = (p.x + row * .31) / (books ? .066 : .138), one = h21(vec2(floor(u), row + k * 17.));
    float batch = h21(vec2(floor(u / 3.), row + k * 41.));
    float h = books ? .55 + .4 * one : .48 + .4 * batch, x = abs(fract(u) - .5);
    float wide = books ? .45 : .41 - .23 * (bottles ? 1. : step(.55, batch)) * smoothstep(h - .19, h - .12, y);
    float on = step(.13, batch) * step(.1, one) * step(x, wide) * step(y, h);
    vec3 stock = bottles ? mix(vec3(.084,.14,.065),vec3(.5,.18,.045),one) : cloth_(books ? one : batch);
    stock *= .65 + .42 * one + .42 * step(abs(y - h * .68), books ? .035 : .12);
    vec3 back = bottles ? vec3(1.35,.67,.24) * (1. - y * .86) : vec3(.042,.029,.021);
    vec3 c = mix(back, stock, on) * (.68 + .4 * y - .31 * x);
    return mix(y < .075 ? vec3(.25,.15,.085) : c, average, fade);
  }

  // Two rows, with a passage from the door to the counter.
  vec4 stands_(float kind, vec2 p, bool rear, float r, float s, float aisle, float span, vec3 wood) {
    vec4 o = vec4(0.);
    float y = p.y, a = fract(r * 17.), b = fract(r * 31.);
    if (kind == 11. && rear) kind = 4.;
    bool counter = rear && (kind == 0. || (kind >= 4. && kind <= 6.));
    bool dining = kind == 1. || kind == 5. || kind == 6., books = kind == 7.;
    if (y > (dining && !counter ? 4.6 : 2.24) + s || (!rear && (kind == 0. || kind == 4.))) return o;
    float x, w, k, j;
    if (counter) {
      float halfW = min(span * .46, 1.45 + b);
      x = (p.x - span * .5) * (a < .5 ? -1. : 1.) + (span * .5 - halfW) * .61;
      if (abs(x) > halfW + s || y > 2. + s) return o;
      if (y < 1.025) {
        vec3 front = wood * (.74 + .23 * step(.065,fract(x * 8.))) * (.46 + .54 * smoothstep(.78,1.,1. - abs(y - .55) * .53));
        return vec4(y > .96 ? vec3(.55,.42,.28) : front, 1.);
      }
      w = span; k = a; j = b;
    } else {
      float gap = rear ? .58 : .76, run = (p.x < aisle ? aisle : span - aisle) - gap, fromDoor = abs(p.x - aisle) - gap;
      if (rear && span < 3.85) { run = span; fromDoor = p.x; }
      if (fromDoor < 0. || run < .68) return o;
      float pitch = kind == 11. ? 2.2 : (dining ? 1.83 : 1.44) + .91 * fract(r * 13. + (rear ? .49 : 0.));
      w = run / max(1., floor(run / pitch + .24));
      float u = fromDoor / w;
      k = h21(vec2(floor(u) + (p.x < aisle && run < span ? 7. : 0.) + (rear ? 13. : 0.),r * 57.)); j = fract(k * 21.);
      x = (fract(u) - .5) * w + (k - .5) * clamp(w - 1.78,0.,.65);
    }
    float ax = abs(x), rise = kind == 6. ? .23 : 0., seat = .49 + .1 * b;
    bool solo = w < 1.68;
    float dx = solo ? (j < .5 ? x : -x) + .23 : seat - ax;
    if (dining && !counter) {
      if (w < 1.07) return o;
      if (y > 1.79) {
        if (j < .25 || (rear && a < .6)) return o;
        float dy = y - (2.06 + .42 * b + .13 * j);
        PUT(vec3(.024), slab_(vec2(x,dy - 1.3), vec2(.009,1.3), s));
        float shade = a < .45 ? oval_(vec2(x,dy), vec2(.115,.154), s) : slab_(vec2(x,dy), vec2(.162 - dy * .52,.105), s);
        PUT(dy > -.05 && a > .45 ? wood * .48 : vec3(3.8,2.55,1.35), shade);
        return o;
      }
      y -= rise;
    }
    if (counter) {
      vec2 q = vec2(x + .35, y - 1.025);
      if (kind == 5.) {
        PUT(vec3(.12), slab_(q - vec2(0.,.21), vec2(.42,.21), s));
        PUT(vec3(.52,.47,.39), slab_(q - vec2(0.,.35), vec2(.45,.12), s));
        PUT(vec3(.03), slab_(vec2(abs(q.x) - .19,q.y - .22), vec2(.075,.055), s));
        PUT(vec3(.8,.74,.62), slab_(vec2(abs(q.x) - .19,q.y - .064), vec2(.06,.064), s));
        PUT(vec3(.07), slab_(q - vec2(.61,.19), vec2(.09,.19), s));
        PUT(wood, slab_(q - vec2(.61,.5), vec2(.08 + .28 * (q.y - .38),.13), s));
      } else if (kind == 6.) {
        PUT(vec3(.57,.34,.11), max(slab_(vec2(abs(q.x) - .19,q.y - .18), vec2(.034,.18), s), slab_(q - vec2(0.,.34), vec2(.29,.038), s)));
        PUT(vec3(.085), slab_(vec2(abs(q.x) - .11,q.y - .395), vec2(.034,.11), s));
      } else PUT(vec3(.028), max(slab_(q - vec2(0.,.25), vec2(.28,.17), s), slab_(q, vec2(.036,.14), s)));
    } else if (dining) {
      float tableX = solo ? dx - .44 : x;
      if (rise > 0.) PUT(wood, slab_(vec2(dx,y - .02), vec2(.19,.024), s));
      PUT(wood, slab_(vec2(dx,y - .445), vec2(.21,.029), s));
      PUT(wood * .67, slab_(vec2(dx + .19,y - .69), vec2(rear && b > .5 ? .067 : .024,.27 + .15 * a), s));
      PUT(wood, slab_(vec2(abs(dx) - .17,y - .19), vec2(.021,.25 + rise), s));
      PUT(vec3(.026), slab_(vec2(tableX,y - .32), vec2(.036,.4 + rise), s));
      PUT(wood * 1.6, slab_(vec2(tableX,y - .74), vec2(solo ? .26 : seat - .16,.029), s));
      PUT(vec3(.76,.69,.55), slab_(vec2(tableX + .2 * j - .1,y - .823), vec2(.042,.055), s));
    } else if (kind == 2. || books || kind == 10.) {
      float halfW = min(w * .45, .51 + .38 * j), h = rear ? 1.41 + .79 * k : .5 + .42 * k;
      if (ax > halfW + s || y > h + .47 + s) return o;
      if (y <= h) {
        vec3 stock = wood;
        if (rear && ax < halfW - .045 && y < h - .05) stock = goods_(vec2(x,y), k, s, books, false);
        else stock *= .63 + .34 * smoothstep(.0,.14,h - y) + .26 * step(halfW - .056,ax);
        return vec4(y > h - .046 ? wood * 1.8 : stock, 1.);
      }
      if (rear) return o;
      float pitch = kind == 10. ? .17 : .26, u = (x + halfW) / pitch, v = h21(vec2(floor(u),k * 9.)), off = (fract(u) - .5) * pitch;
      if (v > .16 && u >= 0. && (floor(u) + 1.) * pitch <= halfW * 2.) {
        if (books) {
          PUT(cloth_(v), slab_(vec2(off,y - h - .155), vec2(.106,.155), s));
          PUT(vec3(.74,.65,.49), slab_(vec2(off,y - h - .225), vec2(.073,.018), s));
        } else if (kind == 2.) {
          float tall = .14 + .29 * v;
          PUT(cloth_(j) * (.93 - off * 2.), slab_(vec2(off,y - h - tall * .5), vec2(.093,tall * .5), s));
          PUT(vec3(.62,.55,.42), slab_(vec2(off,y - h - tall * .63), vec2(.085,.048), s));
        } else PUT(mix(vec3(.2,.28,.055),vec3(.55,.14,.042),j) * (.65 + v), oval_(vec2(off,y - h - .065), vec2(.085,.072 + .035 * v), s));
      }
      o = mix(o, vec4(vec3(.17,.11,.065),1.) * slab_(vec2(x,y - h - .13),vec2(halfW,.13),s) * .66, smoothstep(17.,27.,vAway));
    } else if (kind == 11.) {
      if (w < 1.46) return o;
      vec2 q = vec2(x * (p.x < aisle ? 1. : -1.),y - .61) / min(1.,w * .49);
      if (q.y < 0.) return vec4(wood * (q.y > -.05 ? 1.6 : .7),1.);
      float radius = length(vec2(abs(q.x) - .54,q.y - .35));
      vec3 dark = vec3(.012), paint = j < .5 ? vec3(.74,.12,.024) : vec3(.015,.32,.35);
      PUT(dark, 1. - smoothstep(-s,s,abs(radius - .316) - .036));
      PUT(vec3(.31), 1. - smoothstep(-s,s,abs(radius - .285) - .008));
      vec2 hub = vec2(-.54,.35), crank = vec2(-.1,.31), saddle = vec2(-.23,.79), head = vec2(.34,.88);
      PUT(dark, max(limb_(q,saddle,vec2(-.27,.96),.02,s),limb_(q,head,vec2(.31,1.09),.021,s)));
      PUT(dark, max(slab_(q - vec2(-.28,.96),vec2(.135,.033),s),slab_(q - vec2(.36,1.09),vec2(.082,.027),s)));
      PUT(paint, max(limb_(q,hub,crank,.018,s),limb_(q,hub,saddle,.018,s)));
      PUT(paint, max(limb_(q,saddle,head,.025,s),limb_(q,saddle,crank,.029,s)));
      PUT(paint, max(limb_(q,crank,head,.045,s),limb_(q,head,vec2(.54,.35),.027,s)));
      PUT(dark, oval_(q - crank,vec2(.093),s));
    } else if (kind == 3.) {
      #ifndef SMALL
      if (rear == (p.x < aisle && a > .58 && span >= 3.85)) {
        vec3 top = cloth_(k), trousers = cloth_(j);
        PUT(wood, slab_(vec2(x,y - .09), vec2(.36,.09), s));
        x -= (j - .5) * .21 * clamp(y - .18,0.,.92); ax = abs(x);
        PUT(trousers, slab_(vec2(ax - .09 - .07 * (.96 - y),y - .59), vec2(.052 + .025 * y,.41), s));
        if (j > .55) PUT(top * .8, slab_(vec2(x,y - .9), vec2(.19 + .24 * (1.1 - y),.25), s));
        PUT(top * .65, slab_(vec2(ax - .224 - .08 * (1.5 - y),y - 1.28), vec2(.05,.29), s));
        PUT(top * (1. - .23 * step(x,.0)), slab_(vec2(x,y - 1.29), vec2(.165 + .2 * abs(y - 1.2),.28), s));
        PUT(vec3(.62,.57,.5), max(slab_(vec2(x,y - 1.61), vec2(.05,.06), s), oval_(vec2(x,y - 1.76), vec2(.085,.125), s)));
        return o;
      }
      #endif
      float rail = min(.8,w * .42), hook = x * 11., fold = h21(vec2(floor(hook),r * 40.));
      PUT(vec3(.32), max(slab_(vec2(x,y - 1.74), vec2(rail,.017), s), slab_(vec2(ax - rail,y - .87), vec2(.017,.87), s)));
      if (ax < rail - .045) {
        if (fold > .1) {
          PUT(vec3(.16), slab_(vec2((fract(hook) - .5) * .09,y - 1.66), vec2(.009,.08), s));
          PUT(cloth_(fract(floor(hook * .31) * .3 + j)) * (.62 + .47 * fold), slab_(vec2(0.,y - 1.24 + .15 * fold), vec2(1.,.38 + .15 * fold), s));
        }
        o = mix(o, vec4(.15,.11,.09,1.) * slab_(vec2(x,y - 1.16),vec2(rail,.46),s), smoothstep(17.,27.,vAway));
      }
    } else if (kind == 8.) {
      if (rear) {
        float rim = max(ax - .42, abs(y - 1.52) - .64);
        PUT(rim > -.035 ? vec3(1.65,1.32,.94) : vec3(.24,.3,.32) * (.65 + .4 * step(.3,y - x)), 1. - smoothstep(-s,s,rim));
        PUT(wood, slab_(vec2(x,y - .46), vec2(.47,.46), s));
      } else {
        PUT(vec3(.32), max(slab_(vec2(x,y - .26), vec2(.052,.26), s), slab_(vec2(x - .23,y - .16), vec2(.29,.023), s)));
        PUT(vec3(.032), max(slab_(vec2(x,y - .49), vec2(.27,.09), s), slab_(vec2(x + .22,y - .78), vec2(.07,.29), s)));
      }
    } else if (kind == 9.) {
      float h = .66 + .43 * k, dy = y - h, belly = .12 + .1 * j;
      PUT(vec3(.57,.53,.45), slab_(vec2(x,y - h * .5), vec2(.3,h * .5), s));
      PUT(cloth_(j) * (1.35 - x * 2.), max(oval_(vec2(x,dy - .2), vec2(belly,.22), s), slab_(vec2(x,dy - .37), vec2(.076,.11 + .22 * k), s)));
    }
    return o;
  }
  #undef PUT

  // Panels continue around both sides of the room.
  vec3 panel_(vec2 p, float kind, float r, float s, vec3 wood) {
    float a = fract(r * 11.), u = p.x / (1.67 + 1.12 * a) + r, k = h21(vec2(floor(u),r * 19.));
    float x = fract(u) - .5, ax = abs(x), y = p.y;
    vec3 wall = mix(vec3(.66,.56,.43), a < .5 ? vec3(.14,.21,.18) : vec3(.4,.18,.108), fract(r * 37.));
    if (y < .91) return wood * (.66 + .4 * step(.06,fract(p.x * 7.))) * (.55 + .45 * y);
    vec2 q = vec2(x * 2., y - 1.68);
    if (kind == 0. || kind == 2. || kind == 6. || kind == 7. || kind == 10.) {
      if (ax < .44 && y < 2.42) return goods_(p, k, s, kind == 7., kind == 6.);
    } else if (kind == 1. || kind == 5.) {
      q.y -= kind == 5. ? .35 : .06;
      vec2 board = kind == 5. ? vec2(.81,.4) : vec2(.41,.53);
      if (mod(floor(u), 3.) < 1.) {
        wall = mix(wall, wood, slab_(q,board,s));
        wall = mix(wall, vec3(.05,.085,.072), slab_(q,board - .045,s));
      }
    } else if (kind == 9.) {
      vec2 halfSize = r < .5 ? vec2(.32 + .16*k,.64) : vec2(.75,.32 + .13*k);
      vec2 edge = abs(q) - halfSize;
      float rim = max(edge.x,edge.y);
      if (rim < s) {
        vec2 uv = q / halfSize, at = uv - vec2(1.6*k - .8,1.8*a - .9);
        float sweep = mod(floor(u),2.) < 1. ? length(at) : max(abs(at.x),abs(at.y));
        vec3 art = mix(vec3(.75,.61,.42),cloth_(fract(k*5.)),step(sweep,.42 + .5*r));
        if (uv.y < (a - .5)*uv.x + k - .64) art = mix(art,cloth_(fract(k*3. + r)),.79);
        wall = mix(wall, rim > -.035 ? wood : rim > -.093 ? vec3(.8,.76,.66) : art, 1. - smoothstep(-s,s,rim));
      }
    } else if (kind == 11.) {
      wall = mix(vec3(.026),wall,smoothstep(.025,.04 + s,abs(length(q) - .34)));
    } else if ((kind == 8. || kind == 3.) && k > .23 && ax < .23 && y < 2.32) {
      wall = ax > .21 || y > 2.27 ? wood : vec3(.26,.34,.36) + .13 * step(.42,fract(x - y*.54));
    }
    vec2 spot = vec2(x * 4., (y - 2.14) * .78);
    return wall * (.53 + 1.23 / (1. + 2.7 * dot(spot,spot)));
  }

  // Stop the ray at the first wall, floor or ceiling. Furniture can only be closer.
  vec3 store_(vec2 q, vec2 size, vec3 d, float kind, float r, float s, float aisle) {
    float a = fract(r * 7.3), b = fract(r * 19.3), deep = 4.85 + 2.25 * a, dz = max(-d.z,.0001);
    vec2 e = vec2(abs(d.x) < .0001 ? .0001 : d.x, abs(d.y) < .0001 ? .0001 : d.y);
    vec2 t2 = (step(0.,e) * size - q) / e;
    float tb = deep / dz, t = min(tb,min(t2.x,t2.y));
    vec3 wood = mix(vec3(.32,.155,.073),vec3(.055,.042,.038),b);
    vec4 seen = vec4(0.);
    #ifdef SMALL
    bool rear = kind == 0. || kind == 4.;
    float to = (rear ? 2.72 : 1.1) / dz;
    if (to < t) {
    #else
    for (int i = 0; i < 2; i++) {
      bool rear = i == 1;
      float to = (rear ? 2.72 + 1.28 * b : .68 + .72 * fract(r * 29.)) / dz;
      if (to >= t) break;
    #endif
      vec2 at = q + d.xy * to;
      vec4 o = stands_(kind, at, rear, r, s, aisle, size.x, wood);
      o.rgb *= (rear ? .82 : 1.17) * (.59 + .41 * smoothstep(.0,1.2,at.y));
      seen += o * (1. - seen.a);
      if (seen.a > .995) return seen.rgb;
    }
    vec3 p = vec3(q,0.) + d * t, c;
    if (t == t2.y) {
      if (e.y > 0.) {
        vec2 g = abs(fract(p.xz / vec2(1.65 + a,1.6 + b)) - .5);
        c = wood + .085 + vec3(3.2,2.7,2.) * (1. - smoothstep(.055 - s,.055 + s,length(g)));
      } else {
        c = mix(wood,vec3(.42,.36,.29),a) * (.77 + .3 * h21(vec2(floor(p.x * 6.),floor(p.z * .7 + p.x))));
        c *= .55 + .45 * smoothstep(.0,.64,min(min(p.x,size.x - p.x),deep + p.z));
      }
    } else {
      c = panel_(t == tb ? p.xy : vec2(e.x < 0. ? -deep - p.z : size.x + deep + p.z,p.y), kind, r, s, wood);
      c *= (t == tb ? 1. : .8) * (.57 + .43 * smoothstep(0.,.6,min(size.y - p.y,p.y)));
    }
    return seen.rgb + (1. - seen.a) * c * (.36 + .64 * exp(-t * .21));
  }

  vec3 pane_(vec2 p, vec2 size, vec3 d, vec3 eye, float aisle, float s) {
    float r = vShop.y, light = fract(r * 47.);
    vec3 room = store_(p, size, d, vShop.x, r, s, aisle);
    // Compress the brightest lamps before converting the room to display colors.
    room = pow(max(room,vec3(0.)) / (1. + room), vec3(1. / 2.2));
    vec3 day = (.54 + .21 * uShade) * (1. - .12 * uStorm);
    // Lit while the shop is open and dark while it is closed. Where nobody knows the hours, which rooms are lit is made up.
    float on = vOpen > .75 ? 1. : vOpen < .25 ? .07 : light < .14 ? .25 : .55 + light * .2;
    vec3 night = vec3(1.,.83,.65) * on * (vOpen > .75 ? .88 + light * .32 : 1.);
    room *= mix(day,night,uNight);
    vec3 reflected = reflect(-eye, vN);
    float rise = reflected.y;
    vec3 sky = mix(mix(uHorizon,uMid,smoothstep(0.,.55,rise)),uSky,smoothstep(.5,1.1,rise) * (1. - uStorm));
    sky = mix(sky,uHorizon * .95,uStorm * .6) * mix(.36,1.,smoothstep(-.08,.28,rise));
    float fresnel = mix(.12,.9,pow(1. - clamp(-d.z,0.,1.),4.));
    vec3 glass = mix(room,sky,fresnel * (1. - .78 * uNight));
    glass += uGlare * pow(max(dot(reflected,uDisc),0.),32.) * .16 * (1. - uStorm) * (1. - uNight);
    if (vShop.w > .5) glass *= .81 + .19 * smoothstep(.2,1.4,size.y - p.y);
    return glass;
  }

  vec3 window_(vec2 p, vec2 size, vec3 light, float s) {
    float r = vShop.y, width = size.x, edge = min(p.x,width - p.x);
    vec3 stone = vec3(.49,.46,.41), frame = vPaint;
    if (p.y < 0.) return stone * light;
    float panes = max(1.,floor((width - 1.27) / 1.4 + .5)), bay = (width - 1.27) / panes;
    float aisle = .16 + .475 + bay * floor(fract(r * 31.) * (panes + 1.));
    float dx = p.x - aisle, across = abs(dx) - .475;
    float bar = abs(fract(across / bay + .5) - .5) * bay;
    float rails = min(abs(p.y - 2.45),size.y - p.y - .035);
    float clear = min(edge - .16, min(rails,across < 0. ? -across : bar) - .03);
    vec3 eye = normalize(cameraPosition - vWorld);
    vec3 d = vec3(dot(-eye.xz,vec2(vN.z,-vN.x)), -eye.y, -dot(eye,vN));
    float pull = 0.;
    if (across < 0. && p.y < 2.23) {
      // The door is set back. Its jamb hides part of the pane from the side.
      vec2 door = vec2(dx,p.y) + d.xy * (.14 / max(.001,-d.z));
      float rim = min(.475 - abs(door.x),2.2 - door.y);
      clear = min(clear,min(rim - .055,door.y - .16));
      frame *= rim < 0. ? .58 : .9;
      vec2 handle = door - vec2(.32,1.07);
      pull = max(slab_(handle,vec2(.023,.29),s),slab_(vec2(handle.x,abs(handle.y) - .25),vec2(.048,.032),s));
    } else if (across >= 0.) {
      clear = min(clear,p.y - .45);
      if (p.y < .39 && edge > .16) frame = r < .38 ? stone : frame * 1.32;
    }
    vec3 c = frame * light;
    if (clear > -s) {
      vec3 glass = pane_(p,size,d,eye,aisle,s);
      c = mix(c,glass,smoothstep(-s,s,clear));
    }
    return mix(c,vec3(.84,.81,.74) * light + .09,pull);
  }

  void main() {
    vec2 pixel = fwidth(vLocal.xy);
    float s = clamp(max(pixel.x,pixel.y) * .6,.002,.12);
    if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < smoothstep(${(SEEN * 0.72).toFixed(1)}, ${(SEEN - 3).toFixed(1)}, vAway)) discard;
    float face = vShop.z;
    vec3 n = gl_FrontFacing ? vN : -vN;
    float sun = max(dot(n,uSun),0.) * (1. - uStorm * .75);
    vec3 light = uShade * mix(vec3(.50,.54,.62),vec3(.64,.68,.75),.5 + .5 * n.y) + uBeam * sun * .62;
    light += vec3(.41,.27,.14) * uNight;
    vec3 c = vPaint * light;
    if (face == 0.) c = window_(vLocal.xy,vLocal.zw,light,s);
    if (face >= 2.) {
      vec3 cloth = vPaint;
      if (vShop.w > .5 && face != 4.) {
        float pitch = (vLocal.z - .3) / (2. * floor((vLocal.z - .3) / .68) + 1.);
        float stripe = abs(fract((vLocal.x - .15) / (2. * pitch) - .25) - .5);
        float aa = clamp(pixel.x / (4. * pitch),.001,.49);
        cloth = mix(cloth,vec3(.91,.89,.84),smoothstep(.25 - aa,.25 + aa,stripe));
      }
      if (face == 2. && gl_FrontFacing) cloth = mix(cloth,vec3(.94,.96,1.),uSnow * .65);
      c = cloth * light * (gl_FrontFacing ? 1. : .68) * (1. - .14 * uRain * (1. - uSnow));
    }
    gl_FragColor = vec4(mix(c,uHorizon,smoothstep(uFar * .32,uFar * 1.25,vDist)),1.);
  }
`;

// Four faces for the shop. Both sides of the cloth share a face.
const STRIDE = 18, SLOT = (4 * 6 + 2 * 6 + 2 * 3) * STRIDE;
type Point = [along: number, high: number, out: number];
function build(data: Float32Array, slot: number, sign: Sign, front: Front, color: string, open: number) {
  const { x, z, nx, nz, shop } = sign, { left, right, sill, floor, top, awning } = front;
  const width = right - left, bottom = sill - 0.05, seed = seedOf(shop.id), kind = waresOf(shop);
  const rgb = (c: string | number) => new THREE.Color(c);
  const tint = seed * 41 % 1, frame = tint < 0.16 ? rgb(0x24262a) : tint < 0.32 ? rgb(0x492f24) : rgb(color).multiplyScalar(0.45);
  const cloth = rgb(CLOTHS[Math.floor(seed * 103 % 1 * CLOTHS.length)]);
  let i = slot * SLOT;
  const face = (part: number, normal: THREE.Vector3, a: Point, b: Point, c: Point, d?: Point) => {
    const paint = part >= 2 ? cloth : frame;
    const flag = part >= 2 ? Number(seed * 67 % 1 < 0.5) : Number(awning);
    for (const [along, high, out] of d ? [a, b, c, a, c, d] : [a, b, c]) {
      data[i++] = x + nz * along + nx * out; data[i++] = high; data[i++] = z - nx * along + nz * out;
      normal.toArray(data, i); i += 3;
      data[i++] = along - left; data[i++] = high - floor; data[i++] = width; data[i++] = top - floor;
      data[i++] = kind; data[i++] = seed; data[i++] = part; data[i++] = flag;
      paint.toArray(data, i); i += 3;
      data[i++] = open;
    }
  };
  const out = new THREE.Vector3(nx, 0, nz), east = new THREE.Vector3(nz, 0, -nx), west = east.clone().negate();
  face(0, out, [left, bottom, 0.06], [right, bottom, 0.06], [right, top, 0.06], [left, top, 0.06]);
  face(1, west, [left, bottom, 0], [left, bottom, 0.06], [left, top, 0.06], [left, top, 0]);
  face(1, east, [right, bottom, 0.06], [right, bottom, 0], [right, top, 0], [right, top, 0.06]);
  face(1, new THREE.Vector3(0, 1, 0), [left, top, 0], [left, top, 0.06], [right, top, 0.06], [right, top, 0]);
  if (!awning) return;
  const a = left + INSET, b = right - INSET, high = top - 0.02, low = high - DROP;
  const up = new THREE.Vector3(nx * DROP, OUT - 0.06, nz * DROP).normalize();
  face(2, up, [a, high, 0.06], [a, low, OUT], [b, low, OUT], [b, high, 0.06]);
  face(3, out, [a, low - HEM, OUT], [b, low - HEM, OUT], [b, low, OUT], [a, low, OUT]);
  face(4, west, [a, low, 0.06], [a, low, OUT], [a, high, 0.06]);
  face(4, east, [b, low, OUT], [b, low, 0.06], [b, high, 0.06]);
}

/** Windows use the same slots as the signs, but wait until all nearby signs have a wall. */
export function frontsOf(scene: THREE.Scene, world: World, roads: Roads, uniforms: Record<string, THREE.IUniform>, small: boolean, shown: (Sign | null)[], taken: Map<string, Sign[]>, colorOf: (kind: string) => string, plates?: (x: number, z: number) => Plate[], /** 1 while a shop is open, 0 while it is closed, and a half when nobody knows. */ openAt: (i: number) => number = () => 0.5, /** Told whether a window fits, once that is known. */ fitted: (i: number, fits: boolean) => void = () => {}) {
  const data = new Float32Array(shown.length * SLOT), buffer = new THREE.InterleavedBuffer(data, STRIDE).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.BufferGeometry(), pending = new Set<number>();
  for (const [name, size, offset] of [["position", 3, 0], ["normal", 3, 3], ["aLocal", 4, 6], ["aShop", 4, 10], ["aPaint", 3, 14], ["aOpen", 1, 17]] as const) {
    geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, offset));
  }
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, defines: small ? { SMALL: 1 } : {}, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 11;
  scene.add(mesh);
  let started = false;
  const update = (i: number) => { buffer.addUpdateRange(i * SLOT, SLOT); buffer.needsUpdate = true; };
  const clear = (i: number) => {
    pending.delete(i);
    data.fill(0, i * SLOT, (i + 1) * SLOT);
    update(i);
  };
  const replace = (i: number) => { clear(i); pending.add(i); };
  return {
    clear, replace,
    /** Switches the light in a room on or off, when its shop opens or closes. */
    light(i: number) {
      const on = openAt(i), from = i * SLOT;
      for (let k = from + STRIDE - 1; k < from + SLOT; k += STRIDE) data[k] = on;
      update(i);
    },
    changed(sign: Sign) {
      shown.forEach((s, i) => {
        if (s && !pending.has(i) && Math.abs(sign.x - s.x) < 9 && Math.abs(sign.z - s.z) < 9) replace(i);
      });
    },
    follow(renderer: THREE.WebGLRenderer, ready: boolean) {
      if (!started) {
        started = true;
        if (renderer.compileAsync) {
          renderer.compileAsync(mesh, new THREE.PerspectiveCamera(), scene).then(() => { mesh.visible = true; }, (error) => console.error("Could not draw the shop windows", error));
        } else mesh.visible = true;
      }
      if (!ready || !pending.size) return;
      const until = performance.now() + 1.5;
      let count = 0;
      for (const i of pending) {
        if (count++ >= 3 || performance.now() >= until) break;
        pending.delete(i);
        const s = shown[i]!, neighbors: Sign[] = [];
        const cx = Math.floor(s.x / 12), cz = Math.floor(s.z / 12);
        for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
          const list = taken.get(`${a},${b}`);
          if (list) neighbors.push(...list);
        }
        const front = fitFront(world, roads, s, neighbors, plates?.(s.x, s.z));
        if (front) { build(data, i, s, front, colorOf(s.shop.kind), openAt(i)); update(i); }
        fitted(i, Boolean(front));
      }
    },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
