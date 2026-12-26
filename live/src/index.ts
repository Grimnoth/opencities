import { DurableObject } from "cloudflare:workers";
import { type Connection, type ConnectionContext, getServerByName, Server } from "partyserver";
import { apart, CROWD, deviceIn, EACH, FLOOD, FULL, type Heard, fresh, hidden, homeOf, keysIn, LASTS, limits, NEAR, PATIENCE, read, roomFor, roomIn, reseat, roomOn, type Said, STAYS, ticket } from "./rules.ts";

type Env = { Room: DurableObjectNamespace<Room>; Door: DurableObjectNamespace<Door>; Board: DurableObjectNamespace<Board>; ORIGINS: string; JOINS: RateLimit };
/** All that is known about someone. It is kept with their connection, and is gone when they leave. */
type Who = { /** Came when there was no free place, and is about to be closed. */ full?: true; /** The doors they came through, of their browser and of their address, with a comma between, to tell them when they leave. */ home?: string; avatar?: string; name?: number; at?: Extract<Said, { t: "at" }>["at"];
  /** The question they asked someone, and when: for a ride, or whether that person wants one. */ ask?: { to: string; do: "ask" | "offer"; since: number };
  /** Whose ride they are on, and in which seat. */ on?: string; seat?: number;
  /** What the people on one ride share, and whether this is the one who drives. It is random, and gone when they leave. */ key?: string; drives?: boolean };

/** Browsers say this now and then. Cloudflare answers by itself, without waking the room. */
const PING = "ping", PONG = "pong", QUIET = 100_000, HOME = "x-home", REFUSED = "x-refused", ENDED = "x-ended", STAY = "x-stay", HOUR = 3_600_000, AGAIN = 300_000;

/** Who came in through one door: the map of each id, and when. */
type Inside = Record<string, { room: string; since: number }>;

/**
 * Counts the people from one internet address, or the avatars of one browser, on all maps together.
 * The name of an address's door is a mark that hundreds of addresses share, so it leads back to none. A browser's door is named after a code made from the random id it sent, which is kept nowhere else.
 * A door keeps only random ids and their maps, and forgets them when they leave.
 */
export class Door extends DurableObject<Env> {
  #in() { return this.ctx.storage.kv.get<Inside>("in") ?? {}; }
  #keep(all: Inside) { this.ctx.storage.kv.put("in", all); }

  /** Whether one more may come in, where `most` fit. */
  async enter(id: string, room: string, most: number) {
    if (Object.keys(this.#in()).length >= most) await this.#sweep();
    const all = this.#in();
    if (Object.keys(all).length >= most) return false;
    all[id] = { room, since: Date.now() };
    this.#keep(all);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + HOUR);
    return true;
  }

  async leave(id: string) {
    const all = this.#in();
    delete all[id];
    if (Object.keys(all).length) this.#keep(all); else { await this.ctx.storage.deleteAlarm(); this.ctx.storage.kv.delete("in"); }
  }

  /** Asks the maps who is still there, in case a goodbye got lost. Someone who came just now may still be on the way. */
  async #sweep() {
    const old = Object.entries(this.#in()).filter(([, x]) => Date.now() - x.since > 15_000);
    const gone = (await Promise.all(old.map(async ([id, x]) => ((await (await getServerByName(this.env.Room, x.room)).holds(id)) ? [] : [id])))).flat();
    for (const id of gone) await this.leave(id);
  }

  /**
   * A private room has a door of its own, which keeps its invitations: random digits and when they were made, and nothing about anyone.
   * An invitation lets new people in for 10 minutes. Whoever came in gets other random digits to come back with, on the next map too.
   */
  invite(pass: string) { const all = fresh(this.ctx.storage.kv.get<Record<string, number>>("passes") ?? {}, LASTS, 50, Date.now()); all[pass] = Date.now(); this.ctx.storage.kv.put("passes", all); }
  /** Lets someone in who shows an invitation that is still good, and gives them what to come back with. */
  admit(pass: string) {
    const now = Date.now(), made = (this.ctx.storage.kv.get<Record<string, number>>("passes") ?? {})[pass];
    if (made === undefined || now - made >= LASTS) return null;
    const stays = fresh(this.ctx.storage.kv.get<Record<string, number>>("stays") ?? {}, STAYS, 200, now), stay = ticket();
    stays[stay] = now;
    this.ctx.storage.kv.put("stays", stays);
    return stay;
  }
  back(stay: string) { const since = (this.ctx.storage.kv.get<Record<string, number>>("stays") ?? {})[stay]; return since !== undefined && Date.now() - since < STAYS; }

  async alarm() {
    await this.#sweep();
    if (Object.keys(this.#in()).length) await this.ctx.storage.setAlarm(Date.now() + HOUR);
  }
}

/** How many people roam each map. The maps tell it when that changes, so one question answers for all of them, and empty maps stay asleep. */
export class Board extends DurableObject<Env> {
  #read() { return this.ctx.storage.kv.get<Record<string, { people: number; at: number }>>("maps") ?? {}; }

  set(room: string, people: number) {
    const all = this.#read();
    if (people) all[room] = { people, at: Date.now() }; else delete all[room];
    this.ctx.storage.kv.put("maps", all);
  }

  /** Now and then it asks a map again, because a computer that went to sleep never says goodbye. */
  async all() {
    const old = Object.entries(this.#read()).filter(([, x]) => Date.now() - x.at > AGAIN);
    await Promise.all(old.map(async ([room]) => this.set(room, await (await getServerByName(this.env.Room, room)).here())));
    return Object.fromEntries(Object.entries(this.#read()).map(([room, x]) => [room, x.people]));
  }
}

/** Everyone who roams the same map. Nothing here is ever stored or logged. */
export class Room extends Server<Env> {
  static options = { hibernate: true };
  #limits = new Map<string, ReturnType<typeof limits>>();

  onStart() { this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG)); }

  onConnect(me: Connection<Who>, { request }: ConnectionContext) {
    const home = request.headers.get(HOME) ?? "", refused = request.headers.has(REFUSED), stay = request.headers.get(STAY);
    if (request.headers.has(ENDED)) { me.setState({ full: true }); me.send(JSON.stringify({ t: "ended" } satisfies Heard)); return me.close(1000, "ended"); }
    let count = 0;
    for (const c of this.getConnections<Who>()) {
      if (c.id === me.id || c.state?.full) continue;
      if (this.#asleep(c)) { c.close(1001); this.#gone(c); } else count++;
    }
    if (refused || count >= FULL) {
      if (!refused) this.#leave(me.id, home);
      me.setState({ full: true });
      me.send(JSON.stringify({ t: "full" } satisfies Heard));
      return me.close(1000, "full");
    }
    me.setState({ home });
    const people = [...this.getConnections<Who>()].flatMap((c) => (c.id !== me.id && c.state?.avatar && c.state.at ? [{ id: c.id, avatar: c.state.avatar, name: c.state.name, at: c.state.at, ...(c.state.on && { on: c.state.on, seat: c.state.seat }) }] : []));
    me.send(JSON.stringify({ t: "hello", me: me.id, ...(stay && { stay }), people } satisfies Heard));
  }

  onMessage(me: Connection<Who>, text: unknown) {
    let allow = this.#limits.get(me.id);
    if (!allow) this.#limits.set(me.id, allow = limits());
    const said = read(text), may = allow(said?.t ?? null, Date.now());
    if (may === "flood") return me.close(FLOOD, "flood");
    if (may === "skip" || !said) return;
    const who = me.state ?? {};
    if (who.full) return;
    if (said.t === "join") { if (!who.avatar) me.setState({ ...who, avatar: said.avatar, name: said.name, ...(said.ride && { key: said.ride.key, drives: said.ride.drives }) }); return; }
    if (!who.avatar) return;
    // Anybody in a private room can invite someone, as with a link to a call.
    if (said.t === "pass") { if (hidden(this.name)) this.ctx.waitUntil(this.env.Door.get(this.env.Door.idFromName(`r:${this.name.split("~")[1]}`)).invite(said.pass)); return; }
    if (said.t === "at") {
      me.setState({ ...who, at: said.at });
      this.#tell({ t: "at", id: me.id, at: said.at, ...(!who.at && { avatar: who.avatar, name: who.name }) }, me);
      if (!who.at) this.#count();
      // Whoever changes what they ride keeps everybody who still has a seat. On foot, nobody has.
      if (who.at && who.at[5] !== said.at[5]) this.#shift(me.id, roomOn(said.at));
      // People who came from the last map on one ride sit together again.
      if (!who.at && who.key) this.#together(who.key);
    }
    else if (said.t === "emoji") { if (who.at) this.#tell({ t: "emoji", id: me.id, n: said.n }, me); }
    else if (who.at) this.#ride(me, said);
  }

  /** Everybody on someone's ride. */
  #riders(driver: string) { return [...this.getConnections<Who>()].filter((c) => c.state?.on === driver); }
  #off(c: Connection<Who>) { const { on: _, seat: __, key: ___, drives: ____, ...rest } = c.state ?? {}; c.setState(rest); this.broadcast(JSON.stringify({ t: "on", id: c.id } satisfies Heard)); }
  /** Finds everybody on a ride their seat on the next one, and lets off whoever no longer fits. */
  #shift(driver: string, room: number) {
    const riders = this.#riders(driver), seats = reseat(riders.map((c) => c.state?.seat ?? 1), room);
    riders.forEach((c, i) => {
      const seat = seats[i];
      if (seat === null) return this.#off(c);
      if (seat === c.state?.seat) return;
      c.setState({ ...c.state, seat });
      this.broadcast(JSON.stringify({ t: "on", id: c.id, on: driver, seat } satisfies Heard));
    });
  }
  /** Puts someone on a ride, if there is a free seat and both are free to. */
  #on(rider: Connection<Who>, driver: Connection<Who>) {
    const r = rider.state ?? {}, d = driver.state ?? {};
    if (!r.at || !d.at || r.on || d.on || rider.id === driver.id || this.#riders(rider.id).length) return false;
    const taken = new Set(this.#riders(driver.id).map((c) => c.state?.seat)), seats = roomOn(d.at);
    let seat = 1;
    while (taken.has(seat)) seat++;
    if (seat > seats) return false;
    const key = d.key ?? ticket();
    driver.setState({ ...d, key, drives: true });
    rider.setState({ ...r, on: driver.id, seat, key, drives: false, ask: undefined });
    for (const c of [driver, rider]) c.send(JSON.stringify({ t: "key", key } satisfies Heard));
    this.broadcast(JSON.stringify({ t: "on", id: rider.id, on: driver.id, seat } satisfies Heard));
    return true;
  }
  #together(key: string) {
    const all = [...this.getConnections<Who>()].filter((c) => c.state?.key === key && c.state.at), driver = all.find((c) => c.state?.drives);
    if (driver) for (const c of all) if (!c.state?.drives && !c.state?.on) this.#on(c, driver);
  }
  /** Asking, offering, answering and getting off. Both must want it, and either can end it. */
  #ride(me: Connection<Who>, said: Extract<Said, { t: "ride" }>) {
    const who = me.state ?? {};
    if (said.do === "off") {
      if (who.on) return this.#off(me);
      for (const c of this.#riders(me.id)) if (!said.to || said.to === c.id) this.#off(c);
      return;
    }
    if (said.do === "go") { for (const c of this.#riders(me.id)) c.send(JSON.stringify({ t: "ride", do: "go", id: me.id, map: said.map } satisfies Heard)); return; }
    const other = said.to === me.id ? undefined : this.getConnection<Who>(said.to), them = other?.state;
    if (!other || !them?.at || them.full || !who.at) return;
    if (said.do === "ask" || said.do === "offer") {
      const driver = said.do === "ask" ? them : who, rider = said.do === "ask" ? who : them, driverId = said.do === "ask" ? other.id : me.id;
      if (driver.on || rider.on || apart(who.at, them.at) > NEAR || this.#riders(driverId).length >= roomOn(driver.at!) || this.#riders(said.do === "ask" ? me.id : other.id).length) return;
      me.setState({ ...who, ask: { to: other.id, do: said.do, since: Date.now() } });
      other.send(JSON.stringify({ t: "ride", do: said.do, id: me.id } satisfies Heard));
    } else if (said.do === "yes") {
      const asked = them.ask;
      if (!asked || asked.to !== me.id || Date.now() - asked.since > PATIENCE || apart(who.at, them.at) > NEAR) return;
      other.setState({ ...them, ask: undefined });
      if (asked.do === "ask") this.#on(other, me); else this.#on(me, other);
    } else {
      // Saying no, or taking a question back.
      if (them.ask?.to === me.id) other.setState({ ...them, ask: undefined });
      else if (who.ask?.to === other.id) me.setState({ ...who, ask: undefined });
      else return;
      other.send(JSON.stringify({ t: "ride", do: "no", id: me.id } satisfies Heard));
    }
  }

  onClose(me: Connection<Who>) { this.#gone(me); }
  onError(me: Connection<Who>) { this.#gone(me); }

  /** How many people others can see here now. */
  here(except?: string) { return [...this.getConnections<Who>()].filter((c) => c.id !== except && c.state?.at && !this.#asleep(c)).length; }
  #count(except?: string) { if (hidden(this.name)) return; this.ctx.waitUntil(this.env.Board.get(this.env.Board.idFromName("all")).set(this.name, this.here(except))); }
  /** Whether someone is still here. Their door asks. */
  holds(id: string) { const c = this.getConnection<Who>(id); return Boolean(c && !c.state?.full && !this.#asleep(c)); }
  /** Someone whose computer went to sleep never said goodbye. */
  #asleep(c: Connection<Who>) { const heard = this.ctx.getWebSocketAutoResponseTimestamp(c)?.getTime(); return heard !== undefined && Date.now() - heard > QUIET; }
  #leave(id: string, home: string) { for (const door of home.split(",").filter(Boolean)) this.ctx.waitUntil(this.env.Door.get(this.env.Door.idFromName(door)).leave(id)); }
  #gone(who: Connection<Who>) {
    this.#limits.delete(who.id);
    if (who.state?.home) this.#leave(who.id, who.state.home);
    // Whoever was on their ride stands where they were.
    for (const c of this.#riders(who.id)) if (c.id !== who.id) this.#off(c);
    if (who.state?.at) { this.#tell({ t: "gone", id: who.id }, who); this.#count(who.id); }
  }
  #tell(what: Heard, except: Connection) { this.broadcast(JSON.stringify(what), [except.id]); }
}

/** A code made from a text: the first bytes of its SHA-256, in hex. */
const codeOf = async (text: string, bytes: number) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].slice(0, bytes).map((b) => b.toString(16).padStart(2, "0")).join("");

export default {
  async fetch(request, env) {
    const { pathname, search } = new URL(request.url), room = roomIn(pathname);
    // The site asks how many people roam each map, about twice a minute for everybody together.
    if (pathname === "/" && request.method === "GET") return Response.json({ people: await env.Board.get(env.Board.idFromName("all")).all() });
    if (!room) return new Response("Not found", { status: 404 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("Not found", { status: 404 });
    if (!env.ORIGINS.split(",").includes(request.headers.get("Origin") ?? "")) return new Response("Not allowed", { status: 403 });
    const home = homeOf(request.headers.get("CF-Connecting-IP") ?? ""), { success } = await env.JOINS.limit({ key: home });
    if (!success) return new Response("Too many", { status: 429 });
    // Only what is needed to connect goes on to the room: no address, no id that a browser chose.
    const headers = new Headers();
    for (const [k, v] of request.headers) if (k === "upgrade" || k === "connection" || k.startsWith("sec-websocket-")) headers.set(k, v);
    // A private room opens for its owner, for an invitation that is still good, and for whoever came in with one before.
    if (hidden(room)) {
      const name = room.split("~")[1], { k, p, s } = keysIn(search), keeper = env.Door.get(env.Door.idFromName(`r:${name}`));
      const stay = k && (await roomFor(k)) === name ? "" : s && (await keeper.back(s)) ? "" : p ? await keeper.admit(p) : null;
      if (stay === null) { headers.set(ENDED, "1"); return (await getServerByName(env.Room, room)).fetch(new Request(`https://room/?_pk=${crypto.randomUUID()}`, { headers })); }
      if (stay) headers.set(STAY, stay);
    }
    const device = deviceIn(search), id = crypto.randomUUID();
    // A browser's door comes first, so that one browser with many windows doesn't use up the places of its address. A browser that sent no id of its own is counted with its address only.
    const doors: [name: string, most: number][] = [...(device ? [[`d:${await codeOf(device, 8)}`, EACH] as [string, number]] : []), [await codeOf(home, 3), CROWD]];
    const through: string[] = [];
    for (const [name, most] of doors) { if (await env.Door.get(env.Door.idFromName(name)).enter(id, room, most)) through.push(name); else break; }
    if (through.length < doors.length) { await Promise.all(through.map((name) => env.Door.get(env.Door.idFromName(name)).leave(id))); headers.set(REFUSED, "1"); }
    else headers.set(HOME, through.join(","));
    return (await getServerByName(env.Room, room)).fetch(new Request(`https://room/?_pk=${id}`, { headers }));
  },
} satisfies ExportedHandler<Env>;
