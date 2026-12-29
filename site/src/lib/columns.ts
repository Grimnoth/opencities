import * as THREE from "three";
import type { Listed } from "./brand";
import { standing } from "./pins.ts";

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
const airFragment = "varying vec3 vN; void main() { float a = pow(max(0.0, 0.6 - dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 5.0); gl_FragColor = vec4(0.36, 0.62, 0.95, 1.0) * a * 2.4; }";
const columnVertex = "attribute vec3 aColor; varying vec3 vC; varying float vH; void main() { vC = aColor; vH = position.y; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }";
const columnFragment = "varying vec3 vC; varying float vH; void main() { gl_FragColor = vec4(mix(vC * 0.5, min(vec3(1.0), vC * 1.12), smoothstep(0.0, 1.0, vH)), 1.0); }";

// Every place is a light on the ground, drawn in one go, so thousands of them cost no more than a few. Each comes on in its turn when the page opens.
const lightVertex = "attribute vec4 aColor; attribute float aWake; uniform float uSize; uniform float uTime; varying vec4 vC; void main() { vC = vec4(aColor.rgb, aColor.a * smoothstep(aWake, aWake + 300.0, uTime)); gl_PointSize = uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const lightFragment = "varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0 || vC.a < 0.01) discard; gl_FragColor = vec4(vC.rgb, vC.a * (1.0 - smoothstep(0.55, 1.0, d))); }";
// Cities that nobody has built yet are hollow rings.
const ringVertex = "attribute float aSize; uniform float uScale; varying float vSize; varying float vFront; void main() { vFront = smoothstep(1.0, 1.12, dot(normalize(position), cameraPosition)); gl_PointSize = aSize * uScale; vSize = gl_PointSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const ringFragment = `varying float vSize; varying float vFront; void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0, soft = 2.5 / vSize; if (d > 1.0) discard;
    float edge = 1.0 - smoothstep(1.0 - soft, 1.0, d), ring = edge * smoothstep(1.0 - 4.5 / vSize - soft, 1.0 - 4.5 / vSize, d);
    gl_FragColor = vec4(0.80, 0.91, 1.0, max(ring * 0.95, 0.16 * edge) * vFront); }`;

/** A large city that isn't on the map yet. */
export type Open = { name: string; region: string; center: [number, number]; /** In millions. */ people: number };
export type Columns = {
  /** Sets how tall each place stands, by id. All the others are lights on the ground. `says` puts the number beside the name of the place that is pointed out, and `ends` draws a line between two places. */
  show: (values: Map<string, number>, says?: (id: string) => string, ends?: [string, string] | null, /** Which places are on the map, if not all of them. */ there?: (id: string) => boolean) => void;
  /** Shows the cities that are still open, and names some of them. Without any, they are hidden. */
  ground: (names: number[] | null) => void;
  /** Shows where a new city would stand, and turns there. */
  dream: (i: number | null) => void;
  /** Turns to a spot. */
  face: (lat: number, lon: number, far: number) => void;
  /** Turns to some places, and comes close enough to tell them apart. */
  look: (ids: string[]) => void;
  /** Goes back to the whole earth, which then turns by itself. */
  rest: () => void;
  /** Points out one place. */
  hint: (id: string | null) => void;
  /** Falls toward one place, for the moment before its picture opens. */
  fall: (id: string) => void;
  /** Sends a ring out from a place with news. The globe turns there too, unless somebody is busy with it. */
  ping: (id: string) => void;
  zoom: (by: number) => void;
  gone: () => void;
};
type Options = { still: boolean; /** The picture beside a place's name. */ face: (id: string) => string | null; onPick: (p: Listed) => void; open: Open[]; onOpen: (i: number) => void };

/** A globe with a column of light on each place, as tall as its share of a ranking. */
export function makeColumns(el: HTMLElement, places: Listed[], { still, face, onPick, open, onOpen }: Options): Columns {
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

  const n = places.length, index = new Map(places.map((p, i) => [p.id, i])), spots = places.map((p) => at(...p.center)), up = new THREE.Vector3(0, 1, 0), turns = spots.map((s) => new THREE.Quaternion().setFromUnitVectors(up, s));
  const columns = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 1, 1, 6).translate(0, 0.5, 0), new THREE.ShaderMaterial({ vertexShader: columnVertex, fragmentShader: columnFragment }), n), paint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  columns.frustumCulled = false;
  columns.count = 0;
  columns.geometry.setAttribute("aColor", paint);
  scene.add(columns);
  const tall = new Float32Array(n), want = new Float32Array(n), wake = new Float32Array(n);
  const city = new THREE.Color("#ffd68c"), park = new THREE.Color("#8cf0b4"), gray = new THREE.Color("#5f7480"), white = new THREE.Color("#ffffff"), color = new THREE.Color(), m = new THREE.Matrix4(), size = new THREE.Vector3(), v = new THREE.Vector3();
  // The map lights up place by place, in the order they were added.
  const born = performance.now();
  if (!still) places.map((p, i) => ({ i, day: p.added ?? "" })).sort((a, b) => a.day.localeCompare(b.day)).forEach(({ i }, k) => { wake[i] = 500 + (2600 * k) / n; });
  const lit4 = new THREE.BufferAttribute(new Float32Array(n * 4), 4), lamps = new THREE.BufferGeometry().setFromPoints(spots.map((p) => p.clone().multiplyScalar(1.002))), glow = new THREE.ShaderMaterial({ vertexShader: lightVertex, fragmentShader: lightFragment, transparent: true, depthWrite: false, uniforms: { uSize: { value: 4 }, uTime: { value: 0 } } });
  lamps.setAttribute("aColor", lit4); lamps.setAttribute("aWake", new THREE.BufferAttribute(wake, 1));
  scene.add(new THREE.Points(lamps, glow));
  /** The places whose columns stand, rise or sink now. Only these are moved in each frame. */
  const active = new Set<number>();
  const holes = open.map((c) => at(...c.center, 1.004)), ringed = new THREE.BufferGeometry().setFromPoints(holes), dots = new THREE.ShaderMaterial({ vertexShader: ringVertex, fragmentShader: ringFragment, transparent: true, depthWrite: false, depthTest: false, uniforms: { uScale: { value: 1 } } });
  ringed.setAttribute("aSize", new THREE.Float32BufferAttribute(open.map((c) => 5 + 5.2 * Math.sqrt(c.people)), 1));
  const rings = new THREE.Points(ringed, dots), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1, 1, 12, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }));
  rings.visible = beam.visible = false; scene.add(rings, beam);
  let dreamed: number | null = null, beamTall = 0, share = new Float32Array(n), stoodAt = 0, says: ((id: string) => string) | undefined;
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48), new THREE.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  wave.visible = false; scene.add(wave);
  let waveFrom = -1e9, arc: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial> | null = null, arcKey = "", arcFrom = 0, order: number[] = [];

  // It opens on the visitor's side of the earth, from the clock of their own device. Nothing is sent anywhere.
  const mine = -new Date().getTimezoneOffset() / 4, home = { lat: 24, lon: mine + 12, far: 4.5 }, goal = { ...home }, cam = { ...home, lon: still ? home.lon : mine - 80, far: still ? 4.5 : 6.4 };
  // The first picture can stay for a while in a page that nobody looks at. So the camera has its place by then: from the middle of the earth, where it starts, the glow is all white.
  camera.position.copy(at(cam.lat, cam.lon, cam.far)); camera.lookAt(0, 0, 0);
  let grow = 1, width = 1, height = 1, before = performance.now(), touched = 0, looking = false, hover: number | null = null, hint: number | null = null, picked: number | null = null, seen = true, frame = 0, busy = 0;
  /** Something changed, so the next frames are drawn. While nothing moves, none are, which saves the battery. */
  const stir = () => { busy = performance.now() + 300; };
  const tags = Array.from({ length: 7 }, () => { const t = document.createElement("span"); t.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;display:flex;align-items:center;gap:6px;border-radius:99px;padding:3px 9px 3px 4px;font-size:13px;font-weight:500;visibility:hidden"; el.append(t); return t; });
  const fit = () => {
    width = Math.max(1, el.clientWidth); height = Math.max(1, el.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height; camera.fov = width < height ? 32 / Math.max(0.55, camera.aspect) : 32;
    // The words are above it, so the globe sits a little lower.
    camera.setViewOffset(width, height, 0, -height * (width < 700 ? 0.1 : 0.04), width, height);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  const sizes = new ResizeObserver(() => { fit(); stir(); }), watch = new IntersectionObserver((all) => { seen = all.at(-1)!.isIntersecting; });
  sizes.observe(el); watch.observe(el);
  const screen = (i: number, h = tall[i]): [number, number] | null => { if (spots[i].dot(camera.position) < 1) return null; v.copy(spots[i]).multiplyScalar(1 + h * grow).project(camera); return [(v.x * 0.5 + 0.5) * width, (-v.y * 0.5 + 0.5) * height]; };
  const point = (s: THREE.Vector3, h: number): [number, number] | null => { v.copy(s).normalize(); if (v.dot(camera.position) < 1) return null; v.multiplyScalar(1 + h * grow).project(camera); return [(v.x * 0.5 + 0.5) * width, (-v.y * 0.5 + 0.5) * height]; };
  /** Picks which places stand up as columns from this far away. The rest are lights on the ground, so a full map never turns to straw. */
  const stand = () => {
    stoodAt = grow;
    const up = standing(share, spots, grow);
    for (let i = 0; i < n; i++) want[i] = 0;
    for (const i of up) { want[i] = 0.02 + 0.2 * share[i]; active.add(i); }
  };
  const dropArc = () => { if (!arc) return; scene.remove(arc); arc.geometry.dispose(); arc.material.dispose(); arc = null; };

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.max(0, Math.min(0.05, (now - before) / 1000));
    // Back in view, or back from another tab.
    if (!seen || document.hidden || now - before > 1000) stir();
    before = now;
    if (!seen || document.hidden) return;
    const turning = !still && !looking && now - touched > 3000;
    if (turning) goal.lon += dt * 3;
    // The camera flies, the first lights come on, a ring runs out, or a line or a beam grows.
    if (turning || Math.abs(goal.lat - cam.lat) + Math.abs(goal.lon - cam.lon) > 0.01 || Math.abs(goal.far - cam.far) > 0.001 || (!still && (now - born < 5000 || now - waveFrom < 1800 || (arc && now - arcFrom < 1200))) || (dreamed !== null && 0.26 - beamTall > 0.001)) stir();
    if (now > busy) return;
    const f = still ? 1 : 1 - Math.exp(-dt * 4), g = still ? 1 : 1 - Math.exp(-dt * 7);
    cam.lat += (goal.lat - cam.lat) * f; cam.lon += (goal.lon - cam.lon) * f; cam.far += (goal.far - cam.far) * f;
    camera.position.copy(at(cam.lat, cam.lon, cam.far)); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    // Columns shrink as the camera comes closer, so they stay the same size on screen.
    grow = Math.max(0.25, Math.min(1, (cam.far - 1) / 3.5));
    if (Math.abs(grow / stoodAt - 1) > 0.12) stand();
    const thick = 0.0036 * Math.min(1.7, (cam.far - 1) / 1.9), lit = hint ?? hover ?? picked;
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
    glow.uniforms.uTime.value = still ? 1e9 : now - born; glow.uniforms.uSize.value = renderer.getPixelRatio() * Math.min(9, 3.4 + 3.2 / Math.max(0.35, cam.far - 1));
    columns.instanceMatrix.needsUpdate = paint.needsUpdate = true;
    if (arc) arc.geometry.setDrawRange(0, Math.floor((arc.geometry.index!.count * (still ? 1 : Math.min(1, (now - arcFrom) / 1100))) / 3) * 3);
    const w = (now - waveFrom) / 1700;
    wave.visible = w > 0 && w < 1 && !still;
    if (wave.visible) { wave.scale.setScalar(0.01 + 0.13 * w * Math.max(0.35, grow)); wave.material.opacity = 1 - w; }
    dots.uniforms.uScale.value = renderer.getPixelRatio() * (width < 700 ? 0.62 : 0.8) * Math.min(1.5, 2.6 / Math.max(0.9, cam.far - 1) + 0.25);
    beam.visible = dreamed !== null;
    if (beam.visible) { beamTall += (0.26 - beamTall) * g; const wide = 0.006 * Math.min(1.7, (cam.far - 1) / 1.9); beam.scale.set(wide, beamTall * grow, wide); }
    renderer.render(scene, camera);
    // Names, wherever there is room. The one being pointed out comes first.
    const used: [number, number, number][] = [], top = width < 700 ? 104 : 150, free = rings.visible;
    let k = 0;
    for (const i of new Set([...(free ? (dreamed !== null ? [dreamed] : []) : lit !== null ? [lit] : []), ...order])) {
      if (k >= (width < 700 ? 4 : tags.length)) break;
      const on = free ? i === dreamed : i === lit, id = free ? "" : places[i].id, name = free ? open[i].name : places[i].name, number = on && !free && share[i] > 0 ? says?.(id) : undefined, words = number ? `${name} · ${number}` : name;
      const xy = free ? point(holes[i], on ? beamTall : 0.012) : screen(i), w = words.length * 7.6 + (free ? 18 : 42);
      if (!xy || xy[0] < w / 2 || xy[0] > width - w / 2 || xy[1] < top || xy[1] > height - 64 || used.some(([a, b, c]) => Math.abs(a - xy[0]) < (c + w) / 2 + 4 && Math.abs(b - xy[1]) < 28)) continue;
      used.push([xy[0], xy[1], w]);
      const t = tags[k++], key = `${free}${id} ${words}`;
      if (t.dataset.key !== key) { t.dataset.key = key; const src = free ? null : face(id), photo = document.createElement("img"); photo.alt = ""; photo.width = photo.height = 20; photo.style.borderRadius = "50%"; if (src) photo.src = src; t.style.padding = src ? "3px 9px 3px 4px" : "3px 10px"; t.replaceChildren(...(src ? [photo] : []), words); }
      t.style.background = on ? "#fff" : "rgba(10,10,10,.74)"; t.style.color = on ? "#000" : "#fff"; t.style.zIndex = on ? "2" : "1";
      t.style.visibility = "visible"; t.style.transform = `translate(${xy[0]}px,${xy[1] - 5}px) translate(-50%,-100%)`;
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
  const nearOpen = (e: PointerEvent) => { const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best: number | null = null, d = e.pointerType === "touch" ? 30 : 16; for (let i = 0; i < holes.length; i++) { const s = point(holes[i], 0), l = s ? Math.hypot(s[0] - x, s[1] - y) : Infinity; if (l < d) [best, d] = [i, l]; } return best; };
  let down: [number, number] | null = null, moved = 0;
  const on: Record<string, (e: PointerEvent) => void> = {
    pointerdown: (e) => { down = [e.clientX, e.clientY]; moved = 0; view.setPointerCapture(e.pointerId); },
    pointermove: (e) => {
      if (!down) { const free = rings.visible ? nearOpen(e) : null; const was = hover; hover = rings.visible ? null : near(e); if (hover !== was) stir(); view.style.cursor = hover === null && free === null ? "grab" : "pointer"; return; }
      const dx = e.clientX - down[0], dy = e.clientY - down[1], per = ((goal.far - 1) * 36) / height;
      down = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); touched = performance.now();
      goal.lon -= dx * per; goal.lat = Math.max(-75, Math.min(75, goal.lat + dy * per));
    },
    pointerup: (e) => { if (down && moved < 8) { const free = rings.visible ? nearOpen(e) : null, i = free === null ? near(e) : null; if (free !== null) onOpen(free); else if (i !== null) onPick(places[i]); } down = null; },
    pointercancel: () => { down = null; },
    pointerleave: () => { if (hover !== null) stir(); hover = null; },
  };
  for (const [k, f] of Object.entries(on)) view.addEventListener(k, f as EventListener);

  return {
    show(values, say, ends, there) {
      stir();
      const max = Math.max(...values.values(), 1e-9), even = new Set(values.values()).size <= 1;
      says = say;
      share = Float32Array.from(places, (p) => { const x = values.get(p.id) ?? 0; return x && (even ? 0.2 : x / max); });
      places.forEach((p, i) => { color.copy(p.kind === "park" ? park : city); if (!share[i]) color.lerp(gray, 0.75); lit4.setXYZW(i, color.r, color.g, color.b, there && !there(p.id) ? 0 : share[i] ? 0.95 : 0.6); });
      lit4.needsUpdate = true;
      stand();
      order = [...values].sort((a, b) => b[1] - a[1]).slice(0, 24).flatMap(([id]) => index.get(id) ?? []);
      const key = ends?.join(" ") ?? "", a = ends && index.get(ends[0]), b = ends && index.get(ends[1]);
      if (key === arcKey) return;
      dropArc(); arcKey = key;
      if (a == null || b == null) return;
      order = [a, b, ...order];
      const from = spots[a], to = spots[b], angle = from.angleTo(to), side = Math.max(1e-4, Math.sin(angle));
      const line = Array.from({ length: 65 }, (_, j) => { const t = j / 64; return from.clone().multiplyScalar(Math.sin((1 - t) * angle) / side).addScaledVector(to, Math.sin(t * angle) / side).normalize().multiplyScalar(1.01 + Math.sin(t * Math.PI) * angle * 0.12); });
      arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 128, 0.0045, 6), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      arcFrom = performance.now(); scene.add(arc);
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
    rest() { stir(); looking = false; picked = null; goal.far = home.far; goal.lat = home.lat; },
    ground(names) { stir(); rings.visible = names !== null; if (names) { order = names; dropArc(); arcKey = ""; } else dreamed = null; },
    dream(i) {
      stir();
      if (i === null || !open[i]) { dreamed = null; return; }
      if (dreamed !== i) beamTall = 0;
      dreamed = i; beam.position.copy(holes[i]); beam.quaternion.setFromUnitVectors(up, v.copy(holes[i]).normalize());
      this.face(...open[i].center, 2.5);
    },
    face(lat, lon, far) { looking = true; picked = null; goal.lat = Math.max(-70, Math.min(70, lat - 6)); goal.lon = round(lon, goal.lon); goal.far = far; },
    hint(id) { stir(); hint = id === null ? null : index.get(id) ?? null; },
    fall(id) { const i = index.get(id); if (i === undefined) return; stir(); looking = true; picked = i; [goal.lat] = places[i].center; goal.lon = round(places[i].center[1], goal.lon); goal.far = 1.28; },
    ping(id) {
      const i = index.get(id);
      if (i === undefined) return;
      wave.position.copy(spots[i]).multiplyScalar(1.004); wave.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spots[i]); waveFrom = performance.now() + 500; hint = i; stir();
      if (!still && !looking && performance.now() - touched > 4000) goal.lon = round(places[i].center[1], goal.lon);
    },
    zoom(by) { goal.far = Math.max(1.35, Math.min(5.2, 1 + (goal.far - 1) * by)); touched = performance.now(); },
    gone() {
      over = true;
      cancelAnimationFrame(frame); sizes.disconnect(); watch.disconnect();
      ball.uniforms.uMap.value?.dispose();
      scene.traverse((o) => { const x = o as THREE.Mesh; x.geometry?.dispose(); (x.material as THREE.Material | undefined)?.dispose(); });
      renderer.dispose(); view.remove(); tags.forEach((t) => t.remove());
    },
  };
}
