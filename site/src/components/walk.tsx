"use client";
import { useHere } from "./here";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isGear, isRide, type Landmark, type PaintName, PAINTS, type View, type Way, WAYS } from "opencities/engine";
import { type CityView, type Options, neighborsOf, type Region, regions, type ShopCard, type Shown } from "opencities/engine";
import { fullName, type Listed } from "@/lib/brand";
import { type Key, localeOf, unitsOf } from "@/lib/language";
import { track } from "@/lib/analytics";
import { type Close, goLive, type Invited, inviteLink, leaveRoom, LIVE, type Live, type Person, rememberLive, type Rides, roomNow, wantsLive } from "@/lib/live";
import { EMOJI, OUTFITS, PEOPLE } from "opencities-live/rules";
import { closes, picked } from "@/lib/roaming";
import type { Step } from "./guide";
import { Hours, useOpen } from "./hours";
import { fadeAway, useGrow } from "./motion";
import { Back, useText } from "./text";

const KEY = "opencities-avatar", NAME = "opencities-name-number", NAMELESS = "none", HIDDEN = "opencities-show-names", FOLDER = "/avatars", CAR = "/drive/car.bin";
type Outfit = (typeof OUTFITS)[number];
/** People come in the hoodie, so only the other outfits are named. */
const nameOf = (person: string, outfit: Outfit) => (outfit === "hoodie" ? person : `${person}+${outfit}`);
const look = (person: string, outfit: Outfit) => `${FOLDER}/looks/${nameOf(person, outfit).replace("+", "-")}.webp`;
type Walker = Awaited<ReturnType<CityView["explore"]>>;
const KEYS: Record<string, string> = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "fast", ShiftRight: "fast" };
const SKI = "M15 3.500a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200ZM13.500 8l-4 3 3.500 2.500-2 4M9.500 11 6 10M13.500 8l1.500 4 3 .500M3 17.500l14 3.500c1.500.400 3-.200 3.500-1.500";
const CAMERA = "M4 8h3.500L9 5.500h6L16.500 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z";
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

/** The way in: the largest button on the page, with the people you can be standing on it. */
export const WalkButton = ({ id, place, onClick }: { id: string; place: string; onClick: () => void }) => {
  const { t, count } = useText(), people = useHere().places[id] ?? 0, words = t("walk.in", { place });
  return (
    <button onClick={onClick} className="group relative flex h-30 lg:h-[clamp(7.5rem,min(28cqi,18dvh),9rem)] items-center overflow-hidden rounded-lg bg-linear-to-b from-[#7fb2dc] to-[#f6dcc0] ps-5 text-start text-black hover:brightness-105 max-sm:h-27 max-sm:ps-4">
      <span className={`relative z-10 min-w-0 flex-1 ${words.length > 30 ? "text-[clamp(1.05rem,5.2cqi,1.35rem)]" : "text-[clamp(1.25rem,6.6cqi,1.7rem)]"} leading-[1.12] font-bold tracking-tight text-balance`}>{words}{people > 0 && <span className="mt-1 block text-[0.72em] leading-tight font-semibold tracking-normal">{count("walk.with", people)}</span>}</span>
      <img src={`${FOLDER}/looks/crew-carpet-duck.webp`} alt="" className="h-full max-[22.5rem]:h-[78%] w-auto shrink-0 self-end transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none origin-bottom" />
    </button>
  );
};

/** The way back, in the same place and as large: a map of the city with a pin on it. */
export const MapButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useText();
  return (
    <button onClick={onClick} className="group relative flex h-30 lg:h-[clamp(7.5rem,min(28cqi,18dvh),9rem)] items-center overflow-hidden rounded-lg bg-linear-to-b from-[#7fb2dc] to-[#f6dcc0] ps-5 text-start text-black hover:brightness-105 max-sm:h-27 max-sm:ps-4">
      <span className="relative z-10 min-w-0 flex-1 text-[clamp(1.25rem,6.6cqi,1.7rem)] leading-[1.12] font-bold tracking-tight text-balance">{t("walk.leave")}</span>
      <svg viewBox="0 0 200 150" className="h-full max-[22.5rem]:h-[78%] w-auto shrink-0 self-end transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none origin-bottom" aria-hidden>
        <path d="M100 52 190 97 100 142 10 97Z" fill="#8a6a4c" transform="translate(0 6)" /><path d="M100 52 190 97 100 142 10 97Z" fill="#f4ead6" />
        <path d="M145 74.500 190 97 160 112 115 89.500Z" fill="#7dbb78" /><path d="M10 97 40 82 130 127 100 142Z" fill="#5aa5dc" />
        <path d="M70 67 160 112M115 59.500 49 92.500M151 77.500 79 113.500" stroke="#fff" strokeWidth="5" fill="none" /><path d="M31 86.500 121 131.500" stroke="#dcc9a4" strokeWidth="3" />
        <path d="M44 80 58 73 72 80 58 87Z" fill="#ffd98a" /><path d="M44 80V56l14 7v24Z" fill="#e08a4f" /><path d="M72 80V56l-14 7v24Z" fill="#c26d38" /><path d="M44 56 58 49 72 56 58 63Z" fill="#ffc48f" />
        <path d="M82 72V28l13 6.500v44Z" fill="#4d7fb8" /><path d="M108 72V28l-13 6.500v44Z" fill="#35618f" /><path d="M82 28 95 21.500 108 28 95 34.500Z" fill="#9cc6ec" />
        <path d="M82 106V88l12 6v18Z" fill="#c95f6b" /><path d="M106 106V88l-12 6v18Z" fill="#a4444f" /><path d="M82 88 94 82 106 88 94 94Z" fill="#f0a0a6" />
        <circle cx="150" cy="88" r="7" fill="#4c9152" /><circle cx="164" cy="97" r="6" fill="#5aa35f" /><circle cx="140" cy="97" r="5" fill="#3f8046" />
        <ellipse cx="128" cy="100" rx="9" ry="4" fill="#000" opacity=".25" /><path d="M128 100c-4-13-19-22-19-37a19 19 0 0 1 38 0c0 15-15 24-19 37Z" fill="#f3b32f" /><circle cx="128" cy="63" r="7.500" fill="#fff" />
      </svg>
    </button>
  );
};

/** What someone rides, kept for the next city. */
export type Ridden = { way: Way; coat: PaintName };
/** Goes to another city from the map on the screen, with the ride and everybody on it. `go` says whether they got there, and `stay` calls it off. */
export type Voyage = { ready: () => boolean; go: (id: string) => Promise<boolean>; stay: () => void };

/** Choosing a person and an outfit, then walking around the city as them. */
export function Walk({ onPhoto, places, found, area: areaId, box, layer, listen, dress, onCross, city, ready, step, reading, guided, stop, headset, vrSlot, onAir, onWorn, onJump, onClose, onStep, onSwap, arrive, again, intoVr, mingles, ridden, voyage, paused, starred, full: filled, onFull, onCities, snowy }: { /** The weather is set to snow. */ snowy: boolean; /** The camera circles them to take a picture, so the page puts everything else away. */ onPhoto: (on: boolean) => void; /** A shop someone searched for, whose page opens when they get there. */ found: ShopCard | null; /** The tour here is finished, so on a phone its button is only a star. */ starred: boolean; /** What they rode in the last city. */ ridden: RefObject<Ridden | null>; /** How the page takes them to another city. */ voyage: RefObject<Voyage | null>; /** The list of cities or the globe covers the city. */ paused: boolean; /** Whether the city fills the screen, and how to end that. */ full: boolean; onFull: () => void; /** Opens the list of cities. */ onCities: () => void; /** They pressed the headset button on the map: no avatar to choose, and VR as soon as the city is ready. */ intoVr: boolean; /** They were roaming already, and go on in another city as they are. */ again: boolean; /** Whether they are in Public, for the next city. */ mingles: RefObject<boolean | null>; /** Someone opened an invitation, and starts where it leads, right away. */ arrive?: Invited | null; /** Which of the first hints is showing, so the usual one stays away. */ guided?: Step | null; /** Someone jumped. */ onJump?: () => void; /** Whether a headset can show the city, and the keys of the pretend one. */ headset: { ready: boolean; keys: string | null }; /** Where the view and VR buttons go among the small buttons. */ vrSlot: HTMLElement | null; /** Whether someone wears a headset. */ onWorn: (on: boolean) => void; /** The tour starts here, right away, with the avatar someone had last. */ stop?: Landmark | null; /** Goes back to choose another avatar. */ onSwap: () => void; /** Whether someone is in the air: hovering, flying or high up. */ onAir: (up: boolean) => void; places: Listed[]; /** The map someone is in now. */ area: string; /** What the maps are stacked in, and the one on the screen. */ box: RefObject<HTMLDivElement | null>; layer: RefObject<{ node: HTMLElement; remove: () => void } | null>; listen: (node: HTMLElement) => Partial<Options>; dress: (view: CityView) => void; onCross: (to: Region, shown: Shown) => void; city: RefObject<CityView | null>; ready: boolean; step: "pick" | "walk"; /** A building is chosen, so Escape closes it first. */ reading: boolean; onClose: () => void; onStep: (to: "walk" | null) => void }) {
  /** The city they are in. Between two cities there is none. */
  const at = places.find((p) => p.id === areaId);
  const { t, count } = useText(), [person, setPerson] = useState("a"), [outfit, setOutfit] = useState<Outfit>("hoodie"), [state, setState] = useState<"idle" | "loading" | "failed">("idle"), [help, setHelp] = useState(true), [known, setKnown] = useState(false);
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
  /** Other people here: the connection, whether someone wants it, how many are here, and the list of emoji. */
  const live = useRef<Live | null>(null), [social, setSocial] = useState(true), [here, setHere] = useState<number | null>(null), [full, setFull] = useState(false), [emoji, setEmoji] = useState(false), [crowd, setCrowd] = useState(false), standing = useRef(areaId);
  if (step === "walk") { mingles.current = social; ridden.current = { way, coat }; }
  /** Choosing another avatar while roaming. Holds what they wear now, in case they change their mind. */
  const [dressing, setDressing] = useState<{ person: string; outfit: Outfit; title: number | null } | null>(null), pausedNow = useRef(paused);
  pausedNow.current = paused || dressing !== null;
  const undress = () => { if (dressing) { setPerson(dressing.person); setOutfit(dressing.outfit); setTitle(dressing.title); } setDressing(null); };
  const keepAvatar = () => { try { localStorage.setItem(KEY, nameOf(person, outfit)); localStorage.setItem(NAME, title === null ? NAMELESS : String(title)); } catch { /* storage is blocked */ } };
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
  const [saving, setSaving] = useState<"idle" | "busy" | "failed">("idle");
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
      setFloating(false); setIndoors(true); setSaving("idle"); setView("behind"); viewNow.current = "behind";
      setTray(false); setEmoji(false); setCrowd(false); setShop(null); setBig(false); setShared(null); setHelp(false); onClose();
    } catch (error) { console.error(error); setEntering("failed"); }
  };
  const goOut = () => {
    city.current?.exit();
    room.current = null;
    setIndoors(false); setSaving("idle"); setView("behind"); viewNow.current = "behind";
    me.current?.setView("behind");
    area.current?.focus({ preventScroll: true });
  };
  const inside = useRef({ goOut, goIn: () => void goIn(), can: false });
  inside.current = { goOut, goIn: () => void goIn(), can: Boolean(door) && !driving && !hovering && !high && !ride.aboard };
  // Going in or out puts another layer over the picture, which takes the keys.
  useEffect(() => { area.current?.focus({ preventScroll: true }); }, [indoors]);
  const save = async () => {
    setSaving("busy");
    const picture = await city.current?.snapshot().catch(() => null);
    if (!picture) return setSaving("failed");
    const file = new File([picture], `opencities-${standing.current.split("/").pop()}.jpg`, { type: picture.type });
    // A phone saves a photo from its share sheet. Elsewhere it is downloaded.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return setSaving("idle"); } catch (error) { if ((error as Error).name === "AbortError") return setSaving("idle"); }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file); link.download = file.name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    setSaving("idle");
  };
  /** Watches for the next city, and the map to leave when the roaming ends. */
  const next = useRef<ReturnType<typeof regions> | null>(null), left = useRef<(view: CityView) => void>(() => {});
  const listing = useRef<AbortController | null>(null);
  const [areas, setAreas] = useState<Region[]>([]);
  const me = useRef<Walker | null>(null), area = useRef<HTMLDivElement>(null), first = useRef<HTMLButtonElement>(null), done = useRef(onStep), air = useRef(onAir), jumped = useRef(onJump);
  done.current = onStep; air.current = onAir; jumped.current = onJump;
  /** Jumps, and says so only if it worked: nobody can while the map flies them somewhere. */
  const jump = () => { if (me.current?.jump()) jumped.current?.(); };
  useEffect(() => {
    try { const [p, o] = (localStorage.getItem(KEY) ?? "").split("+"); if (PEOPLE.includes(p)) setPerson(p); setOutfit(OUTFITS.find((x) => x === o) ?? "hoodie"); } catch { /* storage is blocked */ }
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
    keepAvatar();
    // Reading it now, because walking starts on foot.
    const rode = again && !wearing ? ridden.current : null;
    try {
      const walker = await city.current?.explore(FOLDER, a, arrive?.at, 0, arrive ? undefined : stop ?? undefined, arrive ? { y: arrive.y, facing: arrive.facing } : undefined);
      if (request.signal.aborted) return;
      if (!walker) return setState("failed");
      me.current = walker;
      setView("behind"); viewNow.current = "behind"; setSaving("idle"); room.current = null; setIndoors(false);
      // The city may have opened after this did, as with an invitation or another city, and it must be the one to leave.
      if (city.current) left.current(city.current);
      setWay("walk"); setTray(false); setCar("idle");
      const watch = (w: NonNullable<Walker>) => w.watch((now) => { setDriving(now.driving); setSkiing(now.skiing); setHovering(now.hovering); setHigh(now.high); setDiving(now.diving); air.current(now.hovering || now.high); });
      watch(walker);
      walker.name(called.current); walker.names(naming.current);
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
          onCross: (to, shown) => { left.current(shown.view); me.current = shown.walker; watch(shown.walker); setShop(null); onCross(to, shown);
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

  const quick = Boolean(stop || arrive || again || intoVr) && state !== "failed", startNow = useRef(start);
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
  const tap = (e: React.PointerEvent) => { const found = shopAt(e); setShop(found); setTray(false); setEmoji(false); setCrowd(false); if (!found) city.current?.tap(...spotOf(e)); };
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
    <div ref={fadeAway} className="appear fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/45 p-4" onPointerDown={(e) => { if (e.target === e.currentTarget) cancel(); }}>
    <div role="dialog" aria-modal="true" aria-label={t("walk.pick")} className="rise w-full max-w-md rounded-xl border border-white/15 bg-[#0a0a0a]/95 p-4 text-white shadow-2xl">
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
        {photo ? <>
          <button onClick={takePhoto} title="Esc" className={round}><Icon path={CROSS} />{t("walk.close")}</button>
          <button onClick={() => void save()} disabled={saving === "busy"} className={`${round} bg-[#f3c56b]! text-black`}><Icon path={CAMERA} />{t("walk.photo.save")}</button>
        </> : <>
          <button onClick={() => setFloating(room.current!.hover())} onMouseDown={(e) => e.preventDefault()} aria-pressed={floating} title="H" className={`${round} ${floating ? "text-[#f3c56b]" : ""}`}><Icon path={HOVER} /><span className="max-lg:sr-only">{t("walk.hover")}</span></button>
          <button onClick={() => setFloating(room.current!.jump())} onMouseDown={(e) => e.preventDefault()} title={t("walk.space")} className={round}><Icon path="M12 19V5M5.500 11.500 12 5l6.500 6.500" /><span className="max-lg:sr-only">{t("walk.jump")}</span></button>
          <button onClick={turnView} aria-pressed={view === "first"} title="V" className={`${round} ${view === "first" ? "text-[#f3c56b]" : ""}`}><Icon path={EYE} /><span className="max-lg:sr-only">{t("walk.view.first")}</span></button>
          <button onClick={takePhoto} title="P" className={round}><Icon path={CAMERA} /><span className="max-lg:sr-only">{t("walk.view.photo")}</span></button>
        </>}
      </div>
      {saving === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
    </>
  );
  return (
    <>
      <div ref={area} tabIndex={-1} role="application" aria-label={t("walk.keys")} className="absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing"
        onPointerDown={(e) => { if (from.current) return; from.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const f = from.current; if (!f && e.pointerType === "mouse") e.currentTarget.style.cursor = shopAt(e) ? "pointer" : ""; if (f?.id !== e.pointerId) return; f.far += Math.hypot(e.clientX - f.x, e.clientY - f.y); me.current?.look(e.clientX - f.x, e.clientY - f.y); f.x = e.clientX; f.y = e.clientY; }}
        onPointerUp={(e) => { const f = from.current; if (f?.id !== e.pointerId) return; from.current = null; if (f.far < 8 && !e.button) tap(e); }} onPointerCancel={() => { from.current = null; }} />
      <div className="absolute top-3 left-3 z-10 flex gap-2 max-lg:max-w-[calc(100%-4.75rem)] max-lg:gap-1.5">
      {/* The list of cities opens over this one, also in full screen. */}
      <button onClick={onCities} onMouseDown={(e) => e.preventDefault()} aria-label={at ? t("map.choose", { place: fullName(at) }) : t("explore")} title={t("explore")} className={TOP}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0" aria-hidden><circle cx="12" cy="12" r="9.500" /><path d="M2.500 12h19M12 2.500c3 2.800 4.200 6 4.200 9.500S15 18.700 12 21.500c-3-2.800-4.200-6-4.200-9.500S9 5.300 12 2.500Z" /></svg>
        <span className={`${LABEL} lg:max-w-60 lg:truncate lg:font-semibold`}>{at?.name ?? t("explore")}</span>
        <svg className="shrink-0 max-lg:hidden" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 9l7 7 7-7" /></svg>
      </button>
      {/* On a computer, the panel beside the city has a large button for this. */}
      <button onClick={() => onStep(null)} title={t("walk.leave")} className={`${TOP} max-lg:-order-1 lg:hidden`}><span className="text-[18px] leading-5"><Back /></span><span className={LABEL}>{t("walk.leave")}</span></button>
        {LIVE && <button onClick={() => { setShared(null); setCrowd(!crowd); }} onMouseDown={(e) => e.preventDefault()} aria-expanded={crowd} aria-label={`${t(social ? "live.public" : "live.private")}${here && here > 1 ? `, ${count("live.here", here)}` : ""}${social && full ? `, ${t("live.full")}` : ""}`} title={t("live.who")} className={TOP}>
          <Seen on={social} />
          <span className={`${LABEL} ${social && full ? "max-lg:hidden" : ""}`}>{t(social ? "live.public" : "live.private")}{here !== null && here > 1 && <span className="lg:hidden"> · {here}</span>}</span>
          {social && full && <span role="status" className={`${LABEL} lg:border-s lg:border-white/40 lg:ps-2`}>{t("live.full")}</span>}
          {here !== null && here > 1 && <span className="border-s border-white/40 ps-2 max-lg:hidden">{count("live.here", here)}</span>}
          <svg className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none max-lg:hidden ${crowd ? "rotate-180" : ""}`} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 9l7 7 7-7" /></svg>
        </button>}
        {LIVE && here !== null && <button onClick={invite} onMouseDown={(e) => e.preventDefault()} aria-label={t("invite")} title={t("invite.note")} className={TOP}>
          {/* A person and a plus. */}
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d="M10 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM3.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M19 7.500v6M16 10.500h6" /></svg>
          <span className={LABEL}>{t("invite")}</span>
        </button>}
      </div>
      {dressing && chooser}
      {door && !crowd && !big && !driving && !hovering && !high && !ride.aboard && <button onClick={() => void goIn()} disabled={entering === "loading"} title="Enter" className="absolute inset-x-0 top-[28%] z-30 mx-auto min-h-12 w-fit max-w-[calc(100%-2rem)] rounded-lg bg-[#f3c56b] px-6 text-lg font-semibold text-black shadow-2xl hover:brightness-105 disabled:opacity-60">{entering === "loading" ? t("walk.loading") : t("walk.enter", { name: door.name })}</button>}
      {door && entering === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 z-30 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
      {LIVE && crowd && <Crowd live={live} social={social} connected={here !== null} still={ride.aboard !== null} named={named} onNamed={showNames} onSocial={(on) => { if (on !== social) mingle(); }} onGo={join} onClose={() => { setCrowd(false); area.current?.focus({ preventScroll: true }); }} />}
      {/* The key starts the animation again on every press. */}
      {shared && <div key={shared.at} role="status" className="shared absolute top-16 left-3 max-lg:top-17 z-40 flex w-[min(17rem,calc(100%-1.5rem))] items-start gap-2.5 rounded-xl bg-white py-2.5 px-3 text-start text-black shadow-2xl">
        {shared.copied && <svg width="30" height="30" viewBox="0 0 30 30" fill="none" className="shrink-0" aria-hidden><circle className="shared-ring" cx="15" cy="15" r="13" fill="#1d8a4e" /><path className="shared-tick" d="m9 15.500 4.200 4.200L21.500 11" pathLength="1" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        <div className="min-w-0 flex-1">
          <p className={`pe-7 text-[17px] leading-tight font-bold ${shared.copied ? "text-[#14693a]" : ""}`}>{t(shared.copied ? "invite.copied" : "invite.blocked")}</p>
          {!shared.copied && <input readOnly value={shared.link} dir="ltr" aria-label={t("invite.blocked")} onFocus={(e) => e.currentTarget.select()} className="ph-no-capture my-1.5 min-h-11 w-full rounded-lg border border-black/25 px-2.5 text-base" />}
          <p className="mt-0.5 text-[13px] leading-snug">{t("invite.share")}{shared.brief && ` ${t("invite.brief")}`}</p>
        </div>
        <button onClick={() => { setShared(null); area.current?.focus({ preventScroll: true }); }} aria-label={t("walk.close")} className="absolute top-0 right-0 grid size-9 place-items-center rounded-lg hover:bg-black/6 pointer-coarse:size-11"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      </div>}
      {card && !big && <div role="group" aria-label={t("ride")} className="absolute inset-x-3 top-17 z-30 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] flex-wrap items-center justify-center gap-2 glass rounded-lg px-3 py-2 text-[15px] max-lg:top-44 landscape:max-lg:top-3 landscape:max-lg:left-92">
        {card.text && <p role="status" className="px-1 font-medium">{card.text}</p>}
        {card.buttons.map(([label, press, main]) => <button key={label} onClick={() => { press(); area.current?.focus({ preventScroll: true }); }} onMouseDown={(e) => e.preventDefault()} className={`min-h-11 rounded-lg px-3 font-semibold ${main ? "bg-[#f3c56b] text-black hover:brightness-105" : "bg-white/20 hover:bg-white/30"}`}>{label}</button>)}
      </div>}
      {/* Among the small buttons with the weather, so the buttons for moving stay few. */}
      {vrSlot && createPortal(<>
        <button onClick={turnView} onMouseDown={(e) => e.preventDefault()} aria-pressed={view === "first"} aria-label={t("walk.view.first")} title={`${t("walk.view.first")} (V)`} className={`grid size-11 touch-manipulation place-items-center ${view === "first" ? "text-[#f3c56b]" : ""}`}><Icon path={EYE} /></button>
        <button onClick={takePhoto} onMouseDown={(e) => e.preventDefault()} aria-label={t("walk.view.photo")} title={`${t("walk.view.photo")} (P)`} className="grid size-11 touch-manipulation place-items-center"><Icon path={CAMERA} /></button>
      </>, vrSlot)}
      {vr !== "none" && vrSlot && createPortal(<button onClick={() => void wear()} disabled={vr === "loading"} aria-label={t(vr === "loading" ? "walk.vr.loading" : "walk.vr")} title={t("walk.vr")} className="grid size-11 place-items-center">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={vr === "loading" ? "animate-pulse" : ""} aria-hidden><path d={VR} /></svg>
      </button>, vrSlot)}
      {vr === "ask" && <div className="absolute inset-x-4 top-1/4 z-40 mx-auto grid w-fit justify-items-center gap-2 rounded-xl bg-[#0a0a0a]/90 p-4 text-white shadow-2xl">
        <button onClick={() => void wear()} className="min-h-18 rounded-xl bg-[#f3c56b] px-10 text-2xl font-semibold text-black hover:brightness-105">{t("walk.vr")}</button>
        <button onClick={() => setVr("ready")} className="min-h-11 px-4 text-[15px] underline underline-offset-2">{t("walk.close")}</button>
      </div>}
      {vr === "failed" && <p role="alert" className="absolute inset-x-6 top-1/3 mx-auto w-fit glass rounded-lg px-4 py-2 text-[15px]">{t("walk.failed")}</p>}
      {skiing && !big && <p className="pointer-events-none absolute bottom-10 left-1/2 z-20 -translate-x-1/2 glass rounded-lg px-4 py-2 text-center text-xl font-semibold whitespace-nowrap tabular-nums max-lg:top-43 max-lg:bottom-auto max-lg:text-base landscape:max-lg:top-32" dir="ltr">{run.kmh} km/h · {run.meters} m</p>}
      {skiing && run.out && !big && <p role="status" className="pointer-events-none absolute bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-lg bg-[#f3c56b] px-4 py-2 text-center text-[15px] font-semibold whitespace-nowrap text-black max-lg:top-55 max-lg:bottom-auto landscape:max-lg:top-44"><span className="pointer-coarse:hidden">{t("walk.ski.break")}</span><span className="hidden pointer-coarse:inline">{t("walk.ski.break.tap")}</span></p>}
      {help && !guided && !shop && !card && <p role="note" className={`pointer-events-none absolute inset-x-3 mx-auto w-fit ${LIVE ? "top-32 max-w-[max(17rem,calc(100%-24rem))] max-lg:top-48 max-lg:max-w-full" : "top-3 max-w-[calc(100%-30rem)]"} glass rounded-lg px-4 py-2 text-center text-[15px] pointer-coarse:hidden`}>{t(skiing ? "walk.keys.ski" : driving ? (way === "coupe" ? "walk.keys.drive" : "walk.keys.ride") : "walk.keys")}</p>}
      {help && !skiing && !guided && !big && !shop && !card && <p role="note" className={`pointer-events-none absolute inset-x-6 top-48 mx-auto hidden w-fit landscape:max-lg:top-17 landscape:max-lg:right-3 ${starred ? "landscape:max-lg:left-94" : "landscape:max-lg:left-76"} lg:landscape:top-32 lg:landscape:max-w-[calc(100%-25rem)] glass rounded-lg px-4 py-2 text-center text-[15px] pointer-coarse:block`}>{t(driving ? (way === "coupe" ? "walk.touch.drive" : "walk.touch.ride") : "walk.touch")}</p>}
      <SmallMap key={`${areaId} ${areas.length}`} next={neighborsOf(areas, areaId).map((a) => ({ id: a.id, name: places.find((p) => p.id === a.id)?.name ?? a.name, center: a.center }))} onLeave={leave} onPerson={join} city={city} big={big} onBig={(to) => { setBig(to); if (!to) area.current?.focus({ preventScroll: true }); }} />
      {shop && !big && <Shop key={shop.id} shop={shop} onClose={() => { setShop(null); area.current?.focus({ preventScroll: true }); }} />}
      {!big && <Stick onMove={(x, y) => me.current?.push(x, y)} />}
      {!big && <div role="group" aria-label={t("walk.moves")} className="absolute right-3 bottom-12 z-30 flex gap-2 pointer-coarse:right-4 pointer-coarse:bottom-14 pointer-coarse:grid pointer-coarse:auto-rows-fr pointer-coarse:grid-cols-2">
        {/* All the same size. On a phone, Down and Emoji are above Hover and Jump. */}
        {high && <Move name={t("walk.down")} hint={t("walk.shift")} side={1} on={diving} onPress={() => me.current?.dive(true)} onRelease={() => me.current?.dive(false)} icon="M12 5v14M5.500 12.500 12 19l6.500-6.500" />}
        {here !== null && <Move name={t("live.emoji")} hint="E" side={2} on={emoji} onPress={() => { setTray(false); setEmoji(!emoji); }} icon="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.500 14.500c.800 1.300 2 2 3.500 2s2.700-.700 3.500-2M9 9.500h.01M15 9.500h.01" />}
        {!ride.aboard && !skiing && <Move name={t("walk.hover")} hint="H" side={1} on={hovering} onPress={() => me.current?.hover()} icon={isGear(way) ? DRAWN[way] : HOVER} />}
        {!ride.aboard && <Move name={t("walk.jump")} hint={t("walk.space")} side={2} onPress={jump} icon="M12 19V5M5.500 11.500 12 5l6.500 6.500" />}
      </div>}
      {!big && !ride.aboard && <button onClick={() => { setEmoji(false); setTray(!tray); }} onMouseDown={(e) => e.preventDefault()} aria-expanded={tray} className={`absolute ${starred ? "top-17 left-47 max-w-[calc(100%-12.5rem)]" : "top-29 left-34 max-w-[calc(100%-9.25rem)] landscape:max-lg:top-17"} flex min-h-11 touch-manipulation items-center gap-2 rounded-lg px-3 text-start text-black shadow-lg select-none lg:top-auto lg:right-3 lg:bottom-28 lg:left-auto lg:min-h-18 lg:w-72 lg:max-w-none lg:gap-3 lg:rounded-xl lg:px-4 ${tray ? "bg-[#f3c56b]" : "bg-white hover:bg-[#fff3d9]"}`}>
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 max-lg:size-6 ${car === "loading" ? "animate-pulse" : ""}`} aria-hidden><path d={skiing ? SKI : DRAWN[way]} /></svg>
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] leading-tight max-lg:sr-only">{t("walk.ways")}</span><span className="block truncate text-[15px] leading-tight font-semibold lg:text-xl">{skiing ? t("walk.way.ski") : t(`walk.way.${way}`)}</span></span>
        <kbd className="rounded border border-black/40 px-1.5 text-[12px] leading-5 max-lg:hidden pointer-coarse:hidden" aria-hidden>F</kbd>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform duration-200 motion-reduce:transition-none max-lg:size-3.5 ${tray ? "rotate-180" : ""} lg:-scale-y-100`} aria-hidden><path d="M5 9l7 7 7-7" /></svg>
      </button>}
      {!big && emoji && here !== null && <section ref={fadeAway} aria-label={t("live.say")} className="rise ph-no-capture absolute right-3 bottom-28 z-40 w-[min(23rem,calc(100%-1.5rem))] lg:right-17 max-h-[calc(100%-11rem)] overflow-y-auto rounded-xl bg-white p-2 text-black shadow-2xl pointer-coarse:bottom-50 pointer-coarse:max-h-[calc(100%-17rem)] landscape:pointer-coarse:bottom-3 landscape:pointer-coarse:max-h-[calc(100%-1.5rem)]">
        <div className="grid grid-cols-8">
          {EMOJI.map((x, n) => <button key={x} onMouseDown={(e) => e.preventDefault()} onClick={() => say(n)} title={n < 8 ? String(n + 1) : undefined} className="grid aspect-square touch-manipulation place-items-center rounded-lg text-[26px] leading-none hover:bg-black/10">{x}</button>)}
        </div>
      </section>}
      {!big && tray && !ride.aboard && <section ref={fadeAway} aria-label={t("walk.ways")} className="rise absolute inset-x-3 bottom-12 z-31 ml-auto max-w-lg rounded-xl bg-white p-3 text-black shadow-2xl lg:bottom-49 lg:left-auto lg:w-2xl lg:max-w-none">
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

/** The buttons over the city's top corner. On phones each has its words below its icon, in up to two short lines, and ends where the small map begins. */
const TOP = "flex min-h-11 items-center justify-center gap-2 glass rounded-lg px-3 text-[15px] font-medium max-lg:h-13 max-lg:min-w-13 max-lg:max-w-22 max-lg:flex-col max-lg:gap-0.5 max-lg:px-1.5 max-lg:text-[11px] max-lg:leading-[1.1]", LABEL = "max-lg:line-clamp-2 max-lg:text-center max-lg:text-balance";
/** Two people when others can see you, and a lock when they can't. */
const Seen = ({ on }: { on: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={on ? "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.300a3.500 3.500 0 0 1 0 6.400M18 14.500c2.100.800 3.500 2.800 3.500 5.500" : "M5 11h14v9.500H5ZM8 11V7.500a4 4 0 0 1 8 0V11M12 15v2"} /></svg>
);

const Icon = ({ path }: { path: string }) => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden><path d={path} /></svg>;

/** One way to get around, in the list of them. */
const Tile = ({ name, drawn, on, onPick }: { name: string; drawn: string; on: boolean; onPick: () => void }) => (
  <button onClick={onPick} onMouseDown={(e) => e.preventDefault()} aria-pressed={on} className={`flex min-w-0 touch-manipulation flex-col items-center gap-1 rounded-lg px-0.5 pt-2.5 pb-2 text-[13px] leading-tight font-medium lg:text-[15px] ${on ? "bg-[#f3c56b]" : "bg-black/6 hover:bg-black/12"}`}>
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={drawn} /></svg>
    <span className="block w-full truncate text-center">{name}</span>
  </button>
);

/** One way to move. It acts as soon as it is pressed, or for as long as it is held if it has `onRelease`, and keeps the keyboard with the city, so Space still jumps after a click. */
function Move({ name, hint, icon, on, side, busy, onPress, onRelease }: { name: string; hint: string; icon: string; on?: boolean; /** Its column on a phone, so no button moves when another comes or goes. */ side?: 1 | 2; busy?: boolean; onPress: () => void; onRelease?: () => void }) {
  return (
    <button aria-pressed={on} disabled={busy} onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => { if (e.button !== 0) return; if (onRelease) e.currentTarget.setPointerCapture(e.pointerId); onPress(); }} onPointerUp={onRelease} onPointerCancel={onRelease} onKeyUp={onRelease} onBlur={onRelease} onKeyDown={(e) => { if (!e.repeat && (e.code === "Enter" || e.code === "Space")) { e.preventDefault(); onPress(); } }} onContextMenu={(e) => e.preventDefault()}
      className={`flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-lg px-3.5 text-[15px] font-medium select-none disabled:opacity-60 pointer-coarse:min-h-15 pointer-coarse:min-w-19 pointer-coarse:flex-col pointer-coarse:gap-0.5 pointer-coarse:px-2 pointer-coarse:text-[13px] ${side === 1 ? "pointer-coarse:col-start-1" : side === 2 ? "pointer-coarse:col-start-2" : ""} ${on ? "bg-[#f3c56b] text-black" : "glass"}`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={busy ? "animate-pulse" : ""} aria-hidden><path d={icon} /></svg>
      {name}
      <kbd className={`rounded border px-1.5 text-[12px] leading-5 pointer-coarse:hidden ${on ? "border-black/40" : "border-white/40"}`} aria-hidden>{hint}</kbd>
    </button>
  );
}

export const KINDS = ["restaurant", "cafe", "fast_food", "clothes", "convenience", "hairdresser", "bar", "beauty", "pub", "bank", "supermarket", "pharmacy", "bakery"];
/** What the map records about a shop. Google Maps opens only when someone follows the link. */
export function Shop({ shop, over = false, onClose }: { shop: ShopCard; /** Over the map view, which is low on a phone: the card stays short, so the shop shows below it. */ over?: boolean; onClose: () => void }) {
  const { t } = useText(), open = useOpen(), { week, now } = shop;
  const state = now && open(now, shop.day);
  const link = "font-medium text-[#9cc9ee] underline", place = shop.address ?? shop.at.join(",");
  return (
    <section aria-label={shop.name} className={`absolute top-3 right-17 z-30 max-h-[calc(100%-8rem)] w-80 max-w-[calc(100%-5rem)] max-lg:top-17 ${over ? "max-sm:max-h-[40%]" : "max-sm:max-h-[calc(100%-20rem)]"} overflow-y-auto glass rounded-lg p-4 text-[15px]`}>
      <div className="flex items-start justify-between gap-2"><h2 className="text-xl leading-tight font-semibold wrap-anywhere">{shop.name}</h2>
        <button onClick={onClose} aria-label={t("walk.close")} className="-mt-2.5 -me-2.5 grid size-11 shrink-0 place-items-center"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      <p>{t(KINDS.includes(shop.kind) ? (`shop.kind.${shop.kind}` as Key) : "shop.kind.other")}</p>
      {state && <p className={`mt-2 font-semibold ${now.open ? "text-[#8fe0a4]" : "text-[#ffb4a3]"}`}>{state}</p>}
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
    <section aria-label={t("live.who")} className="ph-no-capture absolute top-16 left-3 z-50 flex max-h-[calc(100%-5rem)] w-[min(20rem,calc(100%-1.5rem))] flex-col rounded-xl bg-white p-3 text-start text-black shadow-2xl max-lg:top-17">
      <div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{t("live.who")}</h2>
        <button onClick={onClose} aria-label={t("walk.close")} className="-my-2 -me-2 grid size-11 place-items-center rounded-lg hover:bg-black/6"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></div>
      <div role="group" aria-label={t("privacy.live")} className="mt-2 grid shrink-0 grid-cols-2 gap-2">
        {[true, false].map((on) => <button key={String(on)} onClick={() => onSocial(on)} aria-pressed={social === on} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-[15px] font-medium ${social === on ? "bg-[#f3c56b]" : "bg-black/6 hover:bg-black/12"}`}><Seen on={on} />{t(on ? "live.public" : "live.private")}</button>)}
      </div>
      <p className="mt-1.5 text-[13px] leading-snug">{t(social ? "live.public.note" : "live.private.note")}</p>
      <button role="switch" aria-checked={named} onClick={() => onNamed(!named)} onMouseDown={(e) => e.preventDefault()} className="mt-2 flex min-h-11 w-full shrink-0 touch-manipulation items-center justify-between gap-3 rounded-lg bg-black/6 px-3 text-start text-[15px] font-medium hover:bg-black/12">{t("live.names")}
        <span className={`flex h-6 w-10 shrink-0 rounded-full p-0.5 ${named ? "justify-end bg-[#1d8a4e]" : "bg-black/45"}`} aria-hidden><span className="size-5 rounded-full bg-white" /></span>
      </button>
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

/** Where the small map lies. Large, it is over the other buttons on phones, and beside them on larger screens. */
const mapPlace = (big: boolean) => `absolute overflow-hidden rounded-lg border-2 border-white shadow-lg ${big ? "inset-3 z-40 lg:top-30 lg:right-17 lg:bottom-10 lg:left-10 lg:z-20" : "top-17 left-3 z-20 h-24 w-28 lg:top-auto lg:bottom-10 lg:h-36 lg:w-48"}`;
/** Where you are, in the corner. Choosing a street goes there, and a larger map reaches the whole city. */
function SmallMap({ next, onLeave, onPerson, city, big, onBig }: { /** Goes to someone whose dot was chosen. */ onPerson: (id: string) => void; /** Cities someone can go on to. */ next: { id: string; name: string; center: [number, number] }[]; /** Goes to a spot on another map. */ onLeave: (at: [number, number], city?: string) => void; city: RefObject<CityView | null>; big: boolean; onBig: (to: boolean) => void }) {
  const { t } = useText(), canvas = useRef<HTMLCanvasElement>(null), map = useRef<Awaited<ReturnType<CityView["map"]>>>(null), change = useRef(onBig), cities = useRef(next), leave = useRef(onLeave), person = useRef(onPerson), size = useRef(big), box = useRef<HTMLElement>(null);
  change.current = onBig; leave.current = onLeave; person.current = onPerson;
  useEffect(() => {
    let gone = false;
    city.current?.map(canvas.current!, () => { if (size.current) change.current(false); }, cities.current, (at, to) => leave.current(at, to), (id) => person.current(id)).then((m) => { if (gone) return m?.remove(); map.current = m; if (size.current) m?.big(true); });
    return () => { gone = true; map.current?.remove(); map.current = null; };
  }, [city]);
  useEffect(() => { if (size.current === big) return; size.current = big; map.current?.big(big); }, [big]);
  useGrow(box, big, mapPlace);
  const tool = "grid size-11 place-items-center", icon = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;
  return (
    <section ref={box} aria-label={t("walk.map")} className={mapPlace(big)}>
      <canvas ref={canvas} className="block size-full cursor-pointer" />
      {big && <p className="appear pointer-events-none absolute top-2 left-2 glass rounded-lg px-3.5 py-2 text-[15px]">{t("walk.map")}</p>}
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
    <div aria-hidden onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e); }} onPointerUp={stop} onPointerCancel={stop} className="absolute bottom-16 left-5 hidden size-32 touch-none place-items-center glass rounded-full pointer-coarse:grid">
      <span className="size-14 rounded-full bg-white/85" style={{ transform: `translate(${at[0]}px, ${at[1]}px)` }} />
    </div>
  );
}
