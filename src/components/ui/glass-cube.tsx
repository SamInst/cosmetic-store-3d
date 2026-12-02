"use client";

/**
 * A cube of clear glass that wobbles like water. It has no colour of its own: it is transparent, and
 * shows only the light on its surface, the bright edges and the way it bends the page behind it.
 * It turns slowly toward the pointer.
 *
 * It fills its parent and sits behind the content. `anchor` is the element it stands behind: the cube
 * is placed and sized from it, and follows it when the layout changes.
 * It draws only while on screen. With reduced motion it draws one still frame.
 * The canvas is the page's own grey, so it has no visible edge.
 */
import { useEffect, useRef, type RefObject } from "react";
import { Mesh, MeshPhysicalMaterial, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer, type IUniform } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const PAGE = "#f2f2f7";
const FOV = 30;
const CAMERA_Z = 6;
/** Side of the cube before it is scaled. */
const SIDE = 1.7;

/** The ripple, in the cube's own space. The vertex shader pushes every point along its normal by this much. */
const RIPPLE = /* glsl */ `
uniform float uTime;
uniform float uAmp;
vec3 ripple(vec3 p, vec3 n) {
  float w = sin(p.x * 2.1 + uTime * 1.3) * sin(p.y * 2.7 - uTime * 1.1)
          + sin(p.z * 2.3 + uTime * 0.9) * sin(p.x * 1.7 + uTime * 1.7)
          + sin(p.y * 2.9 + p.z * 1.9 + uTime * 1.5);
  return p + n * w * uAmp;
}
`;

function waterGlass() {
  const uniforms: Record<string, IUniform> = { uTime: { value: 0 }, uAmp: { value: 0.07 } };
  // no colour anywhere: white, no tint inside, no colour split at the edges
  const material = new MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0,
    transmission: 1,
    thickness: 1.5,
    ior: 1.5,
    clearcoat: 1,
    clearcoatRoughness: 0,
    envMapIntensity: 1.6,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", `${RIPPLE}\nvoid main() {`)
      // the normal follows the rippled surface, so the light slides over it like over water
      .replace("#include <beginnormal_vertex>", `
        vec3 pn = normalize(normal);
        vec3 t1 = normalize(cross(pn, abs(pn.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 t2 = cross(pn, t1);
        vec3 p0 = ripple(position, pn);
        vec3 objectNormal = normalize(cross(ripple(position + t1 * 0.02, pn) - p0, ripple(position + t2 * 0.02, pn) - p0));
        if (dot(objectNormal, pn) < 0.0) objectNormal = -objectNormal;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace("#include <begin_vertex>", "vec3 transformed = ripple(position, pn);");
  };
  return { material, uniforms };
}

export function GlassCube({ anchor, className }: { anchor?: RefObject<HTMLElement | null>; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const holder = canvas?.parentElement;
    if (!canvas || !holder) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
    } catch {
      return; // no WebGL: the intro simply has no cube
    }
    renderer.setClearColor(PAGE);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();

    const camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
    camera.position.z = CAMERA_Z;

    const { material, uniforms } = waterGlass();
    const cube = new Mesh(new RoundedBoxGeometry(SIDE, SIDE, SIDE, 24, 0.3), material);
    scene.add(cube);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const place = { x: 0, y: 0, scale: 1 };
    const start = performance.now();
    let frame = 0;
    let visible = true;

    const draw = (seconds: number) => {
      uniforms.uTime.value = seconds;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      cube.rotation.y = 0.55 + seconds * 0.2 + pointer.x * 0.6;
      cube.rotation.x = 0.5 + pointer.y * 0.35 + Math.sin(seconds * 0.5) * 0.05;
      cube.position.set(place.x, place.y + Math.sin(seconds * 0.8) * 0.06 * place.scale, 0);
      renderer.render(scene, camera);
    };
    const loop = () => {
      frame = visible ? requestAnimationFrame(loop) : 0;
      draw((performance.now() - start) / 1000);
    };

    /** Puts the cube behind the anchor, as big as the anchor is, wherever it is on the page. */
    const resize = () => {
      const w = holder.clientWidth;
      const h = holder.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const unit = (2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360)) / h; // world units per pixel at the cube
      let cx = w / 2;
      let cy = h / 2;
      let size = Math.min(w, h) * 0.6;
      const target = anchor?.current?.getBoundingClientRect();
      if (target) {
        const box = canvas.getBoundingClientRect();
        // behind the right part of the name, reaching out past it
        cx = target.left - box.left + target.width * 0.8;
        cy = target.top - box.top + target.height * 0.5;
        // smaller than the name: it sits behind it, it does not swallow it
        size = Math.min(Math.max(target.width, 260) * 0.85, target.height * 1.05);
      }
      place.x = (cx - w / 2) * unit;
      place.y = -(cy - h / 2) * unit;
      place.scale = (size * unit * 0.75) / SIDE;
      cube.scale.setScalar(place.scale);
      if (still) draw(2.4);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(holder);
    if (anchor?.current) observer.observe(anchor.current);

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    // draws only while on screen
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame && !still) frame = requestAnimationFrame(loop);
    });
    watcher.observe(canvas);
    if (!still) {
      window.addEventListener("pointermove", onPointer, { passive: true });
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      visible = false;
      observer.disconnect();
      watcher.disconnect();
      window.removeEventListener("pointermove", onPointer);
      cube.geometry.dispose();
      material.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [anchor]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
