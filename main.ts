// The world's worst alarm clock, squashed flat by the cat it failed to wake.
// Original caption-free scene, drawn pixel by pixel with no dependencies:
// a giant orange cat sleeps blissfully on top of a flattened red alarm
// clock, whose bells still shake, whose hands still point at wake-up time,
// and whose one free arm waves a tiny white flag of surrender.
// Output: a deterministic 1024x1024 PNG at /output/entry.png
// (or $OUTPUT_DIR/entry.png), rendered at 2x and box-downsampled.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const S = 2; // supersampling factor
const W = 1024 * S;
const H = 1024 * S;
const px = new Uint8ClampedArray(W * H * 3);

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

// Fill every supersampled pixel whose centre (in 1024-space) passes `inside`,
// scanning only the given bounding box.
function fill(
  x0: number, y0: number, x1: number, y1: number,
  c: RGB, inside: (x: number, y: number) => boolean,
): void {
  const ix0 = Math.max(0, Math.floor(x0 * S));
  const iy0 = Math.max(0, Math.floor(y0 * S));
  const ix1 = Math.min(W - 1, Math.ceil(x1 * S));
  const iy1 = Math.min(H - 1, Math.ceil(y1 * S));
  for (let y = iy0; y <= iy1; y++) {
    for (let x = ix0; x <= ix1; x++) {
      if (inside((x + 0.5) / S, (y + 0.5) / S)) set(x, y, c);
    }
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0): void {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const r = Math.max(rx, ry) + 2;
  fill(cx - r, cy - r, cx + r, cy + r, c, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const u = (dx * cos + dy * sin) / rx;
    const v = (-dx * sin + dy * cos) / ry;
    return u * u + v * v <= 1;
  });
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  ellipse(cx, cy, r, r, c);
}

// A thick line segment with round caps.
function capsule(
  x1: number, y1: number, x2: number, y2: number, w: number, c: RGB,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  fill(
    Math.min(x1, x2) - w, Math.min(y1, y2) - w,
    Math.max(x1, x2) + w, Math.max(y1, y2) + w, c,
    (x, y) => {
      let t = ((x - x1) * dx + (y - y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const ex = x - (x1 + t * dx);
      const ey = y - (y1 + t * dy);
      return ex * ex + ey * ey <= w * w;
    },
  );
}

function polygon(points: Array<[number, number]>, c: RGB): void {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), c, (x, y) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i];
      const [xj, yj] = points[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  });
}

// An arc stroke: points on an ellipse band between two angles (radians).
function arc(
  cx: number, cy: number, rx: number, ry: number,
  a0: number, a1: number, w: number, c: RGB,
): void {
  const r = Math.max(rx, ry) + w + 2;
  fill(cx - r, cy - r, cx + r, cy + r, c, (x, y) => {
    const u = (x - cx) / rx;
    const v = (y - cy) / ry;
    const d = Math.sqrt(u * u + v * v);
    if (Math.abs(d - 1) * Math.min(rx, ry) > w) return false;
    let a = Math.atan2(v, u);
    if (a < a0) a += Math.PI * 2;
    return a >= a0 && a <= a1;
  });
}

// ---- palette -------------------------------------------------------------
const INK = rgb("#26304a"); // outlines / features
const NIGHT_TOP = rgb("#1d2b53");
const NIGHT_BOT = rgb("#2a5d7c");
const MOON = rgb("#f7e8b0");
const STAR = rgb("#ffe9a8");
const RUG = rgb("#7c3f68");
const RUG_RING = rgb("#96507e");
const CLOCK_RED = rgb("#e23b3b");
const CLOCK_DARK = rgb("#b3242e");
const CLOCK_FACE = rgb("#fff4d6");
const BELL = rgb("#f6b73c");
const BELL_DARK = rgb("#d98a1f");
const CAT = rgb("#f59a3c");
const CAT_DARK = rgb("#dd7a24");
const CAT_CREAM = rgb("#ffe3bd");
const PINK = rgb("#f28ba8");
const SWEAT = rgb("#7fd4f2");
const SOUND = rgb("#ffd94d");
const FLAG = rgb("#ffffff");

// ---- background: night gradient, moon, stars, rug ------------------------
for (let y = 0; y < H; y++) {
  const t = y / H;
  const c: RGB = [
    NIGHT_TOP[0] + (NIGHT_BOT[0] - NIGHT_TOP[0]) * t,
    NIGHT_TOP[1] + (NIGHT_BOT[1] - NIGHT_TOP[1]) * t,
    NIGHT_TOP[2] + (NIGHT_BOT[2] - NIGHT_TOP[2]) * t,
  ];
  for (let x = 0; x < W; x++) set(x, y, c);
}
circle(845, 150, 88, MOON);
circle(812, 128, 16, rgb("#ecd28e"));
circle(872, 182, 12, rgb("#ecd28e"));
circle(838, 196, 9, rgb("#ecd28e"));
// Deterministic star field (fixed seed, so both runs match byte for byte).
let seed = 123456789;
const rand = (): number => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
for (let i = 0; i < 90; i++) {
  const x = rand() * 1024;
  const y = rand() * 560;
  const r = 2 + rand() * 3.5;
  if (Math.hypot(x - 845, y - 150) > 110) circle(x, y, r, STAR);
}
ellipse(512, 905, 470, 105, RUG);
ellipse(512, 905, 380, 78, RUG_RING);
ellipse(512, 905, 290, 54, RUG);

// Soft shadow under the whole pile.
ellipse(512, 878, 390, 52, rgb("#1c3550"));

// ---- alarm clock, squashed ----------------------------------------------
// Splayed legs with shoes, kicked out sideways by the weight.
capsule(330, 800, 215, 862, 17, INK);
capsule(694, 800, 812, 858, 17, INK);
ellipse(195, 868, 52, 24, INK, -0.25);
ellipse(835, 862, 52, 24, INK, 0.25);

// Bells first (the cat will cover their inner halves), tilted and shaking.
ellipse(128, 478, 92, 60, BELL_DARK, -0.65);
ellipse(128, 470, 84, 52, BELL, -0.65);
ellipse(902, 512, 92, 60, BELL_DARK, 0.65);
ellipse(902, 504, 84, 52, BELL, 0.65);
capsule(268, 540, 180, 500, 13, INK); // bell struts
capsule(760, 560, 852, 530, 13, INK);
// The hammer between the bells, mid-ring.
capsule(512, 468, 512, 408, 11, INK);
circle(512, 398, 24, BELL);

// Flattened body: a wide, short ellipse, bulging at the sides.
ellipse(512, 668, 318, 196, CLOCK_DARK);
ellipse(512, 652, 318, 196, CLOCK_RED);
// Cream face, also squashed, low on the body where the cat is not.
ellipse(512, 690, 238, 140, CLOCK_FACE);
// Tick dots instead of numerals (no text anywhere in the picture).
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  circle(512 + Math.cos(a) * 202, 690 + Math.sin(a) * 112, i % 3 === 0 ? 11 : 7, INK);
}
// Hands pointing up at wake-up time, straining.
capsule(512, 690, 512, 606, 13, INK);
capsule(512, 690, 586, 646, 10, INK);
circle(512, 690, 17, CLOCK_RED);
// Strained wavy mouth under the hands.
for (let i = 0; i < 5; i++) {
  arc(452 + i * 30, 762, 16, 12, i % 2 ? 0 : Math.PI, i % 2 ? Math.PI : Math.PI * 2, 5, INK);
}
// Bulging eyes squeezed toward the cat above.
circle(382, 668, 26, FLAG);
circle(642, 668, 26, FLAG);
circle(382, 654, 12, INK);
circle(642, 654, 12, INK);

// Sound arcs bursting from both bells.
arc(128, 470, 118, 88, Math.PI * 0.55, Math.PI * 1.3, 9, SOUND);
arc(128, 470, 156, 120, Math.PI * 0.62, Math.PI * 1.22, 9, SOUND);
arc(902, 504, 104, 80, -Math.PI * 0.3, Math.PI * 0.42, 9, SOUND);

// ---- the cat, asleep on top ---------------------------------------------
// Tail curling up on the left, tip flopped over.
capsule(215, 470, 150, 340, 34, CAT);
capsule(150, 340, 196, 238, 32, CAT);
capsule(196, 238, 282, 212, 30, CAT);
capsule(168, 352, 128, 330, 12, CAT_DARK); // tail stripes
capsule(196, 252, 168, 226, 12, CAT_DARK);

// Body: one huge loaf draped over the clock, sagging in the middle.
ellipse(500, 452, 368, 188, CAT, -0.04);
// Back stripes.
for (const [x, y, r] of [[300, 330, 0.5], [405, 300, 0.25], [515, 292, 0], [620, 306, -0.3]] as const) {
  capsule(x, y, x + Math.sin(r) * 46, y + 58, 13, CAT_DARK);
}
// Cream belly spilling over the clock face.
ellipse(470, 540, 205, 82, CAT_CREAM, -0.03);

// Hind paw dangling down the right side of the clock.
capsule(742, 520, 768, 656, 40, CAT);
ellipse(772, 676, 46, 34, CAT);
capsule(748, 700, 748, 676, 5, CAT_DARK); // toe lines
capsule(776, 704, 776, 678, 5, CAT_DARK);
// Front paw flopped over the clock's face, covering one tick.
capsule(352, 540, 322, 668, 38, CAT);
ellipse(320, 690, 44, 33, CAT);
capsule(298, 714, 298, 690, 5, CAT_DARK);
capsule(326, 718, 326, 692, 5, CAT_DARK);

// Head resting on the right bell, cheek squished.
polygon([[700, 300], [728, 176], [806, 262]], CAT); // left ear
polygon([[716, 282], [734, 208], [782, 258]], PINK);
polygon([[856, 262], [934, 176], [962, 306]], CAT); // right ear
polygon([[880, 258], [928, 208], [944, 284]], PINK);
circle(830, 368, 148, CAT);
ellipse(830, 452, 104, 62, CAT_CREAM); // muzzle / chin
// Forehead stripes.
capsule(782, 238, 786, 282, 11, CAT_DARK);
capsule(830, 228, 830, 274, 11, CAT_DARK);
capsule(878, 238, 874, 282, 11, CAT_DARK);
// Blissfully closed eyes: two downward arcs.
arc(764, 368, 34, 26, Math.PI * 0.08, Math.PI * 0.92, 8, INK);
arc(896, 368, 34, 26, Math.PI * 0.08, Math.PI * 0.92, 8, INK);
// Pink nose and a tiny contented mouth.
polygon([[812, 424], [848, 424], [830, 444]], PINK);
arc(814, 446, 17, 14, Math.PI * 0.05, Math.PI * 0.95, 5, INK);
arc(846, 446, 17, 14, Math.PI * 0.05, Math.PI * 0.95, 5, INK);
// Rosy cheeks and whiskers.
ellipse(724, 436, 30, 17, PINK);
ellipse(936, 436, 30, 17, PINK);
capsule(716, 428, 622, 408, 4, FLAG);
capsule(716, 450, 626, 458, 4, FLAG);
capsule(944, 428, 1006, 404, 4, FLAG);
capsule(944, 450, 1008, 458, 4, FLAG);

// Bell caps poke out in front of the cat's sides, still ringing.
ellipse(102, 464, 72, 45, BELL_DARK, -0.65);
ellipse(102, 457, 64, 38, BELL, -0.65);
ellipse(928, 500, 72, 45, BELL_DARK, 0.65);
ellipse(928, 493, 64, 38, BELL, 0.65);

// Foreground: the clock's arms escape from under the cat. One waves a
// white flag of surrender; the other pushes uselessly at the belly.
capsule(238, 712, 118, 612, 15, INK);
circle(112, 604, 20, FLAG);
capsule(112, 606, 84, 438, 7, rgb("#8a5a33")); // flag pole
polygon([[84, 438], [202, 466], [84, 504]], FLAG);
arc(140, 472, 38, 17, 0, Math.PI, 4, rgb("#d9dee8"));
capsule(786, 712, 884, 624, 15, INK);
circle(890, 616, 21, FLAG);
// Sweat drops flying off the squashed clock's rim.
for (const [x, y, r] of [[222, 636, 16], [802, 650, 16], [262, 714, 12]] as const) {
  polygon([[x, y - r * 1.7], [x - r, y + r * 0.6], [x + r, y + r * 0.6]], SWEAT);
  circle(x, y + r * 0.55, r, SWEAT);
}

// Empty sleep bubbles drifting up from the cat's head (no letters).
for (const [x, y, r] of [[742, 168, 17], [700, 116, 24], [646, 56, 32]] as const) {
  circle(x, y, r, rgb("#bfe6f7"));
  circle(x - r * 0.35, y - r * 0.35, r * 0.32, FLAG);
}

// ---- downsample 2x and encode a PNG --------------------------------------
const OW = 1024;
const raw = Buffer.alloc(OW * (OW * 3 + 1));
for (let y = 0; y < OW; y++) {
  const row = y * (OW * 3 + 1);
  raw[row] = 0; // filter: none
  for (let x = 0; x < OW; x++) {
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      for (let dy = 0; dy < S; dy++) {
        for (let dx = 0; dx < S; dx++) {
          sum += px[((y * S + dy) * W + x * S + dx) * 3 + ch];
        }
      }
      raw[row + 1 + x * 3 + ch] = Math.round(sum / (S * S));
    }
  }
}

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(OW, 0);
ihdr.writeUInt32BE(OW, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type: truecolour RGB
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const dir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/entry.png`, png);
console.log(`wrote ${dir}/entry.png (${png.length} bytes, 1024x1024)`);
