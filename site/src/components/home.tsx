"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { type CityView, type Landmark, mountCity, type Options, type Picked, type Region, type ShopCard, type Shown, type Time } from "opencities/engine";
import { Music } from "./music";
import { NearButton, type OnNear, remember } from "./near";
import { Weekly } from "./weekly";
import { track } from "@/lib/analytics";
import { fullName, type Listed, where } from "@/lib/brand";
import { HERE } from "@/lib/early";
import { Divider, WIDTH } from "./divider";
import { Footer, Header } from "./header";
import { ContributePanel, type ContributeTab, PickedPanel, UsePanel } from "./panels";
import type { OpenCity, Part } from "@/lib/cities";
import { Explorers } from "./explorers";
import { BuiltBy, MakersPanel } from "./makers";
import type { Here, Target } from "./finds";
import { Search } from "./search";
import { addressIn, localeOf, pathOf, readAddress } from "@/lib/language";
import { Back, usePlaces, useText } from "./text";
import { MOVES } from "@/lib/moves";
import { calm, useStay, useSteadyMap } from "./motion";
import { Handle, type Height, HEIGHTS } from "./sheet";
import { badgeOf, landmarkIn, nextOf, seenOf } from "@/lib/tour";
import { type Burst, Confetti } from "./confetti";
import { Cheer, progress, TourButton, TourNext, useProgress } from "./tour";
import { MapButton, type Ridden, Shop, type Voyage, Walk, WalkButton, VR } from "./walk";
import { ClickHint, FreeHint, JumpHint, Spot, useGuide } from "./guide";
import { type Sky, TimeOfDay, Weather } from "./weather";
import { useHeadset } from "@/lib/headset";
import { type Invited, invitedTo, joinRoom } from "@/lib/live";
import { wayTo } from "@/lib/roaming";

const Explore = dynamic(() => import("./explore").then((m) => m.Explore), { ssr: false });
const World = dynamic(() => import("./world").then((m) => m.World), { ssr: false });
const Celebrate = dynamic(() => import("./celebrate").then((m) => m.Celebrate), { ssr: false });
/** Pages with their own address, so people can share them. */
export type Page = "contribute" | "use" | "explore";
export type To = { page?: Page; building?: string; /** Goes on from the last page instead of adding one to go back to. */ replace?: boolean };

/** Whether the panel is beside the map. On phones it covers the map, so there it stays closed during a flight. */
const beside = () => matchMedia("(min-width: 64rem)").matches;

export function Home({ places: all, id, page, building, touring, onGo }: { places: Listed[]; id: string; page?: Page; building?: string; /** A link asked for the tour, so it starts right away. */ touring?: boolean; onGo: (id: string, to?: To) => void }) {
  const { t, count, language } = useText(), said = useRef("");
  const places = usePlaces(all);
  const [picked, setPicked] = useState<Picked | null>(null), [crew, setCrew] = useState<string | null>(null), exploring = page === "explore", world = page === "contribute", away = exploring || world, panel = page === "contribute" ? "add" : page === "use" ? "use" : picked ? "picked" : crew === id ? "makers" : "home";
  // What someone searched for stays out of the address. A crafted link could otherwise put words into the prompt people copy.
  const [subject, setSubject] = useState("");
  // The large cities still open are a tab of Contribute, with rings on its globe. Their list loads when somebody opens it.
  const [tab, setTab] = useState<ContributeTab>("prompt"), [still, setStill] = useState<{ open: OpenCity[]; parts: Part[] } | null>(null), [part, setPart] = useState<number | null>(null), [wish, setWish] = useState<number | null>(null);
  useEffect(() => { if (page === "contribute" && new URLSearchParams(location.search).get("tab") === "open") setTab("open"); }, [page]);
  useEffect(() => {
    if (tab !== "open" || still) return;
    let here = true;
    void Promise.all([import("@/lib/cities"), import("@/lib/cities.json")]).then(([{ stillOpen }, { default: cities }]) => { if (here) setStill(stillOpen(cities as Parameters<typeof stillOpen>[0], all)); }).catch(() => {});
    return () => { here = false; };
  }, [tab, still, all]);
  const turnTab = (to: ContributeTab) => { const q = new URLSearchParams(location.search); if (to === "open") q.set("tab", to); else q.delete("tab"); history.replaceState(null, "", location.pathname + (q.size ? `?${q}` : "")); setTab(to); setWish(null); setPart(null); };
  const [load, setLoad] = useState<{ id: string; state: "loading" | "ready" | "failed" | "no3d"; tileError: boolean }>({ id, state: "loading", tileError: false });
  const [attempt, setAttempt] = useState(0);
  const retry = () => { setLoad({ id, state: "loading", tileError: false }); setAttempt((n) => n + 1); };
  const box = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null), city = useRef<CityView | null>(null), wanted = useRef(building), changed = useRef(onGo), /** The id of the page that is open, empty for a business. */ had = useRef<string | null>(null);
  const [full, setFull] = useState(false), [height, setHeight] = useState<Height>("open"), [rising, setRising] = useState(false), [width, setWidth] = useState(WIDTH), [open, setOpen] = useState(true);
  // The weather and time of day stay the same from one city to the next.
  const [sky, setSky] = useState<Sky>(null), skyNow = useRef<Sky>(null);
  const change = (to: Sky) => { skyNow.current = to; setSky(to); city.current?.weather(to); };
  // Null until someone presses the flower, so the trees bloom by themselves in spring.
  const [bloom, setBloom] = useState<boolean | null>(null), bloomNow = useRef<boolean | null>(null);
  const flower = (to: boolean) => { bloomNow.current = to; setBloom(to); city.current?.bloom(to); };
  // Shown once, the first time someone touches the map.
  const [hint, setHint] = useState<"new" | "shown" | "done">("new");
  useEffect(() => { if (hint !== "shown") return; const t = setTimeout(() => setHint("done"), 5000); return () => clearTimeout(t); }, [hint]);
  const [time, setTime] = useState<Time>("afternoon"), timeNow = useRef<Time>("afternoon");
  const pass = (to: Time) => {
    timeNow.current = to; setTime(to); city.current?.time(to);
    const zone = city.current?.place.clock;
    setNote(to === "night" && zone ? { clock: new Intl.DateTimeFormat(localeOf(language), { hour: "numeric", minute: "2-digit", timeZone: zone }).format() } : null);
  };
  const settle = useCallback((h: Height) => setHeight((was) => { setRising(was === "closed" && h !== "closed"); return h; }), []);
  // Walking keeps the panel beside the city. Full screen is only for whoever asks for it.
  /** Someone wears a headset, where the tour can't take them anywhere yet. */
  const [worn, setWorn] = useState(false);
  /** The camera circles the person for a picture, so only the city and two buttons show. */
  const [photo, setPhoto] = useState(false);
  const [stop, setStop] = useState<Landmark | null>(null), [walk, setWalk] = useState<"pick" | "walk" | null>(null);
  // Full screen stays full: a chosen building's page waits in the panel until someone leaves full screen themselves.
  const chosen = walk === "walk" && panel === "picked", reading = chosen && !full;
  // A flight to a landmark holds the panel still until the landmark's page is there.
  const [boarding, setBoarding] = useState(false);
  /** Whether the panel is beside the map, as on a computer. Until this runs, the classes below decide by the width. */
  const [wide, setWide] = useState(true);
  useEffect(() => { const m = matchMedia("(min-width: 64rem)"), set = () => setWide(m.matches); set(); m.addEventListener("change", set); return () => m.removeEventListener("change", set); }, []);
  // On a phone the header and the panel would take the room that the stick and the buttons need, most of all with the phone on its side. So they wait out of sight while someone roams, and the panel comes over the city when a building is chosen.
  const tucked = walk === "walk" && !wide && !full, sided = !full && !photo && (!tucked || chosen || Boolean(page));
  const place = places.find((p) => p.id === id)!;
  /** The panel slides away on a computer. Reading a building's page while roaming brings it back. */
  const shut = !open && !reading, drawer = useRef<HTMLDivElement>(null);
  useSteadyMap(shut, drawer, box);
  // The city stays until the globe has covered it, and the globe until it has faded away. The page that fades keeps the name of the city it came from.
  // From a city, Explore flies out to the globe, and back down when it closes. Any other way in or out fades.
  const [trip, setTrip] = useState<{ page?: Page; id: string; flies: boolean; /** How far the city falls, once the globe is ready to be seen. */ to: [number, number] | null }>({ page, id, flies: false, to: null }), map = useRef<HTMLDivElement>(null), /** Kept while the globe is there, for whoever turns round on the way. */ land = useRef<[number, number] | null>(null);
  if (trip.page !== page || trip.id !== id) setTrip({ page, id, to: exploring ? land.current : null, flies: MOVES.flight > 0 && trip.id === id && !calm() && (exploring ? !trip.page && load.state === "ready" && load.id === id && !walk && !full && !photo : !page && trip.page === "explore" && trip.flies) });
  const { flies } = trip, fallen = flies && exploring && trip.to;
  const globeReady = useCallback(([x, y]: [number, number]) => {
    const r = map.current?.getBoundingClientRect();
    if (r) land.current = [x - r.left - r.width / 2, y - r.top - r.height / 2];
    setTrip((was) => (was.flies && was.page === "explore" ? { ...was, to: land.current } : was));
  }, []);
  const listed = useStay(exploring, flies ? MOVES.flight * 0.8 : MOVES.globe), globed = useStay(world, MOVES.globe), uncovered = useStay(!away || (flies && !fallen), flies ? MOVES.flight * 0.6 : MOVES.globe), landing = flies && !exploring && listed, from = useRef(place);
  useEffect(() => { if (!listed) land.current = null; }, [listed]);
  const tripping = flies && (exploring || landing);
  const direct = useRef(exploring);
  if (exploring) from.current = place; else direct.current = false;
  /** Set to null by the first change of page, so nothing moves when the site opens. */
  const began = useRef<string | null>(panel);
  if (panel !== began.current) began.current = null;
  said.current = t("map.label", { place: place.name });
  /** They pressed the headset button on the map, so roaming starts right in VR. */
  const [intoVr, setIntoVr] = useState(false);
  const stroll = (to: "walk" | null) => { setIntoVr(false); if (!to) { setFound(null); setAgain(false); setStop(null); setArrive(null); setAim(null); setCheer(null); setBoarding(false); } if (to) track("roam started", { place: id });
    setWalk(to);
  };
  // The first hints: the roam button, then jumping, then a building, then the city is theirs.
  const [guide, setGuide] = useGuide(), guideNow = useRef(guide), roam = useRef<HTMLDivElement>(null);
  guideNow.current = guide;
  useEffect(() => { if (walk === "walk" && (guide === "roam" || guide === "wait")) setGuide("jump"); }, [walk, guide, setGuide]);
  const strollNow = useRef(stroll);
  strollNow.current = stroll;
  /** The map on the screen. Roaming into the next city changes it without opening anything again. */
  const layer = useRef<{ node: HTMLElement; remove: () => void } | null>(null), passed = useRef<string | null>(null), idNow = useRef(id);
  idNow.current = id;
  const strolling = useRef(false);
  /** The area someone roamed into, when it isn't the city in the address. */
  const [area, setArea] = useState<Region | null>(null), areaNow = useRef(area);
  areaNow.current = area;
  // The address follows a moment after someone roams into the next city, whose map is already here.
  const state = load.id === id || load.id === area?.id || walk === "walk" ? load.state : "loading", tileError = state === "ready" && load.tileError;
  const [roamed, setRoamed] = useState(0);
  /** Whoever roams keeps roaming in the next city, as the same person. `mingles` is whether they were in Public, and `ridden` what they rode. */
  const [again, setAgain] = useState(false), mingles = useRef<boolean | null>(null), ridden = useRef<Ridden | null>(null), last = useRef(id), roams = useRef(false);
  roams.current = walk === "walk" || (walk === "pick" && again);
  /** Takes someone in avatar mode to another city, with their ride and everybody on it. */
  const voyage = useRef<Voyage | null>(null), landed = useRef(id);
  landed.current = load.id;
  const course = (to: string) => wayTo(to, { roaming: strolling.current && city.current !== null, here: landed.current, connected: Boolean(voyage.current?.ready()) });
  const courseNow = useRef(course);
  courseNow.current = course;
  useEffect(() => {
    const moved = last.current !== id, on = roams.current;
    last.current = id;
    // Choosing an avatar for the first time is no roaming yet, and the choice would cover the page.
    if (!moved) { if (page && walk === "pick" && !again && !arrive && !stop && !intoVr) strollNow.current(null); return; }
    // They walked, drove or flew across, or they travel there from here.
    if (passed.current !== null || courseNow.current(id) !== "open") return;
    // The city opens anew, and they start in it as they were.
    setRoamed((n) => n + 1);
    strollNow.current(null);
    if (on) { setAgain(true); setWalk("pick"); }
  }, [id, page]);
  /** Another avatar in the same spot, on the same ride. */
  const redress = () => {
    const p = landed.current === id && !areaNow.current?.link ? city.current?.pass() : null;
    stroll(null);
    if (p) setArrive({ at: p.at, y: p.y, facing: p.yaw });
    setAgain(true); setWalk("pick"); setRoamed((n) => n + 1);
  };
  // An invitation from someone who roams here: its ending leaves the address, and the visitor starts right where it leads.
  const [arrive, setArrive] = useState<Invited | null>(null), sent = useRef<Invited | null>(null);
  useEffect(() => {
    // Kept, because React runs this twice while developing, and the address holds it only the first time.
    const to = (sent.current ??= invitedTo(location.search));
    if (!to) return;
    history.replaceState(history.state, "", location.pathname);
    if (to.room && to.pass) joinRoom(to.room, to.pass);
    setArrive(to); setWalk("pick");
  }, []);

  // The map fills the page, and the whole screen where the browser allows it. iPhones only allow the first.
  const fill = (on: boolean) => {
    setFull(on);
    if (on) document.documentElement.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  useEffect(() => {
    if (!full) return;
    const left = () => { if (!document.fullscreenElement) setFull(false); }, key = (e: KeyboardEvent) => { if (e.key === "Escape" && !walk) setFull(false); };
    document.addEventListener("fullscreenchange", left);
    addEventListener("keydown", key);
    return () => { document.removeEventListener("fullscreenchange", left); removeEventListener("keydown", key); };
  }, [full, walk]);
  // A city that can't open has nowhere to roam.
  useEffect(() => { if (again && walk === "pick" && (state === "failed" || state === "no3d")) strollNow.current(null); }, [again, walk, state]);
  changed.current = onGo;
  const reveal = useCallback((same = false) => { if (!same) side.current?.scrollTo(0, 0); setHeight((h) => (h === "closed" ? "open" : h)); setOpen(true); }, []);
  useEffect(() => { if (page === "contribute" || page === "use") reveal(); }, [page, reveal]);
  // The globe on Contribute needs the panel beside it.
  useEffect(() => { if (world) setFull(false); }, [world]);
  // Someone who arrives on Explore or Contribute doesn't wait for a city they can't see yet.
  const [seen, setSeen] = useState(!away);
  if (!away && !seen) setSeen(true);

  /** Where a search leads: what is still to be reached, the latest one, whether someone is on their way to its city, and the page of a shop. */
  const sought = useRef<Target | null>(null), seek = useRef(0), sailing = useRef<object | null>(null), [moored, setMoored] = useState(0), [found, setFound] = useState<ShopCard | null>(null);
  const listenNow = useRef<(node: HTMLElement) => Partial<Options>>(() => ({})), dressNow = useRef<(c: CityView) => void>(() => {});
  /** The map of the city next door, while it opens behind the one on the screen. */
  const ahead = useRef<{ id: string; stop: () => void } | null>(null), crossNow = useRef<(to: Region, shown: Shown) => void>(() => {});
  /** Someone moved the view into the next city. Both maps already draw both cities, so the change can't be seen. */
  const enter = useCallback((node: HTMLElement, to: { id: string; name: string; center: [number, number]; reach: number; link?: boolean } | null) => {
    ahead.current?.stop();
    if (!to || layer.current?.node !== node || !city.current) return;
    const from = city.current, holder = document.createElement("div"), { goal } = from.gaze();
    holder.style.cssText = "position:absolute;inset:0;opacity:0;pointer-events:none";
    holder.inert = true;
    box.current!.prepend(holder);
    let over = false, remove = () => {};
    const stop = () => { if (over) return; over = true; if (ahead.current === mine) ahead.current = null; remove(); holder.remove(); }, mine = { id: to.id, stop };
    ahead.current = mine;
    remove = mountCity(holder, {
      ...listenNow.current(holder), place: to.id, base: "/places", label: said.current, onError: stop,
      camera: { at: goal.at, facing: (-goal.angle * 180) / Math.PI, rise: goal.rise, distance: goal.distance },
      onReady: (view) => void (async () => {
        dressNow.current(view);
        // It waits until the city they came from is in the new map too.
        const began = performance.now();
        await new Promise((r) => setTimeout(r, 300));
        while (!over && !view.joined() && performance.now() - began < 12_000) await new Promise((r) => setTimeout(r, 100));
        // Changing maps under a finger would end the drag.
        while (!over && from.dragging()) await new Promise((r) => setTimeout(r, 30));
        if (over || layer.current?.node !== node || strolling.current) return stop();
        over = true;
        ahead.current = null;
        view.adopt(from.gaze());
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const old = layer.current;
        holder.inert = false;
        holder.style.cssText = "position:absolute;inset:0;z-index:1";
        crossNow.current(to, { node: holder, view, remove } as unknown as Shown);
        setTimeout(() => { old.remove(); old.node.remove(); holder.style.zIndex = ""; }, 60);
      })(),
    });
  }, []);
  // The tour of the city on the screen, which can be the next one someone roamed into.
  const [tour, setTour] = useState<{ id: string; stops?: Landmark[] }>({ id }), [aim, setAim] = useState<string | null>(null), aimNow = useRef(aim), flying = useRef(false), told = useProgress();
  /** Whether a headset is there, for the VR button beside the weather and the one while roaming. */
  const headset = useHeadset(flying);
  /** Whether the column of map buttons is folded away, and where the VR button goes in it while roaming. */
  const [folded, setFolded] = useState<boolean | null>(null), [vrSlot, setVrSlot] = useState<HTMLElement | null>(null);
  // It starts folded on a phone. Until this runs, the classes below decide by the width, so nothing jumps.
  useEffect(() => setFolded((f) => f ?? !beside()), []);
  const [burst, setBurst] = useState<Burst | null>(null), [cheer, setCheer] = useState<{ text: string; half: boolean; next?: Landmark } | null>(null), [party, setParty] = useState<{ id: string; fresh: boolean } | null>(null);
  aimNow.current = aim;
  const pin = useCallback((c: CityView, to: string | null) => { const stops = c.place.landmarks ?? []; c.tour(stops.map((s) => ({ ...s, name: landmarkIn(s, language) })), seenOf(progress.read(), c.place.id, stops), to); }, [language]);
  const pinNow = useRef(pin);
  pinNow.current = pin;
  useEffect(() => { if (city.current) pin(city.current, aim); }, [pin, aim, told]);
  useEffect(() => { if (!cheer) return; const t = setTimeout(() => setCheer(null), cheer.next ? 8000 : 3500); return () => clearTimeout(t); }, [cheer]);
  /** Checks off a landmark the moment someone roaming gets there. */
  const visited = useRef((_: string) => {});
  visited.current = (b) => {
    const at = city.current?.place, was = at && progress.read()[at.id], begun = was?.begun, got = at?.landmarks && progress.visit(at.id, at.landmarks, b, flying.current);
    if (!at || !got) return;
    // Someone who passes another landmark on the way still goes on to the one they chose.
    const on = aimNow.current !== got.stop && at.landmarks!.find((s) => s.id === aimNow.current && !got.progress[at.id]?.seen[s.id]);
    if (aimNow.current === got.stop) setAim(null);
    if (!got.fresh && !got.stamped) return;
    const box = document.body.getBoundingClientRect(), [x, y] = [box.width / 2, box.height * 0.4], stop = at.landmarks!.find((s) => s.id === got.stop)!;
    const count = seenOf(got.progress, at.id, at.landmarks).length, half = got.fresh && count === 3;
    setBurst((was) => ({ n: (was?.n ?? 0) + 1, x, y, more: half }));
    setCheer({ text: got.fresh ? t("tour.checked", { name: landmarkIn(stop, language) }) : t("tour.flew"), half, next: on || nextOf(got.progress, at.id, at.landmarks!, stop.id) });
    if (!begun) track("tour started", { place: at.id });
    // A second time around is just for fun, so it isn't counted.
    if (got.fresh && !was?.done) track("landmark visited", { place: at.id, number: String(count) });
    // The first burst finishes before the big one starts.
    if (got.finished) track("tour finished", { place: at.id });
    if (got.fresh && count === at.landmarks!.length) { new Image().src = badgeOf(language, at.id).image; setTimeout(() => setParty({ id: at.id, fresh: true }), 1100); }
  };
  // Looks a few times a second, because getting there is the visit.
  useEffect(() => {
    if (walk !== "walk") return;
    const look = setInterval(() => { const c = city.current, stops = c?.place.landmarks, got = stops ? c.reached(stops) : [], been = progress.read()[c?.place.id ?? ""]?.seen ?? {}, stop = got.find((s) => !been[s.id]) ?? got[0]; if (stop) visited.current(stop.id); }, 200);
    return () => clearInterval(look);
  }, [walk]);
  /** Flies to a stop, and opens its page there. Any control takes over, and then the arrow still points the way. */
  const auto = useRef(0), fly = useCallback(async (stop: Landmark) => { const c = city.current, turn = ++auto.current, there = await c?.fly(stop); if (turn !== auto.current) return; setBoarding(false); if (there && city.current === c) { setAim(null); c!.open(stop); } }, []);
  /** Goes to a stop of the tour. From the map, it starts someone roaming near it. */
  const lead = useCallback((stop: Landmark) => { const at = city.current?.place.id; if (at && progress.begin(at)) track("tour started", { place: at }); setCheer(null); setAim(stop.id); if (strolling.current && beside()) city.current?.open(stop); else city.current?.select(null); if (strolling.current) void fly(stop); else { setBoarding(beside()); setStop(stop); setWalk("pick"); } }, [fly]);
  /** Someone went back to the map, so clicks there leave them on it. */
  const settled = useRef(false);
  /** Ends avatar mode. Only "Back to map view" does this, and closing the first choice of an avatar. */
  const toMap = () => { if (walk === "walk") settled.current = true; stroll(null); };
  const leadNow = useRef(lead), begins = useRef(stop);
  leadNow.current = lead; begins.current = stop;
  useEffect(() => { if (walk !== "walk" || !begins.current) return; const s = begins.current; if (beside()) city.current?.open(s); const go = setTimeout(() => void fly(s), 900); return () => clearTimeout(go); }, [walk, fly]);
  /** A friend's badge led here, so the tour starts once the city is ready. */
  const asked = useRef(touring);
  useEffect(() => { if (!asked.current || load.state !== "ready" || !tour.stops) return; asked.current = false; const next = nextOf(progress.read(), tour.id, tour.stops); if (next) lead(next); }, [load.state, tour, lead]);
  /** What a map tells the page, for as long as it is the one on the screen. */
  const listen = useCallback((node: HTMLElement): Partial<Options> => ({
    trafficUrl: "/drive/traffic",
    onTileError: (failed) => { if (layer.current?.node === node) setLoad((l) => ({ ...l, tileError: failed })); },
    onEdge: (to) => enter(node, to),
    // A gold pin flies people there, and a checked one opens its page.
    onStop: (stop) => { if (layer.current?.node !== node || !city.current || progress.read()[city.current.place.id]?.seen[stop.id] || (!strolling.current && settled.current)) return false; leadNow.current(stop); return true; },
    onPick: (p) => {
      // Buildings between two cities belong to neither, so they have no page.
      if (layer.current?.node !== node || (p && areaNow.current?.link)) return;
      // Landing opens the page that has been there since takeoff, so it stays where someone scrolled it.
      const same = Boolean(p) && p!.type !== "business" && p!.id === had.current;
      setPicked(p);
      if (p) setBoarding(false);
      seek.current++; setFound(null);
      if (p && guideNow.current === "click") setGuide("free");
      // Clicking empty ground changes the page only if it closes a building.
      if (p || had.current !== null) changed.current(idNow.current, { building: p && p.type !== "business" ? p.id : undefined });
      had.current = p ? (p.type === "business" ? "" : p.id) : null;
      if (p) reveal(same);
    },
  }), [reveal, enter]);
  const dress = useCallback((c: CityView) => { c.weather(skyNow.current); c.bloom(bloomNow.current); c.time(timeNow.current); pinNow.current(c, null); }, []);

  useEffect(() => {
    if (!seen) return;
    const close = () => { if (passed.current !== null || (idNow.current !== id && courseNow.current(idNow.current) !== "open")) return; ahead.current?.stop(); city.current = null; layer.current?.remove(); layer.current?.node.remove(); layer.current = null; };
    // The map of this city is already here, because someone roamed into it.
    if (passed.current === id) { passed.current = null; return close; }
    // Someone in avatar mode goes there from the map on the screen, which stays until they arrive.
    const way = courseNow.current(id);
    if (way === "stay") { sailing.current = null; voyage.current?.stay(); return close; }
    if (way === "travel") {
      const trip = (sailing.current = {});
      void voyage.current!.go(id).then((there) => { if (sailing.current === trip) { sailing.current = null; if (there) setMoored((n) => n + 1); else if (landed.current !== id) sought.current = null; } if (!there && strolling.current && idNow.current === id && landed.current !== id) changed.current(landed.current, { replace: true }); });
      return close;
    }
    sailing.current = null;
    setLoad({ id, state: "loading", tileError: false });
    setArea(null);
    const node = document.createElement("div");
    node.style.cssText = "position:absolute;inset:0";
    box.current!.append(node);
    const mine = () => layer.current?.node === node;
    layer.current = { node, remove: () => {} };
    // From here the viewer asks for the map itself. See lib/early.ts.
    document.documentElement.setAttribute(HERE, "");
    layer.current.remove = mountCity(node, {
      ...listen(node), place: id, base: "/places", preloaded: true, label: said.current,
      onReady: (c) => { if (!mine()) return; city.current = c; setLoad((l) => ({ ...l, state: "ready" })); setTour({ id: c.place.id, stops: c.place.landmarks }); setAim(null); dress(c); if (wanted.current) { c.select(wanted.current); wanted.current = undefined; } },
      onError: (e) => { if (mine()) setLoad({ id, state: /3D/.test(e.message) ? "no3d" : "failed", tileError: false }); },
    });
    return close;
  }, [id, seen, listen, dress, attempt]);

  /** Someone roamed out of one map and into the next. */
  const cross = useCallback((to: Region, shown: Shown) => {
    layer.current = shown;
    city.current = shown.view;
    setTour({ id: shown.view.place.id, stops: shown.view.place.landmarks }); setAim(null);
    setPicked(null); had.current = null;
    setArea(to);
    if (to.link) return;
    setLoad({ id: to.id, state: "ready", tileError: false });
    if (to.id === idNow.current) return;
    passed.current = to.id;
    changed.current(to.id, { replace: true });
  }, []);
  crossNow.current = cross; listenNow.current = listen; dressNow.current = dress; strolling.current = walk === "walk";
  useEffect(() => { if (walk === "walk") ahead.current?.stop(); }, [walk]);
  // Between two cities there is no map to come back to, so leaving opens the last city again. On the way to a city, it opens that one.
  useEffect(() => {
    if (walk === "walk") return;
    if (areaNow.current?.link || (city.current && passed.current === null && landed.current !== idNow.current)) setAttempt((n) => n + 1);
    setArea(null);
  }, [walk]);
  // The city waits behind the list of cities and the globe, and whoever rides along stays aboard.
  useEffect(() => {
    const c = city.current;
    if (!(away || landing) || !(walk === "walk" || tripping) || !c) return;
    c.rest(true);
    return () => { if (city.current === c) c.rest(false); };
  }, [away, walk, landing, tripping]);
  // The name of the next city shows for a moment, like a new region in a game.
  const [arrived, setArrived] = useState<string | null>(null);
  useEffect(() => {
    if (!area || walk !== "walk") return setArrived(null);
    setArrived(places.find((p) => p.id === area.id)?.name ?? area.name);
    const t = setTimeout(() => setArrived(null), 3500);
    return () => clearTimeout(t);
  }, [area, walk, places]);

  /** Opens a page, or the city itself. */
  const show = useCallback((to?: Page) => { setCrew(null); city.current?.select(null); side.current?.scrollTo(0, 0); onGo(id, { page: to }); }, [id, onGo]);
  /** Shows who built this place. */
  const thank = useCallback(() => { show(); setCrew(id); }, [show, id]);
  const go = useCallback((p: Listed) => {
    if (p.id === id) return show();
    setPicked(null); had.current = null;
    onGo(p.id);
  }, [id, onGo, show]);
  // The visitor asked for the closest city. It becomes their default once it is on screen.
  const [note, setNote] = useState<{ place?: string; /** The time there, for what the lit shops mean. */ clock?: string } | null>(null), waiting = useRef<{ id: string; spot: Parameters<typeof remember>[0] } | null>(null);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note, id]);
  useEffect(() => { if (waiting.current?.id === id) remember(waiting.current.spot); waiting.current = null; }, [id]);
  const near = useCallback<OnNear>((p, spot) => {
    setNote(p ? { place: p.name } : {});
    if (!p || !spot) return;
    if (p.id === id) return remember(spot);
    waiting.current = { id: p.id, spot };
    // "/" is about to mean the new city, so the page being left gets its own address and Back returns to it.
    const at = readAddress(location.pathname);
    if (at?.rest === "/") history.replaceState(null, "", addressIn(at.language ?? "en", pathOf(id)));
  }, [id]);
  const add = useCallback((name: string) => { setSubject(name); setTab("prompt"); show("contribute"); }, [show]);
  const close = useCallback(() => onGo(id), [id, onGo]);
  const here = useMemo<Here>(() => ({ buildings: () => city.current?.facts ?? {}, sights: () => city.current?.sights ?? {}, streets: () => city.current?.namedStreets() ?? null, spot: () => city.current?.pass()?.at ?? city.current?.gaze().goal.at ?? null }), []);
  /** Goes to what someone searched for: on the map the view moves there, and whoever roams goes there themselves. */
  const reach = (to: Target) => {
    const c = city.current;
    if (!c) return;
    if (to.kind === "page") {
      const stop = landmarkOf(c, to);
      // Their avatar is still on its way into a city that just opened, so it starts beside the landmark.
      if (walk === "pick" && again && stop.at) return setStop(stop);
      if (!strolling.current) return c.select(to.id);
      setAim(null); setCheer(null);
      if (beside() || !stop.at) c.open(stop); else c.select(null);
      if (stop.at) void fly(stop);
      return;
    }
    if (strolling.current) void c.visit(to.at, to.kind === "shop"); else c.point(to.name, to.at, to.kind === "shop" ? 260 : 420);
    // Moving the map closes what was open, so this counts from here.
    const turn = ++seek.current;
    if (to.kind === "shop") void c.shop(to.name, to.at).then((card) => { if (seek.current === turn) setFound(card); }, () => {});
  };
  const reachNow = useRef(reach);
  reachNow.current = reach;
  const visit = useCallback((to: Target) => {
    setFound(null);
    sought.current = to;
    if (to.place === id && !away) { sought.current = null; return reachNow.current(to); }
    setPicked(null); had.current = null;
    onGo(to.place, { building: to.kind === "page" ? to.id : undefined });
  }, [id, away, onGo]);
  // A shop's page belongs to its city.
  useEffect(() => { seek.current++; setFound(null); setCrew(null); }, [id]);
  // What someone searched for waits until its city is on the screen, and until they have landed there.
  useEffect(() => {
    const to = sought.current;
    if (!to || away || to.place !== id || sailing.current || load.state !== "ready" || city.current?.place.id !== to.place) return;
    sought.current = null;
    reachNow.current(to);
  }, [id, away, load, moored]);
  const find = (className: string) => <Search className={className} places={places} place={place} here={here} onPlace={go} onFind={visit} onAdd={add} />;

  return (
    <div className={`flex h-dvh flex-col ${tripping ? "overflow-clip" : ""}`}>
      {!full && !tucked && !photo && (
        <Header middle={<>
          <div className="mx-auto hidden w-full max-w-2xl gap-2.5 md:flex">{find("min-w-0 flex-1")}<NearButton short places={places} onFound={(p, spot) => { near(p, spot); if (p) go(p); }} /></div>
          <button onClick={() => show("explore")} aria-label={t("search")} className="-me-2 ms-auto grid size-11 shrink-0 place-items-center md:hidden"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg></button>
          <NearButton short places={places} onFound={(p, spot) => { near(p, spot); if (p) go(p); }} className="-me-2 border-transparent max-[379px]:hidden md:hidden" />
        </>} />
      )}
      <div className="relative flex min-h-0 flex-1 flex-row overflow-x-clip rtl:flex-row-reverse" style={{ "--side": `${width}px`, "--panel": HEIGHTS[height], "--map": full || tucked || photo ? "0px" : HEIGHTS[height === "tall" ? "open" : height] } as React.CSSProperties}>
        <div ref={drawer} style={tripping ? { transition: `translate calc(var(--move-flight) * .23) cubic-bezier(.2,.8,.2,1) calc(var(--move-flight) * ${exploring ? 0 : 0.5})` } : undefined} hidden={!sided} inert={boarding && walk === "walk" && !reading} className={`z-10 flex-col bg-page max-lg:absolute max-lg:z-35 max-lg:overflow-hidden max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-(--panel) max-lg:border-t max-lg:border-line max-lg:transition-[height] max-lg:duration-250 lg:transition-[margin,visibility] lg:duration-(--move-drawer) lg:ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none! lg:w-(--side) lg:flex-none lg:border-r lg:border-line ${sided ? "flex" : ""} ${shut ? "lg:invisible lg:-ml-(--side)" : ""} ${tripping && exploring ? "max-lg:translate-y-full lg:-translate-x-full lg:rtl:translate-x-full" : ""}`}>
        <Handle title={panel === "home" ? t("tagline") : panel === "picked" ? (picked?.type === "business" ? picked.business.name : picked?.type === "sight" ? picked.sight.name : picked?.edit?.name ?? picked?.facts.name ?? t(picked?.site ? "site" : "unnamed")) : panel === "add" ? t("contribute") : panel === "makers" ? t("makers.title", { place: place.name }) : t("use")} height={height} onHeight={settle} />
        <main ref={side} className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${height === "closed" ? "max-lg:invisible" : ""} px-4 pt-1 pb-4 [scrollbar-width:thin] sm:px-5 sm:pb-5 lg:pt-5`}>
          <div key={panel} className={`@container mx-auto grid max-w-xl gap-4 max-sm:gap-3 ${panel === "home" ? "lg:min-h-full lg:grid-rows-[auto_1fr_auto] lg:gap-6" : ""} ${began.current === null ? (panel === "home" ? "turned-back" : "turned") : ""}`}>
            {panel !== "home" && <button onClick={() => show()} className="-my-1 -ms-2 min-h-11 justify-self-start rounded-lg px-2 font-medium text-link">{reading ? `✕ ${t("walk.close")}` : <><Back /> {t("back", { place: place.name })}</>}</button>}
            {panel === "home" && (
              <>
                <div className="grid gap-2 max-sm:gap-1.5 lg:gap-3">
                  <h1 className="text-[1.9rem] leading-[1.08] lg:text-[clamp(1rem,6.6cqi,2.2rem)] max-sm:text-[clamp(1.15rem,5.2vw,1.4rem)]">{t("tagline")}</h1>
                  <p className="label">{t("home.open")}</p>
                </div>
                <div className="grid content-start gap-2 pt-1 max-sm:gap-2.5 max-sm:pt-0 lg:gap-3 lg:pt-0">
                  <div ref={roam} className="grid">{walk === "walk" ? <MapButton onClick={toMap} /> : <WalkButton id={place.id} place={place.name} onClick={() => setWalk("pick")} />}</div>
                  <Action icon="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM2.5 12h19M12 2.5c2.8 2.6 4.2 5.8 4.2 9.5s-1.4 6.9-4.2 9.5c-2.8-2.6-4.2-5.8-4.2-9.5s1.4-6.9 4.2-9.5Z" color="bg-[#f3c56b] text-black" onNear={() => void import("./explore").then((m) => m.warm())} onClick={() => show("explore")}>{count("explore.title", places.length)}</Action>
                  <div className="grid grid-cols-2 gap-2 max-sm:gap-2.5 lg:gap-3">
                    <Half icon="M4 20V9l6-3.5V20M10 20v-9h6v9M2.5 20h15M19 3v6M16 6h6" color="bg-[#0b5cad] text-white" onClick={() => add("")}>{t("home.contribute")}</Half>
                    <Half icon="M8 6.5 2.5 12 8 17.5M16 6.5l5.5 5.5-5.5 5.5M13.5 4.5l-3 15" color="bg-[#1d6b4c] text-white" onClick={() => show("use")}>{t("home.use")}</Half>
                  </div>
                  <Explorers />
                  <BuiltBy place={place} onOpen={thank} />
                  <Weekly />
                </div>
              </>
            )}
            {panel === "add" && <ContributePanel subject={subject} places={places} onPick={add} tab={tab} onTab={turnTab} still={still && { ...still, part, onPart: setPart, chosen: wish, onChoose: setWish }} />}
            {panel === "use" && <UsePanel place={place} />}
            {panel === "makers" && <MakersPanel key={id} place={place} onAdd={() => add("")} />}
            {panel === "picked" && picked && <PickedPanel picked={picked} place={place} onMakers={walk === "walk" ? undefined : thank}>{picked.type !== "business" && <TourNext place={tour.id} stops={tour.stops} id={picked.id} onAim={lead} onBadge={() => setParty({ id: tour.id, fresh: false })} />}</PickedPanel>}
            {panel === "home" && <Footer />}
          </div>
        </main>
        </div>
        {!full && !photo && <Divider width={width} open={open} onWidth={setWidth} onOpen={setOpen} />}
        <div ref={map} style={fallen ? { translate: `${fallen[0]}px ${fallen[1]}px` } : undefined} className={`relative bg-[#0a0a0a] max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:bottom-(--map) lg:flex-1 ${rising ? "max-lg:[transition:bottom_0s_.25s]" : ""} ${world || !uncovered ? "invisible" : ""} ${tripping ? "falls" : ""} ${fallen ? "fallen" : ""}`}>
          {/* Hidden while a globe shows, so only one 3D view runs at a time. */}
          <div ref={box} onPointerDown={(e) => { if (e.pointerType === "touch") setHint(!e.isPrimary ? "done" : hint === "new" ? "shown" : hint); }} className={uncovered ? "visible absolute inset-0 isolate" : flies ? "invisible absolute inset-0 isolate" : "hidden"} />
          {globed && <World leaving={!world} places={places} current={place} onPick={go} open={tab === "open" && still ? still.open : null} wish={wish} onWish={(i) => { setWish(i); reveal(); }} facing={part === null || !still ? null : still.parts[part]} />}
          {arrived && !photo && <p role="status" className="pointer-events-none absolute inset-x-3 top-[22%] z-20 mx-auto w-fit glass rounded-lg px-6 py-3 text-center text-3xl font-semibold tracking-tight max-lg:top-[30%] max-lg:px-4 max-lg:py-2 max-lg:text-lg">{arrived}</p>}
          {found && !walk && state === "ready" && <Shop key={found.id} shop={found} over onClose={() => { setFound(null); city.current?.select(null); }} />}
          {walk && <Walk key={roamed} snowy={sky === "snow"} onPhoto={setPhoto} places={places} found={found} area={area?.id ?? (walk === "walk" ? load.id : id)} box={box} layer={layer} listen={listen} dress={dress} onCross={cross} city={city} ready={state === "ready"} step={walk} reading={chosen} guided={guide} onJump={() => { if (guideNow.current === "jump") setGuide("click"); }} stop={stop} arrive={arrive} again={again} intoVr={intoVr} mingles={mingles} ridden={ridden} voyage={voyage} paused={away} starred={Boolean(tour.stops) && seenOf(told, tour.id, tour.stops).length === tour.stops!.length} full={full} onFull={() => fill(false)} onCities={() => show("explore")} onSwap={redress} headset={headset} vrSlot={vrSlot} onAir={(up) => { flying.current = up; }} onWorn={setWorn} onClose={() => city.current?.select(null)} onStep={(to) => { if (to) stroll(to); else toMap(); }} />}
          {note && !walk && !photo && <p role="status" className="pointer-events-none absolute inset-x-3 bottom-10 z-10 mx-auto w-fit glass rounded-lg px-3.5 py-2 text-center text-[15px] leading-snug">{note.clock ? t("time.open", { time: note.clock }) : note.place ? t("near.found", { place: note.place }) : t("near.failed")}</p>}
          {hint === "shown" && !note && !cheer && !tileError && !photo && <p role="note" className="pointer-events-none absolute inset-x-3 bottom-10 mx-auto w-fit glass rounded-lg px-3.5 py-2 text-center text-[15px] leading-snug">{t("map.tilt2")}<br />{t("map.twist")}</p>}
          {state !== "ready" && <div className="pointer-events-none absolute inset-x-6 top-1/2 grid justify-items-center gap-2 text-center text-white">
            <p role="status" className="label">{state === "no3d" ? t("map.no3d") : t(state === "loading" ? "map.loading" : "map.failed", { place: place.name })}</p>
            {state === "failed" && <button type="button" onClick={retry} className="pointer-events-auto min-h-11 glass rounded-lg px-4 text-[15px] font-medium">{t("map.retry")}</button>}
          </div>}
          {tileError && <div className="absolute inset-x-3 bottom-7 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-2 glass rounded-lg ps-3">
            <p role="status" className="label">{t("map.tilesFailed")}</p>
            <button type="button" onClick={() => city.current?.retryTiles()} className="min-h-11 rounded-e-lg px-3 text-[15px] font-medium underline">{t("map.retry")}</button>
          </div>}
          <button hidden={walk === "walk"} onClick={() => show("explore")} aria-label={t("map.choose", { place: fullName(place) })} className="absolute top-3 left-3 flex [&[hidden]]:hidden max-w-[calc(100%-5.5rem)] short:max-w-[calc(100%-8.25rem)] items-center gap-2.5 glass rounded-lg px-4 py-2 text-start max-lg:min-h-9 max-lg:gap-1.5 max-lg:px-2.5 max-lg:py-1">
            <span className="max-lg:hidden"><Ball /></span>
            <span className="min-w-0"><b className="block truncate text-xl leading-tight font-semibold max-lg:text-[15px]">{place.name}</b>{where(place) && <span className="label block truncate max-lg:hidden">{where(place)}</span>}</span>
            <svg className="shrink-0 max-lg:size-3" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 9l7 7 7-7" /></svg>
          </button>
          {/* Hidden rather than removed, so the tour keeps its place. */}
          <div hidden={photo}>
          {state === "ready" && !world && !worn && <TourButton key={tour.id} city={city} roaming={walk === "walk"} place={tour.id} stops={tour.stops} aim={aim} onAim={lead} onAgain={() => { progress.again(tour.id, tour.stops ?? []); city.current?.restart(); settled.current = false; setAim(null); setCheer(null); }} onBadge={() => setParty({ id: tour.id, fresh: false })} />}
          <JumpHint show={guide === "jump" && walk === "walk" && !worn} onSkip={() => setGuide(null)} />
          <ClickHint show={guide === "click" && walk === "walk" && !worn && !reading} city={city} onSkip={() => setGuide(null)} />
          {/* On a phone the building's page covers the city, so it waits until that is closed. */}
          <FreeHint show={guide === "free" && walk === "walk" && !worn && (wide || !reading)} onDone={() => setGuide(null)} />
          {cheer && walk === "walk" && <Cheer {...cheer} next={reading ? undefined : cheer.next} onNext={lead} />}
          </div>
          <div hidden={photo} className={`absolute top-3 right-3 glass grid rounded-lg [&[hidden]]:hidden ${walk === "walk" ? `z-30 max-lg:flex max-lg:max-w-[calc(100%-6.5rem)] max-lg:flex-wrap ${folded === false ? "max-lg:[&_button.size-11]:w-[min(2.75rem,calc((100vw-6.75rem)/7))]" : ""}` : `z-30 ${folded === false ? "short:grid-cols-2" : ""}`}`}>
            {/* It stays in the corner, so folding and opening happen in the same spot. On a phone, all seven buttons share one row. */}
            <button onClick={() => setFolded(!folded)} aria-expanded={!folded} aria-controls="map-tools" aria-label={t(folded ? "tool.show" : "tool.hide")} title={t(folded ? "tool.show" : "tool.hide")} className={`grid size-11 place-items-center ${walk === "walk" ? "max-lg:order-last" : folded === false ? "short:col-start-2 short:row-start-1" : ""}`}>
              <svg className={folded === false && walk === "walk" ? "max-lg:rotate-90" : ""} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{folded !== false && <path className={folded === null ? "lg:hidden" : ""} d="M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0" />}{!folded && <path className={folded === null ? "max-lg:hidden" : ""} d="M5 15l7-7 7 7" />}</svg>
            </button>
            {/* Hidden rather than removed, so the music plays on. */}
            <div id="map-tools" className={folded === null ? "contents max-lg:hidden" : folded ? "hidden" : "contents"}>
            <Tool name={t(full ? "tool.leave" : "tool.full")} d={full ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} onClick={() => fill(!full)} />
            {walk !== "walk" && <>
            <Tool name={t("tool.in")} d="M12 5v14M5 12h14" onClick={() => city.current?.zoom(0.7)} />
            <Tool name={t("tool.out")} d="M5 12h14" onClick={() => city.current?.zoom(1.4)} />
            </>}
            <Music place={id} below={walk === "walk"} />
            <TimeOfDay time={time} onChange={pass} below={walk === "walk"} />
            <Weather sky={sky} onChange={change} below={walk === "walk"} blossoms={place.blossoms && { days: place.blossoms, on: bloom, onChange: flower }} />
            {headset.ready && !walk && !world && state === "ready" && <Tool name={t("walk.vr")} d={VR} onClick={() => { setIntoVr(true); setWalk("pick"); }} />}
            <span ref={setVrSlot} className="contents" />
            </div>
          </div>
        </div>
      </div>
      <Spot show={guide === "roam" && panel === "home" && !walk && !away && state === "ready" && !party} target={roam} onSkip={() => setGuide(null)} onAway={() => setGuide("wait")} />
      {burst && <Confetti burst={burst} />}
      {party && <Celebrate place={places.find((p) => p.id === party.id) ?? place} party={party.fresh} onClose={() => setParty(null)} onExplore={() => { setParty(null); show("explore"); }} />}
      {listed && <Explore first={direct.current} leaving={!exploring} flight={!flies ? null : !exploring ? "home" : fallen ? "out" : "wait"} onReady={globeReady} places={places} current={from.current} here={here} onFind={visit} onPick={go} onNear={near} onAdd={add} onClose={close} />}
    </div>
  );
}
/** What someone searched for as a stop to fly to. A tour's landmark brings everything that is known about it. */
const landmarkOf = (c: CityView, { id, name }: { id: string; name: string }): Landmark => c.place.landmarks?.find((s) => s.id === id) ?? { id, name, at: c.spotOf(id) ?? undefined };
/** The three main choices. Colors come from the globe: ocean, land and city lights. */
const Action = ({ icon, color, onNear, onClick, children }: { icon: string; color: string; /** The pointer is on it, so a click is likely. */ onNear?: () => void; onClick: () => void; children: React.ReactNode }) => (
  <button onPointerEnter={onNear} onClick={onClick} className={`group flex min-h-14 items-center gap-3.5 rounded-lg px-4 text-start text-lg font-semibold tracking-tight hover:brightness-110 lg:text-[clamp(1rem,4.7cqi,1.125rem)] max-sm:gap-4 max-sm:px-5 ${color}`}>
    <svg className="size-5.5 shrink-0 max-sm:size-6.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icon} /></svg>
    <span className="min-w-0 flex-1">{children}</span>
    <svg className="size-5 shrink-0 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1 motion-reduce:transition-none max-sm:size-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12h16M13.5 5.5 20 12l-6.5 6.5" /></svg>
  </button>
);
/** Two choices that share a row. Each says that anyone can do it. */
const Half = ({ icon, color, onClick, children }: { icon: string; color: string; onClick: () => void; children: React.ReactNode }) => {
  const { t } = useText();
  return (
    <button onClick={onClick} className={`flex min-h-24 items-center gap-3.5 rounded-lg px-4 py-2 text-start text-xl leading-tight font-semibold tracking-tight hover:brightness-110 lg:gap-[clamp(.5rem,2.8cqi,1rem)] lg:px-[clamp(.75rem,3.6cqi,1.25rem)] lg:text-[clamp(1rem,5cqi,1.5rem)] max-sm:min-h-18 max-sm:gap-2 max-sm:px-2.5 max-sm:text-[clamp(.95rem,4.5vw,1.125rem)] ${color}`}>
      <svg className="size-8 shrink-0 max-sm:size-5.5 lg:size-[clamp(1.5rem,8cqi,2.5rem)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={icon} /></svg>
      <span className="min-w-0 flex-1"><span className="block wrap-anywhere">{children}</span><span className="mt-0.5 block text-sm leading-tight font-normal tracking-normal sm:text-base lg:text-[clamp(.8rem,3.4cqi,1.0625rem)]">{t("home.anyone")}</span></span>
    </button>
  );
};
const Ball = () => <svg className="shrink-0" width="22" height="22" viewBox="0 0 24 24" aria-hidden><g fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9.5" /><path d="M2.5 12h19M12 2.5c3 2.8 4.2 6 4.2 9.5S15 18.700 12 21.5C9 18.700 7.800 15.500 7.800 12S9 5.300 12 2.500Z" /></g></svg>;
const Tool = ({ name, d, onClick }: { name: string; d: string; onClick: () => void }) => (
  <button onClick={onClick} aria-label={name} title={name} className="grid size-11 place-items-center">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
  </button>
);
