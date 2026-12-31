// node --experimental-transform-types site/scripts/art/people.mjs PATH_TO_JETPACK_CITY
// See public/people-LICENSE.txt for the revision and the two MIT notices.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";
import { DataUtils } from "three";

const src = resolve(process.argv[2], "src");
const { BONES, Body, CLIPS, LIMB, write } = await import(pathToFileURL(resolve(src, "scene/poses.ts")));
const file = (name) => readFileSync(resolve(src, "assets/folk", name));
const raw = gunzipSync(file("people.bin")), start = 4 + raw.readUInt32LE();
const { people, frames } = JSON.parse(raw.subarray(4, start));
const read = (Type, [at, length]) => new Type(raw.buffer, raw.byteOffset + start + at, length);
const chunks = [];
let size = 0;
function pack(data) {
  const pad = (4 - size % 4) % 4;
  chunks.push(Buffer.alloc(pad), Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  size += pad + data.byteLength;
  return [size - data.byteLength, data.length];
}

// One column per animation sample. Duplicate the first column at the end of each loop
// so the GPU can interpolate across the seam. Fingers move with the hand at street scale.
const bones = BONES.filter((b) => !b.includes("Finger"));
const joint = BONES.map((b) => bones.indexOf(b.replace(/Finger.*/, "Hand")));
const clips = {};
let width = 0;
for (const name of ["walk", "run", "stroll", "sip", "text", "leash", "push", "shelter", "standL", "standR", "pockets", "folded", "talk", "read", "drink", "brolly", "snap", "crossLegged", "kneesUp", "lawnTalk", "lawnPhone", "lawnCup"]) {
  const { n, secs } = CLIPS[name], count = Math.min(n, secs ? 12 : 16);
  clips[name] = { first: width, count, secs };
  width += count + 1;
}
const cast = [], side = 512, rows = bones.length * 3;
const picture = Buffer.alloc((4 * side) ** 2 * 4);
for (const person of people) {
  const joints = Float32Array.from(read(Int16Array, person.joints), (v) => v / 8192);
  const body = new Body(joints), walk = read(Int16Array, person.move);
  const moves = {
    k: joints[LIMB[0].thigh * 3 + 1] / 0.93, ankle: joints[LIMB[0].foot * 3 + 1], foot: LIMB.map((l) => body.at(l.foot)),
    stand: () => body.load(walk, frames),
    walk(t) { const f = (t % 1) * frames, i = Math.floor(f); return body.load(walk, i, (i + 1) % frames, f - i); },
  };
  const poses = new Uint16Array(width * rows * 4), hand = new Int16Array(width * 3);
  for (const [name, { first, count }] of Object.entries(clips)) for (let i = 0; i <= count; i++) {
    CLIPS[name].make(body, (i % count) / count, moves);
    hand.set(body.at(LIMB[1].hand).map((v) => Math.round(v * 1000)), (first + i) * 3);
    write(body, width, first + i, (at, value) => {
      const stride = width * 12, b = Math.floor(at / stride);
      if (!BONES[b].includes("Finger")) poses[joint[b] * stride + at % stride] = DataUtils.toHalfFloat(value);
    });
  }
  // Jetpack City draws the second mesh to 17 m and the third beyond. Both share one set of corners.
  const near = read(Uint16Array, person.lods[1]), far = read(Uint16Array, person.lods[2]), used = [...new Set([...near, ...far])], ids = new Map(used.map((v, i) => [v, i]));
  function attribute(key, Type, n, map = (v) => v) {
    const data = read(Type, person[key]);
    return pack(Type.from(used.flatMap((i) => Array.from(data.subarray(i * n, i * n + n), map))));
  }
  const col = cast.length % 4, row = Math.floor(cast.length / 4);
  // Alpha cuts out loose hair in the right third. Elsewhere it is a dye mask, so those parts stay solid.
  // Split them before resizing: sharp blackens whatever alpha hides, which would lose the hands and shoes.
  const { data, info } = await sharp(file(`${person.id}.webp`)).raw().toBuffer({ resolveWithObject: true });
  const channels = (image) => sharp(image, { raw: { width: info.width, height: info.height, channels: image.length / info.width / info.height } }).resize(side, side, { fit: "fill" }).raw().toBuffer();
  const color = await channels(data.filter((_, i) => i % 4 < 3)), alpha = await sharp(file(`${person.id}.webp`)).extractChannel(3).resize(side, side, { fit: "fill" }).raw().toBuffer();
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const from = y * side + x, to = ((row * side + y) * 4 * side + col * side + x) * 4;
    color.copy(picture, to, from * 3, from * 3 + 3);
    picture[to + 3] = x < side * 2 / 3 ? 255 : alpha[from];
  }
  cast.push({
    stride: person.stride, pose: pack(poses), hand: pack(hand), near: pack(near.map((i) => ids.get(i))), far: pack(far.map((i) => ids.get(i))),
    position: attribute("pos", Int16Array, 3), normal: attribute("nor", Int8Array, 3),
    uv: attribute("uv", Uint16Array, 2, (v, i) => Math.round(((i ? row : col) * 65535 + v) / 4)),
    joint: attribute("joint", Uint8Array, 4, (b) => joint[b]), weight: attribute("weight", Uint8Array, 4),
  });
}
const image = pack(await sharp(picture, { raw: { width: 4 * side, height: 4 * side, channels: 4 } }).webp({ quality: 84, exact: true }).toBuffer());
const header = Buffer.from(JSON.stringify({ width, rows, clips, cast, image })), length = Buffer.alloc(4);
length.writeUInt32LE(header.length);
writeFileSync(new URL("../../public/drive/people.bin", import.meta.url), gzipSync(Buffer.concat([length, header, Buffer.alloc((4 - header.length % 4) % 4), ...chunks]), { level: 9 }));
