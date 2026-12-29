"use client";
import type { Still } from "opencities/engine";
import { type FocusEvent, type PointerEvent, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { MOST, type Tag, TAGS } from "@/lib/fix-it";
import { act, blank, reportOf, type Spot } from "@/lib/fix-it-card";
import { localeOf } from "@/lib/language";
import css from "./fix-it.module.css";
import { useText } from "./text";

/** A tag from the tray or a mark on the card, on its way. A finger covers the spot, so on a touch screen the tag hangs `up` pixels above it. */
type Drag = { tag: Tag; key: number | null; x: number; y: number; up: number; on: boolean };
/** The mark whose line shows. `n` draws the line again, `paint` lets it shoot out, and `stay` keeps it until the mouse leaves. */
type Lit = { key: number; n: number; paint: boolean; stay: boolean };
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
const PLANE = [["M2 8 82 30 20 34z", "#faf7f0"], ["M20 34 82 30 26 54z", "#d9d1bd"], ["M20 34 82 30 30 40 26 54z", "#b9af98"], ["M54 25l12 3.500-9 .8z", "#b3261e"]];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), edge = (n: number) => Math.max(0, Math.min(1000, n));
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A picture as text, without the words in front of it. */
const textOf = (picture: Blob) => new Promise<string>((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result).split(",")[1] ?? ""); r.onerror = () => fail(r.error); r.readAsDataURL(picture); });

/** A postcard of the city. Up to three tags go on what looks wrong, and it flies to the maintainers. See docs/fix-it-cards.md. */
export function FixIt({ still, id, place, onClose, onSent }: { still: Still; /** The place on the picture, and its name. */ id: string; place: string; onClose: () => void; onSent: () => void }) {
  const { t, language } = useText(), [card, go] = useReducer(act, null, () => blank(crypto.randomUUID()));
  const [chosen, setChosen] = useState<Tag | null>(null), [lit, setLit] = useState<Lit | null>(null), [drag, setDrag] = useState<Drag | null>(null), [sky, setSky] = useState(false), [mail, setMail] = useState<"" | "stamp" | "ink" | "fly">(""), [url, setUrl] = useState("");
  const over = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), pic = useRef<HTMLDivElement>(null), rays = useRef<SVGSVGElement>(null), ghost = useRef<HTMLDivElement>(null), trail = useRef<SVGPathElement>(null), plane = useRef<SVGSVGElement>(null);
  /** The drag as it is right now, and whether the click after it should be ignored. */
  const held = useRef<Drag | null>(null), ate = useRef(false), sending = useRef<AbortController | null>(null), /** The mark that a keyboard just put on the card. */ fresh = useRef(0);
  const { marks, step } = card, open = step === "tagging", full = marks.length >= MOST;

  // A picture kept only in this tab.
  useEffect(() => { const u = URL.createObjectURL(still.picture); setUrl(u); return () => URL.revokeObjectURL(u); }, [still]);
  useEffect(() => () => sending.current?.abort(), []);

  /** What is at a spot of the picture, counted in thousandths. Nothing in the sky can be wrong. */
  const spotAt = (x: number, y: number): Spot | null => { const u = still.under(x / 1000, y / 1000); return u && { x, y, on: u.id ?? "", lat: u.at[0], lon: u.at[1] }; };
  const glow = (key: number, how: Partial<Lit> = {}) => setLit((was) => ({ key, n: (was?.n ?? 0) + 1, paint: true, stay: false, ...how }));
  /** Puts a tag or a mark somewhere, or says that it is the sky. */
  const put = (tag: Tag, key: number | null, spot: Spot | null, paint = true) => {
    setSky(!spot);
    if (!spot || (key === null && full)) return false;
    go(key === null ? { do: "place", tag, spot } : { do: "move", key, spot });
    setChosen(null); glow(key ?? card.next, { paint });
    return true;
  };
  const remove = (key: number) => { go({ do: "remove", key }); setLit(null); setSky(false); };
  /** For keyboards: the middle, or the first spot below it that isn't the sky. */
  const middle = (tag: Tag) => { const x = 500 + marks.length * 60; for (let y = 500; y <= 1000; y += 50) { const s = spotAt(x, y); if (s) { fresh.current = card.next; return put(tag, null, s); } } return put(tag, null, null); };
  // The arrow keys move it from there right away.
  useLayoutEffect(() => { if (fresh.current) pic.current?.querySelector<HTMLElement>(`[data-key="${fresh.current}"]`)?.focus({ preventScroll: true }); fresh.current = 0; }, [marks]);

  /** Draws the line from a spot on the card to the name of its mark. */
  const line = (key: number, x: number, y: number) => {
    const name = paper.current?.querySelector<HTMLElement>(`[data-name="${key}"]`);
    if (!name || !rays.current) return;
    const X = name.offsetLeft + name.offsetWidth / 2, Y = name.offsetTop + 8, far = Math.hypot(X - x, Y - y) || 1;
    for (const p of rays.current.querySelectorAll("path")) p.setAttribute("d", `M${x + ((X - x) / far) * 14} ${y + ((Y - y) / far) * 14}L${X} ${Y}`);
  };
  useLayoutEffect(() => {
    const show = () => { const m = marks.find((m) => m.key === lit?.key), p = pic.current; if (m && p && !held.current?.on) line(m.key, p.offsetLeft + (m.x / 1000) * p.offsetWidth, p.offsetTop + (m.y / 1000) * p.offsetHeight); };
    show();
    const o = new ResizeObserver(show);
    o.observe(paper.current!);
    return () => o.disconnect();
  }, [lit, marks]);
  useEffect(() => { if (!lit || lit.stay || drag) return; const end = setTimeout(() => setLit(null), 2060); return () => clearTimeout(end); }, [lit, drag]);

  /** Where a pointer is on the picture, or null beside it. */
  const inside = (x: number, y: number) => { const r = pic.current!.getBoundingClientRect(), u = (x - r.left) / r.width, v = (y - r.top) / r.height; return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? ([Math.round(u * 1000), Math.round(v * 1000)] as const) : null; };
  const grab = (e: PointerEvent<HTMLElement>, tag: Tag, key: number | null) => {
    if (!open || e.button > 0 || held.current || drag || (key === null && full)) return;
    held.current = { tag, key, x: e.clientX, y: e.clientY, up: e.pointerType === "mouse" ? 0 : 44, on: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const moved = (e: PointerEvent) => {
    const d = held.current;
    if (!d) return;
    if (!d.on) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return;
      d.on = true; setDrag(d); setChosen(null); setSky(false);
      if (d.key === null) setLit(null); else glow(d.key, { paint: false, stay: true });
    }
    follow(e.clientX, e.clientY - d.up);
  };
  const last = useRef([0, 0]);
  const follow = (x: number, y: number) => {
    last.current = [x, y];
    if (ghost.current) ghost.current.style.transform = `translate(${x}px,${y}px)`;
    const key = held.current?.key ?? null, on = inside(x, y), r = paper.current!.getBoundingClientRect();
    if (rays.current) rays.current.style.opacity = on ? "" : "0";
    if (key !== null && on) line(key, x - r.left, y - r.top);
  };
  useLayoutEffect(() => { if (drag) follow(last.current[0], last.current[1]); }, [drag]); // eslint-disable-line react-hooks/exhaustive-deps
  const drop = (e: PointerEvent, lost = false) => {
    const d = held.current;
    held.current = null;
    if (!d?.on) return;
    if (rays.current) rays.current.style.opacity = "";
    ate.current = true; setTimeout(() => { ate.current = false; }, 50);
    const x = e.clientX, y = e.clientY - d.up, at = lost ? null : inside(x, y), end = () => { setDrag(null); if (d.key !== null && marks.some((m) => m.key === d.key)) glow(d.key, { paint: false }); };
    if (at && put(d.tag, d.key, spotAt(at[0], at[1]), d.key === null)) return setDrag(null);
    if (!at && !lost) { if (d.key !== null) remove(d.key); return setDrag(null); }
    // The sky, or the finger was lost: it slides back to where it came from.
    const m = marks.find((m) => m.key === d.key), r = pic.current!.getBoundingClientRect(), back = m ? [r.left + (m.x / 1000) * r.width, r.top + (m.y / 1000) * r.height] : [d.x, d.y];
    if (calm() || !ghost.current) return end();
    ghost.current.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${back[0]}px,${back[1]}px)` }], { duration: 220, easing: "ease-out", fill: "forwards" }).onfinish = end;
  };

  const send = async () => {
    if (!marks.length || !(open || step === "failed")) return;
    go({ do: "send" }); setLit(null); setChosen(null); setSky(false);
    desk.current?.focus({ preventScroll: true });
    const off = (sending.current = new AbortController()), late = setTimeout(() => off.abort(), 30_000);
    try {
      const report = reportOf(card, id, still.eye, process.env.LIVE_COMMIT ?? ""), r = await fetch("/api/fix-its", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ report, picture: await textOf(still.picture) }), signal: off.signal });
      go(r.status === 202 ? { do: "sent" } : { do: "failed", often: r.status === 429 });
    } catch { go({ do: "failed", often: false }); } finally { clearTimeout(late); }
  };
  const sent = useRef(onSent), close = useRef(onClose);
  sent.current = onSent; close.current = onClose;
  // The server has the card, so now it may fly.
  useEffect(() => {
    if (step !== "sent") return;
    let on = true;
    const fly = async () => {
      const quiet = calm();
      setMail("stamp"); await wait(quiet ? 0 : 260); if (!on) return;
      setMail("ink");
      if (!quiet) paper.current?.animate([{ translate: "0 0" }, { translate: "0 5px", rotate: ".6deg" }, { translate: "0 0" }], { duration: 190, delay: 130 });
      await wait(quiet ? 900 : 620); if (!on) return;
      if (quiet || !paper.current) return sent.current();
      const r = paper.current.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, w = innerWidth, h = innerHeight;
      const way = `M${x} ${y}C${x - w * 0.42} ${y + h * 0.22} ${w * 0.02} ${h * 0.12} ${w * 0.42} ${h * 0.2}S${w * 0.86} ${h * 0.44} ${w + 90} ${h * 0.05}`;
      setMail("fly");
      paper.current.animate([{ scale: 1, rotate: "0deg", opacity: 1 }, { scale: ".5 .3", rotate: "-8deg", opacity: 1, offset: 0.6 }, { scale: 0.12, rotate: "-20deg", opacity: 0 }], { duration: 360, easing: "ease-in", fill: "forwards" });
      await wait(300); if (!on || !plane.current || !trail.current) return;
      const how = { duration: 1300, easing: "cubic-bezier(.35,.1,.6,1)", fill: "forwards" } as const;
      plane.current.style.visibility = "visible"; plane.current.style.offsetPath = `path("${way}")`; trail.current.setAttribute("d", way);
      plane.current.animate([{ offsetDistance: "0%", transform: "scale(.5)" }, { transform: "scale(1.1)", offset: 0.35 }, { offsetDistance: "100%", transform: "scale(.6)" }], how);
      trail.current.animate([{ strokeDashoffset: 1, opacity: 0.9 }, { strokeDashoffset: 0, opacity: 0.5 }], how);
      await wait(1320); if (on) sent.current();
    };
    void fly();
    return () => { on = false; };
  }, [step]);

  // While someone roams, their keys would still move them, and Escape would leave the walk. So the card takes every key.
  const pressed = useRef((_: KeyboardEvent) => {});
  pressed.current = (e) => {
    e.stopImmediatePropagation();
    if (e.key === "Escape") return step === "sent" ? onSent() : chosen ? setChosen(null) : onClose();
    if (e.key === "Tab") {
      const all = [...over.current!.querySelectorAll<HTMLElement>("button:enabled")], i = all.indexOf(document.activeElement as HTMLElement);
      if (i < 0 || (e.shiftKey ? i === 0 : i === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]?.focus(); }
      return;
    }
    const key = Number((document.activeElement as HTMLElement | null)?.dataset?.key), m = marks.find((m) => m.key === key), by = ARROWS[e.key];
    if (!m || !open) return;
    if (by) { e.preventDefault(); const x = edge(m.x + by[0]), y = edge(m.y + by[1]); put(m.tag, m.key, spotAt(x, y), false); }
    // Its button is about to go, so the next one to press is the card itself.
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(m.key); desk.current?.focus({ preventScroll: true }); }
  };
  useEffect(() => {
    desk.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => pressed.current(e), quiet = (e: KeyboardEvent) => e.stopImmediatePropagation();
    addEventListener("keydown", key, true); addEventListener("keyup", quiet, true);
    return () => { removeEventListener("keydown", key, true); removeEventListener("keyup", quiet, true); };
  }, []);

  /** The mark that a number or a name belongs to. */
  const keyOf = (e: { target: EventTarget }) => { const k = (e.target as HTMLElement).closest<HTMLElement>("[data-key]")?.dataset.key; return k === undefined ? null : Number(k); };
  const shown = marks.some((m) => m.key === lit?.key) && lit, name = (tag: Tag) => t(`fix.${tag}`), day = new Intl.DateTimeFormat(localeOf(language), { month: "short", day: "numeric" }).format();
  const hint = step === "sending" ? t("fix.sending") : step === "failed" ? t(card.often ? "fix.often" : "fix.failed") : step === "sent" ? "" : sky ? t("fix.sky") : chosen ? t("fix.tap") : full ? t("fix.full") : t(marks.length ? "fix.link" : "fix.drag");
  return (
    <div ref={over} onClickCapture={() => { if (step === "sent") onSent(); }} className={`${css.over} ${step === "sent" ? css.mailed : ""} ${mail === "fly" ? css.gone : ""}`}>
      <div className={css.shade} />
      <div ref={desk} role="dialog" aria-modal="true" aria-labelledby="fix-it" aria-describedby="fix-it-hint" tabIndex={-1} className={css.desk}>
        <div ref={paper} style={{ "--ratio": still.width / still.height } as React.CSSProperties} className={`${css.card} ${chosen ? css.aim : ""}`}
          onPointerOver={(e) => { if (e.pointerType !== "mouse" || held.current || step === "sent") return; const key = keyOf(e); if (key !== null) { if (lit?.key !== key || !lit.stay) glow(key, { paint: lit?.key !== key, stay: true }); } else if (lit?.stay) setLit(null); }}
          onPointerLeave={(e) => { if (e.pointerType === "mouse" && !held.current && lit?.stay) setLit(null); }}
          onFocus={(e: FocusEvent) => { const key = keyOf(e); if (key !== null && e.target.matches(":focus-visible")) glow(key); }}>
          {/* A picture and the spots on it never turn around, whichever way people read. */}
          <div ref={pic} dir="ltr" role="group" aria-label={t("fix.picture", { place })} style={{ backgroundImage: url && `url(${url})` }} className={css.picture}
            onClick={(e) => { if (ate.current || !open) return; const at = inside(e.clientX, e.clientY); if (chosen) { if (at) put(chosen, null, spotAt(at[0], at[1])); return; } const key = keyOf(e); if (key === null) setLit(null); else glow(key); }}>
            {marks.map((m, i) => <button key={m.key} data-key={m.key} aria-label={t("fix.mark", { number: i + 1, name: name(m.tag) })} style={{ left: `${m.x / 10}%`, top: `${m.y / 10}%` }} className={`${css.mark} ${drag?.key === m.key ? css.taken : ""}`}
              onPointerDown={(e) => grab(e, m.tag, m.key)} onPointerMove={moved} onPointerUp={(e) => drop(e)} onPointerCancel={(e) => drop(e, true)}><span className={css.dot}>{i + 1}</span></button>)}
          </div>
          <svg ref={rays} className={css.rays} aria-hidden>{shown && <g key={shown.n} className={shown.stay ? "" : css.fade}><g className={shown.paint ? css.shoot : ""}><path pathLength="1" /><path pathLength="1" /><path pathLength="1" /></g></g>}</svg>
          <div className={css.names}>
            {marks.length ? marks.map((m, i) => <button key={m.key} data-key={m.key} data-name={m.key} onClick={() => glow(m.key)}><span className={`${css.pill} ${shown && shown.key === m.key ? css.lit : ""}`}>{i + 1} {name(m.tag)}</span></button>) : t("fix.names")}
          </div>
          <div className={css.foot}>
            <div className="min-w-0"><h2 id="fix-it">{t("fix.title", { place })}</h2><p dir="ltr" className="text-start">OpenCities | © OpenStreetMap contributors</p></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {!mail && <img src="/brand/logo.png" alt="" width={30} height={30} />}
          </div>
          {mail && <div className={css.stamp} aria-hidden><div style={{ backgroundImage: url && `url(${url})` }} /></div>}
          {(mail === "ink" || mail === "fly") && <svg className={css.ink} viewBox="0 0 100 60" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden><circle cx="30" cy="30" r="25" /><circle cx="30" cy="30" r="18" strokeWidth="1.5" /><path d="M58 20q8-6 16 0t16 0M58 30q8-6 16 0t16 0M58 40q8-6 16 0t16 0" /><text x="30" y="33.5" textAnchor="middle" fontSize={Math.min(9, 54 / day.length)} fontWeight="600" fill="currentColor" stroke="none">{day}</text></svg>}
        </div>
        <div className={css.side}>
          <p id="fix-it-hint" role="status" className={css.hint}>{hint}</p>
          <div className={`${css.tray} ${full || !open ? css.full : ""}`}>
            {TAGS.map((tag) => <button key={tag} disabled={full || !open} aria-pressed={chosen === tag} onPointerDown={(e) => grab(e, tag, null)} onPointerMove={moved} onPointerUp={(e) => drop(e)} onPointerCancel={(e) => drop(e, true)}
              onClick={(e) => { if (ate.current) return; setSky(false); if (e.detail === 0) middle(tag); else setChosen(chosen === tag ? null : tag); }}><span className={`${css.pill} ${chosen === tag ? css.lit : ""}`}>{name(tag)}</span></button>)}
          </div>
          <div className={css.acts}>
            <button onClick={() => close.current()}>{t("ride.cancel")}</button>
            <button onClick={() => void send()} disabled={!marks.length || step === "sending" || step === "sent"} className={css.send}>{t(step === "failed" ? "fix.again" : "fix.send")}</button>
          </div>
        </div>
      </div>
      {drag && <div ref={ghost} className={css.ghost} aria-hidden>{drag.key === null ? <span className={css.pill}>{name(drag.tag)}</span> : <span className={css.dot}>{marks.findIndex((m) => m.key === drag.key) + 1}</span>}</div>}
      {mail === "fly" && <><svg className={css.sky} aria-hidden><path ref={trail} pathLength="1" /></svg><svg ref={plane} style={{ visibility: "hidden" }} className={css.plane} viewBox="0 0 84 60" aria-hidden>{PLANE.map(([d, fill]) => <path key={d} d={d} fill={fill} />)}</svg></>}
      <div className={css.flash} />
    </div>
  );
}
