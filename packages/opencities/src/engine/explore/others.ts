import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { addTraveler } from "../beside.ts";
import type { buildLight } from "../light.ts";
import { loadAvatar, type Seat } from "./avatar.ts";
import { aboveHead, arrowOf, bubbleOf, fits, labelOf, NAME } from "./bubble.ts";
import { isGear, isRide, type PaintName, type Seen } from "./kit.ts";
import { loadRide, type Ride } from "./rides/index.ts";
import { apart, edgeOf, nearestOf, type Step, trackOf } from "./track.ts";

/** Another person in the city, in the scene's meters. */
export type Other = Step & { way: Seen; coat: PaintName };
type Avatar = Awaited<ReturnType<typeof loadAvatar>>;
/** Whoever takes people along: where they are, and the seats of what they ride. Without seats, as with flying gear, people fly beside them. */
export type Host = { x: number; y: number; z: number; turn: number; air: boolean; speed: number; seats?: THREE.Object3D[]; /** How the people they take along sit. */ sit?: Seat };
/** The person at this screen, as the one who takes others along. */
export const ME = "me";
/** `body` is what is seen of them, once it has loaded. */
type One = { avatar: string; now: Other; track: ReturnType<typeof trackOf>; far: number; bubble: ReturnType<typeof bubbleOf>; label: ReturnType<typeof labelOf>; arrow: ReturnType<typeof arrowOf>; /** What they are called, or empty without a name. */ name: string; body: Avatar | null; ride: Ride | null; /** What the ride is, or is becoming. */ riding: string; wanted: boolean; coming: boolean; grown: number; air: boolean; tries: number; /** Whose ride they are on, and in which seat. */ on: string | null; seat: number; /** On skis: what they wear, their snow once they have been a snowball, the ball while they are one, and how long they still climb out of it. */ skis: import("./ski.ts").Skis | null; snow: ReturnType<Kit["snowOf"]> | null; ball: { x: number; y: number; z: number; vx: number; vz: number; air: boolean; radius: number; rolled: number } | null; climb: number };

/** How many people are drawn, how far away, in meters, and how many of them in cars. */
const MOST = 12, REACH = 400, CARS = 4;
/** Names further away than this are drawn here, in the same direction, so the end of the view never hides them. */
const PULL = 200;
/** The skis and snowballs of others load only when someone near is on them. */
type Kit = typeof import("./ski.ts");
/** How many people out of view get an arrow. */
const ARROWS = 8;

/** The files of people, each read once. Everybody gets a copy that shares the shapes and pictures. */
export function shelfOf() {
  const loader = new GLTFLoader(), files = new Map<string, Promise<GLTF>>();
  let closed = false;
  const free = (g: GLTF) => g.scene.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.geometry.dispose(); const m = o.material as THREE.MeshStandardMaterial; m.map?.dispose(); m.dispose(); });
  return {
    async get(url: string) {
      let file = files.get(url);
      if (!file) { file = loader.loadAsync(url); files.set(url, file); file.then((g) => { if (closed) free(g); }, () => files.delete(url)); }
      const { scene, animations } = await file;
      return { scene: clone(scene), animations };
    },
    dispose() { closed = true; for (const f of files.values()) f.then(free, () => {}); files.clear(); },
  };
}

/** The other people who are here right now. They walk through each other and through you. */
export function othersOf({ scene, light, renderer, ground, folder, car, named }: { scene: THREE.Scene; light: ReturnType<typeof buildLight>["uniforms"]; renderer: THREE.WebGLRenderer; ground: (x: number, z: number) => number; /** Where the avatars are, and the car's file. */ folder: string; car: string; /** Whether names show on this screen. Emoji and arrows always do. */ named: () => boolean }) {
  const all = new Map<string, One>(), shelf = shelfOf(), head = new THREE.Vector3();
  let gone = false, since = 1;
  const strip = (o: One) => { o.wanted = false; o.body?.dispose(); o.body = null; o.ride?.dispose(); o.ride = null; o.riding = ""; o.grown = 0; o.skis = null; o.snow?.dispose(); o.snow = null; o.ball = null; o.climb = 0; };
  const here = (o: One) => !gone && o.wanted;
  /** Brings in the person, one at a time, so a crowd never holds up the picture. */
  let queue = Promise.resolve();
  const dress = (o: One) => {
    if (o.body || o.coming || o.tries > 2) return;
    o.coming = true;
    queue = queue.then(async () => {
      if (!here(o)) return;
      const made = await loadAvatar(folder, o.avatar, renderer, light, shelf);
      if (!here(o)) return made.dispose();
      o.body = made;
      made.group.scale.setScalar(0.01);
      addTraveler(scene, made.group, made.jets);
      await new Promise((r) => setTimeout(r, 30));
    }).catch(() => { o.tries++; }).finally(() => { o.coming = false; });
  };
  let kit: Kit | null = null, fetching = false;
  const fetchKit = () => { if (kit || fetching) return; fetching = true; import("./ski.ts").then((k) => { kit = k; }, () => {}).finally(() => { fetching = false; }); };
  const terrain = { floor: (x: number, _: number, z: number) => ground(x, z) };
  const bare = (o: One) => { if (o.skis) { o.skis = null; o.body?.wear("jetpack"); o.body?.hover(false, false, 0, 0, 0); } };
  /** Someone on skis, or in a snowball. Their lean, the snow they throw and the size of the ball all come from how they move. */
  const skiing = (o: One, k: Kit, body: Avatar, p: ReturnType<One["track"]["at"]>, dt: number) => {
    if (!o.skis) { let made!: import("./ski.ts").Skis; body.wear((b) => (made = k.skisOf(b))); o.skis = made; }
    const rolling = o.now.way === "snowball";
    if (rolling) {
      if (!o.snow) { o.snow = k.snowOf(renderer, light); addTraveler(scene, o.snow.ball, o.snow.puffs); }
      const rolled = (o.ball?.rolled ?? 0) + p.speed * dt;
      o.ball = { x: p.x, y: p.y, z: p.z, vx: Math.sin(p.turn) * p.speed, vz: Math.cos(p.turn) * p.speed, air: p.air, radius: k.radiusOf(rolled), rolled };
      o.snow.roll(o.ball, dt);
    } else if (o.ball) { o.snow!.burst(o.ball); o.ball = null; o.climb = k.CLIMB_OUT; }
    o.climb = Math.max(0, o.climb - dt);
    body.sit(null);
    body.group.visible = !rolling;
    body.group.position.set(p.x, p.y - (o.climb / k.CLIMB_OUT) * 1.3, p.z);
    body.group.rotation.set(p.air ? 0 : -Math.atan(k.gradeOf(terrain, p, p.turn)), p.turn, 0, "YXZ");
    o.skis.roll = p.air ? 0 : -Math.atan(k.gradeOf(terrain, p, p.turn - Math.PI / 2));
    const spray = p.air || rolling ? 0 : Math.min(1, p.speed / 10) * Math.min(1, Math.abs(p.turning) * 0.9 + Math.max(0, p.speed - 15) / 25);
    body.hover(true, true, Math.max(-1, Math.min(1, -p.turning)) * Math.min(1, p.speed / 12), 0, 0);
    body.play(spray ? "run" : "idle", spray ? spray * 1.8 : 1);
  };
  /** What they ride. Until it is there, they are seen on foot. */
  const saddle = (o: One) => {
    // Someone on another person's ride leaves their own behind.
    const { way, coat } = o.now, own = isRide(way) && !o.on, want = own ? (way === "coupe" ? `${way} ${coat}` : way) : "";
    if (want === o.riding) return;
    o.riding = want;
    o.ride?.dispose(); o.ride = null;
    if (!own) return;
    loadRide(way, coat, car, renderer, light, scene, () => !here(o) || o.riding !== want).then((made) => {
      if (!here(o) || o.riding !== want) return made.dispose();
      o.ride = made;
      addTraveler(scene, made.group, made.jets);
    }, () => {});
  };
  const hostOf = (o: One, now: number): Host => { const p = o.track.at(now); return { x: p.x, y: p.y, z: p.z, turn: p.turn, air: p.air, speed: p.speed, seats: o.ride?.seats, sit: o.ride?.along ?? o.ride?.sit }; };
  /** Puts someone on a seat of the ride that takes them along, or beside whoever flies without one. */
  const seated = (body: Avatar, h: Host, n: number, dt: number, high: number) => {
    const seat = h.seats?.[n];
    if (seat) {
      body.sit(h.sit ?? null);
      body.hover(false, false, 0, 0, 0);
      seat.updateWorldMatrix(true, false);
      seat.getWorldPosition(body.group.position); seat.getWorldQuaternion(body.group.quaternion);
    } else {
      const side = 1.5 * Math.max(1, n);
      body.sit(null);
      body.group.position.set(h.x + Math.cos(h.turn) * side, h.y, h.z - Math.sin(h.turn) * side);
      body.group.rotation.set(0, h.turn, 0);
      body.wear(h.air ? "cloud" : "jetpack");
      body.hover(h.air, h.air, 0, Math.min(1, h.speed / 85), h.air ? 0.7 : 0);
      if (h.air) body.fly(0, high); else body.play(h.speed > 0.6 ? "run" : "idle", h.speed > 30 ? 1.8 : 1.1);
    }
    body.step(dt);
  };
  /** Names over everybody in view, however far, and arrows toward the nearest people out of view. */
  const local = new THREE.Vector3(), spot = new THREE.Vector3();
  const point = (dt: number, camera: THREE.PerspectiveCamera, now: number) => {
    const eye = camera.position, up = Math.tan((camera.fov * Math.PI) / 360), across = up * camera.aspect, fit = fits(camera), hidden: { o: One; far: number; edge: NonNullable<ReturnType<typeof edgeOf>> }[] = [];
    for (const o of all.values()) {
      const p = o.track.at(now);
      head.set(p.x, p.y + Math.max(aboveHead(o.now.way), o.ball ? o.ball.radius * 2 + 0.4 : 0), p.z);
      o.arrow.sprite.visible = false;
      // Whoever sits right beside this person needs no arrow, and their own word on where they are comes late.
      if (o.on === ME) { o.label.sprite.visible = false; if (o.body) head.copy(o.body.group.position).y += aboveHead("walk"); o.bubble.step(dt, head, eye); continue; }
      const far = eye.distanceTo(head), edge = edgeOf(...local.copy(head).applyMatrix4(camera.matrixWorldInverse).toArray(), across, up);
      if (edge) { o.label.sprite.visible = false; o.bubble.step(dt, head, eye); o.bubble.sprite.visible = false; hidden.push({ o, far, edge }); continue; }
      if (far > PULL) head.sub(eye).multiplyScalar(PULL / far).add(eye);
      // Half the size from 300 meters on, so a crowd in the distance doesn't cover the city.
      const scale = 1 - 0.5 * Math.min(1, Math.max(0, (far - 40) / 260));
      head.y += o.label.step(head, eye, named() && far > 1.5 && (o.name !== "" || !o.body), scale * fit);
      o.bubble.step(dt, head, eye, scale);
    }
    hidden.sort((a, b) => a.far - b.far).length = Math.min(hidden.length, ARROWS);
    // A flat sheet right in front of the camera. Half of the screen's height is `up` meters for each meter ahead.
    const ahead = camera.near * 2 + 5, high = NAME * 0.6 * fit * ahead, size = high * 0.9;
    for (const side of [-1, 1]) {
      const here = hidden.filter((h) => Math.sign(h.edge.x || 1) === side), ys = apart(here.map((h) => h.edge.y), (high * 1.2) / (up * ahead));
      here.forEach(({ o, edge }, i) => {
        const x = edge.x * across * ahead - (side * size) / 2, y = ys[i] * up * ahead, long = Math.min(Math.abs(x) * 2, size / 2 + (high * o.label.wide) / 2 + high * 0.1);
        o.arrow.show(spot.set(x, y, -ahead).applyMatrix4(camera.matrixWorld), size, edge.turn);
        if (!named()) { o.label.sprite.visible = false; return; }
        o.label.aside(spot.set(x - side * long, y, -ahead).applyMatrix4(camera.matrixWorld), high);
      });
    }
  };
  return {
    /** Someone moved, or arrived. */
    set(id: string, avatar: string, step: Other, name = "", now = performance.now() / 1000) {
      const had = all.get(id);
      if (had) { had.now = step; had.track.add(step, now); return; }
      const bubble = bubbleOf(), label = labelOf(), arrow = arrowOf();
      label.name(name || "🙂");
      addTraveler(scene, bubble.sprite, label.sprite, arrow.sprite);
      all.set(id, { avatar, now: step, track: trackOf(step, now), far: Infinity, bubble, label, arrow, name, body: null, ride: null, riding: "", wanted: false, coming: false, grown: 0, air: false, tries: 0, on: null, seat: 0, skis: null, snow: null, ball: null, climb: 0 });
      since = 1;
    },
    /** Someone got on a ride, or off it. `on` is whose, or `ME`. */
    ride(id: string, on: string | null, seat = 0) { const o = all.get(id); if (o) { o.on = on; o.seat = seat; } },
    /** Where the one who takes this person along is now, with the seats, if they are in view. */
    host(id: string, now = performance.now() / 1000) { const o = all.get(id); return o ? hostOf(o, now) : null; },
    /** Everybody here, however far, where their last word puts them. */
    everybody() { return [...all].map(([id, o]) => ({ id, name: o.name, on: o.on, x: o.now.x, y: o.now.y, z: o.now.z, turn: o.now.turn, air: o.now.air })); },
    /** Where everybody within so many meters is now, and how fast they move. */
    around(reach: number, now = performance.now() / 1000) { return [...all.values()].filter((o) => o.far <= reach).map((o) => { const { x, y, z, speed } = o.track.at(now); return { x, y, z, speed }; }); },
    /** Everybody within so many meters, nearest first. */
    near(reach: number) { return [...all].filter(([, o]) => o.far <= reach).sort((a, b) => a[1].far - b[1].far).map(([id, o]) => ({ id, far: o.far, way: o.now.way, on: o.on })); },
    say(id: string, emoji: string) { const o = all.get(id); o?.bubble.say(emoji); },
    remove(id: string) { const o = all.get(id); if (!o) return; all.delete(id); strip(o); o.bubble.dispose(); o.label.dispose(); o.arrow.dispose(); },
    clear() { for (const id of [...all.keys()]) this.remove(id); },
    /** `me` is where the person at this screen is, and `boost` makes up for the light when they are in the car. `mine` is what they take others along on, and `guest` is their own body while someone takes them along. */
    step(dt: number, me: THREE.Vector3, camera: THREE.PerspectiveCamera, boost: number, mine: Host | null = null, guest: { body: Avatar; on: string; seat: number } | null = null, now = performance.now() / 1000) {
      if (!all.size) return;
      const eye = camera.position;
      since += dt;
      if (since > 0.5) {
        since = 0;
        for (const o of all.values()) o.far = Math.hypot(o.now.x - me.x, o.now.y - me.y, o.now.z - me.z);
        const near = new Set(nearestOf([...all.values()].map((o) => ({ who: o, far: o.far, shown: o.wanted, car: o.now.way === "coupe" })), MOST, REACH, CARS));
        for (const o of all.values()) if (near.has(o)) { o.wanted = true; dress(o); } else if (o.wanted) strip(o);
      }
      // First everybody who gets around by themselves, so that every ride is in place before the people who sit on it.
      const riders: One[] = [];
      for (const o of all.values()) {
        const { body } = o;
        if (!body) continue;
        saddle(o);
        if (o.on) { bare(o); o.ball = null; o.snow?.hide(); riders.push(o); continue; }
        const p = o.track.at(now), high = p.air ? Math.max(0, p.y - ground(p.x, p.z)) : 0, { way } = o.now, { ride } = o, turning = Math.max(-1, Math.min(1, p.turning / 1.1));
        o.grown = Math.min(1, o.grown + dt * 4);
        const size = Math.max(0.01, o.grown);
        const snowy = way === "ski" || way === "snowball";
        if (snowy) fetchKit();
        if (snowy && kit) skiing(o, kit, body, p, dt);
        else {
          bare(o);
          o.ball = null; o.snow?.hide();
          body.sit(ride?.sit ?? null);
          body.group.visible = !ride || Boolean(ride.seat);
          if (ride) {
            ride.pose(dt, { x: p.x, y: p.y, z: p.z, heading: p.turn, speed: p.ahead, wheel: p.hover ? turning * 0.4 : turning * 0.6, slope: 0, high, air: p.air, hovering: p.hover, boost: false, rising: p.rising });
            ride.group.scale.setScalar(size);
            if (ride.seat) { ride.group.updateMatrixWorld(true); ride.seat.getWorldPosition(body.group.position); ride.seat.getWorldQuaternion(body.group.quaternion); }
          } else {
            body.group.position.set(p.x, p.y, p.z);
            body.group.rotation.set(0, p.turn, 0);
            body.wear(isGear(way) ? way : "jetpack");
            const fast = p.speed > 30;
            body.hover(p.hover, isGear(way) || p.hover, -turning, Math.min(1, p.speed / 85), p.hover ? 0.7 + 0.3 * Math.min(1, p.speed / 85) : 0);
            if (p.air) body.fly(p.hover ? 0 : p.rising / 25, high);
            else if (o.air) body.land();
            else if (p.speed > 0.6) body.play("run", fast ? 1.8 : Math.max(0.5, Math.min(1.1, p.speed / 14)), fast ? 0.16 : -0.1);
            else body.play("idle");
          }
        }
        o.snow?.step(dt, spot.set(p.x, p.y, p.z));
        o.air = p.air;
        body.group.scale.setScalar(size);
        body.bright(boost);
        body.step(dt);
        // Nobody blocks the view of someone standing in the same spot.
        const close = eye.distanceTo(head.set(p.x, p.y + 1.2, p.z)) < 1.2;
        if (close) body.group.visible = false;
        if (ride) ride.group.visible = eye.distanceTo(head) > 3;
      }
      const high = (h: Host) => (h.air ? Math.max(0, h.y - ground(h.x, h.z)) : 0);
      for (const o of riders) {
        const body = o.body!, driver = o.on === ME ? null : all.get(o.on!), h = o.on === ME ? mine : driver?.body ? hostOf(driver, now) : null;
        o.grown = Math.min(1, o.grown + dt * 4);
        body.group.scale.setScalar(Math.max(0.01, o.grown));
        body.bright(boost);
        body.group.visible = true;
        if (h) { seated(body, h, o.seat, dt, high(h)); continue; }
        // Whoever takes them along isn't drawn, so they are where they say they are.
        const p = o.track.at(now);
        body.sit(null);
        body.group.position.set(p.x, p.y, p.z); body.group.rotation.set(0, p.turn, 0);
        body.play("idle"); body.step(dt);
      }
      const taken = guest && all.get(guest.on);
      if (guest && taken) seated(guest.body, hostOf(taken, now), guest.seat, dt, high(hostOf(taken, now)));
      point(dt, camera, now);
    },
    dispose() { gone = true; this.clear(); shelf.dispose(); },
  };
}
