import * as THREE from "three";
import type { Listed } from "./brand";
import { apartOf, CITY, CORE, dotFragment, dotRange, dotShape, PARK } from "./dots";
import { ACROSS, DOWN, squaresNear, standing, zoomed } from "./pins.ts";

const D = Math.PI / 180;
const at = (lat: number, lon: number, r = 1) => new THREE.Vector3(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)).multiplyScalar(r);
/** The shortest way round to a longitude, from the one the globe shows now. */
const round = (to: number, from: number) => from + ((((to - from) % 360) + 540) % 360) - 180;

const ballVertex = "varying vec2 vUv; varying vec3 vN; void main() { vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
// The same earth as on the page with every place, a little darker, so the light of the columns stands out.
const ballFragment = `uniform sampler2D uMap; uniform float uShow; varying vec2 vUv; varying vec3 vN;
  void main() {
    vec3 n = normalize(vN), c = mix(vec3(0.03, 0.09, 0.17), texture2D(uMap, vUv).rgb, uShow);
    float light = 0.26 + 0.7 * smoothstep(-0.35, 1.0, dot(n, normalize(vec3(-0.5, 0.45, 0.75)))), edge = pow(1.0 - max(0.0, n.z), 3.5);
    gl_FragColor = vec4(mix(c * light, vec3(0.42, 0.68, 0.95), edge * 0.55), 1.0);
  }`;
// A sharp square of the same earth, which appears softly once it has loaded.
const squareFragment = ballFragment.replace("mix(vec3(0.03, 0.09, 0.17), texture2D(uMap, vUv).rgb, uShow)", "texture2D(uMap, vUv).rgb").replace("edge * 0.55), 1.0)", "edge * 0.55), uShow)");
const airFragment = "varying vec3 vN; void main() { float a = pow(max(0.0, 0.6 - dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 5.0); gl_FragColor = vec4(0.36, 0.62, 0.95, 1.0) * a * 2.4; }";
const columnVertex = "attribute vec3 aColor; varying vec3 vC; varying float vH; void main() { vC = aColor; vH = position.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }";
const columnFragment = "varying vec3 vC; varying float vH; void main() { gl_FragColor = vec4(mix(vC * 0.5, min(vec3(1.0), vC * 1.12), smoothstep(0.0, 1.0, vH)), 1.0); }";

// Every place is the same dot as on the page with every place. The graphics card sizes them, so thousands cost no more than a few. Each comes on in its turn when the page opens.
const dotVertex = `attribute vec4 aColor; attribute float aWake; attribute float aApart; uniform float uPixels; uniform vec2 uRange; uniform int uLit; uniform float uTime; varying vec3 vColor; varying vec2 vAt;
  void main() {
    bool lit = gl_InstanceID == uLit;
    float scale = uPixels / distance(instanceMatrix[3].xyz, cameraPosition), wide = clamp(aApart * scale * 0.5, uRange.x, uRange.y) / ${CORE} / scale;
    vColor = lit ? vec3(1.0) : aColor.rgb; vAt = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position * wide * (lit ? 1.4 : 1.0) * aColor.a * smoothstep(aWake, aWake + 300.0, uTime), 1.0);
  }`;
export type Columns = {
  /** Sets how tall each place stands, by id. All the others are lights on the ground. `says` puts the number beside the name of the place that is pointed out. */
  show: (values: Map<string, number>, says?: (id: string) => string, /** Which places are on the map, if not all of them. */ there?: (id: string) => boolean, /** Turns the places without a number gray, so the others stand out. */ dim?: boolean) => void;
  /** Turns to some places, and comes close enough to tell them apart. */
  look: (ids: string[]) => void;
  /** Goes back to the whole earth after a look at some places. A view that someone chose by hand stays. */
  rest: () => void;
  /** Comes closer or goes farther away: 0.5 halves the height over the ground. */
  zoom: (by: number) => void;
  gone: () => void;
};
type Options = { still: boolean; /** The picture beside a place's name. */ face: (id: string) => string | null; onPick: (p: Listed) => void; };

/** A globe with a column of light on each place, as tall as its share of a ranking. */
export function makeColumns(el: HTMLElement, places: Listed[], { still, face, onPick }: Options): Columns {
  const renderer = new THREE.WebGLRenderer({ antialias: true }), view = renderer.domElement;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(new THREE.Color(0.012, 0.027, 0.047));
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  // A finger that moves up or down scrolls the page, so nobody gets stuck on the globe.
  view.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab";
  view.setAttribute("aria-hidden", "true");
  el.prepend(view);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.01, 40);
  const ball = new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: ballFragment, uniforms: { uMap: { value: null }, uShow: { value: 0 } } });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80).rotateY(-Math.PI / 2), ball));
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 40), new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: airFragment, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
  const stars = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 700 }, () => new THREE.Vector3().randomDirection().multiplyScalar(18).toArray()).flat(), 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: "#cfe8ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.5 })));
  let over = false;
  new THREE.TextureLoader().load(innerWidth < 700 ? "/earth-small.webp" : "/earth.webp", (t) => { if (over) return t.dispose(); t.anisotropy = 8; ball.uniforms.uMap.value = t; ball.uniforms.uShow.value = 1; stir(); });

  /** The sharp squares that are loaded or on their way, by name. The one used last is at the end. */
  const squares = new Map<string, THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>>();
  const drop = (name: string) => { const s = squares.get(name)!; squares.delete(name); scene.remove(s); s.geometry.dispose(); s.material.uniforms.uMap.value?.dispose(); s.material.dispose(); };
  /** How many squares are on their way, and the ones that failed: how often, and when. */
  let coming = 0;
  const failed = new Map<string, [number, number]>();
  /** Brings the squares in view once the camera is close enough to see the difference, and lets go of the others. */
  const sharpen = (dt: number) => {
    const names = cam.far < 1.6 ? squaresNear(cam.lat, cam.lon, ((cam.far - 1) * Math.tan((camera.fov * D) / 2) * Math.max(1, camera.aspect) * 1.2) / D) : [];
    for (const [x, y] of [...names].reverse()) { const name = `${x}-${y}`, had = squares.get(name); if (had) { squares.delete(name); squares.set(name, had); } }
    for (const [x, y] of names) {
      const name = `${x}-${y}`, [tries, when] = failed.get(name) ?? [0, 0];
      // Three at a time, so a fast move over the earth doesn't download everything on its way. One that failed gets one more try.
      if (coming >= 3) break;
      if (squares.has(name) || tries > 1 || (tries && performance.now() - when < 5000)) continue;
      // It has the same corners as the ball, so the two lie exactly on each other.
      const square = new THREE.Mesh(new THREE.SphereGeometry(1, 128 / ACROSS, 80 / DOWN, (x * 2 * Math.PI) / ACROSS, (2 * Math.PI) / ACROSS, (y * Math.PI) / DOWN, Math.PI / DOWN).rotateY(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: squareFragment, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uMap: { value: null }, uShow: { value: 0 } } }));
      square.visible = false; square.renderOrder = -1;
      squares.set(name, square); scene.add(square); coming++;
      new THREE.TextureLoader().load(`/brand/earth/${name}.webp`, (t) => {
        coming--; stir();
        if (over || squares.get(name) !== square) return t.dispose();
        t.anisotropy = 8; square.material.uniforms.uMap.value = t; square.visible = true;
      }, undefined, () => { coming--; failed.set(name, [tries + 1, performance.now()]); if (squares.get(name) === square) drop(name); stir(); });
    }
    while (squares.size > 8) drop(squares.keys().next().value!);
    for (const s of squares.values()) { const show = s.material.uniforms.uShow; if (s.visible && show.value < 1) { show.value = still ? 1 : Math.min(1, show.value + dt * 3); stir(); } }
  };

  const n = places.length, index = new Map(places.map((p, i) => [p.id, i])), spots = places.map((p) => at(...p.center)), up = new THREE.Vector3(0, 1, 0), turns = spots.map((s) => new THREE.Quaternion().setFromUnitVectors(up, s));
  const columns = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 1, 1, 6).translate(0, 0.5, 0), new THREE.ShaderMaterial({ vertexShader: columnVertex, fragmentShader: columnFragment }), n), paint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  columns.frustumCulled = false;
  columns.count = 0;
  columns.geometry.setAttribute("aColor", paint);
  scene.add(columns);
  const tall = new Float32Array(n), want = new Float32Array(n), wake = new Float32Array(n);
  const city = new THREE.Color(CITY), park = new THREE.Color(PARK), gray = new THREE.Color("#5f7480"), white = new THREE.Color("#ffffff"), color = new THREE.Color(), m = new THREE.Matrix4(), size = new THREE.Vector3(), v = new THREE.Vector3();
  // The map lights up place by place, in the order they were added.
  const born = performance.now();
  if (!still) places.map((p, i) => ({ i, day: p.added ?? "" })).sort((a, b) => a.day.localeCompare(b.day)).forEach(({ i }, k) => { wake[i] = 500 + (2600 * k) / n; });
  const lit4 = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), apart = apartOf(spots), glow = new THREE.ShaderMaterial({ vertexShader: dotVertex, fragmentShader: dotFragment, transparent: true, depthWrite: false, uniforms: { uPixels: { value: 1 }, uRange: { value: new THREE.Vector2(9, 13) }, uLit: { value: -1 }, uTime: { value: 0 } } }), lamps = new THREE.InstancedMesh(dotShape(), glow, n);
  lamps.frustumCulled = false;
  lamps.geometry.setAttribute("aColor", lit4); lamps.geometry.setAttribute("aWake", new THREE.InstancedBufferAttribute(wake, 1)); lamps.geometry.setAttribute("aApart", new THREE.InstancedBufferAttribute(Float32Array.from(apart), 1));
  spots.forEach((s, i) => lamps.setMatrixAt(i, m.compose(s, turns[i], size.setScalar(1))));
  scene.add(lamps);
  /** The places whose columns stand, rise or sink now. Only these are moved in each frame. */
  const active = new Set<number>();
  let share = new Float32Array(n), stoodAt = 0, even = true, says: ((id: string) => string) | undefined;
  let order: number[] = [];

  // It opens on the visitor's side of the earth, from the clock of their own device. Nothing is sent anywhere.
  const mine = -new Date().getTimezoneOffset() / 4, home = { lat: 24, lon: mine + 12, far: 4.5 }, goal = { ...home }, cam = { ...home, lon: still ? home.lon : mine - 80, far: still ? 4.5 : 6.4 };
  // The first picture can stay for a while in a page that nobody looks at. So the camera has its place by then: from the middle of the earth, where it starts, the glow is all white.
  camera.position.copy(at(cam.lat, cam.lon, cam.far)); camera.lookAt(0, 0, 0);
  let grow = 1, width = 1, height = 1, before = performance.now(), touched = 0, looking = false, hover: number | null = null, picked: number | null = null, seen = true, frame = 0, busy = 0;
  /** Something changed, so the next frames are drawn. While nothing moves, none are, which saves the battery. */
  const stir = () => { busy = performance.now() + 300; };
  const tags = Array.from({ length: 7 }, () => { const t = document.createElement("span"); t.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;display:flex;align-items:center;gap:6px;border-radius:99px;padding:3px 9px 3px 4px;font-size:13px;font-weight:500;visibility:hidden"; el.append(t); return t; });
  const fit = () => {
    width = Math.max(1, el.clientWidth); height = Math.max(1, el.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.fov = width < height ? 32 / Math.max(0.55, camera.aspect) : 32;
    // The slider is below it, so the globe sits a little higher.
    camera.setViewOffset(width, height, 0, height * (width < 700 ? 0.06 : 0.02), width, height);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const sizes = new ResizeObserver(() => { fit(); stir(); }), watch = new IntersectionObserver((all) => { seen = all.at(-1)!.isIntersecting; });
  sizes.observe(el); watch.observe(el);
  const screen = (i: number, h = tall[i]): [number, number] | null => { if (spots[i].dot(camera.position) < 1) return null; v.copy(spots[i]).multiplyScalar(1 + h * grow).project(camera); return [(v.x * 0.5 + 0.5) * width, (-v.y * 0.5 + 0.5) * height]; };
  /** How many pixels one unit covers, one unit away. */
  const pixels = () => height / (2 * Math.tan((camera.fov * D) / 2));
  /** How far a name stands above its spot, in pixels, so it doesn't cover the dot. A column holds it up already. */
  const above = (i: number) => { const scale = pixels() / spots[i].distanceTo(camera.position), [least, most] = dotRange(width); return 5 + Math.max(0, Math.max(least, Math.min(most, apart[i] * scale * 0.5)) * 1.4 - tall[i] * grow * scale); };
  /** Picks which places stand up as columns from this far away. The rest are lights on the ground, so a full map never turns to straw. */
  const stand = () => {
    stoodAt = grow;
    const up = standing(share, spots, grow);
    for (let i = 0; i < n; i++) want[i] = 0;
    if (!even) for (const i of up) { want[i] = 0.02 + 0.2 * share[i]; active.add(i); }
  };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.max(0, Math.min(0.05, (now - before) / 1000));
    // Back in view, or back from another tab.
    if (!seen || document.hidden || now - before > 1000) stir();
    before = now;
    if (!seen || document.hidden) return;
    // Up close, turning would carry away what someone is looking at.
    const turning = !still && !looking && goal.far > home.far - 0.1 && now - touched > 3000;
    if (turning) goal.lon += dt * 3;
    // The camera flies, or the first lights come on.
    if (turning || Math.abs(goal.lat - cam.lat) + Math.abs(goal.lon - cam.lon) > 0.01 * Math.min(1, cam.far - 1) || Math.abs(goal.far - cam.far) > 0.001 * (cam.far - 1) || (!still && now - born < 5000)) stir();
    if (now > busy) return;
    const f = still ? 1 : 1 - Math.exp(-dt * 4), g = still ? 1 : 1 - Math.exp(-dt * 7);
    cam.lat += (goal.lat - cam.lat) * f; cam.lon += (goal.lon - cam.lon) * f; cam.far = 1 + (cam.far - 1) * ((goal.far - 1) / (cam.far - 1)) ** f;
    camera.position.copy(at(cam.lat, cam.lon, cam.far)); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    sharpen(dt);
    // Columns shrink as the camera comes closer, so they stay the same size on screen.
    grow = Math.min(1, (cam.far - 1) / 3.5);
    if (Math.abs(grow / stoodAt - 1) > 0.12) stand();
    const thick = 0.0036 * Math.min(1.7, (cam.far - 1) / 1.9), lit = hover ?? picked;
    let c = 0;
    for (const i of active) {
      tall[i] += ((now - born < wake[i] ? 0 : want[i]) - tall[i]) * g;
      if (Math.abs(want[i] - tall[i]) > 5e-4) stir();
      if (!want[i] && tall[i] < 0.002) { tall[i] = 0; active.delete(i); continue; }
      const w = thick * (i === lit ? 1.4 : 1) * Math.min(1, tall[i] / 0.01);
      columns.setMatrixAt(c, m.compose(spots[i], turns[i], size.set(w, Math.max(1e-6, tall[i] * grow), w)));
      color.copy(i === lit ? white : places[i].kind === "park" ? park : city);
      paint.setXYZ(c++, color.r, color.g, color.b);
    }
    columns.count = c;
    glow.uniforms.uTime.value = still ? 1e9 : now - born; glow.uniforms.uPixels.value = pixels(); glow.uniforms.uRange.value.set(...dotRange(width)); glow.uniforms.uLit.value = lit ?? -1;
    columns.instanceMatrix.needsUpdate = paint.needsUpdate = true;
    renderer.render(scene, camera);
    // Names, wherever there is room. The one being pointed out comes first.
    const used: [number, number, number][] = [], top = 96;
    let k = 0;
    // Up close every place in view may have its name, because the ground says little there.
    for (const i of new Set([...(lit !== null ? [lit] : []), ...order, ...(grow < 0.3 ? spots.keys() : [])])) {
      if (k >= (width < 700 ? 4 : tags.length)) break;
      if (lit4.getW(i) === 0) continue;
      const on = i === lit, { id, name } = places[i], number = on && share[i] > 0 ? says?.(id) : undefined, words = number ? `${name} · ${number}` : name;
      const xy = screen(i), w = words.length * 7.6 + 42;
      if (!xy || xy[0] < w / 2 || xy[0] > width - w / 2 || xy[1] < top || xy[1] > height - 64 || used.some(([a, b, c]) => Math.abs(a - xy[0]) < (c + w) / 2 + 4 && Math.abs(b - xy[1]) < 28)) continue;
      used.push([xy[0], xy[1], w]);
      const t = tags[k++], key = `${id} ${words}`;
      if (t.dataset.key !== key) { t.dataset.key = key; const src = face(id), photo = document.createElement("img"); photo.alt = ""; photo.width = photo.height = 20; photo.style.borderRadius = "50%"; if (src) photo.src = src; t.style.padding = src ? "3px 9px 3px 4px" : "3px 10px"; t.replaceChildren(...(src ? [photo] : []), words); }
      t.style.background = on ? "#fff" : "rgba(10,10,10,.74)"; t.style.color = on ? "#000" : "#fff"; t.style.zIndex = on ? "2" : "1";
      t.style.visibility = "visible"; t.style.transform = `translate(${xy[0]}px,${xy[1] - above(i)}px) translate(-50%,-100%)`;
    }
    for (; k < tags.length; k++) tags[k].style.visibility = "hidden";
  };
  fit();
  stir();
  frame = requestAnimationFrame(draw);

  /** The place under the pointer, anywhere along its column. */
  const near = (e: PointerEvent) => {
    const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best: number | null = null, d = e.pointerType === "touch" ? 34 : 20;
    for (let i = 0; i < n; i++) { if (lit4.getW(i) === 0) continue; for (const h of [0, tall[i] / 2, tall[i]]) { const s = screen(i, h); if (!s) break; const l = Math.hypot(s[0] - x, s[1] - y); if (l < d) [best, d] = [i, l]; } }
    return best;
  };
  const zoom = (by: number) => { touched = performance.now(); goal.far = zoomed(goal.far, by); stir(); };
  const fingers = new Map<number, [number, number]>();
  let moved = 0;
  /** How far apart two fingers are. */
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])); };
  const on: Record<string, (e: PointerEvent) => void> = {
    // A second finger is never a tap.
    pointerdown: (e) => { moved = fingers.size ? 99 : 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); view.setPointerCapture(e.pointerId); },
    pointermove: (e) => {
      const was = fingers.get(e.pointerId);
      if (!was) { const old = hover; hover = near(e); if (hover !== old) stir(); view.style.cursor = hover === null ? "grab" : "pointer"; return; }
      const before = fingers.size === 2 ? gap() : 0;
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (before) zoom(before / gap());
      // Two fingers also move the globe, by the point between them, so each of them counts for half.
      const dx = e.clientX - was[0], dy = e.clientY - was[1], per = ((goal.far - 1) * 36) / height / fingers.size;
      moved += Math.abs(dx) + Math.abs(dy); touched = performance.now();
      goal.lon -= (dx * per) / Math.max(0.35, Math.cos(goal.lat * D)); goal.lat = Math.max(-75, Math.min(75, goal.lat + dy * per));
    },
    pointerup: (e) => { if (fingers.delete(e.pointerId) && moved < 8) { const i = near(e); if (i !== null) onPick(places[i]); } },
    pointercancel: (e) => void fingers.delete(e.pointerId),
    pointerleave: () => { if (hover !== null) stir(); hover = null; },
  };
  for (const [k, f] of Object.entries(on)) view.addEventListener(k, f as EventListener);
  // A trackpad reports a pinch as a wheel with Ctrl, in smaller steps.
  view.addEventListener("wheel", (e) => {
    const was = goal.far;
    zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035)));
    // At its nearest or farthest, the wheel scrolls the page again. A pinch never does, because it would zoom the whole page.
    if (e.ctrlKey || goal.far !== was) e.preventDefault();
  }, { passive: false });
  // One finger may scroll the page, but two always hold the globe.
  for (const k of ["touchstart", "touchmove"] as const) view.addEventListener(k, (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

  return {
    show(values, say, there, dim) {
      stir();
      const max = Math.max(...values.values(), 1e-9);
      // Pins that are all as tall say nothing, so those places stay flat.
      even = new Set(values.values()).size <= 1;
      says = say;
      share = Float32Array.from(places, (p) => { const x = values.get(p.id) ?? 0; return x / max; });
      places.forEach((p, i) => { color.copy(p.kind === "park" ? park : city); if (dim && !share[i]) color.lerp(gray, 0.75); lit4.setXYZW(i, color.r, color.g, color.b, there && !there(p.id) ? 0 : 1); });
      lit4.needsUpdate = true;
      stand();
      order = [...values].sort((a, b) => b[1] - a[1]).slice(0, 24).flatMap(([id]) => index.get(id) ?? []);
    },
    look(ids) {
      const some = ids.flatMap((id) => index.get(id) ?? []);
      if (!some.length) return;
      const mid = some.reduce((s, i) => s.add(spots[i]), new THREE.Vector3());
      if (mid.length() < 0.05) mid.copy(spots[some[0]]);
      mid.normalize();
      const wide = Math.max(...some.map((i) => spots[i].angleTo(mid)));
      stir(); looking = true; picked = some.length === 1 ? some[0] : null;
      goal.lat = Math.max(-70, Math.min(70, Math.asin(mid.y) / D - Math.min(14, 6 + wide * 20))); goal.lon = round(Math.atan2(mid.x, mid.z) / D, goal.lon);
      goal.far = Math.max(some.length === 1 ? 2.3 : 2.1, Math.min(4.6, 1.9 + wide * 3.2));
    },
    rest() { stir(); if (looking) { goal.far = home.far; goal.lat = home.lat; } looking = false; picked = null; },
    zoom,
    gone() {
      over = true;
      cancelAnimationFrame(frame); sizes.disconnect(); watch.disconnect();
      ball.uniforms.uMap.value?.dispose();
      for (const name of [...squares.keys()]) drop(name);
      scene.traverse((o) => { const x = o as THREE.Mesh; x.geometry?.dispose(); (x.material as THREE.Material | undefined)?.dispose(); });
      renderer.dispose(); view.remove(); tags.forEach((t) => t.remove());
    },
  };
}
