/**
 * The room that gold reflects: narrow bright softboxes with darker gaps between them, as in a studio photo
 * of polished metal. Only materials marked `studio` in their .glb see it.
 * Angles are in degrees. Azimuth 0 faces the camera and grows toward the right; elevation 90 is overhead.
 */
type Panel = { azimuth: number; elevation: number; width: number; height: number; light: number };

const SOFTBOXES: Panel[] = [
  { azimuth: -42, elevation: 14, width: 9, height: 54, light: 7 }, // tall strip, front left
  { azimuth: 66, elevation: 10, width: 6, height: 48, light: 5.5 }, // thin strip, right
  { azimuth: -6, elevation: 34, width: 24, height: 15, light: 2.6 }, // soft light above the camera
  { azimuth: 12, elevation: -4, width: 26, height: 16, light: 0.55 }, // keeps flat lettering from going dull
  { azimuth: 0, elevation: 78, width: 180, height: 13, light: 3 }, // ceiling
  { azimuth: -132, elevation: 18, width: 12, height: 42, light: 4.5 }, // rim lights from behind
  { azimuth: 138, elevation: 18, width: 12, height: 42, light: 3.5 },
  { azimuth: 180, elevation: 8, width: 24, height: 20, light: 1.4 },
];

/** Dark cards that give the polish its contrast. */
const FLAGS: Panel[] = [
  { azimuth: 30, elevation: 0, width: 11, height: 56, light: 0.46 },
  { azimuth: -86, elevation: 0, width: 17, height: 60, light: 0.46 },
  { azimuth: 108, elevation: -6, width: 13, height: 50, light: 0.5 },
];

const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** How much of a soft-edged panel lies in a direction, from 0 to 1. */
function cover(panel: Panel, azimuth: number, elevation: number) {
  const across = Math.abs(((azimuth - panel.azimuth + 540) % 360) - 180) / panel.width;
  const upright = Math.abs(elevation - panel.elevation) / panel.height;
  return smooth((1.35 - across) / 0.7) * smooth((1.25 - upright) / 0.5);
}

/** Light arriving from a unit direction, in linear RGB. */
export function studioLight(x: number, y: number, z: number): [number, number, number] {
  const azimuth = (Math.atan2(x, z) * 180) / Math.PI;
  const elevation = (Math.asin(Math.min(1, Math.max(-1, y))) * 180) / Math.PI;
  // a warm floor, a dim horizon and a brighter ceiling
  const above = smooth(elevation / 70), below = smooth(-elevation / 60);
  let colour = [0.3 + 0.34 * above + 0.12 * below, 0.26 + 0.31 * above + 0.05 * below, 0.2 + 0.27 * above - 0.04 * below];
  for (const flag of FLAGS) {
    const amount = cover(flag, azimuth, elevation);
    colour = colour.map((v) => v * (1 - amount * (1 - flag.light)));
  }
  for (const box of SOFTBOXES) {
    const amount = cover(box, azimuth, elevation) * box.light;
    colour = [colour[0] + amount, colour[1] + amount * 0.96, colour[2] + amount * 0.88];
  }
  return colour as [number, number, number];
}
