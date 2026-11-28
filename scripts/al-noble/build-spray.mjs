// Builds public/models/al-noble-wazeer-isabelle.glb from photos of the real spray.
// The label text on the back is copied from the bottle. The customer-service contacts, lot and barcode digits are left out.
// Usage: node scripts/al-noble/build-spray.mjs
import path from "node:path";
import { range, addGrid, sweep, cap, stamp, emblem, ink, writeModel } from "./kit.mjs";

const target = path.join(import.meta.dirname, "../../public/models/al-noble-wazeer-isabelle.glb");
const RADIUS = 0.105;

// ---------- the bottle: [height, radius] ----------
// the underside is dished, with a small nub in the middle
cap("body", 0.02, 0.012, 0.012, false);
sweep("body", [[0.02, 0.012], [0.028, 0.017], [0.022, 0.05], [0.01, 0.076], [0.001, 0.086], [0, 0.094], [0.002, 0.101], [0.008, RADIUS]]);
sweep("body", [[0.008, RADIUS], [0.678, RADIUS]]);
sweep("body", [[0.678, RADIUS], [0.684, 0.1035], [0.686, 0.099]]);
// the gold band
sweep("gold", [[0.686, 0.099], [0.688, 0.1065], [0.691, 0.1072]]);
sweep("gold", [[0.691, 0.1072], [0.736, 0.1072]]);
sweep("gold", [[0.736, 0.1072], [0.739, 0.1065], [0.741, 0.1]]);
// the tall cap
sweep("lid", [[0.741, 0.1], [0.743, 0.106]]);
sweep("lid", [[0.743, 0.106], [0.991, 0.106]]);
sweep("lid", [[0.991, 0.106], [0.996, 0.1045], [0.999, 0.101], [1, 0.096]]);
cap("lid", 1, 0.096, 0.096, true);

// ---------- one printed sheet wrapped round the body ----------
const wrap = { from: 0.025, to: 0.665 };
const turns = range(144).map((t) => -Math.PI / 2 + 2 * Math.PI * t); // the seam sits on the left side
addGrid("print",
  [wrap.from, wrap.to].map((y) => turns.map((a) => [(RADIUS + 0.0005) * Math.sin(a), y, (RADIUS + 0.0005) * Math.cos(a)])),
  [wrap.from, wrap.to].map((_, row) => range(144).map((t) => [t, 1 - row])));

const PER = 3200; // texture pixels per bottle height
const WIDTH = Math.round(2 * Math.PI * RADIUS * PER), HEIGHT = Math.round((wrap.to - wrap.from) * PER);
const FRONT = WIDTH * 0.25, BACK = WIDTH * 0.75;
const row = (y) => Math.round((wrap.to - y) * PER);

/** Artwork centred on a side of the bottle, given its centre height and width in bottle heights. */
const placed = async (side, y, width, aspect, make) => {
  const w = Math.round(width * PER), h = Math.round(w / aspect);
  return { input: await make(w, h), left: Math.round(side - w / 2), top: row(y) - Math.round(h / 2) };
};
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const line = (x, y, text, size, width, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${size}"${width ? ` textLength="${width}" lengthAdjust="spacingAndGlyphs"` : ""} ${extra}>${escape(text)}</text>`;
const svg = (body) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" fill="#fff" font-weight="bold">${body}</svg>`);

const centred = `text-anchor="middle"`;
const frontText = svg([
  line(FRONT, row(0.252), "AL NOBLE", 62, 0.106 * PER, `${centred} font-family="Georgia, serif"`),
  line(FRONT, row(0.201), "WAZEER", 56, 0.082 * PER, `${centred} font-family="Georgia, serif"`),
  line(FRONT, row(0.077), "PERFUMED SPRAY", 29, 0.098 * PER, `${centred} font-family="Arial, sans-serif"`),
  line(FRONT, row(0.063), "℮ 300ml - 10.14 Fl.Oz.", 24, 0.096 * PER, `${centred} font-family="Arial, sans-serif"`),
].join(""));

// the back, with the line breaks of the real label
const blocks = [
  ["AL NOBLE WAZEER PERFUMED", "SPRAY ISABELLE LA BELLE é um", "spray desodorante corporal", "perfumado que oferece uma", "fragrância suave e agradável, ideal", "para o uso diário."],
  ["PRECAUÇÕES: USO EXTERNO.", "Mantenha longe do alcance das", "crianças. Em caso de irritação", "suspenda o uso. Em contato com", "os olhos lave com água abundante.", "Armazene em local fresco e", "arejado, longe de calor e luz", "excessivos."],
  ["MODO DE USAR: Aplicar sobre o", "corpo todo (exceto rosto) a", "qualquer hora, pode ser reaplicado", "durante todo o dia."],
  ["COMPOSIÇÃO: ALCOHOL /", "ÁLCOOL, AQUA / ÁGUA, DIBUTYL", "ADIPATE / ADIPATO DE DIBUTILA,", "PENTAERYTHRITYL TETRA-DI-T-BUTYL", "HYDROXYHYDROCINNAMATE /", "PENTAERITRITIL TETRA-DI-T-", "BUTIL HIDROXI-", "HIDROCINAMATO, PROPYLENE", "GLYCOL / PROPILENO GLICOL,", "XYLITYL SESQUICAPRYLATE /", "SESQUICAPRILATO DE XILITILA,", "PARFUM / PERFUME", "(COUMARIN / CUMARINA,", "EUGENOL / EUGENOL,", "ISOEUGENOL / ISOEUGENOL,", "LIMONENE / LIMONENO,", "LINALOOL / LINALOL)."],
  ["Produzido por Pokoloca Ind. e Dist.", "Cosm. LTDA. Rua 21, 1260, Jd.", "Kennedy, Rio Claro SP. CNPJ:", "33.416.485/0001-58. AFE/MS:", "4.04302-2. Processo nº", "25351.048500/2026-11. Lote e", "validade impressos na embalagem."],
];
const COLUMN = 0.17 * PER, STEP = 30, GAP = 14;
let y = row(0.588);
const backText = [];
for (const block of blocks) {
  const top = y;
  for (const text of block) {
    backText.push(line(BACK - COLUMN / 2 + 14, y, text, 28, text.length > 24 ? COLUMN - 14 : 0, `font-family="Arial, sans-serif"`));
    y += STEP;
  }
  backText.push(`<rect x="${BACK - COLUMN / 2}" y="${top - 23}" width="6" height="${y - top - 2}"/>`);
  y += GAP;
}

const gold = await ink(WIDTH, HEIGHT, [
  await placed(FRONT, 0.396, 0.112, 1, (w) => emblem(w)),
  await placed(FRONT, 0.309, 0.132, 1227 / 529, (w, h) => stamp("arabic", w, h)),
  await placed(FRONT, 0.14, 0.11, 739 / 332, (w, h) => stamp("isabelle", w, h)),
  await placed(BACK, 0.628, 0.088, 739 / 332, (w, h) => stamp("isabelle", w, h)),
  { input: frontText, left: 0, top: 0 },
  { input: svg(backText.join("")), left: 0, top: 0 },
], (x, py) => {
  // warm gold on the front, paler cream lettering on the back
  const shade = 1 - (py % 70) / 70;
  return x > WIDTH / 2 ? [236, 214, 192] : [226 + 22 * shade, 186 + 30 * shade, 126 + 34 * shade];
});

// the sticker over the barcode, without its digits
const sticker = { w: Math.round(0.105 * PER), h: Math.round(0.085 * PER) };
const bars = range(46).map((t, i) => `<rect x="${24 + t * (sticker.w - 56)}" y="${sticker.h * 0.5}" width="${i % 3 ? 3 : 6}" height="${sticker.h * 0.42}" fill="#35261c"/>`).join("");
const printed = await (await import("sharp")).default(gold).composite([{
  input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${sticker.w}" height="${sticker.h}"><rect width="100%" height="100%" rx="8" fill="#e8dccd"/>${bars}</svg>`),
  left: Math.round(BACK - sticker.w / 2), top: row(0.12),
}]).png().toBuffer();

await writeModel("Al Noble Wazeer spray", {
  body: { colour: "#86391a", metallic: 0, roughness: 0.2, shine: 0.6 },
  lid: { colour: "#742a12", metallic: 0, roughness: 0.16, shine: 0.65 },
  gold: { colour: "#eecb78", metallic: 1, roughness: 0.12, studio: true },
  print: { colour: "#ffffff", metallic: 0.3, roughness: 0.32, image: printed, studio: true },
}, target);
