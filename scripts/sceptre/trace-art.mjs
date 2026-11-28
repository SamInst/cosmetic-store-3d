// Traces the gold artwork off the product photos into clean white-on-transparent masks.
// Usage: node scripts/sceptre/trace-art.mjs <folder with the photos>
import sharp from "sharp";
import path from "node:path";

const photos = process.argv[2];
const out = path.join(import.meta.dirname, "art");

/** Gold lettering on the black body: enlarge, then keep what is clearly brighter than the black. */
async function trace(file, [left, top, width, height], name, scale, [low, high], byWarmth = false) {
  const w = width * scale, h = height * scale;
  const { data, info } = await sharp(path.join(photos, file)).extract({ left, top, width, height })
    .resize(w, h, { kernel: "lanczos3" }).blur(scale > 5 ? 2.2 : 1.2).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.alloc(w * h * 4, 255);
  for (let i = 0; i < w * h; i++) {
    const o = i * info.channels;
    // gold is warm (much more red than blue); glare on the black is grey, so it drops out
    // on the plain black photo brightness separates best; the logo file is judged by warmth, which keeps its shaded gold
    const gold = byWarmth ? data[o] - data[o + 2] : 0.6 * data[o] + 0.4 * data[o + 1];
    const t = Math.min(1, Math.max(0, (gold - low) / (high - low)));
    mask[i * 4 + 3] = Math.round(t * t * (3 - 2 * t) * 255);
  }
  await sharp(mask, { raw: { width: w, height: h, channels: 4 } }).png().toFile(path.join(out, name + ".png"));
}

await trace("sceptre front.jpeg", [310, 541, 108, 100], "flower", 10, [75, 135]);
await trace("sceptre front.jpeg", [249, 657, 226, 38], "sceptre", 8, [75, 135]);
await trace("sceptre front.jpeg", [271, 806, 174, 28], "bronzite", 8, [70, 130]);
// the maker's logo (deer and name) comes from a clean copy of the artwork, which is far sharper than any photo
await trace("maison alhambra logo.jpg", [242, 50, 490, 550], "maison-alhambra", 3, [30, 70], true);
console.log("artwork traced");
