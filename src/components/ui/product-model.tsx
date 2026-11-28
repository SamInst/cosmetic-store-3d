"use client";

/**
 * A .glb pack that stands in for the SVG drawing inside Product Shelf.
 *
 * Every view shares one WebGL renderer and copies each frame into its own 2D canvas. The model is
 * uploaded to the GPU once, and the shelf-to-page transition never opens a second WebGL context.
 * Sizes come from offsetWidth/offsetHeight, which ignore the CSS transforms used by that transition.
 */
import { useEffect, useRef, useState } from "react";
import type { MotionValue } from "motion/react";
import {
  Box3, Color, DataTexture, DataUtils, DirectionalLight, EquirectangularReflectionMapping, Group, HalfFloatType,
  LinearFilter, LinearSRGBColorSpace, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping,
  PerspectiveCamera, PMREMGenerator, RGBAFormat, Scene, type Texture, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { NO_ZOOM, type Lens } from "@/hooks/use-orbit";
import { studioLight } from "@/lib/gold-studio";
import { cn } from "@/lib/utils";

const FOV = 18;
/** Same floor line as the SVG packs: y = 286 in a 300-high box. */
const FLOOR = 14 / 300;
/** Share of the box height taken by the pack. */
const FILL = 0.92;

type Stage = { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; gold: Texture };

/** The gold studio as a panorama, prefiltered so that rougher metal reflects it more softly. */
function goldEnvironment(pmrem: PMREMGenerator) {
  const width = 512, height = 256;
  const data = new Uint16Array(width * height * 4);
  for (let j = 0; j < height; j++) {
    const elevation = ((j + 0.5) / height - 0.5) * Math.PI;
    for (let i = 0; i < width; i++) {
      const around = ((i + 0.5) / width - 0.5) * 2 * Math.PI; // three.js measures this from +x toward +z
      const light = studioLight(Math.cos(elevation) * Math.cos(around), Math.sin(elevation), Math.cos(elevation) * Math.sin(around));
      data.set([...light, 1].map((v) => DataUtils.toHalfFloat(v)), (j * width + i) * 4);
    }
  }
  const panorama = new DataTexture(data, width, height, RGBAFormat, HalfFloatType);
  panorama.mapping = EquirectangularReflectionMapping;
  panorama.colorSpace = LinearSRGBColorSpace;
  panorama.magFilter = panorama.minFilter = LinearFilter;
  panorama.needsUpdate = true;
  const texture = pmrem.fromEquirectangular(panorama).texture;
  panorama.dispose();
  return texture;
}

let stage: Stage | null = null;
function getStage(): Stage {
  if (stage) return stage;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping; // keeps the printed pinks close to the texture
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  const gold = goldEnvironment(pmrem);
  pmrem.dispose();
  // key light from the front left, like the softbox on the drawn packs
  const key = new DirectionalLight(0xffffff, 0.7);
  key.position.set(-2, 2.5, 3);
  scene.add(key);
  stage = { renderer, scene, camera: new PerspectiveCamera(FOV, 2 / 3, 0.1, 50), gold };
  return stage;
}

/**
 * The pack, one unit tall and standing on y = 0. The outer group tilts it around its middle;
 * its only child turns it around its upright axis.
 */
const ready = new Map<string, Group>();
const pending = new Map<string, Promise<Group>>();
function loadModel(src: string) {
  let job = pending.get(src);
  if (!job) {
    job = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src).then((gltf) => {
      const anisotropy = getStage().renderer.capabilities.getMaxAnisotropy();
      gltf.scene.traverse((node) => {
        if (!(node instanceof Mesh) || !(node.material instanceof MeshStandardMaterial)) return;
        const material = node.material;
        if (material.map) material.map.anisotropy = anisotropy; // sharper print on curved surfaces
        if (material.userData.studio) material.envMap = getStage().gold; // bright, high-contrast reflections
        // the scanned exports double the specular colour, which washes the label out;
        // other models keep their own settings
        if (!(material instanceof MeshPhysicalMaterial) || material.specularColor.r < 1.5) return;
        material.specularColor = new Color(1, 1, 1);
        material.specularIntensity = 0.45;
      });
      const bounds = new Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new Vector3());
      const centre = bounds.getCenter(new Vector3());
      gltf.scene.position.set(-centre.x, -centre.y, -centre.z);
      const root = new Group();
      root.add(gltf.scene);
      root.scale.setScalar(1 / size.y);
      const turntable = new Group();
      turntable.userData.footprint = { x: size.x / size.y, z: size.z / size.y };
      turntable.add(root);
      const pivot = new Group();
      pivot.position.y = 0.5;
      pivot.add(turntable);
      ready.set(src, pivot);
      return pivot;
    });
    job.catch(() => pending.delete(src)); // let a later mount retry
    pending.set(src, job);
  }
  return job;
}

type Pose = { turns: number; pitch: number; lens: Lens };

/**
 * Height of the pack's middle, in pack heights, such that at its resting tilt the lowest edge still
 * touches the shelf. 0.5 for an upright pack with no tilt.
 */
function middleAt(model: Group, yaw: number, tilt: number) {
  const { x, z } = model.children[0].userData.footprint as { x: number; z: number };
  const depth = Math.abs(x * Math.sin(yaw)) + Math.abs(z * Math.cos(yaw));
  return (Math.abs(Math.cos(tilt)) + depth * Math.abs(Math.sin(tilt))) / 2;
}

/** Where the middle of a pack sits in its frame, from 0 (top) to 1 (bottom). Zoom buttons aim here. */
export function packCentre(src: string, yaw = 0, height = 1, tilt = 0) {
  const model = ready.get(src);
  return 1 - FLOOR - FILL * height * (model ? middleAt(model, yaw, tilt) : 0.5);
}

/**
 * Past 1x zoom the canvas leaves its box and covers the whole screen, so the pack is not cut off.
 * It stays a child of the viewer, so dragging, pinching and the wheel keep working anywhere on it.
 */
function placeCanvas(canvas: HTMLCanvasElement, full: boolean) {
  const frame = canvas.parentElement;
  const screen = full ? canvas.closest('[role="dialog"]') : null;
  if (!frame || !screen) {
    canvas.removeAttribute("style");
    return;
  }
  const box = frame.getBoundingClientRect();
  const view = screen.getBoundingClientRect();
  Object.assign(canvas.style, {
    left: `${view.left - box.left}px`,
    top: `${view.top - box.top}px`,
    width: `${screen.clientWidth}px`,
    height: `${screen.clientHeight}px`,
    translate: "none",
    pointerEvents: "auto",
    background: "#d0c4b5 url(/textures/wall.webp) top left / 900px", // the wall, so the text behind does not show through
  });
}

/**
 * The camera is set up for the pack's frame (its 2:3 box). The canvas is usually a little larger than
 * the frame, and the whole screen when zoomed, so it is drawn as a window onto that frame's view.
 */
function draw(target: HTMLCanvasElement, model: Group, { turns, pitch, lens }: Pose, yaw: number, height: number, tilt: number) {
  const frame = target.parentElement;
  if (!frame?.offsetWidth || !frame.offsetHeight) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(target.offsetWidth * ratio);
  const h = Math.round(target.offsetHeight * ratio);
  const ctx = target.getContext("2d");
  if (!w || !h || !ctx) return;
  if (target.width !== w || target.height !== h) {
    target.width = w;
    target.height = h;
  }
  const { renderer, scene, camera } = getStage();
  renderer.setSize(w, h, false);
  const viewHeight = 1 / (FILL * height); // a shorter pack gets more air above it
  const frameW = frame.offsetWidth * ratio;
  const frameH = frame.offsetHeight * ratio;
  camera.aspect = frameW / frameH;
  camera.position.set(0, viewHeight * (0.5 - FLOOR), viewHeight / 2 / Math.tan((FOV * Math.PI) / 360));
  // zooming crops the frame, so any part of the pack can be brought up close
  camera.setViewOffset(
    frameW, frameH,
    lens.x * frameW + (target.offsetLeft * ratio) / lens.zoom,
    lens.y * frameH + (target.offsetTop * ratio) / lens.zoom,
    w / lens.zoom, h / lens.zoom,
  );
  camera.updateProjectionMatrix();
  // one turn of `spin` is one full revolution; dragging right turns the front to the right
  model.position.y = middleAt(model, yaw, tilt);
  model.rotation.x = pitch;
  model.children[0].rotation.y = yaw - turns * Math.PI * 2;
  scene.add(model);
  renderer.render(scene, camera);
  scene.remove(model);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(renderer.domElement, 0, 0);
}

export function ProductModel({ src, yaw = 0, height = 1, tilt = 0, spin, pitch, lens, className }: {
  src: string;
  /** Rotation, in radians, that brings the front of the pack to face the camera. */
  yaw?: number;
  /** Height on the shelf relative to the tallest pack (1). Keeps products in proportion to each other. */
  height?: number;
  /** Resting tilt in radians, toward the viewer. For flat packs such as an open palette. */
  tilt?: number;
  spin?: MotionValue<number>;
  /** Tilt in radians and zoom, for the free 3D view. */
  pitch?: MotionValue<number>;
  lens?: MotionValue<Lens>;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(ready.has(src) ? "ready" : "loading");

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let model = ready.get(src);
    let alive = true;
    const paint = () => {
      if (!alive || !model) return;
      try {
        const pose = { turns: spin?.get() ?? 0, pitch: pitch?.get() ?? tilt, lens: lens?.get() ?? NO_ZOOM };
        placeCanvas(el, pose.lens.zoom > 1.001);
        draw(el, model, pose, yaw, height, tilt);
        // the shelf shadow only makes sense while the pack stands upright
        if (shadow.current) shadow.current.style.opacity = String(pose.lens.zoom > 1 ? 0 : Math.max(0, 1 - Math.abs(pose.pitch - tilt) * 2.5));
        setStatus("ready");
      } catch (error) {
        console.error("ProductModel: could not render", src, error);
        setStatus("error");
      }
    };
    paint(); // a cached model shows on the first frame
    if (!model) {
      loadModel(src).then(
        (loaded) => {
          model = loaded;
          paint();
        },
        (error) => {
          console.error("ProductModel: could not load", src, error);
          if (alive) setStatus("error");
        },
      );
    }
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    if (el.parentElement) observer.observe(el.parentElement);
    window.addEventListener("resize", paint); // a full-screen canvas has a fixed pixel size
    const unsubscribe = [spin?.on("change", paint), pitch?.on("change", paint), lens?.on("change", paint)];
    return () => {
      alive = false;
      observer.disconnect();
      window.removeEventListener("resize", paint);
      unsubscribe.forEach((off) => off?.());
    };
  }, [src, yaw, height, tilt, spin, pitch, lens]);

  return (
    <div className={cn("relative", className)}>
      {/* contact shadow on the shelf */}
      <div ref={shadow} aria-hidden className="absolute bottom-[2.6%] left-1/2 h-[4%] w-[62%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(0,0,0,0.3),transparent)] transition-[scale] duration-300 ease-out motion-safe:group-hover/pack:scale-75 motion-safe:group-focus-visible/pack:scale-75" />
      {/* hovering lifts the pack off the shelf; its shadow stays behind and tightens */}
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute -top-[5%] -left-[10%] block h-[110%] w-[120%] max-w-none transition-[translate] duration-300 ease-out motion-safe:group-hover/pack:-translate-y-[5%] motion-safe:group-focus-visible/pack:-translate-y-[5%]"
      />
      {status !== "ready" && (
        <span role="status" className="absolute inset-0 grid place-items-center px-2 text-center text-[13px] leading-snug text-[#6f6a64]">
          {status === "loading" ? "Carregando o modelo 3D…" : "Não foi possível mostrar o modelo 3D. Recarregue a página."}
        </span>
      )}
    </div>
  );
}
