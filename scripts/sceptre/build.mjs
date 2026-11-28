// Builds public/models/sceptre-bronzite.glb from measurements taken off photos of the real bottle.
// Usage: node scripts/sceptre/build.mjs
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRMaterialsSpecular } from "@gltf-transform/extensions";
import sharp from "sharp";
import path from "node:path";

const art = path.join(import.meta.dirname, "art");
const target = path.join(import.meta.dirname, "../../public/models/sceptre-bronzite.glb");

// ---------- measurements, in bottle heights ----------
const W = 0.2015; // half width of the black body
const D = W * 0.93; // half depth
/** The straight-on photo: bottle centre line, floor and height in its pixels. */
const photo = { cx: 360, floor: 1150, height: 963 };

// The cross-section: four gently curved faces joined by narrow angled corners.
const FACE = 0.81; // half width of the flat-looking front face
const frontDepth = (u) => 0.86 + 0.14 * (1 - (u / FACE) ** 2);
const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const front = range(24).map((t) => { const u = -FACE + 2 * FACE * t; return [u, frontDepth(u)]; });
const right = range(18).map((t) => { const v = 0.78 - 1.56 * t; return [0.91 + 0.09 * (1 - (v / 0.78) ** 2), v]; });
const back = front.map(([u, v]) => [-u, -v]);
const left = right.map(([u, v]) => [-u, -v]);
const sides = [front, right, back, left];
// each stretch of the outline is shaded on its own, which keeps the corner edges crisp
const OUTLINE = sides.flatMap((side, i) => [side, [side.at(-1), sides[(i + 1) % 4][0]]]);

// ---------- geometry ----------
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const parts = new Map(); // material name -> { position, normal, uv, index }
function part(material) {
  if (!parts.has(material)) parts.set(material, { position: [], normal: [], uv: [], index: [] });
  return parts.get(material);
}

/** Adds triangles that share smooth normals. */
function addSurface(material, points, triangles, uvs) {
  const target = part(material);
  const base = target.position.length / 3;
  const normals = points.map(() => [0, 0, 0]);
  for (const t of triangles) {
    const n = cross(sub(points[t[1]], points[t[0]]), sub(points[t[2]], points[t[0]]));
    for (const i of t) normals[i] = normals[i].map((v, k) => v + n[k]);
  }
  points.forEach((p, i) => {
    target.position.push(...p);
    target.normal.push(...unit(normals[i]));
    target.uv.push(...(uvs ? uvs[i] : [0, 0]));
  });
  for (const t of triangles) target.index.push(...t.map((i) => base + i));
}

/** A grid of rows x columns. Outward when columns run along the outline and rows climb the profile. */
function addGrid(material, rows, uvs) {
  const n = rows[0].length;
  const triangles = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const a = r * n + c;
      triangles.push([a, a + 1, a + n + 1], [a, a + n + 1, a + n]);
    }
  }
  addSurface(material, rows.flat(), triangles, uvs?.flat());
}

/** Sweeps the cross-section along a piece of the side profile, given as [height, scale] pairs. */
function loft(material, profile) {
  for (const stretch of OUTLINE) addGrid(material, profile.map(([y, s]) => stretch.map(([u, v]) => [u * W * s, y, v * D * s])));
}

/** A flat top or bottom face. Its texture reads upright when seen from outside, with the lower edge toward the front. */
function lid(material, y, s, facingUp) {
  const ring = OUTLINE.flatMap((stretch) => stretch.slice(0, -1));
  const points = [[0, y, 0], ...ring.map(([u, v]) => [u * W * s, y, v * D * s])];
  const uvs = points.map(([x, , z]) => [(x / (W * s) + 1) / 2, ((facingUp ? z : -z) / (D * s) + 1) / 2]);
  const triangles = ring.map((_, i) => {
    const a = 1 + i, b = 1 + ((i + 1) % ring.length);
    const upward = cross(sub(points[a], points[0]), sub(points[b], points[0]))[1] > 0;
    return upward === facingUp ? [0, a, b] : [0, b, a];
  });
  addSurface(material, points, triangles, uvs);
}

// gold plinth
lid("bottomPlate", 0, 0.9, false);
loft("gold", [[0, 0.9], [0.013, 0.955]]);
loft("gold", [[0.013, 0.955], [0.08, 0.955]]);
loft("gold", [[0.08, 0.955], [0.085, 0.962]]);
// matte black body
loft("body", [[0.085, 0.962], [0.088, 0.99], [0.093, 1]]);
loft("body", [[0.093, 1], [0.724, 1]]);
loft("body", [[0.724, 1], [0.729, 0.99], [0.732, 0.972]]);
loft("body", [[0.732, 0.972], [0.732, 0.9]]);
// collar: two gold bands with a groove between them
loft("gold", [[0.732, 0.9], [0.735, 0.916]]);
loft("gold", [[0.735, 0.916], [0.759, 0.916]]);
loft("gold", [[0.759, 0.916], [0.761, 0.85]]);
loft("goldShade", [[0.761, 0.85], [0.777, 0.85]]);
loft("gold", [[0.777, 0.85], [0.779, 0.916]]);
loft("gold", [[0.779, 0.916], [0.806, 0.916]]);
loft("gold", [[0.806, 0.916], [0.809, 0.9]]);
// ribbed black cap
const RIBS = 11, capFrom = 0.809, capTo = 0.971;
loft("cap", [[capFrom, 0.9], [capFrom, 0.945]]);
loft("cap", range(RIBS * 14).map((t) => {
  const ridge = Math.max(0, Math.sin(Math.PI * ((t * RIBS) % 1))) ** 0.45;
  return [capFrom + (capTo - capFrom) * t, 0.945 + 0.019 * ridge];
}));
loft("cap", [[capTo, 0.945], [capTo, 0.962]]);
// gold crown and top plate
loft("gold", [[capTo, 0.962], [0.988, 0.968]]);
loft("gold", [[0.988, 0.968], [0.999, 0.925]]);
loft("goldShade", [[0.999, 0.925], [0.998, 0.905]]);
lid("topPlate", 0.998, 0.905, true);

/** A flat-faceted block on the front of the collar: an eight-sided outline stepping toward the viewer. */
function stud(material, y, steps) {
  const octagon = (half, z) => [[-1, -0.55], [-0.55, -1], [0.55, -1], [1, -0.55], [1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55], [-1, -0.55]]
    .map(([a, b]) => [a * half, y + b * half, z]);
  for (let s = 0; s < steps.length - 1; s++) {
    const lower = octagon(...steps[s]), upper = octagon(...steps[s + 1]);
    for (let i = 0; i < 8; i++) addGrid(material, [[lower[i], lower[i + 1]], [upper[i], upper[i + 1]]]);
  }
  const face = octagon(...steps.at(-1)).slice(0, 8);
  addSurface(material, face, range(5).map((_, i) => [0, i + 1, i + 2]));
}
const collarFront = D * 0.916;
stud("gold", 0.7695, [[0.035, collarFront - 0.025], [0.035, collarFront + 0.005], [0.0305, collarFront + 0.009]]);
stud("stone", 0.7695, [[0.027, collarFront + 0.009], [0.023, collarFront + 0.016], [0.0145, collarFront + 0.019]]);

// the gold print on the front face, following its curve
const label = { x: 0.16, from: 0.095, to: 0.66 };
const labelRows = [label.from, label.to];
const labelColumns = range(32).map((t) => -label.x + 2 * label.x * t);
addGrid(
  "print",
  labelRows.map((y) => labelColumns.map((x) => [x, y, D * frontDepth(x / W) + 0.0007])),
  labelRows.map((y) => labelColumns.map((x) => [(x + label.x) / (2 * label.x), (label.to - y) / (label.to - label.from)])),
);

// ---------- textures ----------
const png = (data, width, height) => sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();

/** Resizes a traced mask to the given pixel box. */
const stamp = async (name, width, height) => sharp(path.join(art, name + ".png")).resize(Math.round(width), Math.round(height), { fit: "fill" }).png().toBuffer();

async function frontPrint() {
  const perUnit = 3200;
  const width = Math.round(2 * label.x * perUnit), height = Math.round((label.to - label.from) * perUnit);
  // boxes in the pixels of the straight-on photo
  const boxes = [["flower", 310, 541, 108, 100], ["sceptre", 249, 657, 226, 38], ["bronzite", 271, 806, 174, 28], ["maison-alhambra", 319, 925.5, 100.5, 112.8]];
  const scale = perUnit / photo.height;
  const layers = await Promise.all(boxes.map(async ([name, x, y, w, h]) => ({
    input: await stamp(name, w * scale, h * scale),
    left: Math.round(width / 2 + (x - photo.cx) * scale),
    top: Math.round((label.to - (photo.floor - y) / photo.height) * perUnit),
  })));
  const alpha = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).ensureAlpha().raw().toBuffer();
  // one even gold, a little lighter toward the top of each letter row
  for (let i = 0; i < width * height; i++) {
    const shade = 1 - (Math.floor(i / width) % 64) / 64;
    alpha[i * 4] = 240 + 15 * shade;
    alpha[i * 4 + 1] = 214 + 18 * shade;
    alpha[i * 4 + 2] = 144 + 22 * shade;
  }
  return png(alpha, width, height);
}

/**
 * Raised gold artwork on a gold plate: a colour map that picks out the relief with a thin dark edge,
 * and a normal map that lets the light catch it.
 */
async function embossed(width, height, plate, raised, edge, layers) {
  const mask = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).ensureAlpha().extractChannel("alpha").raw().toBuffer();
  const blurred = async (sigma) => sharp(mask, { raw: { width, height, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer();
  const [halo, relief] = await Promise.all([blurred(3.4), blurred(1.8)]);
  const colour = Buffer.alloc(width * height * 4, 255), normal = Buffer.alloc(width * height * 4, 255);
  const heightAt = (x, y) => relief[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] / 255;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x, fill = mask[i] / 255, rim = Math.min(1, (halo[i] / 255) * 1.8) * (1 - fill);
      for (let c = 0; c < 3; c++) colour[i * 4 + c] = Math.round((plate[c] * (1 - rim) + edge[c] * rim) * (1 - fill) + raised[c] * fill);
      const n = unit([-(heightAt(x + 1, y) - heightAt(x - 1, y)) * 1.6, (heightAt(x, y + 1) - heightAt(x, y - 1)) * 1.6, 1]);
      for (let c = 0; c < 3; c++) normal[i * 4 + c] = Math.round((n[c] * 0.5 + 0.5) * 255);
    }
  }
  return { colour: await png(colour, width, height), normal: await png(normal, width, height) };
}

const PLATE = { width: 1000, height: 930 }; // the same proportions as the plate itself
async function topArt() {
  const w = 470, h = (w * 550) / 490;
  return embossed(PLATE.width, PLATE.height, [238, 215, 152], [255, 243, 198], [122, 92, 32], [
    { input: await stamp("maison-alhambra", w, h), left: Math.round((PLATE.width - w) / 2), top: Math.round((PLATE.height - h) / 2) },
  ]);
}

async function bottomArt() {
  // [text, centre line, width, letter size], read off the photo of the underside
  const lines = [
    ["SCEPTRE", 285, 430, 88], ["By", 362, 62, 48], ["MAISON ALHAMBRA", 418, 580, 52], ["EAU DE PARFUM", 487, 372, 40],
    ["NATURAL SPRAY • VAPORISATEUR", 534, 650, 33], ["FOR EXTERNAL USE ONLY", 584, 492, 33],
    ["℮ 100mL     3.4 FL.OZ", 633, 474, 40], ["MADE IN U.A.E.", 678, 342, 38],
  ];
  const rings = [[210, 205], [790, 205], [210, 725], [790, 725]];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PLATE.width}" height="${PLATE.height}">
    <g fill="#fff" font-family="Bookman Old Style, Book Antiqua, Times New Roman, serif" font-weight="bold" text-anchor="middle">
      ${lines.map(([text, y, width, size]) => `<text x="500" y="${y}" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" xml:space="preserve">${text}</text>`).join("")}
    </g>
    <g fill="none" stroke="#fff">${rings.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="38" stroke-width="11"/><circle cx="${x}" cy="${y}" r="18" stroke-width="7"/>`).join("")}</g>
  </svg>`;
  return embossed(PLATE.width, PLATE.height, [226, 195, 122], [255, 237, 180], [132, 100, 40], [{ input: Buffer.from(svg), left: 0, top: 0 }]);
}

// ---------- the .glb ----------
const doc = new Document();
const buffer = doc.createBuffer();
const specular = doc.createExtension(KHRMaterialsSpecular);
const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const texture = (name, image) => doc.createTexture(name).setImage(image).setMimeType("image/png");
const material = (name, hex, metallic, roughness, shine) => {
  const m = doc.createMaterial(name).setBaseColorFactor([...linear(hex), 1]).setMetallicFactor(metallic).setRoughnessFactor(roughness);
  // how strongly a surface mirrors the room: kept low so the black stays black
  if (shine !== undefined) m.setExtension("KHR_materials_specular", specular.createSpecular().setSpecularFactor(shine));
  return m;
};

const [print, top, bottom] = await Promise.all([frontPrint(), topArt(), bottomArt()]);
const materials = {
  body: material("matte black", "#1c1d1d", 0, 0.66, 0.35),
  cap: material("ribbed black", "#202121", 0, 0.56, 0.45),
  gold: material("polished gold", "#ecd290", 1, 0.17),
  goldShade: material("recessed gold", "#b59852", 1, 0.38),
  stone: material("yellow stone", "#e0b40c", 0.35, 0.16),
  print: material("gold print", "#ffffff", 0.6, 0.4).setBaseColorTexture(texture("front print", print)).setAlphaMode("BLEND"),
  topPlate: material("top plate", "#ffffff", 1, 0.44).setBaseColorTexture(texture("top colour", top.colour)).setNormalTexture(texture("top relief", top.normal)),
  bottomPlate: material("bottom plate", "#ffffff", 1, 0.34).setBaseColorTexture(texture("bottom colour", bottom.colour)).setNormalTexture(texture("bottom relief", bottom.normal)),
};

// every gold surface and the stone are lit by the site's gold studio
for (const [name, m] of Object.entries(materials)) if (name !== "body" && name !== "cap") m.setExtras({ studio: true });

const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const mesh = doc.createMesh("Sceptre Bronzite");
for (const [name, data] of parts) {
  mesh.addPrimitive(doc.createPrimitive()
    .setAttribute("POSITION", accessor("VEC3", new Float32Array(data.position)))
    .setAttribute("NORMAL", accessor("VEC3", new Float32Array(data.normal)))
    .setAttribute("TEXCOORD_0", accessor("VEC2", new Float32Array(data.uv)))
    .setIndices(accessor("SCALAR", new Uint32Array(data.index)))
    .setMaterial(materials[name]));
}
doc.createScene().addChild(doc.createNode("Sceptre Bronzite").setMesh(mesh));
await new NodeIO().registerExtensions([KHRMaterialsSpecular]).write(target, doc);
console.log("written", target);
