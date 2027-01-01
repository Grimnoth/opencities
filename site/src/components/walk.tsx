"use client";
import type { Life } from "./scene";
import { useHere } from "./here";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isGear, isRide, type Landmark, type PaintName, PAINTS, type View, type Way, WAYS } from "opencities/engine";
import { type CityView, type Drop, type Options, neighborsOf, type Region, regions, type ShopCard, type Shown } from "opencities/engine";
import { fullName, type Listed } from "@/lib/brand";
import { KINDS } from "@/lib/kind";
import { type Key, localeOf, unitsOf } from "@/lib/language";
import { track } from "@/lib/analytics";
import { type Close, goLive, type Invited, inviteLink, leaveRoom, LIVE, type Live, type Person, rememberLive, type Rides, roomNow, wantsLive } from "@/lib/live";
import { EMOJI, OUTFITS, PEOPLE } from "opencities-live/rules";
import { closes, picked } from "@/lib/roaming";
import type { Step } from "./guide";
import { Hours, useOpen } from "./hours";
import { CAMERA, PhotoTools } from "./photo";
import { BAR, Down, ICON, Named } from "./bar";
import { Back, useText } from "./text";

const KEY = "opencities-avatar", NAME = "opencities-name-number", NAMELESS = "none", HIDDEN = "opencities-show-names", FOLDER = "/avatars", CAR = "/drive/car.bin", PEDESTRIANS = "/drive/people.bin";
type Outfit = (typeof OUTFITS)[number];
/** People come in the hoodie, so only the other outfits are named. */
const nameOf = (person: string, outfit: Outfit) => (outfit === "hoodie" ? person : `${person}+${outfit}`);
/** The avatar that someone chose on this device, or null before they have. */
const chosen = (): { person: string; outfit: Outfit } | null => {
  try { const [p, o] = (localStorage.getItem(KEY) ?? "").split("+"); return PEOPLE.includes(p) ? { person: p, outfit: OUTFITS.find((x) => x === o) ?? "hoodie" } : null; } catch { return null; /* storage is blocked */ }
};
/** Who a first-time visitor starts as, in the button and in the choice of an avatar. */
const FIRST = { person: PEOPLE[0], outfit: "hero" as Outfit };
const look = (person: string, outfit: Outfit) => `${FOLDER}/looks/${nameOf(person, outfit).replace("+", "-")}.webp`;
type Walker = Awaited<ReturnType<CityView["explore"]>>;
const KEYS: Record<string, string> = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "fast", ShiftRight: "fast" };
const SKI = "M15 3.500a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200ZM13.500 8l-4 3 3.500 2.500-2 4M9.500 11 6 10M13.500 8l1.500 4 3 .500M3 17.500l14 3.500c1.500.400 3-.200 3.500-1.500";
const EYE = "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";
const HOVER = "M6.500 6a2 2 0 0 1 4 0v8h-4ZM13.500 6a2 2 0 0 1 4 0v8h-4ZM10.500 9h3M8.500 17v3.500M15.500 17v3.500";
const CROSS = "M6 6l12 12M18 6 6 18";
/** The headset on the VR button. */
export const VR = "M4.500 7h15A1.500 1.500 0 0 1 21 8.500v7a1.500 1.500 0 0 1-1.500 1.500h-4l-2-2.500h-3L8.500 17h-4A1.500 1.500 0 0 1 3 15.500v-7A1.500 1.500 0 0 1 4.500 7ZM7 11h2.500M14.500 11H17";
/** A small drawing of each way to get around. */
const DRAWN: Record<Way, string> = {
  walk: "M13 3.200a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200ZM8 12l1.500-3.500L12.500 8l2 3 3 1.200M12 8.500l-1 5.500 3 2.500 1 4.500M11 14l-1 3.500L7.500 21",
  coupe: "M4 12.500 6 7.500h9l4 5M3 12.500h17.500V17H3ZM7 17v1.700M17 17v1.700M6.500 14.700h.01M17.500 14.700h.01",
  bike: "M7 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm16 1a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0ZM4 16l5-5 2 6h6l2-5 1.7 5M8 8l3 9M6 8h3m2 9V6h2m.5 8h3l1-4h-5Z",
  carpet: "M2.500 11 17 7.500l4.500 4.500L7 15.500ZM2.500 11v1.800M4.800 13.200V15M7 15.500v1.800M17 7.500v-1.800M19.200 9.700V7.900M21.500 12v-1.800M8 11.800l8-2",
  duck: "M7.500 8.500a3 3 0 1 1 5.800 1c-.300.800-.800 1.500-1.300 2h4.500c2 0 3.500-1 4-2.500.500 5-2.500 9-8 9-5 0-8.500-2.500-8.500-6 1.200.800 2.400 1 3.500.700ZM13.300 8l2.700.700-2.900 1M10 7.700h.01",
  tub: "M2.500 11h19v1.500a5.500 5.500 0 0 1-5.500 5.500H8a5.500 5.500 0 0 1-5.500-5.500ZM7 18l-1 2.500M17 18l1 2.500M6 11V6.500a2 2 0 0 1 4 0M13 7.500h.01M16 5.500h.01M17.500 8.500h.01",
  cloud: "M7 18.500a4.200 4.200 0 0 1-.600-8.360 5.600 5.600 0 0 1 10.800-.940A4.700 4.700 0 0 1 17 18.500Z",
};

/** Roaming can start before the region list arrives. */
function findRegions(signal: AbortSignal, found: (areas: Region[]) => void) {
  const delays = [600, 1500, 3500];
  let tries = 0, loading = false, timer: ReturnType<typeof setTimeout> | undefined;
  const load = async () => {
    if (loading || signal.aborted || !navigator.onLine) return;
    clearTimeout(timer);
    loading = true;
    const attempt = new AbortController(), abort = () => attempt.abort();
    signal.addEventListener("abort", abort, { once: true });
    const deadline = setTimeout(abort, 4000);
    const areas = await fetch("/places/regions.json", { signal: attempt.signal, cache: "no-cache" })
      .then((r) => r.ok ? r.json() : null).catch(() => null);
    clearTimeout(deadline);
    signal.removeEventListener("abort", abort);
    loading = false;
    if (signal.aborted) return;
    if (Array.isArray(areas)) { stop(); found(areas); }
    else if (tries < delays.length) timer = setTimeout(load, delays[tries++]);
  };
  const online = () => { tries = 0; void load(); };
  const stop = () => {
    clearTimeout(timer);
    removeEventListener("online", online);
    signal.removeEventListener("abort", stop);
  };
  addEventListener("online", online);
  signal.addEventListener("abort", stop, { once: true });
  void load();
}

/** The first button in the row goes in and out of the city, so both look alike and stand in the same spot. */
const SWITCH = `${BAR} w-full justify-center glass rounded-lg select-none`;
/** The way back to the map. */
export const MapButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useText();
  return (
    <button onClick={onClick} onMouseDown={(e) => e.preventDefault()} className={SWITCH}>
      <Named icon={<svg className={`${ICON} rtl:-scale-x-100`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 12H4M10.500 5.500 4 12l6.500 6.500" /></svg>}><span className="truncate max-sm:sr-only">{t("walk.leave")}</span></Named>
    </button>
  );
};

/** How far the figure hangs above a finger, so the spot under it stays in sight. */
const LIFT = 44;
/** The way in, on the map itself, so it shows whatever the panel does. It is as tall as the buttons beside it. A phone gets a shorter name for it. The figure in it can be dragged onto the map, to land right there. A click lands where a ring shows while the mouse is on the button. */
export const WalkButton = ({ id, place, city, ready, onClick, onDrop, onDrag }: { id: string; place: string; city: RefObject<CityView | null>; ready: boolean; onClick: () => void; onDrop: (to: Drop) => void; onDrag: () => void }) => {
  const { t, count } = useText(), people = useHere().places[id] ?? 0, others = people > 0 ? count("walk.with", people) : "";
  const [who, setWho] = useState<string | null>(null), button = useRef<HTMLButtonElement>(null);
  // The picture waits for the city, so it never slows one down.
  useEffect(() => { if (ready) { const a = chosen() ?? FIRST; setWho(look(a.person, a.outfit)); } }, [ready]);
  /** Where the figure hangs while someone drags it. `lands` is off where nobody can land, and `home` is on while it goes back to the button. */
  const [held, setHeld] = useState<{ x: number; y: number; lands: boolean; home?: boolean } | null>(null);
  const press = useRef<{ x: number; y: number; id: number; lift: number; on: boolean } | null>(null), dragged = useRef(false), turn = useRef(0), frame = useRef(0);
  const ring = (to?: "middle") => { void city.current?.landing(to).catch(() => {}); };
  /** Shows the spot under the figure, once for each picture at most. */
  const follow = (x: number, y: number) => {
    setHeld((h) => ({ x, y, lands: h?.lands ?? true }));
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(async () => {
      const now = ++turn.current, spot = await city.current?.landing({ x, y }).catch(() => null);
      if (now === turn.current && press.current?.on) setHeld((h) => h && { ...h, lands: Boolean(spot) });
    });
  };
  const stop = () => {
    const was = press.current?.on;
    press.current = null; turn.current++; cancelAnimationFrame(frame.current);
    if (!was) return;
    ring();
    const r = button.current?.getBoundingClientRect();
    if (!r || matchMedia("(prefers-reduced-motion: reduce)").matches) return setHeld(null);
    setHeld({ x: r.left + 26, y: r.bottom - 4, lands: false, home: true });
    setTimeout(() => setHeld((h) => (h?.home ? null : h)), 260);
  };
  const stopNow = useRef(stop);
  stopNow.current = stop;
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && press.current?.on) { e.preventDefault(); e.stopPropagation(); stopNow.current(); } };
    addEventListener("keydown", key, true);
    return () => { removeEventListener("keydown", key, true); cancelAnimationFrame(frame.current); turn.current++; };
  }, []);
  const over = (e: React.PointerEvent) => { const r = button.current!.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  const drop = async (e: React.PointerEvent) => {
    const p = press.current;
    if (!p?.on) { press.current = null; return; }
    if (over(e)) return stop();
    cancelAnimationFrame(frame.current);
    const now = ++turn.current, spot = await city.current?.landing({ x: e.clientX, y: e.clientY - p.lift }).catch(() => null);
    if (now !== turn.current) return;
    if (!spot) return stop();
    press.current = null;
    setHeld(null);
    onDrop(spot);
  };
  return (
    <button ref={button} onMouseDown={(e) => e.preventDefault()} aria-label={`${t("walk.in", { place })}${others && `, ${others}`}`} className={`${SWITCH} group/roam relative touch-none [-webkit-touch-callout:none] ${ready ? "cursor-grab" : ""}`}
      // A drag ends with a click too, which isn't one. The keyboard's clicks count 0.
      onClick={(e) => { if (dragged.current && e.detail) { dragged.current = false; return; } dragged.current = false; ring(); onClick(); }}
      onPointerDown={(e) => { dragged.current = false; if (!ready || e.button || press.current) return; press.current = { x: e.clientX, y: e.clientY, id: e.pointerId, lift: e.pointerType === "mouse" ? 0 : LIFT, on: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        if (!p.on) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return; p.on = dragged.current = true; onDrag(); }
        follow(e.clientX, e.clientY - p.lift);
      }}
      onPointerUp={(e) => { if (press.current?.id === e.pointerId) void drop(e); }} onPointerCancel={stop}
      onPointerEnter={(e) => { if (ready && e.pointerType === "mouse" && !e.buttons) ring("middle"); }} onPointerLeave={() => { if (!press.current) ring(); }}
      onFocus={(e) => { if (ready && e.currentTarget.matches(":focus-visible")) ring("middle"); }} onBlur={() => { if (!press.current?.on) ring(); }}>
      {held && who && createPortal(<img src={who} alt="" width={480} height={800} draggable={false} className={`pointer-events-none fixed z-60 h-24 w-auto max-w-none origin-bottom -translate-x-1/2 -translate-y-[97%] drop-shadow-lg ${held.home ? "scale-50 transition-all duration-250" : ""} ${held.lands || held.home ? "" : "opacity-50 grayscale"}`} style={{ left: held.x, top: held.y }} />, document.body)}
      <Named icon={who ? <span className={ICON}><img src={who} alt="" width={480} height={800} draggable={false} className={`absolute -bottom-0.5 -ms-1 h-12 w-auto max-w-none transition-transform group-hover/roam:scale-110 motion-reduce:transition-none sm:-ms-1 ${held ? "opacity-20" : ""}`} /></span> : <svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={DRAWN.walk} /></svg>}><span className="truncate lg:hidden">{t("walk.short")}</span><span className="truncate max-lg:hidden">{t("walk")}</span></Named>
      {others && <span className="truncate text-[13px] font-medium text-black/65 max-xl:hidden">{others}</span>}
    </button>
  );
};

/** What someone rides, kept for the next city. */
export type Ridden = { way: Way; coat: PaintName };
/** Goes to another city from the map on the screen, with the ride and everybody on it. `go` says whether they got there, and `stay` calls it off. */
export type Voyage = { ready: () => boolean; go: (id: string) => Promise<boolean>; /** To a spot on another map. */ to: (at: [lat: number, lon: number]) => Promise<boolean>; stay: () => void };

/** Choosing a person and an outfit, then walking around the city as them. */
export function Walk({ onPhoto, places, found, area: areaId, box, layer, listen, dress, onCross, city, ready, step, reading, guided, stop, headset, vrSlot, barSlot, life, onArriving, onAir, onWorn, onJump, onClose, onStep, onSwap, arrive, drop, again, intoVr, mingles, ridden, voyage, paused, full: filled, onFull, snowy }: { /** What fills the streets, and how the simulated people are doing. */ life: Pick<Life, "people" | "animals">; onArriving: (state: Life["arriving"]) => void; /** The weather is set to snow. */ snowy: boolean; /** The camera circles them to take a picture, so the page puts everything else away. */ onPhoto: (on: boolean) => void; /** A shop someone searched for, whose page opens when they get there. */ found: ShopCard | null; /** What they rode in the last city. */ ridden: RefObject<Ridden | null>; /** How the page takes them to another city. */ voyage: RefObject<Voyage | null>; /** The list of cities or the globe covers the city. */ paused: boolean; /** Whether the city fills the screen, and how to end that. */ full: boolean; onFull: () => void; /** They pressed the headset button on the map: no avatar to choose, and VR as soon as the city is ready. */ intoVr: boolean; /** They were roaming already, and go on in another city as they are. */ again: boolean; /** Whether they are in Public, for the next city. */ mingles: RefObject<boolean | null>; /** Someone opened an invitation, and starts where it leads, right away. */ arrive?: Invited | null; /** The spot on the map where the figure was dropped. */ drop?: Drop | null; /** Which of the first hints is showing, so the usual one stays away. */ guided?: Step | null; /** Someone jumped. */ onJump?: () => void; /** Whether a headset can show the city, and the keys of the pretend one. */ headset: { ready: boolean; keys: string | null }; /** Where the view and VR buttons go among the small buttons. */ vrSlot: HTMLElement | null; /** The end of the row over the map. */ barSlot: HTMLElement | null; /** Whether someone wears a headset. */ onWorn: (on: boolean) => void; /** The tour starts here, right away, with the avatar someone had last. */ stop?: Landmark | null; /** Goes back to choose another avatar. */ onSwap: () => void; /** Whether someone is in the air: hovering, flying or high up. */ onAir: (up: boolean) => void; places: Listed[]; /** The map someone is in now. */ area: string; /** What the maps are stacked in, and the one on the screen. */ box: RefObject<HTMLDivElement | null>; layer: RefObject<{ node: HTMLElement; remove: () => void } | null>; listen: (node: HTMLElement) => Partial<Options>; dress: (view: CityView) => void; onCross: (to: Region, shown: Shown) => void; city: RefObject<CityView | null>; ready: boolean; step: "pick" | "walk"; /** A building is chosen, so Escape closes it first. */ reading: boolean; onClose: () => void; onStep: (to: "walk" | null) => void }) {
  /** The city they are in. Between two cities there is none. */
  const at = places.find((p) => p.id === areaId);
  const { t, count } = useText(), [person, setPerson] = useState(FIRST.person), [outfit, setOutfit] = useState<Outfit>(FIRST.outfit), /** Someone who chose an avatar before goes straight in as that one. */ [returning] = useState(() => chosen() !== null), [state, setState] = useState<"idle" | "loading" | "failed">("idle"), [help, setHelp] = useState(true), [known, setKnown] = useState(false);
  const [way, setWay] = useState<Way>("walk"), [coat, setCoat] = useState<PaintName>("red"), latest = useRef(0), wish = useRef({ way, coat });
  wish.current = { way, coat };
  const [driving, setDriving] = useState(false), [hovering, setHovering] = useState(false), [high, setHigh] = useState(false), [diving, setDiving] = useState(false), [car, setCar] = useState<"idle" | "loading" | "failed">("idle");
  /** Skiing is for parks under snow. `run` is what the readout shows. */
  const canSki = snowy && at?.kind === "park";
  const [skiing, setSkiing] = useState(false), [run, setRun] = useState({ kmh: 0, meters: 0, out: false });
  const [vr, setVr] = useState<"none" | "ready" | "loading" | "on" | "failed" | "ask">("none"), vrNow = useRef(vr);
  vrNow.current = vr;
  /** The pretend headset has keys instead of controllers, so it brings its own list. */
  const vrHelp = headset.keys ?? t("walk.vr.help");
  const wornNow = useRef(onWorn), worn = vr === "on";
  wornNow.current = onWorn;
  useEffect(() => { wornNow.current(worn); return () => wornNow.current(false); }, [worn]);
  /** How they are seen: from behind, through their eyes, or circled for a picture. */
  const [view, setView] = useState<View>("behind"), viewNow = useRef(view), photo = view === "orbit";
  viewNow.current = view;
  /** Inside a building. `room` moves them there, and `door` is the building they are close to in the city. */
  const [floating, setFloating] = useState(false), [indoors, setIndoors] = useState(false), room = useRef<Awaited<ReturnType<CityView["enter"]>>>(null);
  const [door, setDoor] = useState<ReturnType<CityView["door"]>>(null), [entering, setEntering] = useState<"idle" | "loading" | "failed">("idle");
  /** Whoever the keys and fingers move: the person inside, or the one in the city. */
  const mover = () => room.current ?? me.current;
  const photoNow = useRef(onPhoto);
  photoNow.current = onPhoto;
  // Indoors, as in photo mode, the page around the city steps aside.
  useEffect(() => { photoNow.current(photo || indoors); return () => photoNow.current(false); }, [photo, indoors]);
  useEffect(() => {
    if (step !== "walk" || indoors) return;
    const look = setInterval(() => setDoor(city.current?.door() ?? null), 400);
    return () => { clearInterval(look); setDoor(null); };
  }, [step, indoors, city]);
  const [big, setBig] = useState(false);
  /** The list of ways to get around is open. */
  const [tray, setTray] = useState(false);
  const [shop, setShop] = useState<ShopCard | null>(null);
  useEffect(() => { if (found) setShop(found); }, [found]);
  /** The number of the name someone chose, or null. Every language has its own list, in the same order, so others read it in theirs. */
  const names = useMemo(() => t("walk.names").split("|"), [t]), [title, setTitle] = useState<number | null>(null), called = useRef("");
  called.current = title === null ? "" : names[title] ?? "";
  /** Whether names show on this screen. Others see theirs as before. */
  const [named, setNamed] = useState(true), naming = useRef(true);
  naming.current = named;
  const showNames = (on: boolean) => { setNamed(on); me.current?.names(on); try { if (on) localStorage.removeItem(HIDDEN); else localStorage.setItem(HIDDEN, "off"); } catch { /* storage is blocked */ } };
  /** Simulated people on the streets. Nobody gets them, or loads them, without turning them on. The switches for them and for the animals are in the panel for the view. */
  const bustle = useRef(life.people), wild = useRef(life.animals), arriving = useRef(onArriving);
  arriving.current = onArriving;
  const populate = async (walker: Walker) => {
    if (!walker) return;
    arriving.current(bustle.current ? "loading" : "idle");
    let now: "idle" | "failed" = "idle";
    try { await walker.people(bustle.current ? PEDESTRIANS : null); } catch (error) { console.error(error); now = "failed"; }
    if (me.current === walker) arriving.current(now);
  };
  useEffect(() => { bustle.current = life.people; void populate(me.current); }, [life.people]);
  useEffect(() => () => arriving.current("idle"), []);
  useEffect(() => { wild.current = life.animals; me.current?.animals(life.animals); }, [life.animals]);
  /** Other people here: the connection, whether someone wants it, how many are here, and the list of emoji. */
  const live = useRef<Live | null>(null), [social, setSocial] = useState(true), [here, setHere] = useState<number | null>(null), [full, setFull] = useState(false), [emoji, setEmoji] = useState(false), [crowd, setCrowd] = useState(false), standing = useRef(areaId);
  if (step === "walk") { mingles.current = social; ridden.current = { way, coat }; }
  /** Choosing another avatar while roaming. Holds what they wear now, in case they change their mind. */
  const [dressing, setDressing] = useState<{ person: string; outfit: Outfit; title: number | null } | null>(null), pausedNow = useRef(paused);
  pausedNow.current = paused || dressing !== null;
  const undress = () => { if (dressing) { setPerson(dressing.person); setOutfit(dressing.outfit); setTitle(dressing.title); } setDressing(null); };
  const keepAvatar = (picked = true) => { try { if (picked) localStorage.setItem(KEY, nameOf(person, outfit)); localStorage.setItem(NAME, title === null ? NAMELESS : String(title)); } catch { /* storage is blocked */ } };
  /** Rides with other people: what is going on, and who is close enough to ask. */
  const [ride, setRide] = useState<Rides>({ aboard: null, riders: 0, asked: null, waiting: null }), [close, setClose] = useState<Close | null>(null), follow = useRef<(map: string) => void>(() => {});
  /** Public is the room that everybody shares. Private is a room of one's own, for whoever has its link. */
  const meeting = useRef(0), [lapsed, setLapsed] = useState(false);
  const meet = async (open = social) => {
    const turn = ++meeting.current, room = open ? null : await roomNow().catch(() => null), view = city.current;
    if (turn !== meeting.current || !LIVE || !view || !me.current || (!open && !room)) return;
    live.current?.stop(); setRide({ aboard: null, riders: 0, asked: null, waiting: null }); setClose(null);
    live.current = goLive({ view, place: standing.current, room, avatar: nameOf(person, outfit), name: title, names, car: CAR, count: (n) => { setFull(n === "full"); setHere(n === "full" ? null : n); }, rides: setRide, follow: (map) => follow.current(map),
      // The invitation was older than 10 minutes, so they roam with everybody instead.
      ended: () => { leaveRoom(); setLapsed(true); setTimeout(() => setLapsed(false), 6000); setSocial(true); void meet(true); } });
  };
  const mingle = () => { const on = !social; setSocial(on); rememberLive(on); setFull(false); setEmoji(false); void meet(on); };
  /** Goes to someone else here, from their dot on the map or from the list. */
  const join = async (id: string) => { if (room.current || entering === "loading" || !(await live.current?.go(id))) return; setCrowd(false); setBig(false); setShop(null); area.current?.focus({ preventScroll: true }); };
  useEffect(() => {
    if (step !== "walk") return;
    const look = setInterval(() => { const next = live.current?.close()[0] ?? null; setClose((had) => (had?.id === next?.id && had?.ask === next?.ask && had?.offer === next?.offer ? had : next)); }, 700);
    return () => clearInterval(look);
  }, [step]);
  /** The link that brings a friend right here. It is copied right away, or shown where the browser doesn't allow that. */
  const [shared, setShared] = useState<{ link: string; copied: boolean; brief: boolean; at: number } | null>(null);
  useEffect(() => { if (!shared?.copied) return; const away = setTimeout(() => setShared(null), 9000); return () => clearTimeout(away); }, [shared]);
  const invite = async () => {
    const p = city.current?.pass();
    if (!p) return;
    const room = social ? null : live.current?.invite();
    // Not connected to the private room right now, so there is nothing to invite anyone to.
    if (!social && !room) return;
    const link = inviteLink(`${location.origin}${location.pathname}`, { at: p.at, y: p.y, facing: p.yaw }, room ?? null);
    let copied = true;
    try { await navigator.clipboard.writeText(link); } catch { copied = false; }
    setCrowd(false);
    setShared({ link, copied, brief: !social, at: performance.now() });
    area.current?.focus({ preventScroll: true });
  };
  const say = (n: number) => { live.current?.say(n); setEmoji(false); area.current?.focus({ preventScroll: true }); };
  /** Puts the camera somewhere else. For a picture, whatever was open is closed. */
  const see = (to: View) => {
    const who = mover();
    if (!who) return;
    who.setView(to);
    viewNow.current = to;
    setView(to);
    if (to === "orbit") { setTray(false); setEmoji(false); setCrowd(false); setShop(null); setBig(false); setShared(null); setHelp(false); onClose(); }
    area.current?.focus({ preventScroll: true });
  };
  /** The view to go back to after taking pictures. */
  const beforePhoto = useRef<View>("behind");
  const takePhoto = () => { if (viewNow.current === "orbit") return see(beforePhoto.current); beforePhoto.current = viewNow.current; see("orbit"); };
  /** Through their eyes, or from behind. Pictures have a button of their own. */
  const turnView = () => { if (viewNow.current === "orbit") return takePhoto(); see(viewNow.current === "first" ? "behind" : "first"); };
  const goIn = async () => {
    const view = city.current;
    if (!door || !view || entering === "loading") return;
    setEntering("loading");
    try {
      const made = await view.enter(door.id, FOLDER, nameOf(person, outfit));
      setEntering("idle");
      if (!made) return;
      room.current = made;
      made.watch(setFloating);
      setFloating(false); setIndoors(true); setView("behind"); viewNow.current = "behind";
      setTray(false); setEmoji(false); setCrowd(false); setShop(null); setBig(false); setShared(null); setHelp(false); onClose();
    } catch (error) { console.error(error); setEntering("failed"); }
  };
  const goOut = () => {
    city.current?.exit();
    room.current = null;
    setIndoors(false); setView("behind"); viewNow.current = "behind";
    me.current?.setView("behind");
    area.current?.focus({ preventScroll: true });
  };
  const inside = useRef({ goOut, goIn: () => void goIn(), can: false });
  inside.current = { goOut, goIn: () => void goIn(), can: Boolean(door) && !driving && !hovering && !high && !ride.aboard };
  // Going in or out puts another layer over the picture, which takes the keys.
  useEffect(() => { area.current?.focus({ preventScroll: true }); }, [indoors]);
  /** Watches for the next city, and the map to leave when the roaming ends. */
  const next = useRef<ReturnType<typeof regions> | null>(null), left = useRef<(view: CityView) => void>(() => {});
  const listing = useRef<AbortController | null>(null);
  const [areas, setAreas] = useState<Region[]>([]);
  const me = useRef<Walker | null>(null), area = useRef<HTMLDivElement>(null), first = useRef<HTMLButtonElement>(null), done = useRef(onStep), air = useRef(onAir), jumped = useRef(onJump);
  done.current = onStep; air.current = onAir; jumped.current = onJump;
  /** Jumps, and says so only if it worked: nobody can while the map flies them somewhere. */
  const jump = () => { if (me.current?.jump()) jumped.current?.(); };
  useEffect(() => {
    const mine = chosen() ?? FIRST;
    setPerson(mine.person); setOutfit(mine.outfit);
    // A name from the list to begin with, unless they chose one, or chose none.
    let given: number | null = Math.floor(Math.random() * names.length);
    try { const n = localStorage.getItem(NAME); if (n === NAMELESS) given = null; else if (n !== null && names[Number(n)]) given = Number(n); /* Names were typed at first. */ localStorage.removeItem("opencities-name"); } catch { /* storage is blocked */ }
    setTitle(given);
    try { setNamed(localStorage.getItem(HIDDEN) !== "off"); } catch { /* storage is blocked */ }
    // An invitation says which room, for this visit only.
    setSocial(again && mingles.current !== null ? mingles.current : arrive ? !arrive.room : wantsLive());
    setKnown(true);
    let held = city.current;
    left.current = (view) => { held = view; };
    return () => { air.current(false); live.current?.stop(); live.current = null; listing.current?.abort(); me.current = null; next.current?.dispose(); next.current = null; held?.leave(); };
  }, [city]);

  useEffect(() => { if (ready && step === "pick") first.current?.focus({ preventScroll: true }); }, [ready, step]);

  /** `wearing` goes on into VR. */
  const start = async (wearing = false) => {
    const a = nameOf(person, outfit), request = new AbortController();
    listing.current?.abort();
    listing.current = request;
    setState("loading");
    // Whoever skipped the choice, as with an invitation, hasn't made one yet, so the button still offers it.
    keepAvatar(!quick || returning);
    // Reading it now, because walking starts on foot.
    const rode = again && !wearing ? ridden.current : null;
    try {
      const walker = await city.current?.explore(FOLDER, a, arrive?.at, 0, arrive ? undefined : stop ?? undefined, arrive ?? undefined, arrive || stop ? undefined : drop ?? undefined);
      if (request.signal.aborted) return;
      if (!walker) return setState("failed");
      me.current = walker;
      setView("behind"); viewNow.current = "behind"; room.current = null; setIndoors(false);
      // The city may have opened after this did, as with an invitation or another city, and it must be the one to leave.
      if (city.current) left.current(city.current);
      setWay("walk"); setTray(false); setCar("idle");
      const watch = (w: NonNullable<Walker>) => w.watch((now) => { setDriving(now.driving); setSkiing(now.skiing); setHovering(now.hovering); setHigh(now.high); setDiving(now.diving); air.current(now.hovering || now.high); });
      watch(walker);
      walker.name(called.current); walker.names(naming.current);
      if (bustle.current) void populate(walker);
      walker.animals(wild.current);
      standing.current = areaId;
      void meet();
      findRegions(request.signal, (areas) => {
        const view = city.current, here = layer.current;
        if (me.current !== walker) return;
        setAreas(areas);
        if (!view || !here || !areas.some((a) => a.id === areaId)) return;
        next.current = regions({
          areas, first: { id: areaId, node: here.node, view, walker, remove: here.remove }, holder: box.current!, base: "/places", folder: FOLDER, avatar: a, car: CAR,
          options: (_, node) => listen(node), prepare: dress,
          onCross: (to, shown) => { left.current(shown.view); const before = me.current; me.current = shown.walker; if (before !== shown.walker) void before?.people(null); if (bustle.current) void populate(shown.walker); shown.walker.animals(wild.current); watch(shown.walker); setShop(null); onCross(to, shown);
            shown.walker.setView(viewNow.current);
            shown.walker.name(called.current); shown.walker.names(naming.current);
            standing.current = to.id;
            live.current?.move(shown.view, to.id);
            // Something else was chosen in the moment of crossing.
            const got = shown.view.pass(), { way: w, coat: c } = wish.current;
            if (got && (got.way !== w || (w === "coupe" && got.coat !== c))) void shown.walker.use(w, c, CAR).catch(() => {});
          },
        });
      });
      done.current("walk");
      if (rode && rode.way !== "walk") void use(rode.way, rode.coat, true);
      if (wearing) void wear(true);
    } catch { if (!request.signal.aborted) setState("failed"); }
  };

  const quick = Boolean(stop || arrive || again || intoVr || returning) && state !== "failed", startNow = useRef(start);
  startNow.current = start;
  useEffect(() => { if (quick && ready && known && step === "pick" && state === "idle") void startNow.current(intoVr); }, [quick, ready, known, step, state]);

  /** Someone picked another city on the map, or a spot past the edge of this one. */
  const [going, setGoing] = useState(false), trip = useRef(0);
  const leave = async (at: [number, number], to?: string) => {
    const travel = next.current?.go(at, to), turn = ++trip.current;
    if (!travel) return;
    setGoing(true);
    const arrived = await travel;
    if (turn !== trip.current) return;
    setGoing(false);
    if (arrived) { setBig(false); if (!pausedNow.current) area.current?.focus({ preventScroll: true }); } else if (to) setCar("failed");
    return arrived;
  };
  useEffect(() => {
    voyage.current = {
      ready: () => next.current !== null && vrNow.current !== "on",
      go: async (id) => { setCar((c) => (c === "failed" ? "idle" : c)); const to = areas.find((a) => a.id === id); return to ? Boolean(await leave(to.center, id)) : false; },
      to: async (at) => Boolean(await leave(at)),
      stay: () => { trip.current++; setGoing(false); next.current?.stay(); },
    };
  });
  useEffect(() => () => { voyage.current = null; }, [voyage]);
  // Whoever drives went on to the next city, and their riders go there too. The server seats them together again.
  follow.current = (map) => { const to = areas.find((a) => a.id === map); if (to && standing.current !== map) void leave(to.center, map); };

  /** The headset button shows only where one is connected, or where the browser runs in one. */
  useEffect(() => { setVr((now) => (now === "loading" || now === "on" ? now : headset.ready ? "ready" : "none")); }, [headset.ready]);
  /** Browsers only allow VR shortly after a press. `late` says the city was loading since then, so a refusal shows a large button instead of an error. */
  const wear = async (late = false) => {
    if (vr === "on") return city.current?.unwear();
    setVr("loading");
    see("behind");
    try {
      const on = await city.current?.wear(vrHelp, () => setVr((now) => (now === "on" ? "ready" : now)));
      setVr(on ? "on" : late ? "ask" : "failed");
      // People wear a headset on foot.
      if (on) { latest.current++; setWay("walk"); setCar("idle"); setTray(false); setBig(false); setShop(null); }
    } catch (error) { if (!late) console.error(error); setVr(late ? "ask" : "failed"); }
  };

  /** Whatever someone picks, they are on it or flying with it right away. */
  const use = async (next: Way, paint = coat, /** They rode it already. */ still = false) => {
    const before = [way, coat] as const;
    setWay(next); setCoat(paint); setHelp(true); setCar(isRide(next) ? "loading" : "idle");
    if (next !== way && !still) track("way chosen", { way: next });
    const now = await picked(latest, async () => me.current?.use(next, paint, CAR), () => { setWay(before[0]); setCoat(before[1]); });
    if (now) setCar(now);
  };

  const ski = async () => {
    const before = way;
    setWay("walk"); setHelp(true); setCar("loading");
    // Without the skis, they are still on their ride.
    const now = await picked(latest, async () => { await me.current?.ski(true); area.current?.focus({ preventScroll: true }); }, () => setWay(before));
    if (now) setCar(now);
  };
  // The skis come off with the snow.
  useEffect(() => { if (skiing && !canSki) void me.current?.ski(false); }, [skiing, canSki]);
  useEffect(() => {
    if (!skiing) return;
    const read = () => { const now = me.current?.skiRun(); if (now) setRun({ kmh: Math.round(now.speed * 3.6), meters: Math.round(now.meters), out: now.out }); };
    read();
    const every = setInterval(read, 200);
    return () => clearInterval(every);
  }, [skiing]);

  useEffect(() => {
    const leave = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || vrNow.current === "on") return;
      if (step !== "walk") return done.current(null);
      escape.current();
    };
    addEventListener("keydown", leave);
    if (step !== "walk") return () => removeEventListener("keydown", leave);
    area.current?.focus({ preventScroll: true });
    const down = (e: KeyboardEvent) => {
      // The controllers move whoever wears a headset.
      if (e.metaKey || e.ctrlKey || e.altKey || vrNow.current === "on" || pausedNow.current) return;
      // The panel stays beside the city, and its search box needs its letters.
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
      // Space still presses a button someone has moved to.
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
      if (e.code === "KeyV") { e.preventDefault(); if (!e.repeat) eyes.current(); return; }
      if (e.code === "KeyP") { e.preventDefault(); if (!e.repeat) camera.current(); return; }
      // While the camera circles them, nothing moves them.
      if (viewNow.current === "orbit") return;
      if (room.current) {
        const once = { Space: () => room.current!.jump(), KeyH: () => room.current!.hover(), KeyG: () => room.current!.hover() }[e.code];
        if (once) { e.preventDefault(); if (!e.repeat) setFloating(once()); }
        if (KEYS[e.code]) { e.preventDefault(); room.current.held.add(KEYS[e.code]); if (KEYS[e.code] === "fast" && !e.repeat) room.current.dive(true); }
        return;
      }
      // A focused button already answers to Enter.
      if (e.code === "Enter" && inside.current.can && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (!e.repeat) inside.current.goIn(); return; }
      const once = { Space: jump, KeyH: () => me.current?.hover(), /* Its key before it was called Hover. */ KeyG: () => me.current?.hover(), KeyF: () => { setEmoji(false); setTray((o) => !o); }, ...(live.current && { KeyE: () => { setTray(false); setEmoji((o) => !o); } }) }[e.code];
      const quick = /^Digit([1-8])$/.exec(e.code);
      if (quick && live.current) { e.preventDefault(); if (!e.repeat) { live.current.say(Number(quick[1]) - 1); setEmoji(false); } }
      if (once) { e.preventDefault(); if (!e.repeat) once(); }
      if (KEYS[e.code]) { e.preventDefault(); me.current?.held.add(KEYS[e.code]); if (KEYS[e.code] === "fast" && !e.repeat) me.current?.dive(true); setHelp(false); }
    };
    const up = (e: KeyboardEvent) => { if (KEYS[e.code]) mover()?.held.delete(KEYS[e.code]); if (KEYS[e.code] === "fast") mover()?.dive(false); }, stop = () => { mover()?.held.clear(); mover()?.dive(false); };
    addEventListener("keydown", down); addEventListener("keyup", up); addEventListener("blur", stop);
    return () => { removeEventListener("keydown", leave); removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("blur", stop); };
  }, [step]);

  const eyes = useRef(turnView), camera = useRef(takePhoto);
  eyes.current = turnView; camera.current = takePhoto;
  /** Closes what is open, one thing at a time. It never ends avatar mode. */
  const escape = useRef(() => {});
  escape.current = () => {
    if (paused) return;
    if (viewNow.current === "orbit") return takePhoto();
    if (room.current) return inside.current.goOut();
    const what = closes({ avatars: dressing !== null, invitation: shared !== null, people: crowd, emoji, rides: tray, shop: shop !== null, page: reading, map: big, full: filled });
    if (what) ({ avatars: undress, invitation: () => setShared(null), people: () => { setCrowd(false); area.current?.focus({ preventScroll: true }); }, emoji: () => setEmoji(false), rides: () => setTray(false), shop: () => setShop(null), page: onClose, map: () => setBig(false), full: onFull })[what]();
  };
  // Nobody walks on behind the list of cities, and the keys work again when it closes.
  useEffect(() => { if (step !== "walk") return; if (paused || dressing) { mover()?.held.clear(); mover()?.push(0, 0); } else area.current?.focus({ preventScroll: true }); }, [paused, dressing, step]);

  // Whoever followed the first hints to the end knows the controls.
  useEffect(() => { if (guided === "free") setHelp(false); }, [guided]);
  // Phones have no key to press, so their hint goes away by itself.
  useEffect(() => {
    if (step !== "walk" || !help || !matchMedia("(pointer: coarse)").matches) return;
    const fade = setTimeout(() => setHelp(false), 7000);
    return () => clearTimeout(fade);
  }, [step, help, driving]);

  /** The fingers on the city while the camera circles, to tell a drag from a pinch. */
  const fingers = useRef(new Map<number, [number, number]>());
  const gap = () => { const [a, b] = [...fingers.current.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  useEffect(() => {
    const node = area.current;
    if (!(photo || indoors) || !node) return;
    // A pinch on a trackpad arrives as a wheel, and would zoom the whole page.
    const wheel = (e: WheelEvent) => { e.preventDefault(); mover()?.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035))); };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, [photo, indoors]);
  const from = useRef<{ id: number; x: number; y: number; far: number } | null>(null);
  const spotOf = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2] as const; };
  const shopAt = (e: React.PointerEvent) => me.current?.shop(...spotOf(e)) ?? null;
  /** A shop's sign first, then the building. Anywhere else closes what was open. */
  const tap = (e: React.PointerEvent) => { if (city.current?.pointing()) return city.current.tap(...spotOf(e)); const found = shopAt(e); setShop(found); setTray(false); setEmoji(false); setCrowd(false); if (!found) city.current?.tap(...spotOf(e)); };
  /** What is going on with rides, and what someone can do about it. Both people must want it, and either can end it. */
  const yes = () => live.current?.answer(true), no = () => live.current?.answer(false), off = () => live.current?.off();
  type Press = [label: string, press: () => void, main?: boolean];
  const offers: Press[] = close ? [...(close.ask ? [[t("ride.ask", { name: close.name }), () => live.current?.ask(close.id, "ask"), true] as Press] : []), ...(close.offer ? [[t("ride.offer", { name: close.name }), () => live.current?.ask(close.id, "offer"), !close.ask] as Press] : [])] : [];
  const card: { text?: string; buttons: Press[] } | null = !LIVE ? null
    : ride.asked ? { text: t(ride.asked.does === "ask" ? "ride.asked" : "ride.offered", { name: ride.asked.name }), buttons: [[t("ride.yes"), yes, true], [t("ride.no"), no]] }
    : ride.aboard ? { text: t("ride.with", { name: ride.aboard.name }), buttons: [[t("ride.off"), off, true]] }
    : ride.waiting ? { text: t("ride.waiting", { name: ride.waiting.name }), buttons: [[t("ride.cancel"), no]] }
    : ride.riders ? { text: t("ride.riders", { n: ride.riders }), buttons: [[t("ride.drop"), off], ...offers] }
    : offers.length ? { buttons: offers } : null;
  if (step === "pick" && quick) return <p role="status" className="pointer-events-none absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-5 py-3 text-lg font-semibold">{t("walk.loading")}</p>;
  /** The choice of an avatar. While roaming it lies over the city, which goes on behind it. */
  const cancel = () => { if (dressing) undress(); else onStep(null); }, same = dressing?.person === person && dressing.outfit === outfit && dressing.title === title;
  const chooser = (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/45 p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) cancel(); }}>
    <div role="dialog" aria-modal="true" aria-label={t("walk.pick")} className="w-full max-w-md rounded-xl border border-white/15 bg-[#0a0a0a]/95 p-4 text-white shadow-2xl">
      <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-2xl">{t("walk.pick")}</h2>
        <button onClick={cancel} aria-label={t("walk.close")} className="-my-1.5 -me-1.5 grid size-11 place-items-center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      <div className="grid grid-cols-[2fr_3fr] gap-3">
        <img src={look(person, outfit)} alt="" width={360} height={600} className="h-full w-full rounded-lg bg-linear-to-b from-[#7fb2dc] to-[#f6dcc0] object-contain p-2" />
        <div role="group" aria-label={t("walk.person")} className="grid grid-cols-3 gap-2">
          {PEOPLE.map((a, i) => (
            <button key={a} ref={i ? undefined : first} onClick={() => setPerson(a)} aria-pressed={a === person} aria-label={t("walk.avatar", { n: i + 1 })} className={`overflow-hidden rounded-md border-2 hover:border-white ${a === person ? "border-[#f3c56b]" : "border-transparent"}`}>
              <img src={`${FOLDER}/looks/${a}.jpg`} alt="" width={160} height={160} className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label={t("walk.outfit")} className="mt-3 grid grid-cols-4 gap-2">
        {OUTFITS.map((o) => (
          <button key={o} onClick={() => setOutfit(o)} aria-pressed={o === outfit} className={`overflow-hidden rounded-md border-2 bg-white/10 text-[13px] hover:border-white ${o === outfit ? "border-[#f3c56b]" : "border-transparent"}`}>
            <img src={look(person, o)} alt="" width={360} height={600} className="h-14 w-full object-cover object-[50%_14%]" />
            <span className="block truncate px-1 py-1">{t(`walk.outfit.${o}`)}</span>
          </button>
        ))}
      </div>
      <label className="mt-3 flex flex-wrap items-center gap-x-3 text-[15px]">{t("walk.name")}
        <select value={title ?? ""} onChange={(e) => setTitle(e.target.value === "" ? null : Number(e.target.value))} className="min-h-11 max-w-full rounded-lg border border-white/25 bg-[#232323] px-3 text-base text-white">
          <option value="">{t("walk.name.none")}</option>
          {names.map((x, n) => <option key={x} value={n}>{x}</option>)}
        </select>
      </label>
      <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 rounded-b-xl bg-[#0a0a0a] px-4 pt-3 pb-4">
      {LIVE && !dressing && <div>
        <div role="group" aria-label={t("privacy.live")} className="grid grid-cols-2 gap-2">
          {[true, false].map((on) => <button key={String(on)} onClick={() => { setSocial(on); rememberLive(on); }} aria-pressed={social === on} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 bg-white/10 px-2 text-[15px] font-medium hover:border-white ${social === on ? "border-[#f3c56b]" : "border-transparent"}`}><Seen on={on} />{t(on ? "live.public" : "live.private")}</button>)}
        </div>
        <p className="mt-1 text-[13px]">{t(social ? "live.public.note" : "live.private.note")}</p>
      </div>}
      <button disabled={!dressing && (!ready || state === "loading")} onClick={() => { if (!dressing) void start(); else if (same) setDressing(null); else { keepAvatar(); onSwap(); } }} className={`${LIVE && !dressing ? "mt-3 " : ""}min-h-12 w-full rounded-lg bg-[#f3c56b] text-lg font-semibold text-black hover:brightness-105 disabled:opacity-60`}>{t("walk.start")}</button>
      {!dressing && (state !== "idle" || !ready) && <p role="status" className="mt-3 text-[15px]">{t(state === "failed" ? "walk.failed" : "walk.loading")}</p>}
      </div>
    </div>
    </div>
  );
  if (step === "pick") return chooser;
  // The page waits. Whoever stands beside the person can still take them out.
  if (vr === "on") return (
    <>
      <button onClick={() => void wear()} className="absolute top-3 left-3 z-10 min-h-11 rounded-lg bg-[#f3c56b] px-4 text-lg font-semibold text-black hover:brightness-105">{t("walk.vr.leave")}</button>
      <p role="status" className="pointer-events-none absolute bottom-12 left-3 glass rounded-lg px-4 py-3 text-[15px] whitespace-pre-line">{vrHelp}</p>
    </>
  );
  const riding = t(skiing ? "walk.way.ski" : `walk.way.${way}`);
  const round = "flex min-h-12 touch-manipulation items-center gap-2 glass rounded-lg px-4 text-[15px] font-medium disabled:opacity-60";
  if (photo || indoors) return (
    <>
      <div ref={area} tabIndex={-1} role="application" aria-label={photo ? t("walk.photo.keys") : `${t("walk.inside.keys")} ${t("walk.jump")}: ${t("walk.space")}. ${t("walk.hover")}: H.`} className="absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]); }}
        onPointerMove={(e) => {
          const was = fingers.current.get(e.pointerId);
          if (!was) return;
          const before = fingers.current.size === 2 ? gap() : 0;
          fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
          if (fingers.current.size === 1) mover()?.look(e.clientX - was[0], e.clientY - was[1]);
          else if (before) mover()?.zoom(before / Math.max(1, gap()));
        }}
        onPointerUp={(e) => fingers.current.delete(e.pointerId)} onPointerCancel={(e) => fingers.current.delete(e.pointerId)} />
      {indoors && !photo && <Stick onMove={(x, y) => mover()?.push(x, y)} />}
      {/* Above the credit in the corner, which stays. */}
      {/* On a phone inside a building they stand in a column, clear of the stick. A finger beside them still turns the view. All of this shows only inside a building or in photo mode, never while walking outside. On a phone the five inside show only their pictures, so the room stays in sight, and a screen reader still says their names. */}
      <div className={`pointer-events-none absolute right-3 bottom-12 z-30 flex gap-2 *:pointer-events-auto max-lg:bottom-16 ${indoors && !photo ? "max-lg:flex-col max-lg:*:justify-center" : ""}`}>
        {indoors && !photo && <button onClick={goOut} title="Esc" className={round}><Back /><span className="max-lg:sr-only">{t("walk.exit")}</span></button>}
        {!photo && <>
          <button onClick={() => setFloating(room.current!.hover())} onMouseDown={(e) => e.preventDefault()} aria-pressed={floating} title="H" className={`${round} ${floating ? "bg-[#f3c56b]!" : ""}`}><Icon path={HOVER} /><span className="max-lg:sr-only">{t("walk.hover")}</span></button>
          <button onClick={() => setFloating(room.current!.jump())} onMouseDown={(e) => e.preventDefault()} title={t("walk.space")} className={round}><Icon path="M12 19V5M5.500 11.500 12 5l6.500 6.500" /><span className="max-lg:sr-only">{t("walk.jump")}</span></button>
          <button onClick={turnView} aria-pressed={view === "first"} title="V" className={`${round} ${view === "first" ? "bg-[#f3c56b]!" : ""}`}><Icon path={EYE} /><span className="max-lg:sr-only">{t("walk.view.first")}</span></button>
          <button onClick={takePhoto} title="P" className={round}><Icon path={CAMERA} /><span className="max-lg:sr-only">{t("walk.view.photo")}</span></button>
        </>}
      </div>
      {photo && <PhotoTools take={async () => (await city.current?.snapshot()) ?? null} place={at?.name ?? ""} file={`opencities-${standing.current.split("/").pop()}`} onClose={takePhoto} />}
    </>
  );
  return (
    <>
      <div ref={area} tabIndex={-1} role="application" aria-label={t("walk.keys")} className="absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing"
        onPointerDown={(e) => { if (from.current) return; from.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const f = from.current; if (!f && e.pointerType === "mouse") e.currentTarget.style.cursor = shopAt(e) ? "pointer" : ""; if (f?.id !== e.pointerId) return; f.far += Math.hypot(e.clientX - f.x, e.clientY - f.y); me.current?.look(e.clientX - f.x, e.clientY - f.y); f.x = e.clientX; f.y = e.clientY; }}
        onPointerUp={(e) => { const f = from.current; if (f?.id !== e.pointerId) return; from.current = null; if (f.far < 8 && !e.button) tap(e); }} onPointerCancel={() => { from.current = null; }} />
      {/* The end of the row over the map, which is the same one while someone roams. On a phone they stand beside the small map, where there is room. */}
      {LIVE && barSlot && createPortal(<div className="z-10 flex shrink-0 gap-2 max-sm:absolute max-sm:top-14 max-sm:left-30 max-sm:max-w-[calc(100vw-9.5rem)]">
        <button onClick={() => { setShared(null); setCrowd(!crowd); }} onMouseDown={(e) => e.preventDefault()} aria-expanded={crowd} aria-label={`${t(social ? "live.public" : "live.private")}${here && here > 1 ? `, ${count("live.here", here)}` : ""}${social && full ? `, ${t("live.full")}` : ""}`} title={t("live.who")} className={TOP}>
          <Named icon={<Seen on={social} />}><span className="truncate">{social && full ? <span role="status">{t("live.full")}</span> : t(social ? "live.public" : "live.private")}{here !== null && here > 1 && <> · {here}</>}</span></Named>
          <Down open={crowd} />
        </button>
        {here !== null && <button onClick={invite} onMouseDown={(e) => e.preventDefault()} aria-label={t("invite")} title={t("invite.note")} className={TOP}>
          {/* A person and a plus. */}
          <Named icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`${ICON} lg:max-2xl:hidden`} aria-hidden><path d="M10 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM3.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M19 7.500v6M16 10.500h6" /></svg>}><span className="truncate 2xl:hidden">{t("invite.short")}</span><span className="truncate max-2xl:hidden">{t("invite")}</span></Named>
        </button>}
      </div>, barSlot)}
      {dressing && chooser}
      {door && !crowd && !big && !driving && !hovering && !high && !ride.aboard && <button onClick={() => void goIn()} disabled={entering === "loading"} title="Enter" className="absolute inset-x-0 top-[28%] z-30 mx-auto min-h-12 w-fit max-w-[calc(100%-2rem)] rounded-lg bg-[#f3c56b] px-6 text-lg font-semibold text-black shadow-2xl hover:brightness-105 disabled:opacity-60">{entering === "loading" ? t("walk.loading") : t("walk.enter", { name: door.name })}</button>}
      {door && entering === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
      {LIVE && crowd && <Crowd live={live} social={social} connected={here !== null} still={ride.aboard !== null} named={named} onNamed={showNames} onSocial={(on) => { if (on !== social) mingle(); }} onGo={join} onClose={() => { setCrowd(false); area.current?.focus({ preventScroll: true }); }} />}
      {/* The key starts the animation again on every press. */}
      {shared && <div key={shared.at} role="status" className="shared absolute top-17 left-4 max-sm:top-42 sm:left-5 lg:max-xl:top-31 z-40 flex w-[min(17rem,calc(100%-1.5rem))] items-start gap-2.5 rounded-xl bg-white py-2.5 px-3 text-start text-black shadow-2xl">
        {shared.copied && <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="shrink-0" aria-hidden><circle className="shared-ring" cx="15" cy="15" r="13" fill="#1d8a4e" /><path className="shared-tick" d="m9 15.500 4.200 4.200L21.500 11" pathLength="1" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        <div className="min-w-0 flex-1">
          <p className={`pe-7 text-[17px] leading-tight font-bold ${shared.copied ? "text-[#14693a]" : ""}`}>{t(shared.copied ? "invite.copied" : "invite.blocked")}</p>
          {!shared.copied && <input readOnly value={shared.link} dir="ltr" aria-label={t("invite.blocked")} onFocus={(e) => e.currentTarget.select()} className="ph-no-capture my-1.5 min-h-11 w-full rounded-lg border border-black/25 px-2.5 text-base" />}
          <p className="mt-0.5 text-[13px] leading-snug">{t("invite.share")}{shared.brief && ` ${t("invite.brief")}`}</p>
        </div>
        <button onClick={() => { setShared(null); area.current?.focus({ preventScroll: true }); }} aria-label={t("walk.close")} className="absolute top-0 right-0 grid size-9 place-items-center rounded-lg hover:bg-black/6 pointer-coarse:size-11"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      </div>}
      {card && !big && <div role="group" aria-label={t("ride")} className="absolute inset-x-3 top-17 lg:max-xl:top-31 z-30 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-2 glass rounded-lg px-3 py-2 text-[15px] max-lg:top-44 landscape:max-lg:top-17 landscape:max-lg:left-76">
        {card.text && <p role="status" className="px-1 font-medium">{card.text}</p>}
        {card.buttons.map(([label, press, main]) => <button key={label} onClick={() => { press(); area.current?.focus({ preventScroll: true }); }} onMouseDown={(e) => e.preventDefault()} className={`min-h-11 rounded-lg px-3 font-semibold ${main ? "bg-[#f3c56b]! hover:brightness-105" : "bg-black/6! hover:bg-black/12!"}`}>{label}</button>)}
      </div>}
      {/* Among the small buttons with the weather, so the buttons for moving stay few. */}
      {vrSlot && createPortal(<>
        <button onClick={turnView} onMouseDown={(e) => e.preventDefault()} aria-pressed={view === "first"} aria-label={t("walk.view.first")} data-tip={`${t("walk.view.first")} (V)`} className={`grid size-11 touch-manipulation place-items-center ${view === "first" ? "bg-[#f3c56b]!" : ""}`}><Icon path={EYE} /></button>
        <button onClick={takePhoto} onMouseDown={(e) => e.preventDefault()} aria-label={t("walk.view.photo")} data-tip={`${t("walk.view.photo")} (P)`} className="grid size-11 touch-manipulation place-items-center"><Icon path={CAMERA} /></button>
      </>, vrSlot)}
      {vr !== "none" && vrSlot && createPortal(<button onClick={() => void wear()} disabled={vr === "loading"} aria-label={t(vr === "loading" ? "walk.vr.loading" : "walk.vr")} data-tip={t("walk.vr")} className="grid size-11 place-items-center">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={vr === "loading" ? "animate-pulse" : ""} aria-hidden><path d={VR} /></svg>
      </button>, vrSlot)}
      {vr === "ask" && <div className="absolute inset-x-4 top-1/4 z-40 mx-auto grid w-fit justify-items-center gap-2 rounded-xl bg-[#0a0a0a]/90 p-4 text-white shadow-2xl">
        <button onClick={() => void wear()} className="min-h-18 rounded-xl bg-[#f3c56b] px-10 text-2xl font-semibold text-black hover:brightness-105">{t("walk.vr")}</button>
        <button onClick={() => setVr("ready")} className="min-h-11 px-4 text-[15px] underline underline-offset-2">{t("walk.close")}</button>
      </div>}
      {vr === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
      {skiing && !big && <p className="pointer-events-none absolute bottom-10 left-1/2 z-20 -translate-x-1/2 glass rounded-lg px-4 py-2 text-center text-xl font-semibold whitespace-nowrap tabular-nums max-lg:top-43 max-lg:bottom-auto max-lg:text-base landscape:max-lg:top-32" dir="ltr">{run.kmh} km/h · {run.meters} m</p>}
      {skiing && run.out && !big && <p role="status" className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-[#f3c56b] px-4 py-2 text-center text-[15px] font-semibold whitespace-nowrap text-black max-lg:top-55 max-lg:bottom-auto landscape:max-lg:top-44"><span className="pointer-coarse:hidden">{t("walk.ski.break")}</span><span className="hidden pointer-coarse:inline">{t("walk.ski.break.tap")}</span></p>}
      {help && !guided && !shop && !card && <p role="note" className="pointer-events-none absolute inset-x-3 top-32 mx-auto w-fit max-w-[max(17rem,calc(100%-24rem))] glass rounded-lg px-4 py-2 text-center text-[15px] max-lg:top-48 max-lg:max-w-full pointer-coarse:hidden">{t(skiing ? "walk.keys.ski" : driving ? (way === "coupe" ? "walk.keys.drive" : "walk.keys.ride") : "walk.keys")}</p>}
      {help && !skiing && !guided && !big && !shop && !card && <p role="note" className={`pointer-events-none absolute inset-x-6 top-48 mx-auto hidden w-fit landscape:max-lg:top-17 landscape:max-lg:right-3 landscape:max-lg:left-76 lg:landscape:top-32 lg:landscape:max-w-[calc(100%-25rem)] glass rounded-lg px-4 py-2 text-center text-[15px] pointer-coarse:block`}>{t(driving ? (way === "coupe" ? "walk.touch.drive" : "walk.touch.ride") : "walk.touch")}</p>}
      <SmallMap key={`${areaId} ${areas.length}`} next={neighborsOf(areas, areaId).map((a) => ({ id: a.id, name: places.find((p) => p.id === a.id)?.name ?? a.name, center: a.center }))} onLeave={leave} onPerson={join} city={city} big={big} onBig={(to) => { setBig(to); if (!to) area.current?.focus({ preventScroll: true }); }} />
      {shop && !big && <Shop key={shop.id} shop={shop} onClose={() => { setShop(null); area.current?.focus({ preventScroll: true }); }} />}
      {!big && <Stick onMove={(x, y) => me.current?.push(x, y)} />}
      {/* One cluster of two columns, and each button keeps its spot when another comes or goes. Jump goes up and stands right over Down, which works only in the air. */}
      {!big && <div role="group" aria-label={t("walk.moves")} className="pointer-events-none absolute right-3 bottom-12 z-30 grid grid-cols-2 gap-2 *:pointer-events-auto pointer-coarse:right-4 pointer-coarse:bottom-14">
        {here !== null && <Move name={t("live.emoji")} hint="E" spot="col-start-1 row-start-1" on={emoji} onPress={() => { setTray(false); setEmoji(!emoji); }} icon="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.500 14.500c.800 1.300 2 2 3.500 2s2.700-.700 3.500-2M9 9.500h.01M15 9.500h.01" />}
        {!ride.aboard && !skiing && <Move name={t("walk.hover")} hint="H" spot="col-start-1 row-start-2" on={hovering} onPress={() => me.current?.hover()} icon={isGear(way) ? DRAWN[way] : HOVER} />}
        {!ride.aboard && <Move name={t("walk.jump")} hint={t("walk.space")} spot="col-start-2 row-start-2" onPress={jump} icon="M12 19V5M5.500 11.500 12 5l6.500 6.500" />}
        {!ride.aboard && <button onClick={() => { setEmoji(false); setTray(!tray); }} onMouseDown={(e) => e.preventDefault()} aria-expanded={tray} aria-label={`${t("walk.ways")}: ${riding}`} title={t("walk.ways")} className={`${MOVE} relative col-start-1 row-start-3 ${tray ? "bg-[#f3c56b] text-black" : "glass"}`}>
          <Drawn icon={skiing ? SKI : DRAWN[way]} busy={car === "loading"} />
          <span className="max-w-full min-w-0 truncate">{riding}</span>
          <span className="pointer-coarse:absolute pointer-coarse:top-3 pointer-coarse:right-2"><Down open={!tray} /></span>
          <Press hint="F" on={tray} />
        </button>}
        {(high || (!ride.aboard && !skiing)) && <Move name={t("walk.down")} hint={t("walk.shift")} spot="col-start-2 row-start-3" off={!high} on={high && diving} onPress={() => me.current?.dive(true)} onRelease={() => me.current?.dive(false)} icon="M12 5v14M5.500 12.500 12 19l6.500-6.500" />}
      </div>}
      {!big && emoji && here !== null && <section aria-label={t("live.say")} className="ph-no-capture absolute right-3 bottom-54 z-40 w-[min(23rem,calc(100%-1.5rem))] max-h-[calc(100%-17.5rem)] overflow-y-auto rounded-xl bg-white p-2 text-black shadow-2xl pointer-coarse:bottom-65 pointer-coarse:max-h-[calc(100%-21rem)] landscape:pointer-coarse:bottom-3 landscape:pointer-coarse:max-h-[calc(100%-1.5rem)]">
        <div className="grid grid-cols-8">
          {EMOJI.map((x, n) => <button key={x} onMouseDown={(e) => e.preventDefault()} onClick={() => say(n)} title={n < 8 ? String(n + 1) : undefined} className="grid aspect-square touch-manipulation place-items-center rounded-lg text-[26px] leading-none hover:bg-black/10">{x}</button>)}
        </div>
      </section>}
      {!big && tray && !ride.aboard && <section aria-label={t("walk.ways")} className="absolute inset-x-3 bottom-12 z-31 ml-auto max-w-lg rounded-xl bg-white p-3 text-black shadow-2xl lg:bottom-54 lg:left-auto lg:pointer-coarse:bottom-65 lg:w-2xl lg:max-w-none">
        <div role="group" aria-label={t("walk.ways")} className={`grid gap-2 ${canSki ? "grid-cols-5" : "grid-cols-4 landscape:grid-cols-8 lg:grid-cols-8"}`}>
          {canSki && <Tile name={t("walk.way.ski")} drawn={SKI} on={skiing} onPick={() => { void ski(); setTray(false); }} />}
          {WAYS.map((w) => <Tile key={w} name={t(`walk.way.${w}`)} drawn={DRAWN[w]} on={w === way && !skiing} onPick={() => { void use(w); if (w !== "coupe") { setTray(false); area.current?.focus({ preventScroll: true }); } }} />)}
          <button onClick={() => { setTray(false); area.current?.focus({ preventScroll: true }); }} aria-label={t("walk.close")} className="grid place-items-center rounded-lg hover:bg-black/6"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
        </div>
        {way === "coupe" && <div role="group" aria-label={t("walk.paint")} className="mt-3 flex justify-between gap-2">
          {(Object.keys(PAINTS) as PaintName[]).map((c) => <button key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => void use("coupe", c)} aria-pressed={c === coat} aria-label={t(`walk.paint.${c}`)} title={t(`walk.paint.${c}`)} className={`h-11 flex-1 rounded-lg border border-black/25 ${c === coat ? "outline-3 outline-offset-2 outline-black" : "hover:outline-2 hover:outline-offset-2 hover:outline-black/40"}`} style={{ background: PAINTS[c] }} />)}
        </div>}
        <button onClick={() => { setTray(false); setDressing({ person, outfit, title }); }} className="mt-3 min-h-11 w-full rounded-lg bg-black/6 font-semibold hover:bg-black/12">{t("walk.pick")}</button>
      </section>}
      {lapsed && <p role="status" className="pointer-events-none absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-4 py-2 text-center text-[15px]">{t("invite.ended")}</p>}
      {going && <p role="status" className="pointer-events-none absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.loading")}</p>}
      {car === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
    </>
  );
}

/** What the buttons at the end of the row share. */
const TOP = `${BAR} glass rounded-lg`;
/** Two people when others can see you, and a lock when they can't. */
const Seen = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`${ICON} lg:max-2xl:hidden`} aria-hidden><path d={on ? "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2.100.800 3.500 2.800 3.500 5.500" : "M5 11h14v9.500H5ZM8 11V7.500a4 4 0 0 1 8 0V11M12 15v2"} /></svg>
);

const Icon = ({ path }: { path: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={path} /></svg>;

/** One way to get around, in the list of them. */
const Tile = ({ name, drawn, on, onPick }: { name: string; drawn: string; on: boolean; onPick: () => void }) => (
  <button onClick={onPick} onMouseDown={(e) => e.preventDefault()} aria-pressed={on} className={`flex min-w-0 touch-manipulation flex-col items-center gap-1 rounded-lg px-0.5 pt-2.5 pb-2 text-[13px] leading-tight font-medium lg:text-[15px] ${on ? "bg-[#f3c56b]" : "bg-black/6 hover:bg-black/12"}`}>
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={drawn} /></svg>
    <span className="block w-full truncate text-center">{name}</span>
  </button>
);

/** What the buttons in the cluster for moving share. */
const MOVE = "flex min-h-12 min-w-0 touch-manipulation items-center justify-center gap-2 rounded-lg px-3.5 text-[15px] font-medium select-none pointer-coarse:min-h-15 pointer-coarse:w-19 pointer-coarse:flex-col pointer-coarse:gap-0.5 pointer-coarse:px-1.5 pointer-coarse:text-[13px]";
const Drawn = ({ icon, busy }: { icon: string; busy?: boolean }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${busy ? "animate-pulse" : ""}`} aria-hidden><path d={icon} /></svg>;
/** The key that does the same. */
const Press = ({ hint, on }: { hint: string; on?: boolean }) => <kbd className={`rounded border px-1.5 text-[12px] leading-5 pointer-coarse:hidden ${on ? "border-black/40" : "border-black/25"}`} aria-hidden>{hint}</kbd>;
/** One way to move. It acts as soon as it is pressed, or for as long as it is held if it has `onRelease`, and keeps the keyboard with the city, so Space still jumps after a click. */
function Move({ name, hint, icon, on, spot, off, onPress, onRelease }: { name: string; hint: string; icon: string; on?: boolean; /** Its column and row. */ spot: string; /** It does nothing now, but keeps its place. */ off?: boolean; onPress: () => void; onRelease?: () => void }) {
  return (
    <button aria-pressed={on} aria-disabled={off} onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => { if (off || e.button !== 0) return; if (onRelease) e.currentTarget.setPointerCapture(e.pointerId); onPress(); }} onPointerUp={onRelease} onPointerCancel={onRelease} onKeyUp={onRelease} onBlur={onRelease} onKeyDown={(e) => { if (!off && !e.repeat && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); onPress(); } }} onContextMenu={(e) => e.preventDefault()}
      className={`${MOVE} ${spot} ${on ? "bg-[#f3c56b] text-black" : "glass"}`}>
      <span className={`contents ${off ? "*:opacity-45" : ""}`}><Drawn icon={icon} /><span className="max-w-full truncate">{name}</span><Press hint={hint} on={on} /></span>
    </button>
  );
}

/** What the map records about a shop. Google Maps opens only when someone follows the link. */
export function Shop({ shop, over = false, onClose }: { shop: ShopCard; /** Over the map view, which is low on a phone: the card stays short, so the shop shows below it. */ over?: boolean; onClose: () => void }) {
  const { t } = useText(), open = useOpen(), { week, now } = shop;
  const state = now && open(now, shop.day);
  const link = "font-medium text-link underline", place = shop.address ?? shop.at.join(",");
  return (
    <section aria-label={shop.name} className={`absolute top-17 right-18.5 z-30 max-h-[calc(100%-11.5rem)] w-80 max-w-[calc(100%-5rem)] ${over ? "max-sm:max-h-[40%]" : "max-sm:max-h-[calc(100%-20rem)]"} overflow-y-auto glass rounded-lg p-4 text-[15px]`}>
      <div className="flex items-start justify-between gap-2"><h2 className="text-xl leading-tight font-semibold wrap-anywhere">{shop.name}</h2>
        <button onClick={onClose} aria-label={t("walk.close")} className="-mt-2.5 -me-2.5 grid size-11 shrink-0 place-items-center"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      <p>{t(KINDS.includes(shop.kind) ? (`shop.kind.${shop.kind}` as Key) : "shop.kind.other")}</p>
      {state && <p className={`mt-2 font-semibold ${now.open ? "text-[#1d6b4c]" : "text-[#b42318]"}`}>{state}</p>}
      {shop.address && <p className="mt-2">{shop.address}</p>}
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <a className={link} href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${shop.name}, ${place}` })}`} target="_blank" rel="noopener noreferrer">Google Maps</a>
        {shop.website && <a className={link} href={shop.website} target="_blank" rel="noopener noreferrer">{t("shop.website")}</a>}
      </p>
      {week && <Hours week={week} today={shop.day} className="mt-3 text-[14px]" />}
      <p className="mt-3 text-[13px]">{t(week ? "shop.source.hours" : "shop.source")}</p>
    </section>
  );
}

/** Something to turn on or off. */
const Switch = ({ on, onChange, name }: { on: boolean; onChange: (on: boolean) => void; name: string }) => (
  <button role="switch" aria-checked={on} onClick={() => onChange(!on)} onMouseDown={(e) => e.preventDefault()} className="mt-2 flex min-h-11 w-full shrink-0 touch-manipulation items-center justify-between gap-3 rounded-lg bg-black/6 px-3 text-start text-[15px] font-medium hover:bg-black/12">{name}
    <span className={`flex h-6 w-10 shrink-0 rounded-full p-0.5 ${on ? "justify-end bg-[#1d8a4e]" : "bg-black/45"}`} aria-hidden><span className="size-5 rounded-full bg-white" /></span>
  </button>
);

/** Who else is here, nearest first when it opens, and whether others can see you. Choosing someone goes to them. */
function Crowd({ live, social, connected, still, named, onNamed, onSocial, onGo, onClose }: { live: RefObject<Live | null>; social: boolean; connected: boolean; /** On someone's ride, who decides where it goes. */ still: boolean; /** Whether names show on this screen. */ named: boolean; onNamed: (on: boolean) => void; onSocial: (on: boolean) => void; onGo: (id: string) => Promise<void>; onClose: () => void }) {
  const { t, language } = useText(), [people, setPeople] = useState<Person[]>([]), [going, setGoing] = useState("");
  useEffect(() => {
    // Everybody keeps their place in the list while it is open, so nobody moves away from under a finger.
    const order = new Map<string, number>(), look = () => { const all = live.current?.people() ?? []; for (const p of all) if (!order.has(p.id)) order.set(p.id, order.size); setPeople(all.sort((a, b) => order.get(a.id)! - order.get(b.id)!)); };
    look();
    const every = setInterval(look, 1000);
    return () => clearInterval(every);
  }, [live, social, connected]);
  const number = new Intl.NumberFormat(localeOf(language), { maximumFractionDigits: 1 }), seconds = new Intl.NumberFormat(localeOf(language), { style: "unit", unit: "second" }), [m, km] = unitsOf(language);
  const far = (n: number) => (n < 1000 ? `${number.format(Math.max(5, Math.round(n / 5) * 5))} ${m}` : `${number.format(n / 1000)} ${km}`);
  return (
    <section aria-label={t("live.who")} className="ph-no-capture absolute top-17 left-4 z-50 flex max-h-[calc(100%-5.25rem)] lg:max-xl:top-31 lg:max-xl:max-h-[calc(100%-8.75rem)] max-sm:top-42 max-sm:max-h-[calc(100%-11.25rem)] sm:left-5 w-[min(20rem,calc(100%-1.5rem))] flex-col rounded-xl bg-white p-3 text-start text-black shadow-2xl">
      <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t("live.who")}</h2>
        <button onClick={onClose} aria-label={t("walk.close")} className="-my-2 -me-2 grid size-11 place-items-center rounded-lg hover:bg-black/6"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      <div role="group" aria-label={t("privacy.live")} className="mt-2 grid shrink-0 grid-cols-2 gap-2">
        {[true, false].map((on) => <button key={String(on)} onClick={() => onSocial(on)} aria-pressed={social === on} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-[15px] font-medium ${social === on ? "bg-[#f3c56b]" : "bg-black/6 hover:bg-black/12"}`}><Seen on={on} />{t(on ? "live.public" : "live.private")}</button>)}
      </div>
      <p className="mt-1.5 text-[13px] leading-snug">{t(social ? "live.public.note" : "live.private.note")}</p>
      <Switch on={named} onChange={onNamed} name={t("live.names")} />
      {!named && <p role="status" className="mt-1.5 text-[13px] leading-snug">{t("live.names.note", { none: t("walk.name.none"), pick: t("walk.pick") })}</p>}
      {connected && !people.length && <p role="status" className="mt-3 text-[15px]">{t("live.alone")}</p>}
      {people.length > 0 && <ul className="-mx-1 mt-2 min-h-0 overflow-y-auto">
        {people.map((p) => (
          <li key={p.id}><button disabled={still || p.mine || p.rest > 0 || going !== ""} onClick={() => { setGoing(p.id); void onGo(p.id).finally(() => setGoing("")); }} aria-label={t("live.go", { name: p.name })} title={t("live.go", { name: p.name })} className="flex min-h-13 w-full touch-manipulation items-center gap-3 rounded-lg px-1 text-start enabled:hover:bg-black/6 disabled:opacity-55">
            <img src={`${FOLDER}/looks/${p.avatar.split("+")[0]}.jpg`} alt="" width={40} height={40} className="size-10 shrink-0 rounded-full object-cover" />
            <span className="min-w-0 flex-1 truncate text-[16px] font-medium">{p.name}</span>
            <span className={`shrink-0 text-[14px] tabular-nums ${going === p.id ? "animate-pulse" : ""}`}>{p.rest > 0 ? seconds.format(p.rest) : far(p.far)}</span>
            <svg className="shrink-0 rtl:-scale-x-100" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M12.500 5.500 19 12l-6.500 6.500" /></svg>
          </button></li>
        ))}
      </ul>}
    </section>
  );
}

/** Where you are, in the corner. Choosing a street goes there, and a larger map reaches the whole city. */
function SmallMap({ next, onLeave, onPerson, city, big, onBig }: { /** Goes to someone whose dot was chosen. */ onPerson: (id: string) => void; /** Cities someone can go on to. */ next: { id: string; name: string; center: [number, number] }[]; /** Goes to a spot on another map. */ onLeave: (at: [number, number], city?: string) => void; city: RefObject<CityView | null>; big: boolean; onBig: (to: boolean) => void }) {
  const { t } = useText(), canvas = useRef<HTMLCanvasElement>(null), map = useRef<Awaited<ReturnType<CityView["map"]>>>(null), change = useRef(onBig), cities = useRef(next), leave = useRef(onLeave), person = useRef(onPerson), size = useRef(big);
  change.current = onBig; leave.current = onLeave; person.current = onPerson;
  useEffect(() => {
    let gone = false;
    city.current?.map(canvas.current!, () => { if (size.current) change.current(false); }, cities.current, (at, to) => leave.current(at, to), (id) => person.current(id)).then((m) => { if (gone) return m?.remove(); map.current = m; if (size.current) m?.big(true); });
    return () => { gone = true; map.current?.remove(); map.current = null; };
  }, [city]);
  useEffect(() => { if (size.current === big) return; size.current = big; map.current?.big(big); }, [big]);
  const tool = "grid size-11 place-items-center", icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
  return (
    <section aria-label={t("walk.map")} className={`absolute overflow-hidden rounded-lg border-2 border-white shadow-lg ${big ? /* Over the other buttons on phones, and beside them on larger screens. */ "inset-3 z-40 lg:top-17 lg:right-18.5 lg:bottom-10 lg:left-10 lg:z-20" : "top-17 left-4 z-20 h-24 w-28 sm:left-5 lg:top-auto lg:bottom-10 lg:h-36 lg:w-48"}`}>
      <canvas ref={canvas} className="block size-full cursor-pointer" />
      {big && <p className="pointer-events-none absolute top-2 left-2 glass rounded-lg px-3.5 py-2 text-[15px]">{t("walk.map")}</p>}
      <div className={`absolute grid ${big ? "top-2 right-2 glass rounded-lg" : "top-0 right-0"}`}>
        <button onClick={() => onBig(!big)} aria-label={t(big ? "walk.smaller" : "walk.bigger")} title={t(big ? "walk.smaller" : "walk.bigger")} className={big ? tool : "grid size-11 justify-items-end"}>{big ? icon("M6 6l12 12M18 6 6 18") : /* Drawn smaller than it can be tapped, to leave the map in sight. */ <span className="grid size-7 place-items-center self-start rounded-bl-lg bg-[#0a0a0a]/75 text-white [&>svg]:size-4">{icon("M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7")}</span>}</button>
        {big && <><button onClick={() => map.current?.zoom(0.6)} aria-label={t("tool.in")} className={tool}>{icon("M12 5v14M5 12h14")}</button><button onClick={() => map.current?.zoom(1.6)} aria-label={t("tool.out")} className={tool}>{icon("M5 12h14")}</button></>}
      </div>
    </section>
  );
}

/** A thumb stick for phones. Pushed all the way, it runs. In the car, up and down are the pedals. */
function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [at, setAt] = useState<[number, number]>([0, 0]), R = 44;
  const move = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, k = Math.min(1, R / (Math.hypot(x, y) || 1));
    setAt([x * k, y * k]); onMove((x * k) / R, (-y * k) / R);
  };
  const stop = () => { setAt([0, 0]); onMove(0, 0); };
  return (
    <div aria-hidden onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }} onPointerUp={stop} onPointerCancel={stop} className="absolute bottom-16 left-5 hidden size-32 touch-none place-items-center rounded-full border-2 border-white/60 bg-black/45 pointer-coarse:grid">
      <span className="size-14 rounded-full bg-white/85" style={{ transform: `translate(${at[0]}px, ${at[1]}px)` }} />
    </div>
  );
}
