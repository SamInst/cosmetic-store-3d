// Draws public/textures/wall.webp: a seamless tile of soft limewash plaster.
// Usage: node scripts/wall/build.mjs
import sharp from "sharp";
import path from "node:path";

const SIZE = 1024;
const BASE = [208, 196, 181]; // warm greige

/** A repeatable random number for a lattice point. */
const random = (x, y, seed) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t) => t * t * (3 - 2 * t);
/** Smooth noise from -1 to 1 that repeats after `cells` cells, so the tile has no seams. */
function noise(u, v, cells, seed) {
  const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const at = (i, j) => random(((i % cells) + cells) % cells, ((j % cells) + cells) % cells, seed);
  const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx, low = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
  return (top * (1 - fy) + low * fy) * 2 - 1;
}
const layers = (u, v, cells, seed, count) =>
  Array.from({ length: count }, (_, i) => noise(u, v, cells << i, seed + i) / 1.75 ** i).reduce((a, b) => a + b, 0);

const pixels = Buffer.alloc(SIZE * SIZE * 3);
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const u = x / SIZE, v = y / SIZE;
    // bending the coordinates turns round blotches into the sweeps of a trowel
    const du = layers(u, v, 4, 11, 3) * 0.07, dv = layers(u, v, 4, 23, 3) * 0.07;
    const cloud = layers(u + du, v + dv, 5, 37, 5);
    const patch = layers(u + dv, v + du, 13, 51, 4);
    const grain = noise(u, v, 512, 71) * 0.6 + random(x, y, 83) - 0.5;
    const shade = cloud * 8 + patch * 4 + grain * 3.4;
    for (let c = 0; c < 3; c++) pixels[(y * SIZE + x) * 3 + c] = Math.max(0, Math.min(255, Math.round(BASE[c] + shade * (1 - c * 0.04))));
  }
}
const target = path.join(import.meta.dirname, "../../public/textures/wall.webp");
await sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: 90 }).toFile(target);
console.log("written", target);
