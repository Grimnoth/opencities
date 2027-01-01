"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { type CityView, type Drop, type Landmark, mountCity, type Options, type Picked, type Region, type ShopCard, type Shown, type Time } from "opencities/engine";
import { type OnNear, remember } from "./near";
import { Weekly } from "./weekly";
import { track, versionOf } from "@/lib/analytics";
import { type Listed } from "@/lib/brand";
import { HERE } from "@/lib/early";
import { whole } from "@/lib/find";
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
import { CAMERA, PhotoTools } from "./photo";
import { REPORTS } from "@/lib/report";
import { FLAG } from "./report";
import { Tool, TrainSpeed } from "./tool";
import { Handle, type Height, HEIGHTS } from "./sheet";
import { badgeOf, landmarkIn, nextOf, seenOf } from "@/lib/tour";
import { type Burst, Confetti } from "./confetti";
import { Cheer, progress, TourButton, TourNext, useProgress } from "./tour";
import { type Ridden, Shop, type Voyage, MapButton, Walk, WalkButton, VR } from "./walk";
import { ClickHint, FreeHint, JumpHint, Spot, useGuide } from "./guide";
import { useSeason } from "./season";
import { useSky } from "./sky";
import { type Hour, Scene } from "./scene";
import { useLife } from "./life";
import { useHeadset } from "@/lib/headset";
import { type Invited, invitedTo, joinRoom } from "@/lib/live";
import { wayTo } from "@/lib/roaming";

const Explore = dynamic(() => import("./explore").then((m) => m.Explore), { ssr: false });
const World = dynamic(() => import("./world").then((m) => m.World), { ssr: false });
const Flag = dynamic(() => import("./flag").then((m) => m.Flag), { ssr: false });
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
  useEffect(() => { const to = new URLSearchParams(location.search).get("tab"); if (page === "contribute" && (to === "open" || (to === "reported" && REPORTS))) setTab(to); }, [page]);
  useEffect(() => {
    if (tab !== "open" || still) return;
    let here = true;
    void Promise.all([import("@/lib/cities"), import("@/lib/cities.json")]).then(([{ stillOpen }, { default: cities }]) => { if (here) setStill(stillOpen(cities as Parameters<typeof stillOpen>[0], all)); }).catch(() => {});
    return () => { here = false; };
  }, [tab, still, all]);
  const turnTab = (to: ContributeTab) => { const q = new URLSearchParams(location.search); if (to !== "prompt") q.set("tab", to); else q.delete("tab"); history.replaceState(null, "", location.pathname + (q.size ? `?${q}` : "")); setTab(to); setWish(null); setPart(null); };
  const [load, setLoad] = useState<{ id: string; state: "loading" | "ready" | "failed" | "no3d"; tileError: boolean }>({ id, state: "loading", tileError: false });
  const [attempt, setAttempt] = useState(0);
  const retry = () => { setLoad({ id, state: "loading", tileError: false }); setAttempt((n) => n + 1); };
  const box = useRef<HTMLDivElement>(null), side = useRef<HTMLDivElement>(null), city = useRef<CityView | null>(null), wanted = useRef(building), changed = useRef(onGo), /** The id of the page that is open, empty for a business. */ had = useRef<string | null>(null);
  const [full, setFull] = useState(false), [height, setHeight] = useState<Height>("open"), [rising, setRising] = useState(false), [width, setWidth] = useState(WIDTH), [open, setOpen] = useState(true);
  // The weather and time of day stay the same from one city to the next.
  // Shown once, the first time someone touches the map.
  const [hint, setHint] = useState<"new" | "shown" | "done">("new");
  useEffect(() => { if (hint !== "shown") return; const t = setTimeout(() => setHint("done"), 5000); return () => clearTimeout(t); }, [hint]);
  const settle = useCallback((h: Height) => setHeight((was) => { setRising(was === "closed" && h !== "closed"); return h; }), []);
  // Walking keeps the panel beside the city. Full screen is only for whoever asks for it.
  /** Someone wears a headset, where the tour can't take them anywhere yet. */
  const [worn, setWorn] = useState(false);
  /** Photo mode, on the map or while the camera circles someone who roams: only the city and its few buttons show. */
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
  said.current = t("map.label", { place: place.name });
  /** They pressed the headset button on the map, so roaming starts right in VR. */
  const [intoVr, setIntoVr] = useState(false);
  const stroll = (to: "walk" | null) => { setIntoVr(false); if (!to) { void city.current?.landing().catch(() => {}); setFound(null); setAgain(false); setStop(null); setArrive(null); setDrop(null); setAim(null); setCheer(null); setBoarding(false); } if (to) track("roam started", { place: id });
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
  /** The city on the screen, which can be the next one someone roamed into. */
  const under = (walk === "walk" && places.find((p) => p.id === area?.id)) || place;
  areaNow.current = area;
  const heavens = useSky(city, under.id, () => setNote({ dull: true })), dressSky = heavens.dress;
  const season = useSeason(city, under, under.id === place.id && load.state === "ready", { ...heavens, dark: heavens.hour === "night" }), dressSeason = season.dress, seasonNow = season.now;
  const pass = (to: Hour) => {
    heavens.pass(to);
    const zone = city.current?.place.clock;
    setNote((to === "night" || to === "live") && zone ? { live: to === "live", clock: new Intl.DateTimeFormat(localeOf(language), { hour: "numeric", minute: "2-digit", timeZone: zone }).format() } : null);
  };
  // Live is one switch for the time, the weather and the time of the year. Whoever chooses one of them turns it off, and the other two stay as they were just then.
  const hold = () => { heavens.hold(); season.hold(); }, life = useLife();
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
    const p = landed.current === id && !between(areaNow.current) ? city.current?.pass() : null;
    stroll(null);
    if (p) setArrive({ at: p.at, y: p.y, facing: p.yaw });
    setAgain(true); setWalk("pick"); setRoamed((n) => n + 1);
  };
  // An invitation from someone who roams here: its ending leaves the address, and the visitor starts right where it leads.
  const [arrive, setArrive] = useState<Invited | null>(null), /** Where someone dropped the figure from the roam button. */ [drop, setDrop] = useState<Drop | null>(null), sent = useRef<Invited | null>(null);
  useEffect(() => {
    // Kept, because React runs this twice while developing, and the address holds it only the first time.
    const to = (sent.current ??= invitedTo(location.search));
    if (!to) return;
    history.replaceState(history.state, "", location.pathname);
    if (to.room && to.pass) joinRoom(to.room, to.pass);
    setArrive(to); setWalk("pick");
  }, []);

  // Photo mode on the map: names step aside, Escape ends it, and so does leaving the map.
  const posing = photo && !walk;
  useEffect(() => {
    if (!posing) return;
    if (away || world) return setPhoto(false);
    const c = city.current, key = (e: KeyboardEvent) => { if (e.key === "Escape") setPhoto(false); };
    c?.bare(true);
    addEventListener("keydown", key);
    return () => { c?.bare(false); removeEventListener("keydown", key); };
  }, [posing, away, world, load, area]);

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
        const gaze = from.gaze();
        view.adopt(gaze);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const old = layer.current;
        holder.inert = false;
        holder.style.cssText = "position:absolute;inset:0;z-index:1";
        crossNow.current(to, { node: holder, view, remove } as unknown as Shown);
        // They were on their way to a building on this map.
        if (gaze.elsewhere) view.select(gaze.elsewhere);
        setTimeout(() => { old.remove(); old.node.remove(); holder.style.zIndex = ""; }, 60);
      })(),
    });
  }, []);
  // The tour of the city on the screen, which can be the next one someone roamed into.
  const [tour, setTour] = useState<{ id: string; stops?: Landmark[] }>({ id }), [aim, setAim] = useState<string | null>(null), aimNow = useRef(aim), flying = useRef(false), told = useProgress();
  /** Whether a headset is there, for the VR button beside the weather and the one while roaming. */
  const headset = useHeadset(flying);
  /** Whether the column of map buttons is folded away on a computer, and where the buttons for roaming go: in it, or on a phone in the panel for the view. */
  const [folded, setFolded] = useState(false), [vrSlot, setVrSlot] = useState<HTMLElement | null>(null), [barSlot, setBarSlot] = useState<HTMLElement | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null), [cheer, setCheer] = useState<{ text: string; half: boolean; next?: Landmark } | null>(null), [party, setParty] = useState<{ id: string; fresh: boolean } | null>(null);
  const pointing = guide === "roam" && panel === "home" && !walk && !away && state === "ready" && !party;
  // The first A/B test has two identical versions, to check that visitors are split and counted right. So the answer changes nothing.
  useEffect(() => { if (pointing) void versionOf("two-identical-versions"); }, [pointing]);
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
    const count = seenOf(got.progress, at.id, at.landmarks).length, half = got.fresh && count === 3 && at.landmarks!.length === 5;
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
  /** Ends avatar mode. Only "Map view" does this, and closing the first choice of an avatar. */
  const toMap = () => { if (walk === "walk") settled.current = true; stroll(null); };
  const leadNow = useRef(lead), begins = useRef(stop);
  leadNow.current = lead; begins.current = stop;
  useEffect(() => { if (walk !== "walk" || !begins.current) return; const s = begins.current; if (beside()) city.current?.open(s); const go = setTimeout(() => void fly(s), 900); return () => clearTimeout(go); }, [walk, fly]);
  /** A friend's badge led here, or someone pressed the tour while the city was loading, so it starts once the city is ready. */
  const asked = useRef(touring ? id : null);
  useEffect(() => { if (!asked.current || load.state !== "ready" || !tour.stops) return; const next = asked.current === tour.id && nextOf(progress.read(), tour.id, tour.stops); asked.current = null; if (next) lead(next); }, [load.state, tour, lead]);
  /** What a map tells the page, for as long as it is the one on the screen. */
  const listen = useCallback((node: HTMLElement): Partial<Options> => ({
    // It opens in the same time of the year, so nothing blooms for a moment first.
    day: seasonNow.current,
    trafficUrl: "/drive/traffic",
    onTileError: (failed) => { if (layer.current?.node === node) setLoad((l) => ({ ...l, tileError: failed })); },
    onEdge: (to) => enter(node, to),
    // A gold pin flies people there, and a checked one opens its page.
    onStop: (stop) => { if (layer.current?.node !== node || !city.current || progress.read()[city.current.place.id]?.seen[stop.id] || (!strolling.current && settled.current)) return false; leadNow.current(stop); return true; },
    onPick: (p) => {
      // Buildings between two cities belong to neither, so they have no page.
      if (layer.current?.node !== node || (p && between(areaNow.current))) return;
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
  }), [reveal, enter, seasonNow]);
  const dress = useCallback((c: CityView) => { dressSky(c); dressSeason(c); pinNow.current(c, null); }, [dressSky, dressSeason]);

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
    if (between(to)) return;
    const own = to.part ?? to.id;
    setLoad({ id: own, state: "ready", tileError: false });
    if (own === idNow.current) return;
    passed.current = own;
    changed.current(own, { replace: true });
  }, []);
  crossNow.current = cross; listenNow.current = listen; dressNow.current = dress; strolling.current = walk === "walk";
  useEffect(() => { if (walk === "walk") ahead.current?.stop(); }, [walk]);
  // Between two cities there is no map to come back to, so leaving opens the last city again. On the way to a city, it opens that one.
  useEffect(() => {
    if (walk === "walk") return;
    if (between(areaNow.current) || (city.current && passed.current === null && landed.current !== idNow.current)) setAttempt((n) => n + 1);
    // The rest of a city stays on the screen, as the city itself does.
    if (!areaNow.current?.part) setArea(null);
  }, [walk]);
  // The city waits behind the list of cities and the globe, and whoever rides along stays aboard.
  useEffect(() => {
    const c = city.current;
    if (!away || walk !== "walk" || !c) return;
    c.rest(true);
    return () => { if (city.current === c) c.rest(false); };
  }, [away, walk]);
  // The name of the next city shows for a moment, like a new region in a game.
  const [arrived, setArrived] = useState<string | null>(null), inCity = useRef(id);
  useEffect(() => {
    const own = area?.part ?? area?.id ?? id, same = own === inCity.current;
    inCity.current = own;
    if (!area || walk !== "walk" || same) return setArrived(null);
    setArrived(places.find((p) => p.id === area.id)?.name ?? area.name);
    const t = setTimeout(() => setArrived(null), 3500);
    return () => clearTimeout(t);
    // Not again when the address follows, or the name would go at once.
  }, [area, walk, places]);

  /** Opens a page, or the city itself. */
  // A closed panel shows its top, where the headline is.
  useEffect(() => { if (height === "closed") side.current?.scrollTo(0, 0); }, [height]);
  const show = useCallback((to?: Page) => { setCrew(null); city.current?.select(null); side.current?.scrollTo(0, 0); onGo(id, { page: to }); }, [id, onGo]);
  /** Shows who built this place. */
  const thank = useCallback(() => { show(); setCrew(id); }, [show, id]);
  const go = useCallback((p: Listed) => {
    if (p.id === id) return show();
    setPicked(null); had.current = null;
    onGo(p.id);
  }, [id, onGo, show]);
  // The visitor asked for the closest city. It becomes their default once it is on screen.
  const [note, setNote] = useState<{ place?: string; /** The time there, for what the lit shops mean. */ clock?: string; /** The clock is there because the sun is the real one. */ live?: boolean; /** Nobody knows the weather there now. */ dull?: boolean } | null>(null), waiting = useRef<{ id: string; spot: Parameters<typeof remember>[0] } | null>(null);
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
  const here = useMemo<Here>(() => {
    // Someone who flies to another city still has the old one around them, and its streets aren't the new one's.
    const on = () => { const c = city.current; return c && (c.place.id === id || c.place.id === area?.id) ? c : null; };
    return { buildings: () => on()?.facts ?? {}, sights: () => on()?.sights ?? {}, streets: () => on()?.namedStreets() ?? null, spot: () => { const c = on(); return c?.pass()?.at ?? c?.gaze().goal.at ?? null; }, at: (b) => on()?.spotOf(b) ?? null };
    // Made again once a map is ready, so a list that is open already fills up.
  }, [id, area?.id, load]);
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
      // On the other map of this city.
      const there = c.facts[to.id]?.at;
      if (there) return void voyage.current?.to(there).then((here) => { if (here) city.current?.open(stop); });
      if (beside() || !stop.at) c.open(stop); else c.select(null);
      if (stop.at) void fly(stop);
      return;
    }
    // An address can be on another map of this city, where whoever roams has to change maps.
    const { center, reach: wide } = c.place, off = Math.max(Math.abs(to.at[0] - center[0]), Math.abs(to.at[1] - center[1]) * Math.cos((center[0] * Math.PI) / 180)) * 111320 > wide;
    if (strolling.current) { if (off && voyage.current?.ready()) void voyage.current.to(to.at); else void c.visit(to.at, to.kind !== "street"); } else c.point(to.name, to.at, to.kind === "street" ? 420 : 260);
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
  const browse = useCallback(() => show("explore"), [show]);
  /** Someone points out a mistake on the map. */
  const [flagging, setFlagging] = useState(false), unflag = useCallback(() => setFlagging(false), []);
  useEffect(() => { setFlagging(false); }, [id, away, photo, walk]);

  /** The buttons for the map itself: in a column in its corner, or on a phone at the foot of the panel for the view, where the row over the map has no room for them. */
  const tools = <>
    <Tool name={t(full ? "tool.leave" : "tool.full")} d={full ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} onClick={() => fill(!full)} />
    {walk !== "walk" && <>
    <Tool name={t("tool.in")} d="M12 5v14M5 12h14" onClick={() => city.current?.zoom(0.7)} />
    <Tool name={t("tool.out")} d="M5 12h14" onClick={() => city.current?.zoom(1.4)} />
    </>}
    {state === "ready" && under.id === "us/chicago" && <TrainSpeed below={walk === "walk"} trainSpeed={(rate) => city.current?.trainSpeed(rate)} />}
    {!walk && !world && state === "ready" && <Tool name={t("walk.view.photo")} d={CAMERA} onClick={() => { setFound(null); city.current?.select(null); setPhoto(true); }} />}
    {headset.ready && !walk && !world && state === "ready" && <Tool name={t("walk.vr")} d={VR} onClick={() => { setIntoVr(true); setWalk("pick"); }} />}
    <span ref={setVrSlot} className="contents" />
    {/* Last, so it is under the camera on the map and while roaming. */}
    {REPORTS && !world && walk !== "pick" && state === "ready" && <span className={`contents ${flagging ? "*:bg-[#1d5fae]! *:text-white" : "*:text-[#1d5fae]"}`}><Tool name={t("flag")} d={FLAG} onClick={() => { setFound(null); setFlagging(!flagging); }} /></span>}
  </>;

  return (
    <div className="flex h-dvh flex-col">
      {!full && !tucked && !photo && (
        <Header />
      )}
      <div className="relative flex min-h-0 flex-1 flex-row rtl:flex-row-reverse" style={{ "--side": `${width}px`, "--panel": HEIGHTS[height], "--map": full || tucked || photo ? "0px" : HEIGHTS[height === "tall" ? "open" : height] } as React.CSSProperties}>
        <div hidden={!sided} inert={boarding && walk === "walk" && !reading} className={`z-10 flex-col bg-page max-lg:absolute max-lg:z-35 max-lg:overflow-hidden max-lg:inset-x-0 max-lg:bottom-0 max-lg:h-(--panel) max-lg:border-t max-lg:border-line max-lg:transition-[height] max-lg:duration-250 motion-reduce:transition-none lg:w-(--side) lg:flex-none lg:border-r lg:border-line ${!sided ? "" : open || reading ? "flex" : "flex lg:hidden"}`}>
        <Handle title={panel === "home" ? t("tagline") : panel === "picked" ? (picked?.type === "business" ? picked.business.name : picked?.type === "sight" ? picked.sight.name : picked?.edit?.name ?? picked?.facts.name ?? t(picked?.site ? "site" : "unnamed")) : panel === "add" ? t("contribute") : panel === "makers" ? t("makers.title", { place: place.name }) : t("use")} headline={panel === "home"} height={height} onHeight={settle} />
        <main ref={side} className={`min-h-0 flex-1 overflow-y-auto ${height === "closed" ? "max-lg:invisible" : ""} px-4 pt-1 pb-4 [scrollbar-width:thin] sm:px-5 sm:pb-5 lg:pt-5`}>
          <div className={`@container mx-auto grid max-w-xl gap-4 max-sm:gap-3 ${panel === "home" ? "lg:min-h-full lg:grid-rows-[auto_1fr_auto] lg:gap-6" : ""}`}>
            {panel !== "home" && <button onClick={() => show()} className="-my-1 -ms-2 min-h-11 justify-self-start rounded-lg px-2 font-medium text-link">{reading ? `✕ ${t("walk.close")}` : <><Back /> {t("back", { place: place.name })}</>}</button>}
            {panel === "home" && (
              <>
                {/* On a phone the headline is also what a closed panel shows, in the same spot. */}
                <div className="max-lg:contents lg:grid lg:gap-3">
                  <h1 className={`max-lg:visible max-lg:-mt-1 max-lg:py-1 ${height === "closed" ? "max-lg:truncate max-lg:text-nowrap!" : ""} text-[clamp(1.15rem,5.2vw,1.4rem)] leading-[1.08] lg:text-[clamp(1rem,6.6cqi,2.2rem)]`}>{t("tagline")}</h1>
                  <p className="label max-lg:-mt-3">{t("home.open")}</p>
                </div>
                <div className="grid content-start gap-2 pt-1 max-sm:gap-2.5 max-sm:pt-0 lg:gap-3 lg:pt-0">
                  <Action icon="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM2.5 12h19M12 2.5c2.8 2.6 4.2 5.8 4.2 9.5s-1.4 6.9-4.2 9.5c-2.8-2.6-4.2-5.8-4.2-9.5s1.4-6.9 4.2-9.5Z" color="bg-[#f3c56b] text-black" onClick={() => show("explore")}>{count("explore.title", whole(places).length)}</Action>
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
            {panel === "add" && <ContributePanel subject={subject} places={places} onPick={add} tab={tab} onTab={turnTab} onOpen={visit} still={still && { ...still, part, onPart: setPart, chosen: wish, onChoose: setWish }} />}
            {panel === "use" && <UsePanel place={place} />}
            {panel === "makers" && <MakersPanel key={id} place={place} onAdd={() => add("")} />}
            {panel === "picked" && picked && <PickedPanel picked={picked} place={place} onMakers={walk === "walk" ? undefined : thank}>{picked.type !== "business" && <TourNext place={tour.id} stops={tour.stops} id={picked.id} onAim={lead} onBadge={() => setParty({ id: tour.id, fresh: false })} />}</PickedPanel>}
            {panel === "home" && <Footer />}
          </div>
        </main>
        </div>
        {!full && !photo && <Divider width={width} open={open} onWidth={setWidth} onOpen={setOpen} />}
        {/* A finger resting on the stick or a button while roaming must not select the page's words. What someone types in stays selectable. */}
        <div className={`${flagging ? "**:[[role=application],canvas]:cursor-crosshair!" : ""} ${walk === "walk" ? "select-none [-webkit-touch-callout:none]" : ""} relative bg-[#0a0a0a] max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:bottom-(--map) lg:flex-1 ${rising ? "max-lg:[transition:bottom_0s_.25s]" : ""} ${away ? "invisible" : ""}`}>
          {world && <World places={places} current={place} onPick={go} open={tab === "open" && still ? still.open : null} wish={wish} onWish={(i) => { setWish(i); reveal(); }} facing={part === null || !still ? null : still.parts[part]} />}
          {/* Hidden while a globe shows, so only one 3D view runs at a time. */}
          <div ref={box} onPointerDown={(e) => { if (e.pointerType === "touch") setHint(!e.isPrimary ? "done" : hint === "new" ? "shown" : hint); }} className={away ? "hidden" : "absolute inset-0 isolate"} />
          {arrived && !photo && <p role="status" className="pointer-events-none absolute inset-x-3 top-[22%] z-20 mx-auto w-fit glass rounded-lg px-6 py-3 text-center text-3xl font-semibold tracking-tight max-lg:top-[30%] max-lg:px-4 max-lg:py-2 max-lg:text-lg">{arrived}</p>}
          {found && !walk && state === "ready" && <Shop key={found.id} shop={found} over onClose={() => { setFound(null); city.current?.select(null); }} />}
          {walk && <Walk key={roamed} snowy={heavens.falls === "snow"} life={life} onArriving={life.onArriving} onPhoto={setPhoto} places={places} found={found} area={area?.id ?? (walk === "walk" ? load.id : id)} box={box} layer={layer} listen={listen} dress={dress} onCross={cross} city={city} ready={state === "ready"} step={walk} reading={chosen} guided={guide} onJump={() => { if (guideNow.current === "jump") setGuide("click"); }} stop={stop} arrive={arrive} drop={drop} again={again} intoVr={intoVr} mingles={mingles} ridden={ridden} voyage={voyage} paused={away} full={full} onFull={() => fill(false)} onSwap={redress} headset={headset} vrSlot={vrSlot} barSlot={barSlot} onAir={(up) => { flying.current = up; }} onWorn={setWorn} onClose={() => city.current?.select(null)} onStep={(to) => { if (to) stroll(to); else toMap(); }} />}
          {flagging && state === "ready" && !worn && <Flag city={city} place={under.id} onClose={unflag} />}
          {photo && !walk && <PhotoTools take={async () => (await city.current?.snapshot()) ?? null} place={place.name} file={`opencities-${id.split("/").pop()}`} onClose={() => setPhoto(false)} />}
          {note && (!walk || note.dull) && !photo && <p role="status" className={`pointer-events-none absolute inset-x-3 ${walk ? "top-[45%] z-30" : "bottom-10 z-10"} mx-auto w-fit glass rounded-lg px-3.5 py-2 text-center text-[15px] leading-snug`}>{note.dull ? t("weather.none") : note.clock ? t(note.live ? "time.here" : "time.open", { time: note.clock }) : note.place ? t("near.found", { place: note.place }) : t("near.failed")}</p>}
          {hint === "shown" && !note && !cheer && !tileError && !photo && <p role="note" className="pointer-events-none absolute inset-x-3 bottom-10 mx-auto w-fit glass rounded-lg px-3.5 py-2 text-center text-[15px] leading-snug">{t("map.tilt2")}<br />{t("map.twist")}</p>}
          {state !== "ready" && <div className="pointer-events-none absolute inset-x-6 top-1/2 grid justify-items-center gap-2 text-center text-white">
            <p role="status" className="label">{state === "no3d" ? t("map.no3d") : t(state === "loading" ? "map.loading" : "map.failed", { place: place.name })}</p>
            {state === "failed" && <button type="button" onClick={retry} className="pointer-events-auto min-h-11 glass rounded-lg px-4 text-[15px] font-medium">{t("map.retry")}</button>}
          </div>}
          {tileError && <div className="absolute inset-x-3 bottom-7 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-2 glass rounded-lg ps-3">
            <p role="status" className="label">{t("map.tilesFailed")}</p>
            <button type="button" onClick={() => city.current?.retryTiles()} className="min-h-11 rounded-e-lg px-3 text-[15px] font-medium underline">{t("map.retry")}</button>
          </div>}
          {/* Hidden rather than removed, so the tour keeps its place. */}
          <div hidden={photo}>
          {/* One row across the top: the way into the city or back to the map, the search, the tour, and the map's tools in the corner, all as tall as each other, with the city's name under it. Its ends line up with the header's, and nothing in it moves while the city loads. On a phone the search takes the room that is left. It is the same row while someone roams, so nothing changes places, and what only they need comes at its end. Beside the open panel on a small computer that end goes on a second row. */}
          <div hidden={worn} className="group/top pointer-events-none absolute top-3 right-4 left-4 flex items-start gap-2 max-[379px]:gap-1.5 sm:right-5 sm:left-5 lg:right-18.5 rtl:flex-row-reverse [&[hidden]]:hidden">
          <div className="min-w-0 flex-1">
          <div className="flex gap-2 max-[379px]:gap-1.5 lg:max-2xl:flex-wrap lg:max-2xl:has-data-open:flex-nowrap *:pointer-events-auto rtl:flex-row-reverse">
          {(walk === "walk" || !world) && <div ref={roam} className={`z-20 shrink-0 ${world ? "hidden" : ""}`}>{walk === "walk" ? <MapButton onClick={toMap} /> : <WalkButton id={place.id} place={place.name} city={city} ready={state === "ready"} onClick={() => setWalk("pick")} onDrop={(to) => { setDrop(to); setWalk("pick"); }} onDrag={() => { if (guideNow.current === "roam") setGuide("wait"); }} />}</div>}
          {!exploring && <Search className={world ? "visible" : ""} places={places} place={place} here={here} onPlace={go} onFind={visit} onAdd={add} onNear={near} onBrowse={browse} />}
          {(state === "ready" || (state === "loading" && walk !== "walk")) && !world && !worn && <TourButton key={state === "ready" ? tour.id : id} city={city} roaming={walk === "walk"} place={state === "ready" ? tour.id : id} stops={state === "ready" ? tour.stops : undefined} onEarly={state === "ready" ? undefined : () => { asked.current = id; }} aim={aim} onAim={lead} onAgain={() => { progress.again(tour.id, tour.stops ?? []); city.current?.restart(); settled.current = false; setAim(null); setCheer(null); }} onBadge={() => setParty({ id: tour.id, fresh: false })} />}
          <span ref={setBarSlot} className="contents group-has-data-open/top:hidden" />
          </div>
          {/* On a phone the small map of someone who roams is in its spot, so the name moves beside that. */}
          <p className={`mt-1.5 w-fit max-w-full truncate text-xl leading-snug font-semibold text-white [text-shadow:0_1px_3px_rgb(0_0_0/.75),0_0_10px_rgb(0_0_0/.55)] rtl:ml-0 rtl:mr-auto group-has-data-open/top:invisible ${walk === "walk" ? "max-lg:ml-30! max-lg:max-w-[calc(100%-7.5rem)] max-sm:mt-15 max-sm:text-lg" : ""}`}>{under.name}</p>
          </div>
          {!world && <Scene place={under} live={heavens.live} falls={heavens.falls} clouds={heavens.real?.clouds ?? null} hour={heavens.hour} day={season.day} special={season.special} life={life} tools={wide ? undefined : tools} shut={photo || worn || away || flagging}
            onLive={(on) => { if (!on) return hold(); heavens.follow(); season.follow(); pass("live"); }}
            onTime={(to) => { hold(); pass(to); }} onSky={(to) => { hold(); heavens.change(to); }} onSeason={season.pick} />}
          </div>
          <JumpHint show={guide === "jump" && walk === "walk" && !worn} onSkip={() => setGuide(null)} />
          <ClickHint show={guide === "click" && walk === "walk" && !worn && !reading} city={city} onSkip={() => setGuide(null)} />
          {/* On a phone the building's page covers the city, so it waits until that is closed. */}
          <FreeHint show={guide === "free" && walk === "walk" && !worn && (wide || !reading)} onDone={() => setGuide(null)} />
          {cheer && walk === "walk" && <Cheer {...cheer} next={reading ? undefined : cheer.next} onNext={lead} />}
          </div>
          <div hidden={photo} onMouseDown={(e) => e.preventDefault()} className="absolute top-3 right-5 z-30 glass grid rounded-lg max-lg:hidden [&[hidden]]:hidden">
            {/* It stays in the corner, so folding and opening happen in the same spot. */}
            <button onClick={() => setFolded(!folded)} aria-expanded={!folded} aria-controls="map-tools" aria-label={t(folded ? "tool.show" : "tool.hide")} data-tip={t(folded ? "tool.show" : "tool.hide")} className="grid size-11 place-items-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={folded ? "M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0" : "M5 15l7-7 7 7"} /></svg>
            </button>
            {/* Hidden rather than removed, so the place for the buttons of whoever roams stays. */}
            <div id="map-tools" className={folded ? "hidden" : "contents"}>{wide && tools}</div>
          </div>
        </div>
      </div>
      <Spot show={pointing} target={roam} onSkip={() => setGuide(null)} onAway={() => setGuide("wait")} />
      {burst && <Confetti burst={burst} />}
      {party && <Celebrate place={places.find((p) => p.id === party.id) ?? place} stops={tour.id === party.id ? tour.stops?.length : undefined} party={party.fresh} onClose={() => setParty(null)} onExplore={() => { setParty(null); show("explore"); }} />}
      {exploring && <Explore places={places} current={place} here={here} onFind={visit} onPick={go} onNear={near} onAdd={add} onClose={close} />}
    </div>
  );
}
/** Whether an area is a road between two cities, and belongs to neither. */
const between = (area: Region | null) => Boolean(area?.link && !area.part);
/** What someone searched for as a stop to fly to. A tour's landmark brings everything that is known about it. */
const landmarkOf = (c: CityView, { id, name }: { id: string; name: string }): Landmark => c.place.landmarks?.find((s) => s.id === id) ?? { id, name, at: c.spotOf(id) ?? undefined };
/** The three main choices. Colors come from the globe: ocean, land and city lights. */
const Action = ({ icon, color, onClick, children }: { icon: string; color: string; onClick: () => void; children: React.ReactNode }) => (
  <button onClick={onClick} className={`group flex min-h-14 items-center gap-3.5 rounded-lg px-4 text-start text-lg font-semibold tracking-tight hover:brightness-110 lg:text-[clamp(1rem,4.7cqi,1.125rem)] max-sm:gap-4 max-sm:px-5 ${color}`}>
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
