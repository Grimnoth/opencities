import { MAP_ID, type Mark, MOST, type Report, type Tag } from "./fix-it.ts";

/** What someone does with a Fix-it card before it is sent. */
export type Spot = Omit<Mark, "tag">;
/** A mark on the card. Its number is its place in the list, and `key` stays the same while others come and go. */
export type Placed = Mark & { key: number };
export type Card = { id: string; step: "tagging" | "sending" | "failed" | "sent"; /** It failed because too many were sent. */ often: boolean; marks: Placed[]; next: number };
export type Act = { do: "place"; tag: Tag; spot: Spot } | { do: "move"; key: number; spot: Spot } | { do: "remove"; key: number } | { do: "send" } | { do: "sent" } | { do: "failed"; often: boolean };

export const blank = (id: string): Card => ({ id, step: "tagging", often: false, marks: [], next: 1 });

/** The marks stay as they are once a card went out, because the server may already have it. Only the same card can go out again. */
export function act(card: Card, a: Act): Card {
  const { step, marks } = card;
  if (a.do === "send") return (step === "tagging" || step === "failed") && marks.length ? { ...card, step: "sending", often: false } : card;
  if (a.do === "sent") return step === "sending" ? { ...card, step: "sent" } : card;
  if (a.do === "failed") return step === "sending" ? { ...card, step: "failed", often: a.often } : card;
  if (step !== "tagging") return card;
  if (a.do === "remove") return { ...card, marks: marks.filter((m) => m.key !== a.key) };
  if (a.do === "move") return { ...card, marks: marks.map((m) => (m.key === a.key ? { ...m, ...a.spot } : m)) };
  return marks.length < MOST ? { ...card, marks: [...marks, { ...a.spot, tag: a.tag, key: card.next }], next: card.next + 1 } : card;
}

const round = (x: number, digits: number) => Number(x.toFixed(digits));
/** The card as it is sent: numbers, tags from the list and map ids. */
export const reportOf = ({ id, marks }: Card, place: string, eye: Report["eye"], version: string): Report => ({
  id, place, version: /^[0-9a-f]{40}$/.test(version) ? version : "",
  eye: { lat: round(eye.lat, 6), lon: round(eye.lon, 6), y: round(eye.y, 1), facing: round(eye.facing, 3), tilt: round(eye.tilt, 3) },
  marks: marks.map(({ tag, x, y, on, lat, lon }) => ({ tag, x: Math.round(x), y: Math.round(y), on: MAP_ID.test(on) ? on : "", lat: round(lat, 6), lon: round(lon, 6) })),
});
