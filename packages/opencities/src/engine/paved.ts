import * as THREE from "three";

/**
 * The asphalt of a street is drawn nearer to the eye than it is, so the ground never shows through it. Seen flat from far away that is many meters, and how many depends on the graphics chip.
 * So paving that lies on a street marks where it can be seen, and the asphalt leaves those spots out. The mark is a bit of its own, beside the numbers that shadows and water use.
 */
const BIT = 128, OWN = 64, mark = { stencilWrite: true, stencilRef: BIT, stencilFuncMask: BIT };
/** For paving, which is drawn first. */
export const PAVED = { ...mark, stencilRef: BIT | OWN, stencilWriteMask: BIT | OWN, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For every other landmark up close, which may draw its own ground, such as the bricks under a gate. Footpaths leave it as it is, and streets don't look at this mark. */
export const OWN_GROUND = { stencilWrite: true, stencilRef: OWN, stencilWriteMask: OWN, stencilZPass: THREE.ReplaceStencilOp } as const;
/** For footpaths, which read that second mark. */
export const BESIDE = { stencilWrite: true, stencilRef: OWN, stencilFuncMask: OWN, stencilWriteMask: 0, stencilFunc: THREE.NotEqualStencilFunc } as const;
/** For asphalt, which reads the mark and leaves it as it is. */
export const UNPAVED = { ...mark, stencilWriteMask: 0, stencilFunc: THREE.NotEqualStencilFunc } as const;
/** Where the ground is open over a railway's cutting. It has the mark of paving, so asphalt leaves it out, and the 1 of a shadow, so no other shadow falls there. */
export const OPENED = BIT + 1;
/** For sidewalks, which lie on paving but not over an opening. */
export const UNOPENED = { stencilWrite: true, stencilRef: 1, stencilFuncMask: 1, stencilWriteMask: 0, stencilFunc: THREE.NotEqualStencilFunc } as const;
