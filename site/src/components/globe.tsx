"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Listed } from "@/lib/brand";
import { apartOf, CITY, CORE, dotFragment, dotRange, dotShape, PARK, ringFragment, ringVertex } from "@/lib/dots";

const D = Math.PI / 180;
const at = ([lat, lon]: [number, number], r = 1) => new THREE.Vector3(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D)).multiplyScalar(r);

/** NASA's satellite picture of the earth (public domain). No borders are drawn, so the map takes no side on them. */
async function earth() {
  const c = document.createElement("canvas"), small = innerWidth < 700, w = (c.width = small ? 2048 : 4096), h = (c.height = w / 2), g = c.getContext("2d")!;
  const photo = new Image();
  photo.src = small ? "/earth-small.webp" : "/earth.webp";
  await photo.decode();
  g.drawImage(photo, 0, 0, w, h);
  g.lineWidth = w / 4096;
  // A faint grid, every 15 degrees.
  g.strokeStyle = "rgba(255,255,255,.1)";
  g.beginPath();
  for (let i = 1; i < 24; i++) { g.moveTo((i * w) / 24, h / 24); g.lineTo((i * w) / 24, h - h / 24); }
  for (let i = 1; i < 12; i++) { g.moveTo(0, (i * h) / 12); g.lineTo(w, (i * h) / 12); }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

const ballVertex = "varying vec2 vUv; varying vec3 vN; void main() { vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const ballFragment = `uniform sampler2D uMap; uniform float uShow; varying vec2 vUv; varying vec3 vN;
  void main() {
    vec3 n = normalize(vN), c = mix(vec3(0.03, 0.09, 0.17), texture2D(uMap, vUv).rgb, uShow);
    float light = 0.34 + 0.95 * smoothstep(-0.35, 1.0, dot(n, normalize(vec3(-0.5, 0.45, 0.75)))), edge = pow(1.0 - max(0.0, n.z), 3.5);
    gl_FragColor = vec4(mix(c * light, vec3(0.42, 0.68, 0.95), edge * 0.55), 1.0);
  }`;
const airFragment = "varying vec3 vN; void main() { float a = pow(max(0.0, 0.6 - dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 5.0); gl_FragColor = vec4(0.36, 0.62, 0.95, 1.0) * a * 2.4; }";
const pinVertex = "attribute vec3 aColor; varying vec3 vColor; varying vec2 vAt; void main() { vColor = aColor; vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }";

/** The large cities still open, as hollow rings: which ones, the chosen one, and the part of the world to turn to. */
export type Rings = { open?: { name: string; center: [number, number]; people: number }[] | null; wish?: number | null; onWish?: (i: number) => void; facing?: { at: [number, number]; far: number } | null };
type Props = Rings & { places: Listed[]; /** Pins that match the search. */ shown: Listed[]; start: [number, number]; hover: string | null; onHover: (id: string | null) => void; onPick: (p: Listed) => void; /** Set to dive to a place. */ dive: Listed | null; onArrive: () => void };

export function Globe(props: Props) {
  const box = useRef<HTMLDivElement>(null), live = useRef(props);
  live.current = props;

  useEffect(() => {
    const el = box.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches, { places, start } = live.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const view = renderer.domElement;
    view.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
    view.setAttribute("aria-hidden", "true");
    el.prepend(view);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.01, 40);
    const ball = new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: ballFragment, uniforms: { uMap: { value: null }, uShow: { value: 0 } } });
    // Turned so longitude 0 faces the same way as `at`.
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 128, 80).rotateY(-Math.PI / 2), ball));
    const air = new THREE.Mesh(new THREE.SphereGeometry(1.16, 64, 40), new THREE.ShaderMaterial({ vertexShader: ballVertex, fragmentShader: airFragment, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(air);
    const sky = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 700 }, () => new THREE.Vector3().randomDirection().multiplyScalar(18).toArray()).flat(), 3));
    scene.add(new THREE.Points(sky, new THREE.PointsMaterial({ color: "#cfe8ff", size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55 })));
    const pins = new THREE.InstancedMesh(dotShape(), new THREE.ShaderMaterial({ vertexShader: pinVertex, fragmentShader: dotFragment, transparent: true, depthWrite: false }), places.length);
    pins.frustumCulled = false;
    const paint = new THREE.InstancedBufferAttribute(new Float32Array(places.length * 3), 3), spots = places.map((p) => at(p.center));
    pins.geometry.setAttribute("aColor", paint);
    scene.add(pins);
    const hollow = new THREE.ShaderMaterial({ vertexShader: ringVertex, fragmentShader: ringFragment, transparent: true, depthWrite: false, depthTest: false, uniforms: { uScale: { value: 1 }, uLit: { value: -1 } } }), rings = new THREE.Points(new THREE.BufferGeometry(), hollow);
    rings.frustumCulled = rings.visible = false;
    scene.add(rings);
    let holes: THREE.Vector3[] = [], ringed: Rings["open"] = null, wished: number | null = null, faced: Rings["facing"] = null;
    /** Follows what the panel shows: the rings, and the city or the part of the world to turn to. */
    const follows = () => {
      const { open = null, wish = null, facing = null } = live.current;
      if (open !== ringed) {
        ringed = open; rings.visible = Boolean(open); holes = (open ?? []).map((c) => at(c.center, 1.004));
        rings.geometry.dispose(); rings.geometry = new THREE.BufferGeometry().setFromPoints(holes);
        rings.geometry.setAttribute("aSize", new THREE.Float32BufferAttribute((open ?? []).map((c) => 5 + 5.2 * Math.sqrt(c.people)), 1));
      }
      if (wish === wished && facing === faced) return;
      wished = wish; faced = facing;
      const to = open && wish !== null ? { at: open[wish].center, far: 2.6 } : facing;
      if (to) { goal.lat = Math.max(-70, Math.min(70, to.at[0] - 4)); goal.lon += ((((to.at[1] - goal.lon) % 360) + 540) % 360) - 180; goal.far = to.far; } else goal.far = 4.4;
    };
    let gone = false, arrived = false;
    earth().then((t) => { if (gone) return t.dispose(); ball.uniforms.uMap.value = t; ball.uniforms.uShow.value = 1; }).catch(() => {});

    const goal = { lat: Math.max(-60, Math.min(60, start[0] - 6)), lon: start[1], far: 4.4 }, cam = { ...goal, lon: goal.lon - (still ? 0 : 70), far: still ? goal.far : 6.5 };
    const labels = Array.from({ length: 14 }, () => { const n = document.createElement("span"); n.style.cssText = "position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;border-radius:8px;padding:3px 9px;font-weight:500;font-size:14px;visibility:hidden"; el.append(n); return n; });
    let width = 1, height = 1, frame = 0, before = performance.now(), touched = 0;
    const size = new ResizeObserver(() => { width = Math.max(1, el.clientWidth); height = Math.max(1, el.clientHeight); renderer.setSize(width, height, false); camera.aspect = width / height; camera.fov = width < height ? 32 / Math.max(0.5, camera.aspect) : 32; camera.updateProjectionMatrix(); renderer.render(scene, camera); /* resizing clears the picture */ });
    size.observe(el);
    const flat = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color();
    // Only dots that show count as neighbors, so a city isn't small because of parts that are listed under it.
    let apart: number[] = [], counted: Listed[] | null = null;
    const measure = (shown: Listed[]) => { const on = new Set(shown), here = places.flatMap((p, i) => (on.has(p) ? [i] : [])), far = apartOf(here.map((i) => spots[i])); apart = spots.map(() => 9); here.forEach((i, k) => { apart[i] = far[k]; }); counted = shown; };
    /** How many pixels one unit covers at a place. */
    const scale = (i: number) => height / (2 * Math.tan((camera.fov * D) / 2) * spots[i].distanceTo(camera.position));
    /** A dot's radius on screen, in pixels. Dots with close neighbors are smaller, and grow to full size as people zoom in and they move apart. */
    const wide = (i: number) => { const [least, most] = dotRange(width); return Math.max(least, Math.min(most, apart[i] * scale(i) * 0.5)); };
    /** Where a place is on screen, or null behind the globe. */
    const spot = (s: THREE.Vector3): [number, number] | null => { if (s.dot(camera.position) < 1.02) return null; flat.copy(s).project(camera); return [(flat.x * 0.5 + 0.5) * width, (-flat.y * 0.5 + 0.5) * height]; }, screen = (i: number) => spot(spots[i]);

    const draw = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - before) / 1000)) /* the first frame can be stamped before we started */, { shown, hover, dive, onArrive } = live.current, follow = still ? 1 : 1 - Math.exp(-dt * (dive ? 5 : 7));
      before = now;
      follows();
      if (dive) { goal.lat = dive.center[0]; goal.lon += ((((dive.center[1] - goal.lon) % 360) + 540) % 360) - 180; goal.far = Math.hypot(goal.lat - cam.lat, goal.lon - cam.lon) < 6 ? 1.03 : 3.2; if (!arrived && (cam.far < 1.12 || still)) { arrived = true; onArrive(); } }
      else if (!still && now - touched > 4000 && !hover && wished === null && !faced) goal.lon -= dt * 2;
      cam.lat += (goal.lat - cam.lat) * follow; cam.lon += (goal.lon - cam.lon) * follow; cam.far += (goal.far - cam.far) * follow;
      camera.position.copy(at([cam.lat, cam.lon], cam.far));
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      if (shown !== counted) measure(shown);
      const on = new Set(shown), over = places.findIndex((p) => p.id === hover);
      places.forEach((p, i) => {
        // The one under the pointer is drawn last, so it lies on top of its neighbors.
        const slot = i === over ? places.length - 1 : over >= 0 && i > over ? i - 1 : i, s = on.has(p) ? ((wide(i) / CORE) * (i === over ? 1.4 : 1)) / scale(i) : 0;
        q.setFromUnitVectors(up, spots[i]);
        pins.setMatrixAt(slot, m.compose(spots[i], q, flat.setScalar(s)));
        color.set(p.id === hover ? "#ffffff" : p.kind === "park" ? PARK : CITY);
        paint.setXYZ(slot, color.r, color.g, color.b);
      });
      pins.instanceMatrix.needsUpdate = paint.needsUpdate = true;
      hollow.uniforms.uScale.value = renderer.getPixelRatio() * (width < 700 ? 0.62 : 0.8) * Math.min(1.5, 2.6 / Math.max(0.9, cam.far - 1) + 0.25); hollow.uniforms.uLit.value = wished ?? -1;
      renderer.render(scene, camera);
      // Names, wherever there is room. The one under the pointer always shows.
      const used: [number, number, number][] = [], few = shown.length <= 14 ? shown : [], first = shown.find((p) => p.id === hover);
      const place = (p: Listed) => { const i = places.indexOf(p); return { name: p.name, on: p === first, xy: screen(i), lift: wide(i) * 1.4 + 5 }; }, ring = (i: number) => ({ name: ringed![i].name, on: i === wished, xy: spot(holes[i]), lift: 12 });
      const names = dive ? [] : [...(first ? [place(first)] : []), ...(ringed ? [...new Set([...(wished !== null ? [wished] : []), ...ringed.keys()])].slice(0, 13).map(ring) : few.filter((p) => p !== first).map(place))];
      labels.forEach((node, k) => {
        const p = names[k], xy = p?.xy, w = p ? p.name.length * 8.5 + 20 : 0;
        if (!p || !xy || used.some(([a, b, c]) => Math.abs(a - xy[0]) < (c + w) / 2 && Math.abs(b - xy[1]) < 32)) { node.style.visibility = "hidden"; return; }
        used.push([xy[0], xy[1], w]);
        if (node.textContent !== p.name) node.textContent = p.name;
        node.style.background = p.on ? "#fff" : "rgba(10,10,10,.74)";
        node.style.color = p.on ? "#000" : "#fff";
        node.style.zIndex = p.on ? "2" : "1";
        node.style.visibility = "visible";
        node.style.transform = `translate(${xy[0]}px,${xy[1] - p.lift}px) translate(-50%,-100%)`;
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const near = (e: PointerEvent) => {
      const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, on = new Set(live.current.shown);
      // The nearest one wins, so a wide reach does no harm where dots are close together.
      let best: Listed | null = null, d = e.pointerType === "touch" ? 40 : 28;
      places.forEach((p, i) => { if (!on.has(p)) return; const s = screen(i); if (!s) return; const l = Math.hypot(s[0] - x, s[1] - y); if (l < d) [best, d] = [p, l]; });
      return best as Listed | null;
    };
    /** The open city under the pointer, if it is closer than any place. */
    const nearRing = (e: PointerEvent) => { const r = view.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, p = near(e), s = p && screen(places.indexOf(p)); let best: number | null = null, d = Math.min(e.pointerType === "touch" ? 30 : 16, s ? Math.hypot(s[0] - x, s[1] - y) : 99); holes.forEach((h, i) => { const c = spot(h), l = c ? Math.hypot(c[0] - x, c[1] - y) : 99; if (l < d) [best, d] = [i, l]; }); return best as number | null; };
    const fingers = new Map<number, [number, number]>();
    let walked = 0;
    const on: Record<string, (e: PointerEvent) => void> = {
      pointerdown: (e) => { walked = fingers.size ? 99 : 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); view.setPointerCapture(e.pointerId); touched = performance.now(); },
      pointermove: (e) => {
        const was = fingers.get(e.pointerId);
        if (!was) { const o = nearRing(e), p = o === null ? near(e) : null; view.style.cursor = p || o !== null ? "pointer" : "grab"; if ((p?.id ?? null) !== live.current.hover) live.current.onHover(p?.id ?? null); return; }
        const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, g0 = fingers.size === 2 ? gap() : 0;
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        const dx = e.clientX - was[0], dy = e.clientY - was[1], per = ((goal.far - 1) * 26) / height * 1.4;
        walked += Math.abs(dx) + Math.abs(dy);
        touched = performance.now();
        if (g0) goal.far = Math.min(6, Math.max(1.35, 1 + (goal.far - 1) * (g0 / Math.max(1, gap()))));
        else { goal.lon -= (dx * per) / Math.max(0.35, Math.cos(goal.lat * D)); goal.lat = Math.max(-80, Math.min(80, goal.lat + dy * per)); }
      },
      pointerup: (e) => { fingers.delete(e.pointerId); /* A fingertip rolls a little on every tap. */ if (walked < (e.pointerType === "touch" ? 16 : 8) && !e.button) { const o = nearRing(e), p = o === null ? near(e) : null; if (o !== null) live.current.onWish?.(o); else if (p) live.current.onPick(p); } },
      pointercancel: (e) => void fingers.delete(e.pointerId),
      pointerleave: () => live.current.onHover(null),
    };
    for (const [k, f] of Object.entries(on)) view.addEventListener(k, f as EventListener);
    view.addEventListener("wheel", (e) => { e.preventDefault(); touched = performance.now(); goal.far = Math.min(6, Math.max(1.35, 1 + (goal.far - 1) * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035)))); }, { passive: false });
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      size.disconnect();
      ball.uniforms.uMap.value?.dispose();
      scene.traverse((o) => { const mesh = o as THREE.Mesh; mesh.geometry?.dispose(); (mesh.material as THREE.Material | undefined)?.dispose(); });
      renderer.dispose();
      view.remove();
      labels.forEach((n) => n.remove());
    };
  }, []);

  return <div ref={box} className="absolute inset-0 overflow-hidden select-none" />;
}
