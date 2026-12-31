import * as THREE from "three";

/**
 * Where things wait that are new in a city, such as the streets and signs around someone who starts to walk.
 * Whatever is added stays out of sight until `ready` says that the graphics chip can draw it. Drawn at once, the page would freeze until the chip has its programs.
 * Its parts can be shown, hidden and removed as in any other scene.
 */
export class Stage extends THREE.Scene {
  private ready: (what: THREE.Object3D) => Promise<unknown>;
  private waiting = new Set<Promise<void>>();
  /** The kinds of shape that each material was made ready for. */
  private known = new WeakMap<THREE.Material, Set<string>>();
  constructor(ready: (what: THREE.Object3D) => Promise<unknown>) { super(); this.ready = ready; }

  add(...parts: THREE.Object3D[]) {
    // One more piece of what is there already, such as the next stretch of a fence, shows at once. Otherwise it would be gone for a moment.
    const wait = new THREE.Group(), fresh = parts.filter((part) => this.kinds(part).some(([material, kind]) => !this.known.get(material)?.has(kind)));
    const rest = parts.filter((part) => !fresh.includes(part));
    if (rest.length) super.add(...rest);
    if (!fresh.length) return this;
    wait.visible = false;
    wait.add(...fresh);
    // A shape that is still empty gets its corners later. Without a position, three.js would prepare a program that nothing uses.
    wait.traverse((o) => { const shape = (o as THREE.Mesh).geometry; if (shape && !shape.attributes.position) shape.setAttribute("position", new THREE.Float32BufferAttribute([], 3)); });
    super.add(wait);
    // Whoever adds something may still be giving it its picture, which changes the program.
    const done: Promise<void> = Promise.resolve().then(async () => {
      if (!wait.children.length) return;
      const kinds = this.kinds(wait);
      await this.ready(wait);
      for (const [material, kind] of kinds) this.known.set(material, (this.known.get(material) ?? new Set()).add(kind));
    }).catch(() => {}).then(() => { if (wait.children.length) super.add(...wait.children); super.remove(wait); this.waiting.delete(done); });
    this.waiting.add(done);
    return this;
  }

  /** What decides about the programs of these parts: each material, with the kind of shape it is on. */
  private kinds(part: THREE.Object3D) {
    const found: [THREE.Material, string][] = [];
    part.traverse((o) => {
      const { material, geometry, isInstancedMesh, instanceColor } = o as THREE.InstancedMesh;
      if (!material) return;
      const kind = [o.type, isInstancedMesh, !!instanceColor, ...Object.keys(geometry?.attributes ?? {}).sort()].join();
      for (const m of Array.isArray(material) ? material : [material]) found.push([m, kind]);
    });
    return found;
  }

  remove(...parts: THREE.Object3D[]) {
    for (const part of parts) if (part.parent === this) super.remove(part); else if (part.parent?.parent === this) part.removeFromParent();
    return this;
  }

  /** Waits until everything added so far can be drawn, or for `most` milliseconds. What isn't ready by then appears later. */
  async settled(most = 2000) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([Promise.all(this.waiting), new Promise((done) => { timer = setTimeout(done, most); })]);
    clearTimeout(timer);
  }
}
