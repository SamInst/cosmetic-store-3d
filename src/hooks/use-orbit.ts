import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { animate, useMotionValue, type MotionValue } from "motion/react";

/** Zoom level, plus the top-left corner of the visible window as a share of the full frame. */
export type Lens = { zoom: number; x: number; y: number };
export const NO_ZOOM: Lens = { zoom: 1, x: 0, y: 0 };
const MAX_ZOOM = 3;
/** Seconds per revolution while the pack turns on its own. */
const IDLE_TURN_SECONDS = 16;

/** Dragging this many pixels is one full revolution, on both axes. */
const TURN_PX = 380;
const QUARTER = Math.PI / 2;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** `turns` is the sideways angle in revolutions; `pitch` is the tilt in radians (positive shows the top). */
export const VIEWS = {
  front: { turns: 0, pitch: 0 },
  side: { turns: 0.25, pitch: 0 },
  back: { turns: 0.5, pitch: 0 },
  top: { turns: 0, pitch: QUARTER },
  bottom: { turns: 0, pitch: -QUARTER },
};
export type ViewName = keyof typeof VIEWS;

/** Zooms so that the point at (sx, sy), in 0..1 of the frame, stays where it is. */
function zoomAt(lens: Lens, zoom: number, sx: number, sy: number): Lens {
  const next = clamp(zoom, 1, MAX_ZOOM);
  const move = (offset: number, s: number) => clamp(offset + s / lens.zoom - s / next, 0, 1 - 1 / next);
  return { zoom: next, x: move(lens.x, sx), y: move(lens.y, sy) };
}

type Point = { x: number; y: number; t: number };

/**
 * Free 3D viewing: drag on both axes with momentum, wheel and pinch zoom, arrow keys and preset views.
 * With `autoRotate` the pack turns slowly sideways until the first of those interactions.
 */
export function useOrbit(spin: MotionValue<number>, reduceMotion: boolean, autoRotate: boolean) {
  const pitch = useMotionValue(0);
  const lens = useMotionValue<Lens>(NO_ZOOM);
  // no preset view is selected while the pack is turning on its own
  const [view, setView] = useState<ViewName | null>(autoRotate && !reduceMotion ? null : "front");
  const [zoomed, setZoomed] = useState(NO_ZOOM.zoom);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const trail = useRef<Point[]>([]);

  useEffect(() => lens.on("change", (value) => setZoomed(value.zoom)), [lens]);

  // the slow turn that runs until the user takes over; it does not come back until the page is reopened
  const idle = useRef<{ stop: () => void } | null>(null);
  const stopIdle = useCallback(() => {
    idle.current?.stop();
    idle.current = null;
  }, []);

  useEffect(() => {
    if (!autoRotate || reduceMotion) return;
    const from = spin.get();
    // every repeat covers exactly one revolution, so the loop has no visible seam
    idle.current = animate(spin, [from, from + 1], { duration: IDLE_TURN_SECONDS, ease: "linear", repeat: Infinity, delay: 0.6 });
    return stopIdle;
  }, [spin, autoRotate, reduceMotion, stopIdle]);

  const stop = () => {
    stopIdle();
    spin.stop();
    pitch.stop();
  };

  const goTo = (target: { turns: number; pitch: number }) => {
    stop();
    // take the short way round from wherever the pack is now
    const turns = target.turns + Math.round(spin.get() - target.turns);
    const transition = reduceMotion ? { duration: 0 } : { type: "spring" as const, bounce: 0, duration: 0.7 };
    animate(spin, turns, transition);
    animate(pitch, target.pitch, transition);
  };

  const show = (name: ViewName) => {
    setView(name);
    lens.set(NO_ZOOM);
    goTo(VIEWS[name]);
  };

  const rotateBy = (turns: number, tilt: number) => {
    stop();
    setView(null);
    spin.set(spin.get() + turns);
    pitch.set(clamp(pitch.get() + tilt, -QUARTER, QUARTER));
  };

  const zoomBy = useCallback((factor: number, sx = 0.5, sy = 0.5) => {
    stopIdle();
    lens.set(zoomAt(lens.get(), lens.get().zoom * factor, sx, sy));
  }, [lens, stopIdle]);

  // React's wheel listener is passive, so attach our own to stop the page scrolling while zooming
  useEffect(() => {
    if (!node) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = node.getBoundingClientRect();
      zoomBy(Math.exp(-e.deltaY * 0.0015), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [node, zoomBy]);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stop();
    const point = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    pointers.current.set(e.pointerId, point);
    trail.current = [point];
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    if (other) {
      // two fingers: pinch to zoom around the point between them
      const was = Math.hypot(before.x - other.x, before.y - other.y);
      const is = Math.hypot(now.x - other.x, now.y - other.y);
      const r = e.currentTarget.getBoundingClientRect();
      if (was > 0) zoomBy(is / was, ((now.x + other.x) / 2 - r.left) / r.width, ((now.y + other.y) / 2 - r.top) / r.height);
      trail.current = [];
      return;
    }
    const slow = 1 / lens.get().zoom; // finer control up close
    rotateBy((-(now.x - before.x) / TURN_PX) * slow, ((now.y - before.y) / TURN_PX) * Math.PI * 2 * slow);
    trail.current = [...trail.current.slice(-4), now];
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const samples = trail.current;
    trail.current = [];
    const first = samples[0];
    const last = samples[samples.length - 1];
    // coast only if the pointer was still moving at the moment of release
    if (reduceMotion || !first || last.t <= first.t || e.timeStamp - last.t > 80) return;
    const velocity = (-(last.x - first.x) / (last.t - first.t)) * (1000 / TURN_PX) / lens.get().zoom; // turns/s
    const coast = clamp(velocity * 0.25, -1, 1);
    animate(spin, spin.get() + coast, { type: "spring", bounce: 0, duration: 0.9, velocity });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = 1 / 24; // 15 degrees
    const actions: Record<string, () => void> = {
      ArrowLeft: () => rotateBy(step, 0),
      ArrowRight: () => rotateBy(-step, 0),
      ArrowUp: () => rotateBy(0, -step * Math.PI * 2),
      ArrowDown: () => rotateBy(0, step * Math.PI * 2),
      "+": () => zoomBy(1.25),
      "=": () => zoomBy(1.25),
      "-": () => zoomBy(0.8),
      "0": () => show("front"),
    };
    const action = actions[e.key];
    if (!action || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    action();
  };

  return {
    pitch,
    lens,
    view,
    show,
    zoomBy,
    canZoomIn: zoomed < MAX_ZOOM,
    canZoomOut: zoomed > 1,
    surface: { ref: setNode, onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown },
  };
}
