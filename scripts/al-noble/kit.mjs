// Small helpers shared by the two Al Noble bottle builders. Units are bottle heights.
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRMaterialsSpecular } from "@gltf-transform/extensions";
import sharp from "sharp";
import path from "node:path";

export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
export const range = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

const parts = new Map(); // material name -> { position, normal, uv, index }
function part(material) {
  if (!parts.has(material)) parts.set(material, { position: [], normal: [], uv: [], index: [] });
  return parts.get(material);
}

/** Adds triangles. Without given normals, vertices get smooth ones from the faces around them. */
export function addSurface(material, points, triangles, { uvs, normals } = {}) {
  const target = part(material);
  const base = target.position.length / 3;
  let smooth = normals;
  if (!smooth) {
    smooth = points.map(() => [0, 0, 0]);
    for (const t of triangles) {
      const n = cross(sub(points[t[1]], points[t[0]]), sub(points[t[2]], points[t[0]]));
      for (const i of t) smooth[i] = smooth[i].map((v, k) => v + n[k]);
    }
  }
  points.forEach((p, i) => {
    target.position.push(...p);
    target.normal.push(...unit(smooth[i]));
    target.uv.push(...(uvs ? uvs[i] : [0, 0]));
  });
  for (const t of triangles) for (const i of t) target.index.push(base + i);
}

/**
 * A grid of rows x columns. It faces outward when columns run from the front toward the right and rows climb.
 * A grid whose first and last columns meet is shaded without a seam.
 */
export function addGrid(material, rows, uvs) {
  const n = rows[0].length;
  const points = rows.flat();
  const triangles = [];
  for (let r = 0; r < rows.length - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const a = r * n + c;
      triangles.push([a, a + 1, a + n + 1], [a, a + n + 1, a + n]);
    }
  }
  const normals = points.map(() => [0, 0, 0]);
  for (const t of triangles) {
    const face = cross(sub(points[t[1]], points[t[0]]), sub(points[t[2]], points[t[0]]));
    for (const i of t) normals[i] = normals[i].map((v, k) => v + face[k]);
  }
  for (let r = 0; r < rows.length; r++) {
    const first = r * n, last = first + n - 1;
    if (Math.hypot(...sub(points[first], points[last])) < 1e-6) {
      normals[first] = normals[last] = normals[first].map((v, k) => v + normals[last][k]);
    }
  }
  addSurface(material, points, triangles, { uvs: uvs?.flat(), normals });
}

/** A point on a rounded outline: angle 0 is the front, a quarter turn is the right side. */
export function around(angle, halfWidth, halfDepth, power = 2) {
  const s = Math.sin(angle), c = Math.cos(angle);
  return [halfWidth * Math.sign(s) * Math.abs(s) ** (2 / power), halfDepth * Math.sign(c) * Math.abs(c) ** (2 / power)];
}

/** Sweeps a rounded outline along a side profile of [height, half width, half depth] rows. */
export function sweep(material, profile, { power = 2, segments = 96 } = {}) {
  addGrid(material, profile.map(([y, w, d = w]) => range(segments).map((t) => {
    const [x, z] = around(-Math.PI + 2 * Math.PI * t, w, d, power);
    return [x, y, z];
  })));
}

/** A flat face closing a rounded outline. */
export function cap(material, y, halfWidth, halfDepth, facingUp, { power = 2, segments = 96 } = {}) {
  const ring = range(segments).slice(0, -1).map((t) => around(-Math.PI + 2 * Math.PI * t, halfWidth, halfDepth, power));
  const points = [[0, y, 0], ...ring.map(([x, z]) => [x, y, z])];
  const triangles = ring.map((_, i) => {
    const a = 1 + i, b = 1 + ((i + 1) % ring.length);
    const upward = cross(sub(points[a], points[0]), sub(points[b], points[0]))[1] > 0;
    return upward === facingUp ? [0, a, b] : [0, b, a];
  });
  addSurface(material, points, triangles, { normals: points.map(() => [0, facingUp ? 1 : -1, 0]) });
}

export const png = (data, width, height) => sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer();

/** A traced mask resized to the given pixel box. */
export const stamp = (name, width, height) =>
  sharp(path.join(import.meta.dirname, "art", name + ".png")).resize(Math.round(width), Math.round(height), { fit: "fill" }).png().toBuffer();

/** The round emblem: two rings, a band of points between them and the traced deer inside. */
export async function emblem(size) {
  const teeth = range(60).slice(1).map((t) => {
    const point = (turn, r) => `${(500 + r * Math.sin(turn * 2 * Math.PI)).toFixed(1)},${(500 - r * Math.cos(turn * 2 * Math.PI)).toFixed(1)}`;
    return `<path d="M${point(t - 0.0075, 446)}L${point(t, 386)}L${point(t + 0.0075, 446)}"/>`;
  }).join("");
  const rings = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1000 1000">
    <g fill="none" stroke="#fff"><circle cx="500" cy="500" r="484" stroke-width="26"/><circle cx="500" cy="500" r="445" stroke-width="12"/>
    <circle cx="500" cy="500" r="374" stroke-width="18"/><g stroke-width="13" stroke-linejoin="round">${teeth}</g></g></svg>`;
  const width = size * 0.57, height = (width * 585) / 630;
  return sharp(Buffer.from(rings)).composite([
    { input: await stamp("deer", width, height), left: Math.round((size - width) / 2), top: Math.round((size - height) / 2 + size * 0.025) },
  ]).png().toBuffer();
}

/** Lays white artwork on a clear sheet, then inks it with one colour that shades gently in bands. */
export async function ink(width, height, layers, colourAt) {
  const sheet = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const colour = colourAt(x, y);
      for (let c = 0; c < 3; c++) sheet[i + c] = colour[c];
    }
  }
  return png(sheet, width, height);
}

const linear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });

/** Writes everything added so far as one .glb. Each material is { colour, metallic, roughness, shine?, image?, studio? }. */
export async function writeModel(name, materials, target) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const specular = doc.createExtension(KHRMaterialsSpecular);
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const mesh = doc.createMesh(name);
  for (const [key, data] of parts) {
    const spec = materials[key];
    const material = doc.createMaterial(key).setBaseColorFactor([...linear(spec.colour), 1]).setMetallicFactor(spec.metallic).setRoughnessFactor(spec.roughness);
    if (spec.shine !== undefined) material.setExtension("KHR_materials_specular", specular.createSpecular().setSpecularFactor(spec.shine));
    if (spec.studio) material.setExtras({ studio: true }); // lit by the site's gold studio
    if (spec.image) material.setBaseColorTexture(doc.createTexture(key).setImage(spec.image).setMimeType("image/png")).setAlphaMode("BLEND");
    mesh.addPrimitive(doc.createPrimitive()
      .setAttribute("POSITION", accessor("VEC3", new Float32Array(data.position)))
      .setAttribute("NORMAL", accessor("VEC3", new Float32Array(data.normal)))
      .setAttribute("TEXCOORD_0", accessor("VEC2", new Float32Array(data.uv)))
      .setIndices(accessor("SCALAR", new Uint32Array(data.index)))
      .setMaterial(material));
  }
  doc.createScene().addChild(doc.createNode(name).setMesh(mesh));
  await new NodeIO().registerExtensions([KHRMaterialsSpecular]).write(target, doc);
  console.log("written", target);
}
