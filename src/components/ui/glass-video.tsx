"use client";

/**
 * The video of a glass sphere in water, shown without its box: the edges fade into the page.
 *
 * The file was edited from the original recording (public/media/glass-sphere-soft.mp4):
 * the page header drawn across the top of the recording is cut off, the glass details are softened
 * into a simpler sphere, the motion is slowed to about 0.35 speed (a 15-second loop) with the steps between source pictures smoothed, and the end melts into the start, so it
 * loops without a visible cut. Here it is a plain loop. It plays only while on screen, muted, and it
 * stays still with reduced motion.
 */
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** The edited video is 1280 by 662. */
const SHOWN = "aspect-[1280/662]";

export function GlassVideo({ src, className }: { src: string; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.pause();
      return;
    }
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.play().catch(() => {});
      else element.pause();
    });
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none overflow-hidden [mask-image:radial-gradient(closest-side,#000_58%,transparent)]", SHOWN, className)}>
      <video ref={video} src={src} autoPlay muted loop playsInline preload="auto" className="block w-full" />
    </div>
  );
}
