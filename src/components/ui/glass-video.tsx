"use client";

/**
 * The video of a glass sphere in water, shown without its box: the edges fade into the page.
 *
 * The recording has a page header drawn across its top, with a menu and a phone number. The video is
 * pulled up inside a box that is cut off below that part, so it never shows.
 *
 * It loops without a visible cut. The last frame of the recording is nothing like the first (the sphere
 * never returns to the same shape), so a plain loop jumps. Instead two copies of the video take turns:
 * during the last second the other copy starts from the beginning and fades in over the first, so the
 * sphere melts from its end into its start and carries on.
 * It plays only while on screen, muted, and stays still with reduced motion.
 */
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

/** The video is 1280 by 720 and the top 8% of it (58 px) is hidden: 1280 by 662 stays. */
const SHOWN = "aspect-[1280/662]";
/** Pulls the video up by 8% of its height, which is 4.5% of its width. */
const PULL_UP = "-mt-[4.5%]";
/** Seconds of melting from the end of the video into its start. */
const BLEND = 1.2;

const layer = cn("absolute top-0 left-0 block w-full", PULL_UP);

export function GlassVideo({ src, className }: { src: string; className?: string }) {
  const first = useRef<HTMLVideoElement>(null);
  const second = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const a = first.current;
    const b = second.current;
    if (!a || !b) return;

    // `front` is the copy on screen, `back` waits at the start, ready to take over
    let front = a;
    let back = b;
    let blending = false;
    let frame = 0;
    let visible = true;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const place = (video: HTMLVideoElement, opacity: number, level: number, animated = false) => {
      video.style.transition = animated ? `opacity ${BLEND}s linear` : "none";
      video.style.opacity = String(opacity);
      video.style.zIndex = String(level);
    };
    place(a, 1, 1);
    place(b, 0, 0);
    if (reduce) {
      a.pause();
      b.pause();
      return;
    }

    const play = (video: HTMLVideoElement) => video.play().catch(() => {});

    const tick = () => {
      frame = requestAnimationFrame(tick);
      const length = front.duration;
      if (!Number.isFinite(length)) return;
      if (!blending && (front.currentTime >= length - BLEND || front.ended)) {
        // the other copy starts from the beginning, on top, and fades in
        blending = true;
        place(back, 0, 2);
        play(back);
        // one frame later, so the browser has drawn it at zero before the fade is set
        requestAnimationFrame(() => place(back, 1, 2, true));
      } else if (blending && back.currentTime >= BLEND) {
        // the fade is done: the old copy steps aside and goes back to the start, hidden
        front.pause();
        place(front, 0, 0);
        front.currentTime = 0;
        [front, back] = [back, front];
        blending = false;
      }
    };

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        play(front);
        if (blending) play(back);
        if (!frame) frame = requestAnimationFrame(tick);
      } else {
        a.pause();
        b.pause();
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    watcher.observe(a);
    frame = requestAnimationFrame(tick);
    play(a);

    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
      visible = false;
    };
  }, []);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none relative overflow-hidden [mask-image:radial-gradient(closest-side,#000_58%,transparent)]", SHOWN, className)}>
      <video ref={first} src={src} muted playsInline preload="auto" className={layer} />
      <video ref={second} src={src} muted playsInline preload="auto" className={layer} />
    </div>
  );
}
