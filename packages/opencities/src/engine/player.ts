import * as THREE from "three";
import { SHOWS, type ShowName, showsShader } from "./shows.ts";

type Program = { shows: ShowName[]; wide: number; high: number; hold: number; words?: readonly number[] };

/** Plays the moving pictures of big screens. Each picture is drawn once into a small texture, and the screen and the floor that mirrors it both read from that. `again` asks for a new picture when one is ready to be seen. */
export function player(board: THREE.Texture, time: THREE.IUniform<number>, again: () => void = () => {}) {
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), scene = new THREE.Scene(), eye = new THREE.Camera();
  quad.frustumCulled = false; scene.add(quad);
  const films = new Map<ShowName, { material: THREE.ShaderMaterial; ready: boolean }>(), screens: { program: Program; target: THREE.WebGLRenderTarget; seen: boolean; shown?: ShowName; board?: number }[] = [];
  /** Gets a picture ready in the background. Until then its screen keeps what it had. */
  const film = (name: ShowName, renderer: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget) => {
    let f = films.get(name);
    if (f) return f;
    f = { ready: false, material: new THREE.ShaderMaterial({ defines: { SHOW: SHOWS.indexOf(name) }, depthTest: false, depthWrite: false, uniforms: { uBoard: { value: board }, uWords: { value: new THREE.Vector4() }, uSize: { value: new THREE.Vector2() }, uTime: time },
      vertexShader: "varying vec2 vAt; void main() { vAt = position.xy * 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `${showsShader} uniform vec2 uSize; uniform float uTime; varying vec2 vAt; void main() { gl_FragColor = vec4(min(show(vAt * uSize, uSize, uTime), vec3(4.0)), 1.0); }` }) };
    films.set(name, f);
    const made = f, was = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.compileAsync(new THREE.Mesh(quad.geometry, f.material), eye, scene).catch(() => {}).then(() => { made.ready = true; again(); });
    renderer.setRenderTarget(was);
    return f;
  };
  return {
    /** Adds a screen. Give its texture to whatever shows it, and call `saw` whenever one of them is drawn. */
    add(program: Program, small: boolean) {
      const fine = Math.min(small ? 1024 : 2048, Math.max(64, Math.round(program.wide / (small ? 0.4 : 0.2)))), target = new THREE.WebGLRenderTarget(fine, Math.max(32, Math.round((fine * program.high) / program.wide)), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true }), one: (typeof screens)[number] = { program, target, seen: false };
      screens.push(one);
      return { texture: target.texture, saw: () => { one.seen = true; } };
    },
    /** Draws the next picture of every screen that was in view. */
    play(renderer: THREE.WebGLRenderer) {
      const was = renderer.getRenderTarget(), auto = renderer.autoClear;
      let asked = false;
      for (const s of screens) {
        if (!s.seen) continue;
        s.seen = false;
        const { shows, wide, high, hold, words } = s.program, turn = time.value / hold, k = Math.floor(turn) % shows.length, part = turn - Math.floor(turn), wipe = shows.length > 1 ? Math.max(0, (part - 0.93) / 0.07) : 0, now = film(shows[k], renderer, s.target), next = wipe > 0 || (part > 0.4 && !asked) ? film(shows[(k + 1) % shows.length], renderer, s.target) : null, w = s.target.width, h = s.target.height, edge = Math.round(w * wipe);
        if (next && !next.ready) asked = true;
        renderer.autoClear = false;
        // Its screen was drawn before this picture was, so a new one shows only the next time. The signs in it may also arrive later than the picture.
        if (now.ready && (s.shown !== shows[k] || s.board !== board.version)) { s.shown = shows[k]; s.board = board.version; again(); }
        // The next show slides in along the street.
        for (const [f, from, to] of [[now, edge, w], [next, 0, edge]] as const) {
          if (!f?.ready || to <= from) continue;
          const u = f.material.uniforms;
          u.uSize.value.set(wide, high); u.uWords.value.fromArray(words ?? [0, 0, 0, 0]);
          s.target.scissorTest = true; s.target.scissor.set(from, 0, to - from, h);
          quad.material = f.material;
          renderer.setRenderTarget(s.target);
          renderer.render(scene, eye);
        }
      }
      renderer.setRenderTarget(was);
      renderer.autoClear = auto;
    },
    dispose() { quad.geometry.dispose(); for (const f of films.values()) f.material.dispose(); for (const s of screens) s.target.dispose(); },
  };
}
