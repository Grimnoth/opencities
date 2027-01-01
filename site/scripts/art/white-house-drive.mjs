/** The drive that climbs to the north door of the White House and down again, as spots in meters east and north of the middle of the house. The house draws it, and the grounds leave room for it. It starts and ends where the land is flat. */
export const northDrive = Array.from({ length: 43 }, (_, i) => { const x = -55.2 + i * 2.3; return [x, 21.4 + 22 * (x / 46) ** 2]; });
export const DRIVE = "concrete #8f8b83", WIDE = 6.4;
