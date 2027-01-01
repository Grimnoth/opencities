/** The inside of a building, as a scene of its own that someone walks in. Loaded only when they go in. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadAvatar } from "./explore/avatar.ts";
import { CEILING, CITY, diveOf, hoverOf, launch, liftOf, pullOf, RUN, steerOf, WALK } from "./explore/jump.ts";
import { backOf, EYES, pulled, type Spin, spinFrom, turned, type View } from "./explore/views.ts";
import type { buildLight } from "./light.ts";
import { cameraAt, ceilingAt, keepIn, keepOver, lightsOf, type RoomFile, tiltedIn, upward } from "./room.ts";

/** How far people keep from walls, and how much room they take under a ceiling. Meters. */
const RADIUS = 0.35, TALL = 1.8;

export async function interiorOf(room: RoomFile, url: string, folder: string, avatar: string, renderer: THREE.WebGLRenderer, lights: ReturnType<typeof buildLight>["uniforms"]) {
  const [{ scene: hall }, person] = await Promise.all([new GLTFLoader().loadAsync(url), loadAvatar(folder, avatar, renderer, lights)]);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.15, 400), owned: { dispose(): void }[] = [];
  hall.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const old = o.material as THREE.MeshStandardMaterial;
    // The viewer works in screen colors.
    o.material = new THREE.MeshLambertMaterial({ color: old.color.clone().convertLinearToSRGB(), side: THREE.DoubleSide, flatShading: true });
    owned.push(o.geometry, o.material);
    old.dispose();
  });
  // Both the day's lights and the night's are in the scene, and the city's time of day says how much of each shines.
  const times = lightsOf(room), where = ([e, n, up]: [number, number, number], to: THREE.Vector3) => to.set(e, up, -n);
  const sky = new THREE.HemisphereLight(), background = new THREE.Color(), lit: { light: THREE.PointLight | THREE.SpotLight; strength: number; night: boolean }[] = [];
  scene.background = background;
  times.forEach((time, i) => {
    for (const lamp of time.lamps ?? []) {
      const light = new THREE.PointLight(lamp.color, 0, 0, 0);
      where(lamp.at, light.position);
      lit.push({ light, strength: lamp.strength, night: i === 1 });
      scene.add(light);
    }
    for (const spot of time.spots ?? []) {
      const light = new THREE.SpotLight(spot.color, 0, 0, (spot.angle * Math.PI) / 180, 0.15, 0);
      where(spot.from, light.position);
      where(spot.to, light.target.position);
      lit.push({ light, strength: spot.strength, night: i === 1 });
      scene.add(light, light.target);
    }
  });
  const [day, night] = times.map((t) => ({ sky: new THREE.Color(t.sky), floor: new THREE.Color(t.floor), background: new THREE.Color(t.background), fill: t.fill }));
  const shine = () => {
    const k = Math.max(0, Math.min(1, lights.uNight.value));
    sky.color.lerpColors(day.sky, night.sky, k);
    sky.groundColor.lerpColors(day.floor, night.floor, k);
    sky.intensity = day.fill + (night.fill - day.fill) * k;
    background.lerpColors(day.background, night.background, k);
    for (const l of lit) l.light.intensity = l.strength * (l.night ? k : 1 - k);
  };
  shine();
  scene.add(hall, sky, person.group, person.jets);

  const at = new THREE.Vector3(room.start.at[0], 0, -room.start.at[1]), held = new Set<string>(), aim = new THREE.Vector3(), size = new THREE.Vector2();
  let yaw = (-room.start.facing * Math.PI) / 180, turn = yaw + Math.PI, pitch = -0.08, view: View = "behind", sideways = 0, forward = 0, gone = false;
  let spin: Spin = { yaw: 0, pitch: 0, far: 4.6, eyes: false };
  // People jump and fly here as they do outside. The ceiling stops them, and the floor is at 0.
  let air = false, rising = 0, speed = 1, jumps = 0, pack = false, diving = false, soaring = false, pace = 0, tell: (hovering: boolean) => void = () => {};
  const jump = () => {
    if (gone || view === "orbit") return pack;
    if (!air) jumps = 0;
    jumps++;
    diving = false;
    if (jumps === 1) pack = true;
    rising = speed = launch(at.y, jumps, CEILING, CITY);
    air = true;
    if (jumps > 1) person.flip();
    return pack;
  };
  return {
    scene, camera, held, at, jump,
    /** Turns hovering on or off, and says which it is now. */
    hover() {
      if (gone || view === "orbit") return pack;
      pack = !pack;
      if (pack && at.y < 6) jump();
      return pack;
    },
    /** Says when hovering ends by itself, because they landed. */
    watch(to: (hovering: boolean) => void) { tell = to; },
    dive(on: boolean) { diving = on && air && view !== "orbit"; },
    /** A thumb stick, from -1 to 1 each way. */
    push(x: number, y: number) { sideways = x; forward = y; },
    look(dx: number, dy: number) {
      if (view === "orbit") { spin = turned(spin, dx, dy); return; }
      yaw -= dx * 0.005; pitch = tiltedIn(view, pitch + dy * 0.004);
    },
    zoom(by: number) { if (view === "orbit") { spin = pulled(spin, by); spin.far = Math.min(60, spin.far); } },
    view: () => view,
    setView(next: View) {
      if (next === "orbit" && view !== "orbit") { held.clear(); sideways = forward = 0; spin = spinFrom(view, yaw, pitch, 4.6); }
      else pitch = tiltedIn(next, pitch);
      view = next;
    },
    step(dt: number) {
      if (gone) return;
      shine();
      const still = view === "orbit", ahead = still ? 0 : Number(held.has("up")) - Number(held.has("down")) + forward, side = still ? 0 : Number(held.has("right")) - Number(held.has("left")) + sideways;
      const going = Math.hypot(ahead, side) > 0.15, fast = held.has("fast"), run = fast ? RUN : WALK;
      if (!still) {
        const hovering = air && pack && rising < 3 && (soaring || at.y > 4);
        soaring = hovering;
        if (going) {
          const way = Math.atan2(-Math.sin(yaw) * ahead + Math.cos(yaw) * side, -Math.cos(yaw) * ahead - Math.sin(yaw) * side);
          if (!air) turn += Math.atan2(Math.sin(way - turn), Math.cos(way - turn)) * Math.min(1, dt * 12);
        }
        const lean = Math.max(-1, Math.min(1, ahead)), across = Math.max(-1, Math.min(1, side));
        if (!air) pace = going ? run : 0;
        else {
          if (hovering) yaw -= across * Math.max(0, lean) * 1.1 * dt;
          ({ turn, pace } = steerOf({ turn, pace }, { yaw, ahead: lean, side: across, run, top: hoverOf(1).ahead, rising: !hovering, ride: false }, dt));
        }
        // On the ground they go the way that is pressed, while the body still turns.
        const way = air || !going ? turn : Math.atan2(-Math.sin(yaw) * ahead + Math.cos(yaw) * side, -Math.cos(yaw) * ahead - Math.sin(yaw) * side);
        const n = Math.max(1, Math.ceil((Math.abs(pace) * dt) / 0.2));
        for (let i = 0; i < n; i++) { at.x += (Math.sin(way) * pace * dt) / n; at.z += (Math.cos(way) * pace * dt) / n; keepIn(room, at, RADIUS); if (air) keepOver(room, at, at.y + TALL, RADIUS); }
        if (air) {
          if (hovering && !diving) rising += (-hoverOf(lean).sink - rising) * Math.min(1, dt * 5);
          if (diving) rising = diveOf(rising, dt); else if (!hovering) rising -= pullOf(rising) * dt;
          at.y = liftOf(at.y, rising, 0, dt);
          const top = Math.max(0, ceilingAt(room, at.x, at.z) - TALL);
          if (at.y > top) { at.y = top; rising = Math.min(0, rising); }
          if (rising <= 0 && at.y <= 0) { at.y = 0; rising = 0; air = diving = false; if (pack) { pack = false; tell(false); } }
        }
        person.hover(hovering, pack && air, side, Math.min(1, Math.abs(pace) / 85), !pack ? 0 : diving ? 0.2 : rising > 3 ? 1.2 : 0.7 + 0.3 * Math.min(1, Math.abs(pace) / 85));
      }
      if (air) person.fly(still ? 0 : rising / speed, at.y);
      else if (going) person.play("run", fast ? 1.8 : 1.1, fast ? 0.16 : -0.1);
      else person.play("idle");
      person.group.position.copy(at);
      person.group.rotation.set(0, turn, 0);
      person.step(dt);

      renderer.getSize(size);
      camera.aspect = size.x / Math.max(1, size.y);
      // A tall screen needs a wider look to show the room.
      camera.fov = camera.aspect < 1 ? 80 : 65;
      camera.updateProjectionMatrix();
      if (view === "first" || (still && spin.eyes)) {
        person.group.visible = false;
        camera.position.set(at.x, at.y + EYES.standing, at.z);
        const [x, y, z] = still ? backOf(spin.yaw, spin.pitch) : backOf(yaw, pitch);
        camera.lookAt(at.x - x, at.y + EYES.standing - y, at.z - z);
        return;
      }
      aim.set(at.x, at.y + 1.5, at.z);
      const way = still ? backOf(spin.yaw, spin.pitch) : backOf(yaw, pitch), up = still ? 0 : upward(pitch), eye = cameraAt(room, aim, way, still ? spin.far : 4.6, up);
      // With a wall right behind, whoever looks up would only see the person.
      const near = Math.hypot(eye.x - aim.x, eye.z - aim.z), long = Math.hypot(near, eye.y - aim.y);
      person.group.visible = long > 1.2 && near >= 1.2 * up;
      camera.position.set(eye.x, eye.y, eye.z);
      // Moved by a wall, it turns to keep the person in view, unless they look up.
      const to = eye.slid ? up : 1, seen = (1 - to) / (long || 1);
      camera.lookAt(eye.x + (aim.x - eye.x) * seen - way[0] * to, eye.y + (aim.y - eye.y) * seen - way[1] * to, eye.z + (aim.z - eye.z) * seen - way[2] * to);
    },
    leave() { if (gone) return; gone = true; person.dispose(); owned.forEach((o) => o.dispose()); for (const l of lit) l.light.dispose(); },
  };
}
export type Interior = Awaited<ReturnType<typeof interiorOf>>;
