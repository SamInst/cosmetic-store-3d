// Traces the printed artwork from photos of the Isabelle La Belle spray into white-on-transparent masks.
// The Lattafa bottle carries the same deer emblem and Arabic lettering.
// Usage: node scripts/al-noble/trace-art.mjs <folder with "alnoble front.jpeg" and "alnoble back.jpeg">
import sharp from "sharp";
import path from "node:path";

const photos = process.argv[2];
if (!photos) throw new Error("Pass the folder that holds the photos.");
const SCALE = 8;

const luminance = (image) => image.greyscale().raw().toBuffer();

/** Keeps what is lighter than the bottle around it. */
async function trace(name, file, [left, top, width, height], { background, from, to, tilt = 0, keep, mirror }) {
  const crop = await sharp(path.join(photos, file)).extract({ left, top, width, height }).png().toBuffer();
  const big = { width: width * SCALE, height: height * SCALE };
  const sharpened = await luminance(sharp(crop).resize(big.width, big.height, { kernel: "lanczos3" }).blur(1.2));
  let under;
  if (background === "median") {
    // thin strokes: a wide median removes them and leaves the bottle
    const small = await sharp(crop).median(15).png().toBuffer();
    under = await luminance(sharp(small).resize(big.width, big.height));
  } else {
    // solid shapes: the shading of a cylinder runs in vertical stripes, so take one level per column
    under = Buffer.alloc(big.width * big.height);
    for (let x = 0; x < big.width; x++) {
      const column = Array.from({ length: big.height }, (_, y) => sharpened[y * big.width + x]).sort((a, b) => a - b);
      const level = column[Math.floor(big.height * background)];
      for (let y = 0; y < big.height; y++) under[y * big.width + x] = level;
    }
  }
  const mask = Buffer.alloc(big.width * big.height * 4, 255);
  for (let y = 0; y < big.height; y++) {
    for (let x = 0; x < big.width; x++) {
      const i = y * big.width + x;
      const t = Math.min(1, Math.max(0, (sharpened[i] - under[i] - from) / (to - from)));
      const inside = !keep || keep(x / big.width, y / big.height);
      mask[i * 4 + 3] = inside ? Math.round(255 * t * t * (3 - 2 * t)) : 0;
    }
  }
  if (mirror) symmetrise(mask, big);
  const level = await sharp(mask, { raw: { ...big, channels: 4 } })
    .rotate(tilt, { background: { r: 255, g: 255, b: 255, alpha: 0 } }).png().toBuffer();
  // cut away the empty margin, so the mask can be placed by the edges of the artwork
  const { data, info } = await sharp(level).raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] < 128) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  await sharp(level).extract(box).png().toFile(path.join(import.meta.dirname, "art", name + ".png"));
  console.log(name, box.width, box.height);
}

/** Keeps the largest shape and mirrors its right half onto the left, where a reflection breaks up the antler. */
function symmetrise(mask, { width, height }) {
  const label = new Int32Array(width * height);
  let best = 0, bestSize = 0;
  for (let seed = 0, next = 1; seed < label.length; seed++) {
    if (label[seed] || mask[seed * 4 + 3] < 64) continue;
    const stack = [seed];
    let size = 0;
    label[seed] = next;
    while (stack.length) {
      const i = stack.pop();
      size++;
      for (const j of [i - 1, i + 1, i - width, i + width]) {
        if (j < 0 || j >= label.length || label[j] || mask[j * 4 + 3] < 64) continue;
        label[j] = next;
        stack.push(j);
      }
    }
    if (size > bestSize) { bestSize = size; best = next; }
    next++;
  }
  for (let i = 0; i < label.length; i++) if (label[i] !== best) mask[i * 4 + 3] = 0;
  // the axis runs through the tip of the muzzle, the lowest part of the shape
  const inked = (y) => Array.from({ length: width }, (_, x) => x).filter((x) => mask[(y * width + x) * 4 + 3] > 127);
  let bottom = height - 1;
  while (bottom > 0 && !inked(bottom).length) bottom--;
  const tip = inked(bottom - 3 * SCALE);
  const axis = Math.round((tip[0] + tip.at(-1)) / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < axis; x++) {
      const from = 2 * axis - x;
      mask[(y * width + x) * 4 + 3] = from < width ? mask[(y * width + from) * 4 + 3] : 0;
    }
  }
}

await trace("deer", "alnoble front.jpeg", [254, 918, 96, 92], {
  background: 0.3, from: 18, to: 38, mirror: true,
  // inside the emblem's inner ring only; the extra width at the left makes room for the mirrored antler
  keep: (u, v) => ((u * 96 - 52) / 44) ** 2 + ((v - 0.47) / 0.52) ** 2 < 1,
});
await trace("arabic", "alnoble front.jpeg", [218, 1046, 170, 76], {
  background: "median", from: 14, to: 36, tilt: -2.5,
  // leaves out the edge of the next line of lettering and a glint at the left
  keep: (u, v) => u > 0.03 && !(v > 0.85 && u < 0.32),
});
await trace("isabelle", "alnoble back.jpeg", [284, 586, 104, 48], { background: "median", from: 20, to: 48, tilt: -1.5 });
