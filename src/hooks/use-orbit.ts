import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { animate, useMotionValue, type MotionValue } from "motion/react";

/** Zoom level, plus the top-left corner of the visible window as a share of the full frame. */
export type Lens = { zoom: number; x: number; y: number };
export const NO_ZOOM: Lens = { zoom: 1, x: 0, y: 0 };
const MAX_ZOOM = 3;
/** Seconds per revolution while the pack turns on its own. */
const IDLE_TURN_SECONDS = 16;
/** How long after the viewer is left before it starts turning again. */
const RESUME_AFTER_MS = 900;
/** Marks the elements that count as the viewer: the pack and its controls. */
const REGION = "data-orbit-region";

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

/**
 * Zooms so that what is at (sx, sy), in 0..1 of the frame, ends up at (tx, ty): the same place unless
 * two fingers are carrying it. Zoomed in, the middle of the view can reach any edge of the pack's
 * frame. That freedom fades out towards 1x, so the pack is always back in place there.
 */
function zoomAt(lens: Lens, zoom: number, sx: number, sy: number, tx = sx, ty = sy): Lens {
  const next = clamp(zoom, 1, MAX_ZOOM);
  const slack = Math.min(1, (next - 1) * 2) * (0.5 / next);
  const move = (offset: number, s: number, t: number) => clamp(offset + s / lens.zoom - t / next, -slack, 1 - 1 / next + slack);
  return { zoom: next, x: move(lens.x, sx, tx), y: move(lens.y, sy, ty) };
}

type Point = { x: number; y: number; t: number };

/**
 * Free 3D viewing: drag on both axes with momentum, wheel and pinch zoom, two fingers to move the
 * zoomed pack, arrow keys and preset views.
 * With `autoRotate` the pack turns slowly sideways. Any of those interactions pauses it, and it
 * starts again once the mouse or the keyboard focus leaves the viewer.
 */
export function useOrbit(spin: MotionValue<number>, { reduceMotion, autoRotate, restPitch = 0, focusY }: {
  reduceMotion: boolean;
  autoRotate: boolean;
  /** Tilt of the front, side and back views. */
  restPitch?: number;
  /** Vertical middle of the pack in its frame, 0..1, used when zooming with buttons or keys. */
  focusY?: () => number;
}) {
  const pitch = useMotionValue(restPitch);
  const lens = useMotionValue<Lens>(NO_ZOOM);
  // no preset view is selected while the pack is turning on its own
  const [view, setView] = useState<ViewName | null>(autoRotate && !reduceMotion ? null : "front");
  const [zoomed, setZoomed] = useState(NO_ZOOM.zoom);
  const [node, setNode] = useState<HTMLElement | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const trail = useRef<Point[]>([]);
  /** How far apart two fingers started, and the zoom at that moment. */
  const pinch = useRef<{ spread: number; zoom: number } | null>(null);
  /** Set by a second finger, until all are lifted, so the last one up does not turn the pack. */
  const twoFingers = useRef(false);

  useEffect(() => lens.on("change", (value) => setZoomed(value.zoom)), [lens]);

  // the slow turn: it pauses while the user is in control and comes back when they leave
  const idle = useRef<{ stop: () => void } | null>(null);
  const resumeTimer = useRef<number | undefined>(undefined);
  const unzoom = useRef<{ stop: () => void } | null>(null);

  /** Pauses the slow turn and cancels any pending return to it. */
  const stopIdle = useCallback(() => {
    window.clearTimeout(resumeTimer.current);
    unzoom.current?.stop();
    idle.current?.stop();
    idle.current = null;
  }, []);

  const startIdle = useCallback((delay: number) => {
    const from = spin.get();
    // every repeat covers exactly one revolution, so the loop has no visible seam
    idle.current = animate(spin, [from, from + 1], { duration: IDLE_TURN_SECONDS, ease: "linear", repeat: Infinity, delay });
  }, [spin]);

  useEffect(() => {
    if (!autoRotate || reduceMotion) return;
    startIdle(0.6);
    return stopIdle;
  }, [autoRotate, reduceMotion, startIdle, stopIdle]);

  const cancelResume = () => window.clearTimeout(resumeTimer.current);

  const scheduleResume = () => {
    if (!autoRotate || reduceMotion) return;
    cancelResume();
    resumeTimer.current = window.setTimeout(() => {
      if (idle.current || pointers.current.size > 0) return; // already turning, or still being dragged
      spin.stop();
      setView(null);
      // back to the resting tilt and full size, so the turn is sideways again
      animate(pitch, restPitch, { type: "spring", bounce: 0, duration: 0.7 });
      const from = lens.get();
      unzoom.current = animate(0, 1, {
        duration: 0.5,
        onUpdate: (k) => lens.set({ zoom: from.zoom + (1 - from.zoom) * k, x: from.x * (1 - k), y: from.y * (1 - k) }),
      });
      startIdle(0);
    }, RESUME_AFTER_MS);
  };

  const region = {
    [REGION]: true,
    onPointerEnter: cancelResume,
    // a finger "leaves" every time it lifts, so touch waits for the focus to move away instead
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") scheduleResume();
    },
    onFocus: cancelResume,
    onBlur: (e: FocusEvent<HTMLElement>) => {
      if (!(e.relatedTarget instanceof Element && e.relatedTarget.closest(`[${REGION}]`))) scheduleResume();
    },
  };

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

  /** Turns the pack to a view. It also returns to full size, unless `keepZoom` is set, as the view buttons do while zoomed in. */
  const show = (name: ViewName, keepZoom = false) => {
    setView(name);
    if (!keepZoom) lens.set(NO_ZOOM);
    const level = name !== "top" && name !== "bottom";
    goTo({ turns: VIEWS[name].turns, pitch: level ? restPitch : VIEWS[name].pitch });
  };

  const rotateBy = (turns: number, tilt: number) => {
    stop();
    setView(null);
    spin.set(spin.get() + turns);
    pitch.set(clamp(pitch.get() + tilt, -QUARTER, QUARTER));
  };

  /** Moves the zoomed view by a share of the pack's frame (dx to the right, dy down), within the same limits as a two-finger move. */
  const panBy = useCallback((dx: number, dy: number) => {
    stopIdle();
    const current = lens.get();
    if (current.zoom <= 1) return;
    const slack = Math.min(1, (current.zoom - 1) * 2) * (0.5 / current.zoom);
    const limit = (value: number) => clamp(value, -slack, 1 - 1 / current.zoom + slack);
    lens.set({ zoom: current.zoom, x: limit(current.x + dx / current.zoom), y: limit(current.y + dy / current.zoom) });
  }, [lens, stopIdle]);

  const zoomBy = useCallback((factor: number, sx = 0.5, sy = focusY?.() ?? 0.5) => {
    stopIdle();
    lens.set(zoomAt(lens.get(), lens.get().zoom * factor, sx, sy));
  }, [lens, stopIdle, focusY]);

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
    pinch.current = null;
    twoFingers.current = pointers.current.size > 1;
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const now = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, now);
    if (other) {
      // two fingers: spread to zoom, move together to carry the pack up, down or sideways
      const spread = (a: Point) => Math.hypot(a.x - other.x, a.y - other.y);
      // measured from the start of the pinch: fingers report one at a time, and step by step the zoom would creep
      if (!pinch.current && spread(before) > 0) pinch.current = { spread: spread(before), zoom: lens.get().zoom };
      if (!pinch.current) return;
      const r = e.currentTarget.getBoundingClientRect();
      const middle = (a: Point) => ({ x: ((a.x + other.x) / 2 - r.left) / r.width, y: ((a.y + other.y) / 2 - r.top) / r.height });
      const from = middle(before);
      const to = middle(now);
      stopIdle();
      lens.set(zoomAt(lens.get(), pinch.current.zoom * (spread(now) / pinch.current.spread), from.x, from.y, to.x, to.y));
      trail.current = [];
      return;
    }
    if (twoFingers.current) return;
    const slow = 1 / lens.get().zoom; // finer control up close
    rotateBy((-(now.x - before.x) / TURN_PX) * slow, ((now.y - before.y) / TURN_PX) * Math.PI * 2 * slow);
    trail.current = [...trail.current.slice(-4), now];
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    pinch.current = null;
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
    panBy,
    canZoomIn: zoomed < MAX_ZOOM,
    canZoomOut: zoomed > 1,
    region,
    surface: { ...region, ref: setNode, onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown },
  };
}
