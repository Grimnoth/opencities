import { type CityView, ME, SEATS, shared, type Seen } from "opencities/engine";
export { type Invited, inviteLink, invitedTo } from "./invite";
import { EMOJI, FLOOD, type Heard, isPass, isRoomCode, NEAR, pack, PATIENCE, roomCode, roomFor, type Said, ticket as digits, unpack } from "opencities-live/rules";

/** The small server in `live/`. Without it, as in every fork and local copy, nobody else is seen and nothing is sent. */
const SERVER = process.env.NEXT_PUBLIC_LIVE_URL?.replace(/\/$/, "");
export const LIVE = Boolean(SERVER);
const KEY = "opencities-live", DEVICE = "opencities-device", ROOM = "opencities-room", EVERY = 250, HIDDEN = 30_000, PING = 30_000, REST = 60_000;

/** Seeing others is on, unless someone turned it off here. */
export const wantsLive = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; /* storage is blocked */ } };
export const rememberLive = (on: boolean) => { try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch { /* storage is blocked */ } };

/**
 * A random id for this browser, made the first time it connects and kept on the device. The server allows each id two avatars, so a whole classroom on one network gets in.
 * It is no name and no fingerprint: clearing the site's data gives a new one. When storage is blocked, it lasts as long as the page.
 */
let device = "";
function deviceId() {
  if (device) return device;
  try { device = localStorage.getItem(DEVICE) ?? ""; } catch { /* storage is blocked */ }
  if (!/^[0-9a-f]{32}$/.test(device)) {
    device = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    try { localStorage.setItem(DEVICE, device); } catch { /* storage is blocked */ }
  }
  return device;
}

/** How someone gets into a private room: its name, and the owner's own code or the invitation they came with. */
export type Room = { id: string; k?: string; p?: string };
/**
 * The private room someone is in. Their own belongs to a secret code that is made the first time and kept on the device, and only the room's name goes into a link.
 * A room they were invited to lasts as long as the page, and so does what the server gave them to come back with.
 */
let invited: Room | null = null;
const stays = new Map<string, string>();
export async function roomNow(): Promise<Room> {
  if (invited) return invited;
  let own = "";
  try { own = localStorage.getItem(ROOM) ?? ""; } catch { /* storage is blocked */ }
  if (!isRoomCode(own)) { own = roomCode(); try { localStorage.setItem(ROOM, own); } catch { /* storage is blocked, so it lasts as long as the page */ } }
  const room = { id: await roomFor(own), k: own };
  // Without storage, the same room serves until the page closes.
  try { if (localStorage.getItem(ROOM) !== own) invited = room; } catch { invited = room; }
  return room;
}
/** Someone opened a link to a private room. */
export const joinRoom = (id: string, pass: string) => { if (isRoomCode(id) && isPass(pass)) invited = { id, p: pass }; };
/** The invitation ended, so the next private room is their own. */
export const leaveRoom = () => { invited = null; };

/** What the buttons about rides need: whose ride this person is on, who rides with them, who asked or offered and is waiting for an answer, and whom they asked themselves. Names are in the language of this page. */
export type Rides = { aboard: { id: string; name: string } | null; riders: number; asked: { id: string; name: string; does: "ask" | "offer" } | null; waiting: { id: string; name: string } | null };
/** Someone close enough to share a ride with, and what this person can do about it. */
export type Close = { id: string; name: string; ask: boolean; offer: boolean };
/** Someone else here: their avatar, how many meters away they are, and for how many more seconds nobody can go to them again from here. */
export type Person = { id: string; name: string; avatar: string; far: number; rest: number; /** On this person's own ride. */ mine: boolean };
const NOBODY: Rides = { aboard: null, riders: 0, asked: null, waiting: null };

export type Live = ReturnType<typeof goLive>;
/** Shows other people who roam the same map, and shows them this person's avatar. Only where someone stands in the 3D city is sent, and never anything typed. `count` hears how many people are here, null while not connected, or "full" when there is no free place. Then it asks again after 4 seconds, and once a minute. */
export function goLive({ view, place, room, avatar, name, names, car, count, rides, follow, ended }: { view: CityView; place: string; /** A private room, or null for the room that everybody shares. */ room: Room | null; /** The invitation to the private room has ended. */ ended: () => void; avatar: string; /** The number of their name, and all names in the language of this page. */ name: number | null; names: string[]; car: string; count: (people: number | null | "full") => void; /** Hears each change about rides. */ rides: (now: Rides) => void; /** Whoever drives went on to this map, and takes this person along. */ follow: (map: string) => void }) {
  type Socket = InstanceType<typeof import("partysocket/ws").default>;
  let now = { view, place }, socket: Socket | null = null, turn = 0, last = "", said = 0, over = false, worn = false, tries = 0, hide: ReturnType<typeof setTimeout> | undefined, again: ReturnType<typeof setTimeout> | undefined;
  /** Everybody here, with their avatar. */
  const people = new Map<string, string>(), named = (n?: number) => (n === undefined ? "" : names[n] ?? "");
  /** What everybody is called, what they ride, and whose ride they are on. `self` is this person's id here, and `ticket` what the people on one ride share, so they find each other on the next map. */
  const called = new Map<string, string>(), ways = new Map<string, Seen>(), sits = new Map<string, string>();
  let self = "", aboard: string | null = null, ticket: { key: string; drives: boolean } | null = null, asked: Rides["asked"] = null, waiting: string | null = null, coming = false, quiet: ReturnType<typeof setTimeout> | undefined, patience: ReturnType<typeof setTimeout> | undefined;
  /** When this person last went to someone. In Public that rests for a minute, so nobody is followed around with a click. */
  const went = new Map<string, number>(), restOf = (id: string) => (room ? 0 : Math.max(0, Math.ceil(((went.get(id) ?? -Infinity) + REST - performance.now()) / 1000)));
  const nameOf = (id: string) => called.get(id) || "🙂", ridersOf = (id: string) => [...sits.values()].filter((on) => on === id).length;
  const report = () => rides({ aboard: aboard ? { id: aboard, name: nameOf(aboard) } : null, riders: ridersOf(self), asked, waiting: waiting ? { id: waiting, name: nameOf(waiting) } : null });
  /** Someone got on a ride, or off it. */
  const sit = (id: string, on?: string, seat = 0) => {
    const walker = now.view.walker();
    if (id === self) {
      aboard = on ?? null;
      if (on) { waiting = null; asked = null; ticket = ticket && { ...ticket, drives: false }; }
      // Whoever drives went on to the next map, and this person follows with the same ticket.
      else if (!coming) ticket = null;
      walker?.board(on ? { id: on, seat } : null);
    } else {
      if (on) sits.set(id, on); else sits.delete(id);
      if (on === self) { ticket = ticket && { ...ticket, drives: true }; if (waiting === id) waiting = null; if (asked?.id === id) asked = null; }
      walker?.seat(id, on === self ? ME : on ?? null, seat);
    }
    report();
  };
  const send = (m: Said) => socket?.send(JSON.stringify(m)), tell = () => count(socket?.readyState === 1 ? people.size + 1 : null);
  const empty = () => { people.clear(); called.clear(); ways.clear(); sits.clear(); asked = null; waiting = null; if (aboard) { aboard = null; now.view.walker()?.board(null); } now.view.walker()?.part(); rides(NOBODY); };
  const close = () => { turn++; clearTimeout(again); socket?.close(); socket = null; empty(); tell(); };
  const open = async () => {
    close();
    if (over || worn || document.hidden) return;
    const mine = turn;
    const { default: Socket } = await import("partysocket/ws");
    if (mine !== turn) return;
    // After a few tries it stays quiet until the next map, so a server that is down costs nothing.
    const s = socket = new Socket(() => `${SERVER}/${now.place}${room ? `~${room.id}` : ""}?d=${deviceId()}${room?.k ? `&k=${room.k}` : room && stays.has(room.id) ? `&s=${stays.get(room.id)}` : room?.p ? `&p=${room.p}` : ""}`, [], { maxRetries: 4, minReconnectionDelay: 1000, maxReconnectionDelay: 15_000, maxEnqueuedMessages: 0 });
    s.addEventListener("open", () => { if (mine !== turn) return; last = ""; send({ t: "join", avatar, ...(name !== null && { name }), ...(ticket && { ride: ticket }) }); coming = false; s.send("ping"); });
    s.addEventListener("close", (e) => { if (mine !== turn) return; empty(); tell(); if (e.code === FLOOD) close(); });
    s.addEventListener("message", (e) => {
      if (mine !== turn || e.data === "pong") return;
      let m: Heard;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === "ended") { over = true; close(); ended(); return; }
      if (m.t === "full") { close(); count("full"); again = setTimeout(open, tries++ ? 60_000 : 4000); return; }
      const meet = (id: string, a: string, at: Parameters<typeof unpack>[0], n?: number) => { const spot = unpack(at); if (!people.has(id)) called.set(id, named(n)); people.set(id, a); ways.set(id, spot.way); now.view.meet(id, a, spot, car, called.get(id)); };
      if (m.t === "hello") { tries = 0; empty(); self = m.me; if (m.stay && room) stays.set(room.id, m.stay); for (const p of m.people) { meet(p.id, p.avatar, p.at, p.name); if (p.on) sit(p.id, p.on, p.seat); } tell(); }
      else if (m.t === "at") { const a = m.avatar ?? people.get(m.id); if (!a) return; const fresh = !people.has(m.id); meet(m.id, a, m.at, m.name); if (fresh) tell(); }
      else if (m.t === "gone") { if (people.delete(m.id)) { called.delete(m.id); ways.delete(m.id); sits.delete(m.id); if (asked?.id === m.id) asked = null; if (waiting === m.id) waiting = null; now.view.walker()?.part(m.id); tell(); report(); } }
      else if (m.t === "on") sit(m.id, m.on, m.seat);
      else if (m.t === "key") ticket = { key: m.key, drives: aboard === null };
      else if (m.t === "ride" && m.do === "go") { if (aboard === m.id) { coming = true; follow(m.map); } }
      else if (m.t === "ride" && m.do === "no") { if (waiting === m.id) waiting = null; if (asked?.id === m.id) asked = null; report(); }
      else if (m.t === "ride" && (m.do === "ask" || m.do === "offer")) {
        // One question at a time, and it goes away by itself, as it does on the server.
        if (!people.has(m.id) || asked || aboard) return;
        asked = { id: m.id, name: nameOf(m.id), does: m.do };
        clearTimeout(quiet);
        quiet = setTimeout(() => { asked = null; report(); }, PATIENCE);
        report();
      }
      else if (m.t === "emoji") now.view.walker()?.say(EMOJI[m.n], m.id);
    });
  };
  const steps = setInterval(() => {
    const p = now.view.presence();
    // Whoever puts on a headset leaves the room until they take it off.
    if (!p) { if (socket) { worn = true; close(); } return; }
    if (worn) { worn = false; void open(); }
    if (socket?.readyState !== 1) return;
    const next = JSON.stringify({ t: "at", at: pack(p) } satisfies Said);
    if (next !== last) { last = next; socket.send(next); }
  }, EVERY);
  const pings = setInterval(() => { if (socket?.readyState === 1) socket.send("ping"); }, PING);
  /** Whoever looks at something else for a while leaves the room, and comes back with the page. */
  const seen = () => { clearTimeout(hide); if (document.hidden) hide = setTimeout(close, HIDDEN); else if (!socket) void open(); };
  document.addEventListener("visibilitychange", seen);
  void open();
  return {
    /** The person went on to another map. */
    move(view: CityView, place: string) {
      // The people on this ride come along.
      if (ridersOf(self) && socket?.readyState === 1) send({ t: "ride", do: "go", map: place });
      const keep = coming || ridersOf(self) > 0;
      aboard = null;
      empty(); tries = 0; now = { view, place };
      if (!keep) ticket = null;
      void open();
    },
    /** A new invitation to this private room, good for 10 minutes: what the link needs, or null in the room that everybody shares, or while not connected. */
    invite() { if (!room || socket?.readyState !== 1) return null; const pass = digits(); send({ t: "pass", pass }); return { id: room.id, pass }; },
    /** Everybody close enough to share a ride with, nearest first, and whether there is a free seat either way. */
    close(): Close[] {
      const walker = now.view.walker(), way = now.view.presence()?.way;
      if (!walker || !way || socket?.readyState !== 1 || aboard || asked || waiting) return [];
      const free = (w: Seen | undefined, id: string) => Boolean(w) && shared(w) && ridersOf(id) < SEATS[w] - 1;
      return walker.nearby(NEAR * 0.75).flatMap((o) => {
        if (!people.has(o.id) || sits.has(o.id)) return [];
        const ask = !ridersOf(self) && free(ways.get(o.id), o.id), offer = !ridersOf(o.id) && free(way, self);
        return ask || offer ? [{ id: o.id, name: nameOf(o.id), ask, offer }] : [];
      });
    },
    /** Everybody else here, nearest first. */
    people(): Person[] { return (now.view.walker()?.everybody() ?? []).filter((o) => people.has(o.id)).map((o) => ({ id: o.id, name: nameOf(o.id), avatar: people.get(o.id)!, far: o.far, rest: restOf(o.id), mine: o.mine })).sort((a, b) => a.far - b.far); },
    /** Goes to someone, once. It says whether that worked: not on someone's ride, and not twice in a minute in Public. */
    async go(id: string) {
      if (aboard || !people.has(id) || restOf(id)) return false;
      const done = await now.view.join(id);
      if (done) went.set(id, performance.now());
      return done;
    },
    /** Asks someone for a ride, or offers them one. They have half a minute to answer. */
    ask(id: string, does: "ask" | "offer") {
      if (socket?.readyState !== 1 || waiting) return;
      send({ t: "ride", do: does, to: id });
      waiting = id;
      clearTimeout(patience);
      patience = setTimeout(() => { if (waiting === id) { waiting = null; report(); } }, PATIENCE);
      report();
    },
    /** Says yes or no to whoever asked, or takes back a question. */
    answer(yes: boolean) {
      const to = asked?.id ?? waiting;
      if (!to) return;
      if (socket?.readyState === 1) send({ t: "ride", do: yes && asked ? "yes" : "no", to });
      asked = null; waiting = null;
      report();
    },
    /** Gets off someone's ride, or lets everybody off this person's own. */
    off() { if (socket?.readyState === 1) send({ t: "ride", do: "off" }); },
    /** One a second, as the server allows. */
    say(n: number) { if (performance.now() - said < 1050) return; said = performance.now(); now.view.walker()?.say(EMOJI[n]); if (socket?.readyState === 1) send({ t: "emoji", n }); },
    stop() { over = true; clearInterval(steps); clearInterval(pings); clearTimeout(hide); clearTimeout(quiet); clearTimeout(patience); document.removeEventListener("visibilitychange", seen); close(); },
  };
}
