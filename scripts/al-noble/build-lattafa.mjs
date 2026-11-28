// Builds public/models/al-noble-wazeer-lattafa.glb.
// The only reference was one small front-facing product picture: the outline and the print follow it,
// while the depth, the back and the sculpted deer are estimates.
// Usage: node scripts/al-noble/build-lattafa.mjs
import sharp from "sharp";
import path from "node:path";
import { range, addGrid, sweep, cap, stamp, emblem, ink, writeModel } from "./kit.mjs";
import { rod, blob, tube, blend, mesh } from "./sculpt.mjs";

const target = path.join(import.meta.dirname, "../../public/models/al-noble-wazeer-lattafa.glb");

// ---------- the amber flask, measured on the picture enlarged to 1080 x 1848 ----------
const FLOOR = 1785, HEIGHT = 1785; // pixel rows of the base, and the height of the whole bottle
const up = (row) => (FLOOR - row) / HEIGHT;
const POWER = 4.5; // how square the rounded cross-section is
const DEPTH = 0.082;
// [pixel row, half width in pixels, share of the full depth], bottom to top
const outline = [
  [1785, 262, 0.8], [1778, 280, 0.9], [1765, 295, 0.97], [1745, 303, 1], [1715, 300, 1], [1665, 292, 1],
  [1615, 285, 1], [1565, 281.5, 1], [1515, 276, 1], [1440, 270.5, 1], [1340, 267.5, 1], [1240, 270.5, 1],
  [1190, 271, 1], [1140, 276.5, 1], [1090, 282, 1], [1040, 289, 1], [990, 298, 1], [940, 308, 1],
  [905, 317, 0.99], [888, 322, 0.96], [874, 320, 0.92], [862, 303, 0.87], [850, 280, 0.84], [838, 255, 0.82],
  [815, 190, 0.76], [790, 145, 0.7], [770, 134, 0.66], [757, 122, 0.62],
];
const profile = outline.map(([row, half, deep]) => [up(row), half / HEIGHT, DEPTH * deep]);
cap("amber", ...profile[0], false, { power: POWER });
sweep("amber", profile, { power: POWER });
cap("amber", ...profile.at(-1), true, { power: POWER });

// ---------- neck ring and the engraved collar ----------
sweep("gold", [[0.574, 0.062, 0.044], [0.577, 0.067, 0.048], [0.585, 0.067, 0.048], [0.587, 0.062, 0.044]]);
sweep("goldShade", [[0.586, 0.06, 0.042], [0.593, 0.06, 0.042]]);
const COLLAR = [[0.592, 0.065, 0.047], [0.594, 0.0695, 0.0515], [0.62, 0.066, 0.049], [0.625, 0.0625, 0.046]];
sweep("gold", COLLAR);
cap("gold", 0.625, 0.0625, 0.046, true);
cap("gold", 0.592, 0.065, 0.047, false);

// ---------- the deer ----------
// positions in the pixels of the enlarged close-up of the cap: across, down, toward the viewer
const MIDDLE = 611, PER = 3570;
const at = (x, y, z) => [(x - MIDDLE) / PER, 1 - y / PER, z / PER];
const size = (...values) => values.map((v) => v / PER);
const r = (v) => v / PER;
const both = (make) => [make((x) => x, 1), make((x) => 2 * MIDDLE - x, -1)];

const ears = both((m, side) => {
  const roll = -side * 0.42;
  return { leaf: blob(at(m(318), 756, 0), size(150, 66, 34), roll), hollow: blob(at(m(305), 752, 38), size(112, 38, 30), roll) };
});
const head = blend(r(38), [
  // neck, flattened front to back
  ...[rod(at(611, 1400, -20), at(611, 1150, -30), r(200), r(150)), rod(at(611, 1150, -30), at(611, 880, -45), r(150), r(135))],
  blob(at(611, 1360, -15), size(238, 90, 165)),
  blob(at(618, 845, 0), size(192, 172, 148)),
  blob(at(618, 752, -8), size(138, 98, 110)),
  rod(at(618, 885, 62), at(620, 1060, 168), r(136), r(86)),
  blob(at(620, 1068, 180), size(98, 78, 72)),
  ...both((m) => blob(at(m(520), 925, 62), size(80, 135, 82))),
  ...both((m) => rod(at(m(462), 842, 105), at(m(562), 808, 138), r(19))),
]);
const carved = [
  ...both((m) => blob(at(m(506), 872, 150), size(46, 22, 30), 0)), // eye sockets
  ...both((m) => rod(at(m(578), 1040, 258), at(m(594), 1056, 252), r(15))), // nostrils
  rod(at(568, 1112, 236), at(672, 1112, 236), r(9)), // mouth
  rod(at(618, 1205, 135), at(618, 1320, 150), r(13)), // the slot in the neck
];
const eyes = both((m) => blob(at(m(506), 872, 126), size(30, 17, 18)));
const antlers = both((m) => [
  // the main beam sweeps out and back, then hooks forward and inward
  tube([[540, 700, -10, 50], [480, 590, -40, 40], [392, 500, -70, 35], [272, 432, -80, 31], [152, 378, -55, 29],
    [84, 322, -15, 29], [88, 262, 28, 27], [160, 208, 50, 23], [262, 170, 45, 19], [350, 147, 22, 12]]
    .map(([x, y, z, radius]) => [...at(m(x), y, z), r(radius)])),
  // the upright point
  tube([[112, 340, -25, 28], [92, 240, -42, 23], [95, 140, -46, 18], [106, 50, -40, 10]]
    .map(([x, y, z, radius]) => [...at(m(x), y, z), r(radius)])),
]).flat();

const skull = blend(r(26), [head, ...ears.map((e) => e.leaf)]);
const sculpted = (p) => {
  let d = skull(p);
  for (const cut of [...carved, ...ears.map((e) => e.hollow)]) d = Math.max(d, -cut(p));
  for (const eye of eyes) d = Math.min(d, eye(p));
  // the neck stops where it meets the collar
  return Math.max(d, 0.6235 - p[1]);
};
mesh("gold", sculpted, at(130, 1350, -250), at(1095, 620, 290), 0.0027);
const horns = blend(r(20), antlers);
mesh("gold", horns, at(20, 730, -150), at(1202, 10, 110), 0.0027);

// ---------- the print on the front ----------
const label = { x: 0.108, from: up(1650), to: up(905) };
const front = (x, w, d) => d * (1 - Math.min(1, Math.abs(x / w)) ** POWER) ** (1 / POWER);
const halfWidthAt = (y) => {
  const i = profile.findIndex((row) => row[0] >= y);
  const [a, b] = [profile[i - 1], profile[i]];
  return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
};
const columns = range(32).map((t) => -label.x + 2 * label.x * t);
const rows = range(16).map((t) => label.from + (label.to - label.from) * t);
addGrid("print",
  rows.map((y) => columns.map((x) => [x, y, front(x, halfWidthAt(y), DEPTH) + 0.0008])),
  rows.map((y) => columns.map((x) => [(x + label.x) / (2 * label.x), (label.to - y) / (label.to - label.from)])));

/** The collar lettering wraps the front of the collar. */
const band = { from: 0.598, to: 0.614, angle: 0.85 };
addGrid("engraving",
  [band.from, band.to].map((y) => range(32).map((t) => {
    const a = -band.angle + 2 * band.angle * t, k = (y - 0.594) / 0.026;
    return [Math.sin(a) * (0.0695 - 0.0035 * k + 0.0006), y, Math.cos(a) * (0.0515 - 0.0025 * k + 0.0006)];
  })),
  [band.from, band.to].map((_, row) => range(32).map((t) => [t, 1 - row])));

const words = (width, height, text, size, extra = "") => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
   <text x="${width / 2}" y="${height * 0.82}" font-size="${size}" textLength="${width - 4}" lengthAdjust="spacingAndGlyphs"
   text-anchor="middle" fill="#fff" font-weight="bold" ${extra}>${text}</text></svg>`);

// boxes in the pixels of the enlarged picture: [left, top, width, height]
const PIXEL = 4; // texture pixels per picture pixel
const left = 535 - label.x * HEIGHT, top = FLOOR - label.to * HEIGHT;
const place = async ([x, y, w, h], make) => ({
  input: await make(Math.round(w * PIXEL), Math.round(h * PIXEL)),
  left: Math.round((x - left) * PIXEL), top: Math.round((y - top) * PIXEL),
});
const sheet = { width: Math.round(2 * label.x * HEIGHT * PIXEL), height: Math.round((label.to - label.from) * HEIGHT * PIXEL) };
const printed = await ink(sheet.width, sheet.height, await Promise.all([
  place([395, 920, 280, 280], (w) => emblem(w)),
  place([357, 1237, 331, 143], (w, h) => stamp("arabic", w, h)),
  place([399, 1393, 255, 37], async (w, h) => words(w, h, "AL NOBLE", h * 1.1, `font-family="Georgia, serif"`)),
  place([416, 1488, 208, 40], async (w, h) => words(w, h, "WAZEER", h * 1.1, `font-family="Georgia, serif"`)),
  place([424, 1578, 200, 48], async (w, h) => words(w, h, "Lattafa", h * 1.02, `font-family="Segoe UI, Arial, sans-serif"`)),
]), (x, y) => {
  const shade = 1 - ((y / PIXEL) % 46) / 46;
  return [238 + 17 * shade, 208 + 26 * shade, 150 + 36 * shade];
});
const engraved = await sharp(words(640, 96, "AL NOBLE", 92, `font-family="Georgia, serif"`)).png().toBuffer();

await writeModel("Al Noble Wazeer", {
  amber: { colour: "#9a5406", metallic: 0, roughness: 0.5, shine: 0.45 },
  gold: { colour: "#f0d07e", metallic: 1, roughness: 0.13, studio: true },
  goldShade: { colour: "#8a6c2c", metallic: 1, roughness: 0.3, studio: true },
  print: { colour: "#ffffff", metallic: 0.3, roughness: 0.3, image: printed, studio: true },
  engraving: { colour: "#6e4f12", metallic: 0.4, roughness: 0.5, image: engraved },
}, target);
