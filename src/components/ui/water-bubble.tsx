import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

/**
 * A simple water sphere: clear and round, with a window of light, a bright rim, a glow of focused light at
 * the bottom, and a slow wobble and float. Soft ripples spread out on the water beneath it.
 * It is drawn with CSS only (see .bubble and .ripple in index.css), so it needs no video and no WebGL,
 * and it holds still with reduced motion.
 */
const RINGS = [
  { scale: 0.8, opacity: 0.5, delay: "0s" },
  { scale: 1.05, opacity: 0.3, delay: "-2s" },
  { scale: 1.3, opacity: 0.16, delay: "-4s" },
];

export function WaterBubble({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none relative aspect-square", className)}>
      {RINGS.map((ring) => (
        <div
          key={ring.delay}
          className="ripple"
          style={{ "--r": ring.scale, "--o": ring.opacity, animationDelay: ring.delay } as CSSProperties}
        />
      ))}
      <div className="bubble absolute inset-0" />
    </div>
  );
}
