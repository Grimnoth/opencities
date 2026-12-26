/** Invitations: a link that brings someone to the same spot in the 3D city. It is its own file, so it needs nothing else to run. */

/** Where an invitation leads: a spot on Earth, its height above the sea in meters, which way to look, and a private room with its invitation if it was sent from one. */
export type Invited = { at: [lat: number, lon: number]; y: number; facing: number; room?: string; pass?: string };
/** The link that brings someone to the same spot, in the same room. It holds numbers, the room and random digits that let new people in for 10 minutes. */
export const inviteLink = (page: string, { at, y, facing }: Pick<Invited, "at" | "y" | "facing">, room: { id: string; pass: string } | null) => `${page}?at=${at[0].toFixed(6)},${at[1].toFixed(6)},${y.toFixed(1)},${Math.atan2(Math.sin(facing), Math.cos(facing)).toFixed(2)}${room ? `&room=${room.id}&pass=${room.pass}` : ""}`;
/** Reads such a link's ending, or gives null for anything else. */
export function invitedTo(search: string): Invited | null {
  const q = new URLSearchParams(search), n = (q.get("at") ?? "").split(","), [lat, lon, y, facing] = n.map(Number), room = q.get("room"), pass = q.get("pass");
  if (n.length !== 4 || n.some((x) => !/^-?\d+(\.\d+)?$/.test(x)) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || y < -1000 || y > 20_000 || Math.abs(facing) > 4) return null;
  return { at: [lat, lon], y, facing, ...(room !== null && pass !== null && /^[a-z0-9]{16}$/.test(room) && /^[0-9a-f]{16}$/.test(pass) && { room, pass }) };
}
