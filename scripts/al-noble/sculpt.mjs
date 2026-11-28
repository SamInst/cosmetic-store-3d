// Soft shapes: each is a distance field, they are blended together and the surface is meshed.
import { sub, cross, unit, addSurface } from "./kit.mjs";

const length = (v) => Math.hypot(v[0], v[1], v[2]);

/** A rounded rod from a to b whose radius goes from ra to rb. */
export function rod(a, b, ra, rb = ra) {
  const axis = sub(b, a), squared = axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2;
  return (p) => {
    const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * axis[0] + (p[1] - a[1]) * axis[1] + (p[2] - a[2]) * axis[2]) / squared));
    return Math.hypot(p[0] - a[0] - axis[0] * t, p[1] - a[1] - axis[1] * t, p[2] - a[2] - axis[2] * t) - ra - (rb - ra) * t;
  };
}

/** An ellipsoid, optionally rolled about the front-to-back axis. */
export function blob(centre, radii, roll = 0) {
  const cos = Math.cos(roll), sin = Math.sin(roll);
  return (p) => {
    const d = sub(p, centre);
    const q = [d[0] * cos + d[1] * sin, d[1] * cos - d[0] * sin, d[2]];
    const k0 = length(q.map((v, i) => v / radii[i]));
    const k1 = length(q.map((v, i) => v / radii[i] ** 2));
    return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...radii);
  };
}

/** A smooth tube through [x, y, z, radius] points (Catmull-Rom). */
export function tube(points, steps = 6) {
  const at = (i) => points[Math.min(points.length - 1, Math.max(0, i))];
  const path = [];
  for (let i = 0; i < points.length - 1; i++) {
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      path.push(at(i).map((_, k) => {
        const [a, b, c, d] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]];
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      }));
    }
  }
  path.push(points.at(-1));
  const rods = path.slice(1).map((end, i) => rod(path[i].slice(0, 3), end.slice(0, 3), path[i][3], end[3]));
  return (p) => rods.reduce((least, f) => Math.min(least, f(p)), Infinity);
}

/** Union with a rounded join of size k. */
export const blend = (k, shapes) => (p) => shapes.reduce((a, f) => {
  const b = f(p);
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (h * h * k) / 4;
}, Infinity);

/** Meshes the surface where the field is zero, splitting each grid cell into six tetrahedra. */
export function mesh(material, field, min, max, cell) {
  const count = min.map((v, i) => Math.ceil((max[i] - v) / cell) + 1);
  const [nx, ny, nz] = count;
  const id = (x, y, z) => x + nx * (y + ny * z);
  const at = (i) => {
    const x = i % nx, y = Math.floor(i / nx) % ny, z = Math.floor(i / (nx * ny));
    return [min[0] + x * cell, min[1] + y * cell, min[2] + z * cell];
  };
  const values = new Float32Array(nx * ny * nz);
  for (let i = 0; i < values.length; i++) values[i] = field(at(i)) || 1e-9;
  const gradient = (p) => unit([0, 1, 2].map((k) => {
    const step = (sign) => field(p.map((v, i) => (i === k ? v + sign * cell * 0.4 : v)));
    return step(1) - step(-1);
  }));
  const points = [], normals = [], triangles = [], edges = new Map();
  const vertex = (a, b) => {
    const key = a < b ? a * values.length + b : b * values.length + a;
    if (!edges.has(key)) {
      const t = values[a] / (values[a] - values[b]);
      const pa = at(a), pb = at(b);
      const p = pa.map((v, i) => v + (pb[i] - v) * t);
      edges.set(key, points.push(p) - 1);
      normals.push(gradient(p));
    }
    return edges.get(key);
  };
  const add = (a, b, c) => {
    const face = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    const out = [0, 1, 2].reduce((sum, k) => sum + face[k] * (normals[a][k] + normals[b][k] + normals[c][k]), 0);
    triangles.push(out >= 0 ? [a, b, c] : [a, c, b]);
  };
  const paths = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        for (const order of paths) {
          const corner = [x, y, z];
          const tetra = [id(...corner)];
          for (const axis of order) { corner[axis]++; tetra.push(id(...corner)); }
          const inside = tetra.filter((i) => values[i] < 0), outside = tetra.filter((i) => values[i] >= 0);
          if (inside.length === 1) add(...outside.map((o) => vertex(inside[0], o)));
          else if (inside.length === 3) add(...inside.map((i) => vertex(i, outside[0])));
          else if (inside.length === 2) {
            const quad = [vertex(inside[0], outside[0]), vertex(inside[0], outside[1]), vertex(inside[1], outside[1]), vertex(inside[1], outside[0])];
            add(quad[0], quad[1], quad[2]);
            add(quad[0], quad[2], quad[3]);
          }
        }
      }
    }
  }
  addSurface(material, points, triangles, { normals });
  console.log(material, "sculpted:", triangles.length, "triangles");
}
