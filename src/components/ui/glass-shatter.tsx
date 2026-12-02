"use client";

/**
 * Glass that explodes: a card breaks into sharp pieces that fly out from the corner where it was hit,
 * spin, fall and fade. The pieces are drawn over the card, in the card's own size.
 *
 * makeShards does all the random choices, once, when the card is hit (an event, not a render), and
 * GlassShatter only draws and animates what it is given.
 */
import { useEffect, useRef } from "react";

export type Shard = {
  /** The corners of the triangle, as an SVG points string. */
  points: string;
  /** How far, in pixels, it flies sideways and up, and how much it spins, in degrees. */
  dx: number;
  dy: number;
  spin: number;
  /** Milliseconds before it lets go, and how long it takes. */
  delay: number;
  duration: number;
  /** How milky the piece is, 0 to 1. */
  milk: number;
};

export const SHATTER_MS = 1300;

/** Breaks a width by height card into triangles that burst away from (hitX, hitY). */
export function makeShards(width: number, height: number, hitX: number, hitY: number): Shard[] {
  const columns = 5;
  const rows = 3;
  const grid: { x: number; y: number }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const line: { x: number; y: number }[] = [];
    for (let c = 0; c <= columns; c++) {
      const edgeX = c === 0 || c === columns;
      const edgeY = r === 0 || r === rows;
      // the corners and the edges stay on the border of the card, the inner points are shaken loose
      line.push({
        x: (c / columns) * width + (edgeX ? 0 : (Math.random() - 0.5) * (width / columns) * 0.7),
        y: (r / rows) * height + (edgeY ? 0 : (Math.random() - 0.5) * (height / rows) * 0.7),
      });
    }
    grid.push(line);
  }
  const triangles: { x: number; y: number }[][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const tl = grid[r][c], tr = grid[r][c + 1], bl = grid[r + 1][c], br = grid[r + 1][c + 1];
      if (Math.random() < 0.5) triangles.push([tl, tr, br], [tl, br, bl]);
      else triangles.push([tl, tr, bl], [tr, br, bl]);
    }
  }
  const reach = Math.hypot(width, height);
  return triangles.map((corners) => {
    const cx = (corners[0].x + corners[1].x + corners[2].x) / 3;
    const cy = (corners[0].y + corners[1].y + corners[2].y) / 3;
    const away = Math.hypot(cx - hitX, cy - hitY);
    const angle = Math.atan2(cy - hitY, cx - hitX) + (Math.random() - 0.5) * 0.9;
    // the pieces nearest the hit fly farthest and go first
    const force = 1 - (away / reach) * 0.6;
    const distance = (70 + Math.random() * 150) * force;
    return {
      points: corners.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance - 30,
      spin: (Math.random() - 0.5) * 220,
      delay: (away / reach) * 160,
      duration: 800 + Math.random() * 450,
      milk: 0.2 + Math.random() * 0.35,
    };
  });
}

export function GlassShatter({ width, height, shards }: { width: number; height: number; shards: Shard[] }) {
  const pieces = useRef([] as (SVGPolygonElement | null)[]);

  useEffect(() => {
    const animations = pieces.current.flatMap((piece, i) => {
      const shard = shards[i];
      if (!piece || !shard) return [];
      return [
        piece.animate(
          [
            { transform: "translate(0px, 0px) rotate(0deg) scale(1)", opacity: 1 },
            { transform: `translate(${shard.dx}px, ${shard.dy}px) rotate(${shard.spin * 0.6}deg) scale(0.95)`, opacity: 1, offset: 0.35 },
            { transform: `translate(${shard.dx * 1.35}px, ${shard.dy * 1.35 + 240}px) rotate(${shard.spin * 1.6}deg) scale(0.55)`, opacity: 0 },
          ],
          { duration: shard.duration, delay: shard.delay, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)", fill: "both" },
        ),
      ];
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [shards]);

  return (
    <svg
      aria-hidden="true"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible [filter:drop-shadow(0_6px_8px_rgb(40_70_90/0.22))]"
    >
      {shards.map((shard, i) => (
        <polygon
          key={i}
          ref={(element) => {
            pieces.current[i] = element;
          }}
          points={shard.points}
          fill={`rgba(238, 247, 252, ${shard.milk})`}
          stroke="rgba(255, 255, 255, 0.95)"
          strokeWidth={1.2}
          strokeLinejoin="round"
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ))}
    </svg>
  );
}
