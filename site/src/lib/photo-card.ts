/** A photo from photo mode as a postcard: a paper frame, a greeting, a stamp and a postmark. It is drawn in the browser, and nothing is sent anywhere. */
const PAPER = "#faf7f0", PEN = "#16140f", INK = "#143a6b", ADDRESS = "opencities.dev";

const load = (src: string) => new Promise<HTMLImageElement | null>((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });

/** Where everything goes on the card, in pixels, for a photo of this size. On a tall photo, as from a phone held upright, everything is larger for its width. The whole photo stays, because the credit is in its corner. */
export function layout(width: number, height: number) {
  const unit = (height > width ? Math.min(width * 1.6, height) : Math.min(width, height * 1.6)) / 100, edge = Math.round(unit * 2.4), foot = Math.round(unit * 11), stamp = Math.round(unit * 13);
  return { unit, edge, foot, width: width + edge * 2, height: height + edge + foot, stamp: { width: stamp, height: Math.round(stamp * 0.8), x: width + edge - stamp - Math.round(unit * 3.2), y: edge + Math.round(unit * 3.2) } };
}

/** `font` is the family of the site's headings in this language, and `day` the date on the postmark. */
export async function postcard(photo: Blob, { greeting, day, font }: { greeting: string; day: string; font: string }): Promise<Blob | null> {
  const picture = await createImageBitmap(photo), l = layout(picture.width, picture.height), { unit: u, edge, foot, stamp } = l;
  const out = document.createElement("canvas"), c = out.getContext("2d");
  if (!c) return null;
  const [logo] = await Promise.all([load("/brand/logo.png"), document.fonts.load(`40px ${font}`, greeting).catch(() => null)]);
  out.width = l.width; out.height = l.height;
  c.fillStyle = PAPER; c.fillRect(0, 0, l.width, l.height);
  c.drawImage(picture, edge, edge);

  // The stamp shows the middle of the photo, in paper with round bites along its edge.
  const rim = u * 0.9, w = stamp.width + rim * 2, h = stamp.height + rim * 2, bite = u * 0.38;
  const sticker = document.createElement("canvas"), s = sticker.getContext("2d");
  if (!s) return null;
  sticker.width = Math.ceil(w); sticker.height = Math.ceil(h);
  s.fillStyle = "#fff"; s.fillRect(0, 0, w, h);
  const part = Math.min(picture.width / stamp.width, picture.height / stamp.height) * 0.55, pw = stamp.width * part, ph = stamp.height * part;
  s.drawImage(picture, (picture.width - pw) / 2, Math.max(0, picture.height * 0.36 - ph / 2), pw, ph, rim, rim, stamp.width, stamp.height);
  s.globalCompositeOperation = "destination-out";
  const across = Math.round(w / (bite * 3)), down = Math.round(h / (bite * 3)), hole = (x: number, y: number) => { s.beginPath(); s.arc(x, y, bite, 0, 7); s.fill(); };
  for (let i = 0; i <= across; i++) { hole((i * w) / across, 0); hole((i * w) / across, h); }
  for (let i = 0; i <= down; i++) { hole(0, (i * h) / down); hole(w, (i * h) / down); }
  c.save();
  c.translate(stamp.x + stamp.width / 2, stamp.y + stamp.height / 2); c.rotate(0.06);
  c.shadowColor = "rgba(0,0,0,.4)"; c.shadowBlur = u * 0.8; c.shadowOffsetY = u * 0.25;
  c.drawImage(sticker, -w / 2, -h / 2);
  c.restore();

  // The postmark lies half on the stamp. A pale line under the ink keeps it readable on a dark photo.
  c.save();
  c.translate(stamp.x - u * 3.5, stamp.y + stamp.height * 0.72); c.rotate(-0.2); c.lineCap = "round";
  for (const [color, more] of [["rgba(250,247,240,.75)", u * 0.45], [INK, 0]] as const) {
    c.strokeStyle = color; c.fillStyle = color;
    const ring = (r: number, thick: number) => { c.lineWidth = thick + more; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); };
    ring(u * 4.6, u * 0.42); ring(u * 3.4, u * 0.22);
    c.lineWidth = u * 0.42 + more;
    for (const y of [-1.9, 0, 1.9]) { c.beginPath(); c.moveTo(u * 5.6, y * u); for (let i = 0; i < 3; i++) c.quadraticCurveTo(u * (6.6 + i * 2.6), (y + (i % 2 ? 1.3 : -1.3)) * u, u * (8.2 + i * 2.6), y * u); c.stroke(); }
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = `600 ${u * 1.7}px system-ui,sans-serif`;
    if (more) { c.lineWidth = more * 1.6; c.lineJoin = "round"; c.strokeText(day, 0, 0, u * 6); }
    c.fillText(day, 0, 0, u * 6);
  }
  c.restore();

  // Our address stands below the logo, so that whoever gets only the picture still finds us. The greeting shrinks until it fits beside them.
  const middle = l.height - foot / 2, size = foot * 0.46, right = l.width - edge, small = u * 1.75;
  c.fillStyle = PEN; c.textBaseline = "alphabetic"; c.textAlign = "right"; c.font = `500 ${small}px system-ui,sans-serif`;
  const top = middle - (size + small * 1.25) / 2, room = right - Math.max(size, c.measureText(ADDRESS).width) - edge * 2;
  if (logo) c.drawImage(logo, right - size, top, size, size);
  c.fillText(ADDRESS, right, top + size + small * 1.2);
  c.fillStyle = PEN; c.textBaseline = "middle"; c.textAlign = "left";
  let big = u * 5.6;
  for (c.font = `${big}px ${font}`; c.measureText(greeting).width > room && big > u * 2; c.font = `${big}px ${font}`) big *= 0.95;
  c.fillText(greeting, edge, middle, room);
  picture.close();
  return new Promise((done) => out.toBlob(done, "image/jpeg", 0.92));
}
