import * as THREE from "three";

/** What a camera does with a bright street at night: light spills over around the brightest things, shadows go deep, and colors get rich. It works on the finished picture, so it can follow anything that draws one. */
/** `soft` is for snow: it adds the spilled light and leaves everything else as it was. `again` asks for a new picture once the graphics chip is ready. */
export function bloom(soft = false, again: () => void = () => {}) {
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))), scene = new THREE.Scene(), eye = new THREE.Camera(), size = new THREE.Vector2();
  quad.frustumCulled = false; scene.add(quad);
  const vertexShader = `varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`, plain = { vertexShader, depthTest: false, depthWrite: false };
  const down = new THREE.ShaderMaterial({ ...plain, uniforms: { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } }, fragmentShader: `
    uniform sampler2D uFrom; uniform vec2 uStep; uniform float uFirst; varying vec2 vAt;
    vec3 at(float x, float y) { vec3 c = texture2D(uFrom, vAt + uStep * vec2(x, y)).rgb; if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.5, 1.1, l); } return c; }
    void main() { gl_FragColor = vec4(at(0.0, 0.0) * 0.25 + (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 0.125 + (at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0)) * 0.0625, 1.0); }` });
  const up = new THREE.ShaderMaterial({ ...plain, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uFrom: { value: null }, uStep: { value: new THREE.Vector2() }, uMuch: { value: 1 } }, fragmentShader: `
    uniform sampler2D uFrom; uniform vec2 uStep; uniform float uMuch; varying vec2 vAt;
    vec3 at(float x, float y) { return texture2D(uFrom, vAt + uStep * vec2(x, y)).rgb; }
    void main() { gl_FragColor = vec4((at(0.0, 0.0) * 4.0 + (at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, -1.0) + at(0.0, 1.0)) * 2.0 + at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) / 16.0 * uMuch, 1.0); }` });
  const last = new THREE.ShaderMaterial({ ...plain, uniforms: { uFrom: { value: null }, uLight: { value: null }, uMuch: { value: 1 } }, fragmentShader: `
    uniform sampler2D uFrom; uniform sampler2D uLight; uniform float uMuch; varying vec2 vAt;
    void main() {
${soft ? `      vec3 was = texture2D(uFrom, vAt).rgb, c = was + texture2D(uLight, vAt).rgb * 0.42; float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.12); float top = max(c.r, max(c.g, c.b)); if (top > 0.86) c *= (0.86 + 0.18 * (1.0 - exp(-(top - 0.86) / 0.3))) / top; vec2 q = vAt - 0.5; c *= 1.0 - 0.2 * smoothstep(0.35, 0.95, length(q) * 1.25);
` : `
      vec3 was = texture2D(uFrom, vAt).rgb, c = was + texture2D(uLight, vAt).rgb * 0.58;
      // Deep shadows and rich colors, and highlights that roll off instead of clipping.
      float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.10); c = max(c - 0.022, 0.0) * 1.06; float rich = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c *= mix(0.46, 1.22, smoothstep(0.08, 0.42, max(l - 0.28, 0.0) * 1.3 + rich * 0.8 + max(c.r - c.b, 0.0) * 1.4)); float top = max(c.r, max(c.g, c.b)); vec3 film = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); c = mix(c, mix(film * 0.97, c * (1.0 - exp(-top * 1.5)) / max(top, 0.01), 0.6), smoothstep(0.42, 1.25, top));
      vec2 q = vAt - 0.5; c *= 1.0 - 0.34 * smoothstep(0.32, 0.95, length(q) * 1.25);
`}
      gl_FragColor = vec4(mix(was, c, uMuch), 1.0);
    }` });
  let whole: THREE.FramebufferTexture | null = null, levels: THREE.WebGLRenderTarget[] = [];
  const pass = (renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = material; renderer.setRenderTarget(to); renderer.render(scene, eye); };
  const drop = () => { whole?.dispose(); for (const t of levels) t.dispose(); whole = null; levels = []; };
  let warm = 0;
  return {
    /** Whether the graphics chip has everything it needs. The first call asks for it, and nobody waits. */
    ready(renderer: THREE.WebGLRenderer) {
      if (warm) return warm > 1;
      warm = 1;
      const was = renderer.getRenderTarget(), small = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }), of = (m: THREE.Material, to: THREE.WebGLRenderTarget | null) => { const one = new THREE.Mesh(quad.geometry, m); renderer.setRenderTarget(to); return renderer.compileAsync(one, eye, scene); };
      Promise.all([of(down, small), of(up, small), of(last, null)]).catch(() => {}).then(() => { warm = 2; small.dispose(); again(); });
      renderer.setRenderTarget(was);
      return false;
    },
    /** Works on what was just drawn. `much` goes from 0 to 1. */
    over(renderer: THREE.WebGLRenderer, much: number) {
      renderer.getDrawingBufferSize(size);
      if (size.x < 2 || size.y < 2) return;
      if (!whole || whole.image.width !== size.x || whole.image.height !== size.y) {
        drop();
        whole = new THREE.FramebufferTexture(size.x, size.y); whole.minFilter = whole.magFilter = THREE.LinearFilter;
        levels = [1, 2, 3, 4, 5, 6].map((k) => new THREE.WebGLRenderTarget(Math.max(1, size.x >> k), Math.max(1, size.y >> k), { type: THREE.HalfFloatType, depthBuffer: false }));
      }
      const auto = renderer.autoClear, shadow = renderer.getRenderTarget();
      renderer.autoClear = false;
      renderer.copyFramebufferToTexture(whole);
      let from: THREE.Texture = whole, w = size.x, h = size.y;
      levels.forEach((to, i) => { down.uniforms.uFrom.value = from; down.uniforms.uStep.value.set(1 / w, 1 / h); down.uniforms.uFirst.value = i ? 0 : 1; pass(renderer, down, to); from = to.texture; w = to.width; h = to.height; });
      for (let i = levels.length - 1; i > 0; i--) { up.uniforms.uFrom.value = levels[i].texture; up.uniforms.uStep.value.set(1 / levels[i].width, 1 / levels[i].height); up.uniforms.uMuch.value = i > 3 ? 0.62 : 0.8; pass(renderer, up, levels[i - 1]); }
      last.uniforms.uFrom.value = whole; last.uniforms.uLight.value = levels[0].texture; last.uniforms.uMuch.value = much;
      pass(renderer, last, shadow);
      renderer.autoClear = auto;
    },
    dispose() { drop(); for (const m of [down, up, last]) m.dispose(); quad.geometry.dispose(); },
  };
}
