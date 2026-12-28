/** What the view looks at after someone was shown a landmark: how far above the average ground, until they move farther out than `distance`. `lone` is a building on a summit. */
export type Framed = { aloft: number; distance: number; lone?: boolean } | null;

/**
 * The framing after someone chose a building. On a summit, the ground around is so far below that the building would be out of view, so the view looks at the building itself.
 * `foot` and `middle` are heights of the building, and `ground` is the average height of the ground around it.
 */
export const framedOn = (framed: Framed, { foot, middle, ground, distance }: { foot: number; middle: number; ground: number; distance: number }): Framed => (foot - ground > 60 ? { aloft: middle - ground, distance, lone: true } : framed?.lone ? null : framed);
