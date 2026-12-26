/** Invitations: a link that brings someone to the same spot in the 3D city. It is its own file, so it needs nothing else to run. */

/** Where an invitation leads: a spot on Earth, its height above the sea in meters, which way to look, and a private room if it was sent from one. */
export type Invited = { at: [lat: number, lon: number]; y: number; facing: number; room?: string };
/** The link that brings someone to the same spot, in the same room. It holds numbers and the room's code only. */
export const inviteLink = (page: string, { at, y, facing }: Omit<Invited, "room">, room: string | null) => `${page}?at=${at[0].toFixed(6)},${at[1].toFixed(6)},${y.toFixed(1)},${Math.atan2(Math.sin(facing), Math.cos(facing)).toFixed(2)}${room ? `&room=${room}` : ""}`;
/** Reads such a link's ending, or gives null for anything else. */
export function invitedTo(search: string): Invited | null {
  const q = new URLSearchParams(search), n = (q.get("at") ?? "").split(","), [lat, lon, y, facing] = n.map(Number), room = q.get("room");
  if (n.length !== 4 || n.some((x) => !/^-?\d+(\.\d+)?$/.test(x)) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || y < -1000 || y > 20_000 || Math.abs(facing) > 4) return null;
  return { at: [lat, lon], y, facing, ...(room !== null && /^[a-z0-9]{16}$/.test(room) && { room }) };
}
