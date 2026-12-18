"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
  useSyncExternalStore,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  ChevronDown,
  Gauge,
  Trophy,
  Flame,
  Zap,
  Layers,
} from "lucide-react";

function subscribeReducedMotion(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

/* ============================================================
   WEBGL DETECTION
============================================================ */
function hasWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return !!(
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}

/* ============================================================
   CIRCUIT SPLINE & TRACKSIDE LANDMARKS
============================================================ */
export type LandmarkData = {
  id: string;
  label: string;
  index: string;
  title: string;
  description: string;
  href: string;
  position: [number, number, number];
  faceTarget: [number, number];
  color: string;
};

const TRACK_CONTROL_POINTS: Array<[number, number, number]> = [
  [0, 0, 20],
  [16, 0, 20],
  [28, 0, 10],
  [26, 0, -8],
  [12, 0, -20],
  [0, 0, -24],
  [-15, 0, -20],
  [-27, 0, -8],
  [-26, 0, 10],
  [-14, 0, 19.5],
];

function createTrackSpline() {
  return new THREE.CatmullRomCurve3(
    TRACK_CONTROL_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    true,
    "centripetal",
    0.5
  );
}

const landmarks: LandmarkData[] = [
  {
    id: "work",
    label: "PROJECTS",
    index: "01",
    title: "Selected Systems",
    description:
      "Londri 3-App POS & Accrual Suite, IEEE Xplore gRPC Benchmark, and EMVCo Dynamic QRIS Gateway.",
    href: "#work",
    position: [21.5, 0, 24.8],
    faceTarget: [15, 19],
    color: "#f4f4f5",
  },
  {
    id: "about",
    label: "RESEARCH",
    index: "02",
    title: "Profile & IEEE Xplore",
    description:
      "B.Eng. Software Engineering (S.Kom., GPA 3.52) & First-Author Presenter at 10th ICITISEE 2026.",
    href: "#about",
    position: [31.8, 0, -9.5],
    faceTarget: [25, -8],
    color: "#f4f4f5",
  },
  {
    id: "stack",
    label: "STACK",
    index: "03",
    title: "Technical Stack",
    description:
      "TypeScript, NestJS, Express, Next.js, Vue 3, FastAPI, PostgreSQL, Docker, Prometheus & K6.",
    href: "#stack",
    position: [0, 0, -29.8],
    faceTarget: [0, -23],
    color: "#f4f4f5",
  },
  {
    id: "contact",
    label: "CONTACT",
    index: "04",
    title: "Connect & Resume",
    description:
      "Direct ATS Curriculum Vitae (EN/ID), LinkedIn, GitHub repositories, and direct email.",
    href: "#contact",
    position: [-31.5, 0, 11.5],
    faceTarget: [-25, 9],
    color: "#f4f4f5",
  },
];

const PAINT_SWATCHES = [
  { name: "Bayside Blue", hex: "#1d4ed8" },
  { name: "Midnight Purple", hex: "#4c1d95" },
  { name: "Millenium Jade", hex: "#4d6b5d" },
  { name: "Championship White", hex: "#e4e4e7" },
] as const;

const BOUND = 42.0;
const CAR_R = 1.05;
const ROAD_HALF_W = 3.2;
const MAX_SPEED = 17.5;
const BOOST_MAX_SPEED = 24.0;
const START_POS: [number, number, number] = [-4.5, 0, 19.9];
const START_ROT = Math.PI / 2;
const FIXED_DT = 1 / 120;

type Obstacle = { x: number; z: number; r: number };

const CONE_SPOTS: Array<[number, number]> = [
  [8.5, 16.9],
  [12.5, 17.1],
  [24.5, 4.0],
  [23.2, -3.5],
  [5.0, -21.2],
  [-8.0, -20.2],
  [-12.0, -19.5],
  [-24.2, -2.5],
  [-23.5, 4.5],
  [-11.0, 16.5],
];

const OBSTACLES: Obstacle[] = (() => {
  const out: Obstacle[] = [];
  for (const lm of landmarks) {
    out.push({ x: lm.position[0], z: lm.position[2], r: 1.95 });
  }
  out.push({ x: 1.8, z: 24.3, r: 0.38 });
  out.push({ x: 1.8, z: 15.7, r: 0.38 });
  return out;
})();

function formatLapTime(ms: number): string {
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

/* ============================================================
   PROCEDURAL TEXTURES (Cached, zero external network assets)
============================================================ */
const textureCache = new Map<string, THREE.CanvasTexture>();

function disposeTextureCache() {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
}

function getLabelTexture(lm: LandmarkData): THREE.CanvasTexture {
  const key = `label-v3-${lm.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const W = 768;
  const H = 384;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  ctx.beginPath();
  ctx.rect(12, 12, W - 24, H - 24);
  ctx.fillStyle = "rgba(12, 13, 16, 0.96)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.stroke();

  ctx.fillStyle = "#f4f4f5";
  ctx.fillRect(12, 36, 8, H - 72);

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = "600 30px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText(`PIT BAY ${lm.index}`, W - 44, 72);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 80px system-ui, -apple-system, sans-serif";
  ctx.fillText(lm.label, 52, 174);

  ctx.fillStyle = "#d4d4d8";
  ctx.font = "500 36px system-ui, -apple-system, sans-serif";
  ctx.fillText(lm.title, 54, 238);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(54, 268, W - 108, 2);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "500 26px ui-monospace, monospace";
  ctx.fillText("PULL IN + PRESS [ENTER] TO OPEN →", 54, 322);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getGantryBannerTexture(): THREE.CanvasTexture {
  const key = "gantry-banner-v3";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const W = 1024;
  const H = 192;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0d0e11";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  const sq = 24;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#f4f4f5" : "#27272a";
      ctx.fillRect(20 + c * sq, 24 + r * sq, sq, sq);
      ctx.fillRect(W - 20 - (c + 1) * sq, 24 + r * sq, sq, sq);
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "600 26px ui-monospace, monospace";
  ctx.fillText("START / FINISH  •  TIME ATTACK CIRCUIT", W / 2, 66);

  ctx.fillStyle = "#fafafa";
  ctx.font = "700 60px system-ui, -apple-system, sans-serif";
  ctx.fillText("NAUFAL ANANTA — GT-R R34", W / 2, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getConcreteTexture(): THREE.CanvasTexture {
  const key = "paddock-concrete-v3";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#121316";
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = "#1a1c21";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, S, S);
  ctx.beginPath();
  ctx.moveTo(S / 2, 0);
  ctx.lineTo(S / 2, S);
  ctx.moveTo(0, S / 2);
  ctx.lineTo(S, S / 2);
  ctx.strokeStyle = "rgba(255,255,255,0.022)";
  ctx.lineWidth = 1;
  ctx.stroke();

  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.16)";
    ctx.fillRect((i * 73) % S, (i * 137) % S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  textureCache.set(key, tex);
  return tex;
}

function getAsphaltTexture(): THREE.CanvasTexture {
  const key = "asphalt-v3";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#1b1d22";
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 900; i++) {
    const v = 24 + ((i * 29) % 22);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect((i * 53) % S, (i * 97) % S, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getBlobTexture(): THREE.CanvasTexture {
  const key = "car-ao-blob";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(S / 2, S / 2, 8, S / 2, S / 2, S / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.75)");
  grad.addColorStop(0.6, "rgba(0,0,0,0.35)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

function getSmokeTexture(): THREE.CanvasTexture {
  const key = "smoke-puff-v3";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  grad.addColorStop(0, "rgba(228, 228, 231, 0.58)");
  grad.addColorStop(0.45, "rgba(212, 212, 216, 0.28)");
  grad.addColorStop(1, "rgba(161, 161, 170, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

/* ============================================================
   STUDIO ENVIRONMENT
============================================================ */
function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.82;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene]);

  return null;
}

/* ============================================================
   MERGED SINGLE-DRAW-CALL CIRCUIT + START GANTRY
============================================================ */
function MergedCircuit({
  spline,
  activeCp,
}: {
  spline: THREE.CatmullRomCurve3;
  activeCp: number;
}) {
  const concreteTex = useMemo(() => getConcreteTexture(), []);
  const asphaltTex = useMemo(() => getAsphaltTexture(), []);
  const gantryTex = useMemo(() => getGantryBannerTexture(), []);

  const { roadGeo, curbGeo, lineGeo, checkpoints } = useMemo(() => {
    const N = 260;
    const roadPos: number[] = [];
    const roadNorm: number[] = [];
    const roadUv: number[] = [];
    const roadIdx: number[] = [];

    const curbPos: number[] = [];
    const curbNorm: number[] = [];
    const curbCol: number[] = [];
    const curbIdx: number[] = [];

    const linePos: number[] = [];
    const lineIdx: number[] = [];

    const curbW = 0.58;
    const red = new THREE.Color("#dc2626");
    const white = new THREE.Color("#e4e4e7");

    let arcDist = 0;
    let prevPt = spline.getPointAt(0);

    for (let i = 0; i <= N; i++) {
      const u = (i % N) / N;
      const pt = spline.getPointAt(u);
      const tan = spline.getTangentAt(u).normalize();
      const right = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      if (i > 0) arcDist += pt.distanceTo(prevPt);
      prevPt = pt;

      const pL = pt.clone().addScaledVector(right, -ROAD_HALF_W);
      const pR = pt.clone().addScaledVector(right, ROAD_HALF_W);

      roadPos.push(pL.x, 0.014, pL.z, pR.x, 0.014, pR.z);
      roadNorm.push(0, 1, 0, 0, 1, 0);
      roadUv.push(0, arcDist * 0.14, 1, arcDist * 0.14);

      if (i < N) {
        const base = i * 2;
        roadIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);

        const uNext = ((i + 1) % N) / N;
        const pt2 = spline.getPointAt(uNext);
        const tan2 = spline.getTangentAt(uNext).normalize();
        const right2 = new THREE.Vector3(-tan2.z, 0, tan2.x).normalize();

        const cCol = Math.floor(i / 2) % 2 === 0 ? red : white;

        for (const side of [-1, 1]) {
          const inner1 = pt.clone().addScaledVector(right, side * ROAD_HALF_W);
          const outer1 = pt.clone().addScaledVector(right, side * (ROAD_HALF_W + curbW));
          const inner2 = pt2.clone().addScaledVector(right2, side * ROAD_HALF_W);
          const outer2 = pt2.clone().addScaledVector(right2, side * (ROAD_HALF_W + curbW));

          const cBase = curbPos.length / 3;
          curbPos.push(
            inner1.x, 0.026, inner1.z,
            outer1.x, 0.032, outer1.z,
            inner2.x, 0.026, inner2.z,
            outer2.x, 0.032, outer2.z
          );
          for (let k = 0; k < 4; k++) {
            curbNorm.push(0, 1, 0);
            curbCol.push(cCol.r, cCol.g, cCol.b);
          }
          if (side === 1) {
            curbIdx.push(cBase, cBase + 1, cBase + 2, cBase + 1, cBase + 3, cBase + 2);
          } else {
            curbIdx.push(cBase, cBase + 2, cBase + 1, cBase + 1, cBase + 2, cBase + 3);
          }
        }

        for (const edgeSide of [-1, 1]) {
          const e1 = pt.clone().addScaledVector(right, edgeSide * (ROAD_HALF_W - 0.16));
          const e2 = pt.clone().addScaledVector(right, edgeSide * (ROAD_HALF_W - 0.06));
          const e3 = pt2.clone().addScaledVector(right2, edgeSide * (ROAD_HALF_W - 0.16));
          const e4 = pt2.clone().addScaledVector(right2, edgeSide * (ROAD_HALF_W - 0.06));
          const lBase = linePos.length / 3;
          linePos.push(e1.x, 0.02, e1.z, e2.x, 0.02, e2.z, e3.x, 0.02, e3.z, e4.x, 0.02, e4.z);
          lineIdx.push(lBase, lBase + 1, lBase + 2, lBase + 1, lBase + 3, lBase + 2);
        }

        if (i % 3 === 0) {
          const d1 = pt.clone().addScaledVector(right, -0.07);
          const d2 = pt.clone().addScaledVector(right, 0.07);
          const d3 = pt2.clone().addScaledVector(right2, -0.07);
          const d4 = pt2.clone().addScaledVector(right2, 0.07);
          const lBase = linePos.length / 3;
          linePos.push(d1.x, 0.02, d1.z, d2.x, 0.02, d2.z, d3.x, 0.02, d3.z, d4.x, 0.02, d4.z);
          lineIdx.push(lBase, lBase + 1, lBase + 2, lBase + 1, lBase + 3, lBase + 2);
        }
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute("position", new THREE.Float32BufferAttribute(roadPos, 3));
    rGeo.setAttribute("normal", new THREE.Float32BufferAttribute(roadNorm, 3));
    rGeo.setAttribute("uv", new THREE.Float32BufferAttribute(roadUv, 2));
    rGeo.setIndex(roadIdx);

    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute("position", new THREE.Float32BufferAttribute(curbPos, 3));
    cGeo.setAttribute("normal", new THREE.Float32BufferAttribute(curbNorm, 3));
    cGeo.setAttribute("color", new THREE.Float32BufferAttribute(curbCol, 3));
    cGeo.setIndex(curbIdx);

    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePos, 3));
    lGeo.setIndex(lineIdx);

    const cpU = [0.015, 0.26, 0.52, 0.77];
    const cps = cpU.map((u, idx) => {
      const p = spline.getPointAt(u);
      const t = spline.getTangentAt(u).normalize();
      const yaw = Math.atan2(t.x, t.z);
      return { idx, pos: p, yaw };
    });

    return { roadGeo: rGeo, curbGeo: cGeo, lineGeo: lGeo, checkpoints: cps };
  }, [spline]);

  useEffect(() => {
    return () => {
      roadGeo.dispose();
      curbGeo.dispose();
      lineGeo.dispose();
    };
  }, [roadGeo, curbGeo, lineGeo]);

  const finishCp = checkpoints[0];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={concreteTex} roughness={0.82} metalness={0.08} />
      </mesh>

      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial map={asphaltTex} roughness={0.5} metalness={0.18} />
      </mesh>

      <mesh geometry={curbGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.5} metalness={0.08} />
      </mesh>

      <mesh geometry={lineGeo}>
        <meshBasicMaterial color="#d4d4d8" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Start / Finish Overhead Gantry */}
      <group position={[finishCp.pos.x, 0, finishCp.pos.z]} rotation-y={finishCp.yaw}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.023, 0]}>
          <planeGeometry args={[6.4, 0.75]} />
          <meshBasicMaterial color="#f4f4f5" transparent opacity={0.88} />
        </mesh>
        {[-4.25, 4.25].map((xOff, k) => (
          <group key={k} position={[xOff, 0, 0]}>
            <mesh position={[0, 1.85, 0]} castShadow>
              <boxGeometry args={[0.32, 3.7, 0.32]} />
              <meshStandardMaterial color="#18181b" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[0.65, 0.24, 0.65]} />
              <meshStandardMaterial color="#09090b" roughness={0.7} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 3.55, 0]} castShadow>
          <boxGeometry args={[8.9, 0.9, 0.36]} />
          <meshStandardMaterial color="#09090b" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 3.55, -0.19]} rotation-y={Math.PI}>
          <planeGeometry args={[8.2, 0.82]} />
          <meshBasicMaterial map={gantryTex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 3.55, 0.19]}>
          <planeGeometry args={[8.2, 0.82]} />
          <meshBasicMaterial map={gantryTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Sector Checkpoints */}
      {checkpoints.slice(1).map((cp) => {
        const isNext = activeCp === cp.idx;
        const beaconCol = isNext ? "#f59e0b" : "#3f3f46";
        return (
          <group key={cp.idx} position={[cp.pos.x, 0, cp.pos.z]} rotation-y={cp.yaw}>
            {[-4.05, 4.05].map((xOff, k) => (
              <group key={k} position={[xOff, 0, 0]}>
                <mesh position={[0, 1.15, 0]}>
                  <cylinderGeometry args={[0.07, 0.1, 2.3, 8]} />
                  <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={[0, 2.35, 0]}>
                  <sphereGeometry args={[isNext ? 0.2 : 0.13, 12, 12]} />
                  <meshBasicMaterial color={beaconCol} />
                </mesh>
              </group>
            ))}
            {isNext && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]}>
                <planeGeometry args={[6.3, 0.24]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.55} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ============================================================
   ARCHITECTURAL HORIZON + FLOODLIGHTS
============================================================ */
function ArenaPerimeter() {
  const towersRef = useRef<THREE.InstancedMesh>(null);

  const towerData = useMemo(() => {
    const list: Array<{ x: number; z: number; sx: number; sy: number; sz: number }> = [];
    const count = 32;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const rad = 52 + ((i * 17) % 14);
      const sy = 7 + ((i * 23) % 18);
      const sx = 3.8 + ((i * 7) % 4);
      const sz = 3.8 + ((i * 11) % 4);
      list.push({
        x: Math.cos(ang) * rad,
        z: Math.sin(ang) * rad,
        sx,
        sy,
        sz,
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const mesh = towersRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    towerData.forEach((t, i) => {
      dummy.position.set(t.x, t.sy / 2 - 0.1, t.z);
      dummy.scale.set(t.sx, t.sy, t.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [towerData]);

  const floodlights = useMemo(
    () => [
      { x: 0, z: 0 },
      { x: 16, z: 4 },
      { x: -16, z: -4 },
      { x: 0, z: -12 },
    ],
    []
  );

  return (
    <group>
      <instancedMesh ref={towersRef} args={[undefined, undefined, towerData.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#121317" roughness={0.88} metalness={0.15} />
      </instancedMesh>

      {floodlights.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.13, 6.4, 8]} />
            <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[0, 6.45, 0]}>
            <boxGeometry args={[0.9, 0.24, 0.35]} />
            <meshBasicMaterial color="#f4f4f5" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================================================
   SHOWROOM PBR NISSAN SKYLINE GT-R R34
============================================================ */
function RealSkylineModel({
  paintColor,
  brakeMatsRef,
}: {
  paintColor: string;
  brakeMatsRef: React.MutableRefObject<THREE.MeshStandardMaterial[]>;
}) {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const paintMatsRef = useRef<THREE.MeshPhysicalMaterial[]>([]);

  useEffect(() => {
    let cancelled = false;
    let activeGroup: THREE.Group | null = null;
    const createdMaterials: THREE.Material[] = [];

    const disposeGroup = (grp: THREE.Group | null) => {
      if (!grp) return;
      grp.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry?.dispose();
        }
      });
    };

    const disposeMaterials = () => {
      for (const m of createdMaterials) {
        m.dispose();
      }
      createdMaterials.length = 0;
    };

    const loader = new OBJLoader();
    loader.load(
      "/nissan-skyline.obj",
      (obj) => {
        const cleanGroup = new THREE.Group();
        const paintMats: THREE.MeshPhysicalMaterial[] = [];
        const brakeMats: THREE.MeshStandardMaterial[] = [];

        const bodyPaint = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(paintColor),
          metalness: 0.76,
          roughness: 0.2,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        });
        paintMats.push(bodyPaint);

        const darkGlass = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#07090d"),
          metalness: 0.85,
          roughness: 0.06,
          transparent: true,
          opacity: 0.84,
        });

        const clearLens = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#e4e4e7"),
          metalness: 0.15,
          roughness: 0.05,
          transparent: true,
          opacity: 0.42,
        });

        const carbonTrim = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#111317"),
          metalness: 0.28,
          roughness: 0.52,
        });

        const chromeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#e4e4e7"),
          metalness: 0.94,
          roughness: 0.15,
        });

        const headlightMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#f4f4f5"),
          emissive: new THREE.Color("#e4e4e7"),
          emissiveIntensity: 2.2,
          roughness: 0.1,
          toneMapped: false,
        });

        const taillightMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#7f1d1d"),
          emissive: new THREE.Color("#ef4444"),
          emissiveIntensity: 1.2,
          roughness: 0.18,
          toneMapped: false,
        });
        brakeMats.push(taillightMat);

        createdMaterials.push(
          bodyPaint,
          darkGlass,
          clearLens,
          carbonTrim,
          chromeMat,
          headlightMat,
          taillightMat
        );

        const mapMaterial = (rawMat: THREE.Material): THREE.Material => {
          const n = (rawMat.name || "").toLowerCase();
          if (n.includes("skyline") || n.includes("blue")) return bodyPaint;
          if (n.includes("windows") || n === "glass.001") return darkGlass;
          if (n.includes("glass")) return clearLens;
          if (n.includes("ligt1")) return headlightMat;
          if (n.includes("ligt2")) return taillightMat;
          if (n.includes("metal")) return chromeMat;
          return carbonTrim;
        };

        obj.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            if (mesh.name.startsWith("Plane")) {
              const cloned = mesh.clone();
              cloned.geometry = mesh.geometry.clone();
              cloned.geometry.computeVertexNormals();
              cloned.castShadow = true;
              cloned.receiveShadow = true;

              if (Array.isArray(mesh.material)) {
                cloned.material = mesh.material.map(mapMaterial);
              } else if (mesh.material) {
                cloned.material = mapMaterial(mesh.material);
              }
              cleanGroup.add(cloned);
            }
            mesh.geometry?.dispose();
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else {
              mesh.material?.dispose();
            }
          }
        });

        if (cancelled) {
          disposeGroup(cleanGroup);
          disposeMaterials();
          return;
        }

        activeGroup = cleanGroup;
        paintMatsRef.current = paintMats;
        brakeMatsRef.current = brakeMats;
        cleanGroup.scale.set(0.95, 0.95, 0.95);
        cleanGroup.position.set(0, 0.05, 0);
        setModel(cleanGroup);
      },
      undefined,
      (err) => console.warn("OBJ load failed:", err)
    );

    return () => {
      cancelled = true;
      disposeGroup(activeGroup);
      disposeMaterials();
      paintMatsRef.current = [];
      brakeMatsRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const col = new THREE.Color(paintColor);
    for (const m of paintMatsRef.current) {
      m.color.copy(col);
    }
  }, [paintColor]);

  return model ? <primitive object={model} /> : null;
}

function Wheel({
  position,
  steerGroupRef,
  spinGroupRef,
  radius,
  isLeft,
}: {
  position: [number, number, number];
  steerGroupRef?: React.RefObject<THREE.Group | null>;
  spinGroupRef: React.RefObject<THREE.Group | null>;
  radius: number;
  isLeft: boolean;
}) {
  const rimX = isLeft ? -0.115 : 0.115;
  const caliperX = isLeft ? -0.075 : 0.075;
  return (
    <group position={position} ref={steerGroupRef}>
      <mesh position={[caliperX, 0.05, -0.09]}>
        <boxGeometry args={[0.045, 0.14, 0.09]} />
        <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.3} />
      </mesh>

      <group ref={spinGroupRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[radius, radius, 0.235, 24]} />
          <meshStandardMaterial color="#090a0c" roughness={0.9} metalness={0.08} />
        </mesh>

        <mesh position={[caliperX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.6, radius * 0.6, 0.02, 20]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.88} roughness={0.28} />
        </mesh>

        <mesh position={[rimX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.73, radius * 0.78, 0.045, 24, 1, true]} />
          <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.12} />
        </mesh>

        {[0, 1, 2, 3, 4, 5].map((k) => (
          <group
            key={k}
            position={[rimX * 0.9, 0, 0]}
            rotation={[(k * Math.PI) / 3, 0, 0]}
          >
            <mesh position={[0, radius * 0.38, 0]}>
              <boxGeometry args={[0.038, radius * 0.58, 0.052]} />
              <meshStandardMaterial color="#b58d3d" roughness={0.26} metalness={0.86} />
            </mesh>
          </group>
        ))}

        <mesh position={[rimX * 0.96, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, 0.05, 16]} />
          <meshStandardMaterial color="#18181b" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/* ============================================================
   TRACKSIDE PIT-BAY BILLBOARD
============================================================ */
function LandmarkBillboard({
  landmark,
  isNearby,
  reducedMotion,
}: {
  landmark: LandmarkData;
  isNearby: boolean;
  reducedMotion: boolean;
}) {
  const labelTex = useMemo(() => getLabelTexture(landmark), [landmark]);
  const ringRef = useRef<THREE.Mesh>(null);

  const faceRotation = useMemo(() => {
    const dx = landmark.faceTarget[0] - landmark.position[0];
    const dz = landmark.faceTarget[1] - landmark.position[2];
    return Math.atan2(dx, dz);
  }, [landmark]);

  useFrame((_, delta) => {
    if (ringRef.current && !reducedMotion) {
      ringRef.current.rotation.z += delta * (isNearby ? 1.8 : 0.45);
    }
  });

  return (
    <group position={landmark.position} rotation-y={faceRotation}>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 2.2]}>
        <ringGeometry args={[1.85, 2.15, 36]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={isNearby ? 0.92 : 0.32} />
      </mesh>
      {isNearby && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 2.2]}>
          <circleGeometry args={[1.85, 36]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.1} />
        </mesh>
      )}

      {[-1.55, 1.55].map((xOff, i) => (
        <mesh key={i} position={[xOff, 0.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 1.6, 10]} />
          <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.35} />
        </mesh>
      ))}

      <mesh position={[0, 2.0, 0]} castShadow>
        <boxGeometry args={[3.6, 1.84, 0.16]} />
        <meshStandardMaterial
          color={isNearby ? "#27272a" : "#111215"}
          roughness={0.4}
          metalness={0.55}
        />
      </mesh>

      <mesh position={[0, 2.0, 0.088]}>
        <planeGeometry args={[3.44, 1.68]} />
        <meshBasicMaterial map={labelTex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.0, -0.088]} rotation-y={Math.PI}>
        <planeGeometry args={[3.44, 1.68]} />
        <meshBasicMaterial color="#09090b" />
      </mesh>
    </group>
  );
}

/* ============================================================
   WORLD SIMULATION — Fixed-Timestep 120Hz Physics, True Drift,
   Knockable Cones, Continuous Ribbon Skidmarks & Locked Camera
============================================================ */
export type MobileControls = {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  boost: boolean;
};

type ConeBody = {
  homeX: number;
  homeZ: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  vrx: number;
  vrz: number;
  knocked: boolean;
};

const MAX_SKID_SEGS = 450; // per wheel -> 900 total quads in 1 draw call
const SMOKE_COUNT = 64;

function World({
  onActiveLandmark,
  activeLandmarkId,
  mobileControls,
  resetSignal,
  paintColor,
  reducedMotion,
}: {
  onActiveLandmark: (landmark: LandmarkData | null) => void;
  activeLandmarkId: string | null;
  mobileControls: MobileControls;
  resetSignal: number;
  paintColor: string;
  reducedMotion: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const trackSpline = useMemo(() => createTrackSpline(), []);
  const blobTex = useMemo(() => getBlobTexture(), []);
  const smokeTex = useMemo(() => getSmokeTexture(), []);

  const checkpointPositions = useMemo(() => {
    return [0.015, 0.26, 0.52, 0.77].map((u) => trackSpline.getPointAt(u));
  }, [trackSpline]);

  // Direct scene refs for lockstep single-loop updates (eliminates 1-frame lag/stutter)
  const carRootRef = useRef<THREE.Group>(null);
  const carChassisRef = useRef<THREE.Group>(null);
  const flSteerRef = useRef<THREE.Group>(null);
  const frSteerRef = useRef<THREE.Group>(null);
  const flSpinRef = useRef<THREE.Group>(null);
  const frSpinRef = useRef<THREE.Group>(null);
  const rlSpinRef = useRef<THREE.Group>(null);
  const rrSpinRef = useRef<THREE.Group>(null);
  const brakeMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const brakeLightRef = useRef<THREE.PointLight>(null);
  const exhaustFlameL = useRef<THREE.Mesh>(null);
  const exhaustFlameR = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.1, 11);
    return o;
  }, []);

  // Knockable cones refs
  const coneRefs = useRef<(THREE.Group | null)[]>([]);
  const coneBodies = useRef<ConeBody[]>(
    CONE_SPOTS.map(([x, z]) => ({
      homeX: x,
      homeZ: z,
      x,
      y: 0,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      rz: 0,
      vrx: 0,
      vrz: 0,
      knocked: false,
    }))
  );

  // Continuous Ribbon Skidmark Geometry (900 quads total = 450 left + 450 right)
  const TOTAL_SKID_QUADS = MAX_SKID_SEGS * 2;
  const skidGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(TOTAL_SKID_QUADS * 4 * 3);
    const colors = new Float32Array(TOTAL_SKID_QUADS * 4 * 4);
    const indices: number[] = [];
    for (let i = 0; i < TOTAL_SKID_QUADS; i++) {
      const b = i * 4;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 4));
    g.setIndex(indices);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 200);
    return g;
  }, [TOTAL_SKID_QUADS]);

  useEffect(() => {
    return () => {
      skidGeo.dispose();
    };
  }, [skidGeo]);

  const skidState = useRef({
    cursor: 0,
    prevL: null as { x: number; z: number } | null,
    prevR: null as { x: number; z: number } | null,
  });

  // Smoke instanced pool
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeCursor = useRef(0);
  const smokeDummy = useMemo(() => new THREE.Object3D(), []);
  const smokePool = useRef(
    Array.from({ length: SMOKE_COUNT }, () => ({
      active: false,
      life: 1,
      x: 0,
      y: -10,
      z: 0,
      scale: 0.5,
      vx: 0,
      vz: 0,
    }))
  );

  // Physics state (120Hz fixed-timestep accumulator)
  const phys = useRef({
    posX: START_POS[0],
    posZ: START_POS[2],
    prevPosX: START_POS[0],
    prevPosZ: START_POS[2],
    rot: START_ROT,
    prevRot: START_ROT,
    vx: 0,
    vz: 0,
    vFwd: 0,
    steer: 0,
    driftVisualYaw: 0,
    driftSustainedSec: 0,
    exitBoostTimer: 0,
    wasHandbraking: false,
    boostFuel: 100,
    accumulator: 0,
    roll: 0,
    pitch: 0,
    wheelSpin: 0,
  });

  const keys = useRef(new Set<string>());
  const nearbyId = useRef<string | null>(null);
  const camLookTarget = useMemo(() => new THREE.Vector3(START_POS[0], 0.95, START_POS[2]), []);

  const [activeCpState, setActiveCpState] = useState(0);
  const nextCpRef = useRef(0);
  const lapRunningRef = useRef(false);
  const lapStartMsRef = useRef(0);
  const bestLapMsRef = useRef<number | null>(null);
  const totalDriftScoreRef = useRef(0);
  const currentDriftPtsRef = useRef(0);

  const hudCache = useRef({
    speed: -1,
    gear: "",
    boost: -1,
    drift: -1,
    combo: 0,
  });

  useEffect(() => {
    if (spotRef.current) spotRef.current.target = spotTarget;
    smokeDummy.position.set(0, -20, 0);
    smokeDummy.scale.set(0.001, 0.001, 0.001);
    smokeDummy.updateMatrix();
    if (smokeMeshRef.current) {
      for (let i = 0; i < SMOKE_COUNT; i++) smokeMeshRef.current.setMatrixAt(i, smokeDummy.matrix);
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [spotTarget, smokeDummy]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("r34_best_lap_ms");
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 5000) {
          bestLapMsRef.current = parsed;
          const el = document.getElementById("hud-best-lap");
          if (el) el.textContent = formatLapTime(parsed);
        }
      }
    } catch {}
  }, []);

  const resetCarToGrid = useCallback(() => {
    const p = phys.current;
    p.posX = START_POS[0];
    p.posZ = START_POS[2];
    p.prevPosX = START_POS[0];
    p.prevPosZ = START_POS[2];
    p.rot = START_ROT;
    p.prevRot = START_ROT;
    p.vx = 0;
    p.vz = 0;
    p.vFwd = 0;
    p.steer = 0;
    p.driftVisualYaw = 0;
    p.driftSustainedSec = 0;
    p.exitBoostTimer = 0;
    p.wasHandbraking = false;
    p.accumulator = 0;
    p.roll = 0;
    p.pitch = 0;

    skidState.current.prevL = null;
    skidState.current.prevR = null;

    // Reset all knocked cones upright
    for (let i = 0; i < coneBodies.current.length; i++) {
      const c = coneBodies.current[i];
      c.x = c.homeX;
      c.y = 0;
      c.z = c.homeZ;
      c.vx = 0;
      c.vy = 0;
      c.vz = 0;
      c.rx = 0;
      c.rz = 0;
      c.vrx = 0;
      c.vrz = 0;
      c.knocked = false;
      const grp = coneRefs.current[i];
      if (grp) {
        grp.position.set(c.homeX, 0, c.homeZ);
        grp.rotation.set(0, 0, 0);
      }
    }

    lapRunningRef.current = false;
    nextCpRef.current = 0;
    setActiveCpState(0);
    currentDriftPtsRef.current = 0;
    const lapEl = document.getElementById("hud-lap-time");
    if (lapEl) lapEl.textContent = "00:00.00";
    const cpEl = document.getElementById("hud-cp-val");
    if (cpEl) cpEl.textContent = "START";
  }, []);

  const lastResetSignalRef = useRef(resetSignal);

  const orbitAngle = useRef(0);
  const isDragging = useRef(false);
  const prevMouseX = useRef(0);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement).tagName === "CANVAS") {
        isDragging.current = true;
        prevMouseX.current = e.clientX;
      }
    };
    const onMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        const deltaX = e.clientX - prevMouseX.current;
        orbitAngle.current -= deltaX * 0.007;
        prevMouseX.current = e.clientX;
      }
    };
    const onMouseUp = () => {
      isDragging.current = false;
    };
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, []);

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const sunTarget = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const activeKeys = keys.current;
    if (sunRef.current) sunRef.current.target = sunTarget;
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (window.scrollY < window.innerHeight * 0.65) {
          e.preventDefault();
        }
      }
      if (k === "r" && window.scrollY < window.innerHeight * 0.65) {
        resetCarToGrid();
      }
      if ((k === "enter" || k === "e") && nearbyId.current && window.scrollY < window.innerHeight * 0.65) {
        const target = landmarks.find((l) => l.id === nearbyId.current);
        if (target) {
          document.querySelector(target.href)?.scrollIntoView({ behavior: "smooth" });
        }
      }
      activeKeys.add(k);
    };
    const up = (e: KeyboardEvent) => activeKeys.delete(e.key.toLowerCase());
    const clearKeys = () => activeKeys.clear();
    window.addEventListener("keydown", down, { passive: false });
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clearKeys);
      activeKeys.clear();
    };
  }, [sunTarget, resetCarToGrid]);

  // Helper: write one continuous quad into skidGeo ring buffer
  const pushSkidSegment = useCallback(
    (x0: number, z0: number, x1: number, z1: number, alpha: number) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 0.04 || len > 3.0) return;

      const halfW = 0.145;
      const px = (-dz / len) * halfW;
      const pz = (dx / len) * halfW;

      const posAttr = skidGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = skidGeo.getAttribute("color") as THREE.BufferAttribute;
      const qIdx = skidState.current.cursor;
      const vBase = qIdx * 4;

      const y = 0.025;
      posAttr.setXYZ(vBase + 0, x0 - px, y, z0 - pz);
      posAttr.setXYZ(vBase + 1, x0 + px, y, z0 + pz);
      posAttr.setXYZ(vBase + 2, x1 - px, y, z1 - pz);
      posAttr.setXYZ(vBase + 3, x1 + px, y, z1 + pz);

      const a = Math.min(0.82, Math.max(0.18, alpha));
      for (let v = 0; v < 4; v++) {
        colAttr.setXYZW(vBase + v, 0.03, 0.035, 0.045, a);
      }

      skidState.current.cursor = (qIdx + 1) % TOTAL_SKID_QUADS;
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    },
    [skidGeo, TOTAL_SKID_QUADS]
  );

  useFrame((state, rawDelta) => {
    if (resetSignal !== lastResetSignalRef.current) {
      lastResetSignalRef.current = resetSignal;
      resetCarToGrid();
    }
    const frameDelta = Math.min(rawDelta, 0.05);
    const p = phys.current;

    /* ---- Inputs ---- */
    const gas = keys.current.has("w") || keys.current.has("arrowup") || mobileControls.gas;
    const rev = keys.current.has("s") || keys.current.has("arrowdown") || mobileControls.brake;
    const left = keys.current.has("a") || keys.current.has("arrowleft") || mobileControls.left;
    const right = keys.current.has("d") || keys.current.has("arrowright") || mobileControls.right;
    const handbrake = keys.current.has(" ") || mobileControls.handbrake;
    const wantBoost = keys.current.has("shift") || mobileControls.boost;

    const isBoosting = wantBoost && gas && p.boostFuel > 4;
    if (isBoosting) {
      p.boostFuel = Math.max(0, p.boostFuel - 34 * frameDelta);
    } else {
      p.boostFuel = Math.min(100, p.boostFuel + 18 * frameDelta);
    }

    /* ============================================================
       120Hz FIXED-TIMESTEP PHYSICS LOOP (Zero frame-rate stutter)
    ============================================================ */
    p.accumulator += frameDelta;
    let steps = 0;
    let activeDriftNow = false;
    let driftSlipIntensity = 0;

    while (p.accumulator >= FIXED_DT && steps < 6) {
      p.accumulator -= FIXED_DT;
      steps++;
      p.prevPosX = p.posX;
      p.prevPosZ = p.posZ;
      p.prevRot = p.rot;

      if (p.exitBoostTimer > 0) {
        p.exitBoostTimer = Math.max(0, p.exitBoostTimer - FIXED_DT);
      }

      const fx = Math.sin(p.rot);
      const fz = Math.cos(p.rot);
      const rx = Math.cos(p.rot);
      const rz = -Math.sin(p.rot);

      let vFwd = p.vx * fx + p.vz * fz;
      let vLat = p.vx * rx + p.vz * rz;

      const exitSurge = p.exitBoostTimer > 0 && gas;
      const topSpeed = isBoosting
        ? BOOST_MAX_SPEED
        : exitSurge
          ? MAX_SPEED * 1.14
          : MAX_SPEED;
      const accelRate = isBoosting
        ? 17.5
        : exitSurge
          ? 14.5
          : 11.5;

      // TRUE ARCADE DRIFT: holding Space + W powers smoothly through corners instead of braking!
      const isPowerDrifting = handbrake && gas && Math.hypot(p.vx, p.vz) > 3.2;

      if (gas) {
        if (isPowerDrifting) {
          // Maintain crisp drift drive speed (~88% of top speed) so drifting feels fast & fluid
          const driftCap = isBoosting ? BOOST_MAX_SPEED * 0.92 : MAX_SPEED * 0.88;
          if (vFwd < driftCap) {
            vFwd = Math.min(driftCap, vFwd + accelRate * 0.86 * FIXED_DT);
          } else {
            vFwd = THREE.MathUtils.damp(vFwd, driftCap, 1.8, FIXED_DT);
          }
        } else {
          vFwd = Math.min(topSpeed, vFwd + accelRate * FIXED_DT);
        }
      } else if (rev) {
        if (vFwd > 0.6) {
          vFwd = Math.max(0, vFwd - 21.0 * FIXED_DT);
        } else {
          vFwd = Math.max(-6.8, vFwd - 9.5 * FIXED_DT);
        }
      } else if (handbrake) {
        // Handbrake without throttle gently slows the car
        vFwd = THREE.MathUtils.damp(vFwd, 0, 2.6, FIXED_DT);
      } else {
        // Smooth rolling coasting
        vFwd = THREE.MathUtils.damp(vFwd, 0, 0.9, FIXED_DT);
      }

      // Smooth steering
      const maxSteer = 0.52;
      const targetSteer = left ? maxSteer : right ? -maxSteer : 0;
      p.steer = THREE.MathUtils.damp(p.steer, targetSteer, 13.0, FIXED_DT);

      const absFwd = Math.abs(vFwd);
      const steerAuth = Math.min(absFwd / 2.6, 1.0) * (1.0 - Math.min(absFwd / 46, 0.24));
      const dir = vFwd >= -0.1 ? 1 : -1;
      const yawMult = isPowerDrifting ? 1.48 : handbrake ? 1.28 : 1.0;
      p.rot += p.steer * 2.55 * steerAuth * yawMult * dir * FIXED_DT;

      // Progressive lateral traction (predictable drift slide, never icy)
      const highSpeedCut = absFwd > 7.5 && Math.abs(p.steer) > 0.32;
      const latGrip = isPowerDrifting ? 2.85 : handbrake ? 2.4 : highSpeedCut ? 4.4 : 11.2;
      vLat = THREE.MathUtils.damp(vLat, 0, latGrip, FIXED_DT);

      // Reconstruct world velocity
      const nfx = Math.sin(p.rot);
      const nfz = Math.cos(p.rot);
      const nrx = Math.cos(p.rot);
      const nrz = -Math.sin(p.rot);

      p.vx = nfx * vFwd + nrx * vLat;
      p.vz = nfz * vFwd + nrz * vLat;
      p.vFwd = vFwd;

      p.posX += p.vx * FIXED_DT;
      p.posZ += p.vz * FIXED_DT;

      const totalSpd = Math.hypot(p.vx, p.vz);
      const slipSpd = Math.abs(vLat);

      activeDriftNow = totalSpd > 3.8 && (slipSpd > 1.45 || (isPowerDrifting && Math.abs(p.steer) > 0.08));
      driftSlipIntensity = activeDriftNow ? Math.min(1, slipSpd / 5.5 + (isPowerDrifting ? 0.35 : 0)) : 0;

      // Visual oversteer tail kick-out angle
      const targetVisualYaw = activeDriftNow
        ? THREE.MathUtils.clamp(vLat * 0.036 + p.steer * 0.22, -0.26, 0.26)
        : 0;
      p.driftVisualYaw = THREE.MathUtils.damp(p.driftVisualYaw, targetVisualYaw, 10, FIXED_DT);

      // Drift sustain + exit boost reward
      if (activeDriftNow) {
        p.driftSustainedSec += FIXED_DT;
        currentDriftPtsRef.current += (slipSpd * 20 + totalSpd * 4.5) * FIXED_DT;
      } else {
        if (p.wasHandbraking && p.driftSustainedSec > 0.55 && gas) {
          p.exitBoostTimer = 0.7;
        }
        p.driftSustainedSec = 0;
        if (currentDriftPtsRef.current > 0) {
          if (currentDriftPtsRef.current >= 25) {
            totalDriftScoreRef.current += Math.round(currentDriftPtsRef.current);
          }
          currentDriftPtsRef.current = 0;
        }
      }
      p.wasHandbraking = isPowerDrifting;

      /* ---- Static Structural Obstacles (Billboards & Gantry Pillars ONLY) ---- */
      let collidedHard = false;
      for (const ob of OBSTACLES) {
        const dx = p.posX - ob.x;
        const dz = p.posZ - ob.z;
        const minDist = ob.r + CAR_R;
        const d2 = dx * dx + dz * dz;
        if (d2 < minDist * minDist && d2 > 1e-8) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const nz = dz / d;
          p.posX = ob.x + nx * minDist;
          p.posZ = ob.z + nz * minDist;
          const vIn = p.vx * nx + p.vz * nz;
          if (vIn < 0) {
            p.vx -= 1.18 * vIn * nx;
            p.vz -= 1.18 * vIn * nz;
            p.vFwd *= 0.48;
            collidedHard = true;
          }
        }
      }

      if (Math.abs(p.posX) > BOUND) {
        const n = Math.sign(p.posX);
        p.posX = n * BOUND;
        if (p.vx * n > 0) p.vx *= -0.35;
        p.vFwd *= 0.65;
        collidedHard = true;
      }
      if (Math.abs(p.posZ) > BOUND) {
        const n = Math.sign(p.posZ);
        p.posZ = n * BOUND;
        if (p.vz * n > 0) p.vz *= -0.35;
        p.vFwd *= 0.65;
        collidedHard = true;
      }
      if (collidedHard) {
        currentDriftPtsRef.current = 0;
      }

      /* ---- Dynamic Knockable Cones (Virtually zero slowdown to car!) ---- */
      for (let i = 0; i < coneBodies.current.length; i++) {
        const c = coneBodies.current[i];
        const dx = c.x - p.posX;
        const dz = c.z - p.posZ;
        const hitR = CAR_R + 0.28;
        if (c.y < 0.8 && dx * dx + dz * dz < hitR * hitR) {
          const d = Math.max(0.01, Math.hypot(dx, dz));
          const nx = dx / d;
          const nz = dz / d;
          // Push cone out ahead of car and launch it flying/tumbling
          c.x = p.posX + nx * (hitR + 0.05);
          c.z = p.posZ + nz * (hitR + 0.05);
          c.vx = p.vx * 1.38 + nx * (3.2 + totalSpd * 0.22);
          c.vz = p.vz * 1.38 + nz * (3.2 + totalSpd * 0.22);
          c.vy = Math.max(c.vy, 2.8 + totalSpd * 0.24);
          c.vrx = (Math.random() - 0.5) * 14 + c.vz * 1.6;
          c.vrz = (Math.random() - 0.5) * 14 - c.vx * 1.6;
          c.knocked = true;
          // Tiny 1.5% nudge on car momentum — feels light and plastic!
          p.vx *= 0.985;
          p.vz *= 0.985;
        }

        if (c.knocked) {
          c.vy -= 18.5 * FIXED_DT;
          c.x += c.vx * FIXED_DT;
          c.y += c.vy * FIXED_DT;
          c.z += c.vz * FIXED_DT;
          c.rx += c.vrx * FIXED_DT;
          c.rz += c.vrz * FIXED_DT;

          if (c.y <= 0.16 && c.vy < 0) {
            c.y = 0.16;
            if (Math.abs(c.vy) > 1.2) {
              c.vy *= -0.42;
            } else {
              c.vy = 0;
            }
            c.vx *= 0.94;
            c.vz *= 0.94;
            c.vrx *= 0.9;
            c.vrz *= 0.9;
          } else {
            c.vx *= 0.994;
            c.vz *= 0.994;
          }

          if (Math.hypot(c.vx, c.vz) < 0.05 && c.y <= 0.17) {
            c.vx = 0;
            c.vz = 0;
            c.vrx = 0;
            c.vrz = 0;
          }
        }
      }

      /* ---- Suspension Roll & Pitch ---- */
      const targetRoll = THREE.MathUtils.clamp(
        -vLat * 0.03 - p.steer * (p.vFwd / MAX_SPEED) * 0.13,
        -0.15,
        0.15
      );
      const isBraking = rev && p.vFwd > 0.3;
      const targetPitch = isBraking ? 0.045 : isBoosting || exitSurge ? -0.055 : -p.vFwd * 0.0035;
      p.roll = THREE.MathUtils.damp(p.roll, targetRoll, 11, FIXED_DT);
      p.pitch = THREE.MathUtils.damp(p.pitch, THREE.MathUtils.clamp(targetPitch, -0.08, 0.08), 11, FIXED_DT);
      p.wheelSpin += (p.vFwd * FIXED_DT) / 0.32;
    }

    /* ---- Interpolated Render Pose (Smooth sub-frame interpolation) ---- */
    const alpha = THREE.MathUtils.clamp(p.accumulator / FIXED_DT, 0, 1);
    const renderX = THREE.MathUtils.lerp(p.prevPosX, p.posX, alpha);
    const renderZ = THREE.MathUtils.lerp(p.prevPosZ, p.posZ, alpha);
    const renderRot = THREE.MathUtils.lerp(p.prevRot, p.rot, alpha);

    // Sync car transform immediately in same frame
    if (carRootRef.current) {
      carRootRef.current.position.set(renderX, 0.02, renderZ);
      carRootRef.current.rotation.y = renderRot + p.driftVisualYaw;
    }
    if (carChassisRef.current) {
      carChassisRef.current.rotation.z = p.roll;
      carChassisRef.current.rotation.x = p.pitch;
    }
    if (flSteerRef.current) flSteerRef.current.rotation.y = p.steer;
    if (frSteerRef.current) frSteerRef.current.rotation.y = p.steer;
    if (flSpinRef.current) flSpinRef.current.rotation.x = p.wheelSpin;
    if (frSpinRef.current) frSpinRef.current.rotation.x = p.wheelSpin;
    if (rlSpinRef.current) rlSpinRef.current.rotation.x = p.wheelSpin;
    if (rrSpinRef.current) rrSpinRef.current.rotation.x = p.wheelSpin;

    // Sync cones
    for (let i = 0; i < coneBodies.current.length; i++) {
      const c = coneBodies.current[i];
      const grp = coneRefs.current[i];
      if (grp && c.knocked) {
        grp.position.set(c.x, c.y, c.z);
        grp.rotation.set(c.rx, 0, c.rz);
      }
    }

    // Brake lights & Twin-Turbo flames
    const showBrakes = (rev && p.vFwd > 0.3) || (handbrake && !gas);
    const targetEmissive = showBrakes ? 4.8 : 1.25;
    for (const m of brakeMatsRef.current) {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, targetEmissive, 16, frameDelta);
    }
    if (brakeLightRef.current) {
      brakeLightRef.current.intensity = THREE.MathUtils.damp(
        brakeLightRef.current.intensity,
        showBrakes ? 4.2 : 0.45,
        16,
        frameDelta
      );
    }
    const showFlame = isBoosting || (p.exitBoostTimer > 0 && gas);
    if (exhaustFlameL.current && exhaustFlameR.current) {
      exhaustFlameL.current.visible = showFlame;
      exhaustFlameR.current.visible = showFlame;
      if (showFlame) {
        const flicker = 0.75 + Math.sin(state.clock.elapsedTime * 55) * 0.3;
        exhaustFlameL.current.scale.set(1, flicker, 1);
        exhaustFlameR.current.scale.set(1, flicker, 1);
      }
    }

    /* ---- Continuous Ribbon Skidmarks & Tire Smoke ---- */
    const bodyRot = renderRot + p.driftVisualYaw;
    const cosR = Math.cos(bodyRot);
    const sinR = Math.sin(bodyRot);
    const rearLocalZ = -1.26;
    const lx = renderX - 0.8 * cosR + rearLocalZ * sinR;
    const lz = renderZ + 0.8 * sinR + rearLocalZ * cosR;
    const rxW = renderX + 0.8 * cosR + rearLocalZ * sinR;
    const rzW = renderZ - 0.8 * sinR + rearLocalZ * cosR;

    if (activeDriftNow) {
      if (skidState.current.prevL && skidState.current.prevR) {
        pushSkidSegment(skidState.current.prevL.x, skidState.current.prevL.z, lx, lz, driftSlipIntensity);
        pushSkidSegment(skidState.current.prevR.x, skidState.current.prevR.z, rxW, rzW, driftSlipIntensity);
      }
      skidState.current.prevL = { x: lx, z: lz };
      skidState.current.prevR = { x: rxW, z: rzW };

      // Spawn tire smoke puffs
      for (const [wx, wz] of [
        [lx, lz],
        [rxW, rzW],
      ]) {
        const idx = smokeCursor.current;
        smokeCursor.current = (smokeCursor.current + 1) % SMOKE_COUNT;
        const sp = smokePool.current[idx];
        sp.active = true;
        sp.life = 0;
        sp.x = wx + (Math.random() - 0.5) * 0.14;
        sp.y = 0.22 + Math.random() * 0.08;
        sp.z = wz + (Math.random() - 0.5) * 0.14;
        sp.scale = 0.55;
        sp.vx = (Math.random() - 0.5) * 0.8;
        sp.vz = (Math.random() - 0.5) * 0.8;
      }
    } else {
      skidState.current.prevL = null;
      skidState.current.prevR = null;
    }

    if (smokeMeshRef.current) {
      let dirty = false;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const sp = smokePool.current[i];
        if (!sp.active) continue;
        dirty = true;
        sp.life += frameDelta * 1.7;
        if (sp.life >= 1) {
          sp.active = false;
          smokeDummy.position.set(0, -20, 0);
          smokeDummy.scale.set(0.001, 0.001, 0.001);
        } else {
          sp.x += sp.vx * frameDelta;
          sp.z += sp.vz * frameDelta;
          sp.y += frameDelta * 0.8;
          sp.scale += frameDelta * 1.75;
          const fadeScale = sp.scale * (1 - sp.life * 0.35);
          smokeDummy.position.set(sp.x, sp.y, sp.z);
          smokeDummy.rotation.set(-Math.PI / 3, 0, i * 0.7);
          smokeDummy.scale.set(fadeScale, fadeScale, fadeScale);
        }
        smokeDummy.updateMatrix();
        smokeMeshRef.current.setMatrixAt(i, smokeDummy.matrix);
      }
      if (dirty) smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    /* ---- Lockstep Chase Camera (Zero jitter against interpolated car) ---- */
    const totalSpeed = Math.hypot(p.vx, p.vz);
    if (!isDragging.current && Math.abs(orbitAngle.current) > 0.001 && totalSpeed > 1.5) {
      orbitAngle.current = THREE.MathUtils.damp(orbitAngle.current, 0, 3.2, frameDelta);
    }

    const camDist = 6.9 + (totalSpeed / BOOST_MAX_SPEED) * 2.1;
    const camAngle = renderRot + orbitAngle.current;
    const camDirX = Math.sin(camAngle);
    const camDirZ = Math.cos(camAngle);
    const targetCamX = renderX - camDirX * camDist;
    const targetCamY = 3.85 + (totalSpeed / BOOST_MAX_SPEED) * 0.55;
    const targetCamZ = renderZ - camDirZ * camDist;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 11.5, frameDelta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 11.5, frameDelta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 11.5, frameDelta);

    const lookAheadX = renderX + Math.sin(renderRot) * 1.8;
    const lookAheadZ = renderZ + Math.cos(renderRot) * 1.8;
    camLookTarget.x = THREE.MathUtils.damp(camLookTarget.x, lookAheadX, 14, frameDelta);
    camLookTarget.z = THREE.MathUtils.damp(camLookTarget.z, lookAheadZ, 14, frameDelta);
    camLookTarget.y = 0.95;
    camera.lookAt(camLookTarget);

    if (sunRef.current) {
      sunRef.current.position.set(renderX + 9, 16, renderZ + 7);
      sunTarget.position.set(renderX, 0, renderZ);
      sunTarget.updateMatrixWorld();
    }

    /* ---- Time-Attack Checkpoints & Lap Timing ---- */
    const targetCpIdx = nextCpRef.current;
    const cpPos = checkpointPositions[targetCpIdx];
    if (Math.hypot(renderX - cpPos.x, renderZ - cpPos.z) < 6.8) {
      if (targetCpIdx === 0) {
        const now = performance.now();
        if (lapRunningRef.current) {
          const lapMs = now - lapStartMsRef.current;
          if (lapMs > 6000 && (bestLapMsRef.current === null || lapMs < bestLapMsRef.current)) {
            bestLapMsRef.current = lapMs;
            const bestEl = document.getElementById("hud-best-lap");
            if (bestEl) bestEl.textContent = formatLapTime(lapMs);
            try {
              window.localStorage.setItem("r34_best_lap_ms", String(Math.round(lapMs)));
            } catch {}
          }
        }
        lapRunningRef.current = true;
        lapStartMsRef.current = now;
        nextCpRef.current = 1;
        setActiveCpState(1);
        const cpEl = document.getElementById("hud-cp-val");
        if (cpEl) cpEl.textContent = "1 / 4";
      } else {
        const nextIdx = (targetCpIdx + 1) % 4;
        nextCpRef.current = nextIdx;
        setActiveCpState(nextIdx);
        const cpEl = document.getElementById("hud-cp-val");
        if (cpEl) cpEl.textContent = nextIdx === 0 ? "FINAL" : `${nextIdx} / 4`;
      }
    }

    /* ---- Zero-Rerender Direct DOM HUD Telemetry ---- */
    if (lapRunningRef.current) {
      const lapEl = document.getElementById("hud-lap-time");
      if (lapEl) lapEl.textContent = formatLapTime(performance.now() - lapStartMsRef.current);
    }

    const kmh = Math.round(totalSpeed * 7.4);
    const gear =
      p.vFwd < -0.4
        ? "R"
        : kmh < 3
          ? "N"
          : kmh < 32
            ? "1"
            : kmh < 62
              ? "2"
              : kmh < 92
                ? "3"
                : kmh < 122
                  ? "4"
                  : kmh < 148
                    ? "5"
                    : "6";

    if (kmh !== hudCache.current.speed || gear !== hudCache.current.gear) {
      hudCache.current.speed = kmh;
      hudCache.current.gear = gear;
      const sEl = document.getElementById("hud-speed-val");
      if (sEl) sEl.textContent = String(kmh).padStart(3, "0");
      const gEl = document.getElementById("hud-gear-val");
      if (gEl) gEl.textContent = gear;
    }

    const boostPct = Math.round(p.boostFuel);
    if (boostPct !== hudCache.current.boost) {
      hudCache.current.boost = boostPct;
      const bBar = document.getElementById("hud-boost-bar");
      if (bBar) bBar.style.width = `${boostPct}%`;
    }

    const shownDrift = totalDriftScoreRef.current + Math.round(currentDriftPtsRef.current);
    if (shownDrift !== hudCache.current.drift) {
      hudCache.current.drift = shownDrift;
      const dEl = document.getElementById("hud-drift-val");
      if (dEl) dEl.textContent = shownDrift.toLocaleString("en-US");
    }

    const liveCombo = Math.round(currentDriftPtsRef.current);
    if (liveCombo !== hudCache.current.combo) {
      hudCache.current.combo = liveCombo;
      const cBadge = document.getElementById("hud-drift-live");
      if (cBadge) {
        if (liveCombo >= 20) {
          cBadge.textContent = `DRIFT +${liveCombo}`;
          cBadge.style.opacity = "1";
        } else {
          cBadge.style.opacity = "0";
        }
      }
    }

    /* ---- Pit-Bay Proximity Detection ---- */
    let closest: LandmarkData | null = null;
    let minD = 6.8;
    for (const lm of landmarks) {
      const d = Math.hypot(renderX - lm.position[0], renderZ - lm.position[2]);
      if (d < minD) {
        minD = d;
        closest = lm;
      }
    }
    if ((closest?.id ?? null) !== nearbyId.current) {
      nearbyId.current = closest?.id ?? null;
      onActiveLandmark(closest);
    }
  });

  return (
    <>
      <color attach="background" args={["#0b0c0e"]} />
      <fog attach="fog" args={["#0b0c0e", 38, 92]} />
      <StudioEnvironment />

      <hemisphereLight args={["#e4e4e7", "#18181b", 0.78]} />
      <directionalLight
        ref={sunRef}
        position={[12, 22, 8]}
        intensity={2.4}
        color="#fafafa"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={48}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0003}
      />
      <ambientLight intensity={0.28} color="#a1a1aa" />

      <MergedCircuit spline={trackSpline} activeCp={activeCpState} />
      <ArenaPerimeter />

      {/* Dynamic Knockable Cones */}
      {CONE_SPOTS.map(([x, z], i) => (
        <group
          key={i}
          ref={(el) => {
            coneRefs.current[i] = el;
          }}
          position={[x, 0, z]}
        >
          <mesh position={[0, 0.28, 0]} castShadow>
            <coneGeometry args={[0.18, 0.56, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <coneGeometry args={[0.125, 0.28, 10]} />
            <meshStandardMaterial color="#f4f4f5" roughness={0.42} />
          </mesh>
        </group>
      ))}

      {/* Continuous Ribbon Tire Skidmarks (1 draw call) */}
      <mesh geometry={skidGeo} frustumCulled={false}>
        <meshBasicMaterial
          vertexColors
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>

      {/* Instanced Tire Smoke */}
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, SMOKE_COUNT]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={smokeTex}
          transparent
          opacity={0.46}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      {landmarks.map((lm) => (
        <LandmarkBillboard
          key={lm.id}
          landmark={lm}
          isNearby={activeLandmarkId === lm.id}
          reducedMotion={reducedMotion}
        />
      ))}

      {/* Nissan Skyline GT-R R34 (Lockstep Direct Refs) */}
      <group ref={carRootRef} position={[START_POS[0], 0.02, START_POS[2]]} rotation-y={START_ROT}>
        <group ref={carChassisRef}>
          <RealSkylineModel paintColor={paintColor} brakeMatsRef={brakeMatsRef} />

          <spotLight
            ref={spotRef}
            position={[0, 0.65, 1.7]}
            angle={0.5}
            penumbra={0.55}
            intensity={36}
            distance={25}
            decay={1.4}
            color="#f4f4f5"
          />
          <primitive object={spotTarget} />

          <pointLight
            ref={brakeLightRef}
            position={[0, 0.55, -2.35]}
            color="#ef4444"
            intensity={0.5}
            distance={5.5}
            decay={1.8}
          />

          {[-0.48, 0.48].map((xOff, idx) => (
            <mesh
              key={idx}
              ref={idx === 0 ? exhaustFlameL : exhaustFlameR}
              position={[xOff, 0.25, -2.36]}
              rotation={[-Math.PI / 2, 0, 0]}
              visible={false}
            >
              <coneGeometry args={[0.085, 0.42, 8]} />
              <meshBasicMaterial color="#93c5fd" transparent opacity={0.88} toneMapped={false} />
            </mesh>
          ))}
        </group>

        <Wheel position={[-0.82, 0.32, 1.34]} steerGroupRef={flSteerRef} spinGroupRef={flSpinRef} radius={0.32} isLeft={true} />
        <Wheel position={[0.82, 0.32, 1.34]} steerGroupRef={frSteerRef} spinGroupRef={frSpinRef} radius={0.32} isLeft={false} />
        <Wheel position={[-0.82, 0.32, -1.26]} spinGroupRef={rlSpinRef} radius={0.32} isLeft={true} />
        <Wheel position={[0.82, 0.32, -1.26]} spinGroupRef={rrSpinRef} radius={0.32} isLeft={false} />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
          <planeGeometry args={[2.25, 4.5]} />
          <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0.9} />
        </mesh>
      </group>
    </>
  );
}

/* ============================================================
   HERO WRAPPER — Monochrome Telemetry HUD & Mobile Touch Controls
============================================================ */
function WorldHero({
  isInView,
  reducedMotion,
  onSwitchToReader,
}: {
  isInView: boolean;
  reducedMotion: boolean;
  onSwitchToReader?: () => void;
}) {
  const [activeLandmark, setActiveLandmark] = useState<LandmarkData | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [paintIdx, setPaintIdx] = useState(0);
  const [mobileControls, setMobileControls] = useState<MobileControls>({
    gas: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
    boost: false,
  });

  useEffect(() => {
    return () => {
      disposeTextureCache();
    };
  }, []);

  const handleTouch = useCallback((key: keyof MobileControls, val: boolean) => {
    setMobileControls((prev) => ({ ...prev, [key]: val }));
  }, []);

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        frameloop={isInView ? "always" : "never"}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ position: [-11.5, 4.2, 19.9], fov: 46 }}
        className="absolute inset-0"
      >
        <World
          onActiveLandmark={setActiveLandmark}
          activeLandmarkId={activeLandmark?.id ?? null}
          mobileControls={mobileControls}
          resetSignal={resetSignal}
          paintColor={PAINT_SWATCHES[paintIdx].hex}
          reducedMotion={reducedMotion}
        />
      </Canvas>

      {/* Top Monochrome HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-16 z-20 mx-auto flex max-w-6xl flex-col items-stretch gap-2 px-3 pt-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6 sm:pt-3 md:top-20 md:px-8">
        {/* Left Identity Plaque */}
        <div className="hud-glass pointer-events-auto w-full p-3 sm:max-w-[296px] md:max-w-xs md:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              GT-R R34 Circuit
            </span>
            {onSwitchToReader && (
              <button
                type="button"
                onClick={onSwitchToReader}
                title="Back to Editorial Scrollytelling (Esc)"
                aria-label="Back to Editorial Scrollytelling"
                className="font-mono-tech inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface-1)] px-2 py-0.5 text-[10px] text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-line)] hover:text-[var(--accent-bright)]"
              >
                <Layers className="h-2.5 w-2.5 text-[var(--accent-bright)]" />
                <span>Scrollytelling</span>
              </button>
            )}
          </div>
          <h1 className="font-display mt-1.5 text-base font-semibold leading-tight tracking-tight text-white sm:text-lg">
            Naufal Ananta, S.Kom.
          </h1>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] sm:text-xs">
            Backend &amp; Full-Stack Engineer &middot; IEEE Xplore Author
          </p>

          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5">
            <div className="flex items-center gap-1.5" role="group" aria-label="Car paint color">
              {PAINT_SWATCHES.map((sw, idx) => (
                <button
                  key={sw.name}
                  type="button"
                  title={sw.name}
                  aria-label={`Paint: ${sw.name}`}
                  aria-pressed={paintIdx === idx}
                  onClick={() => setPaintIdx(idx)}
                  className={`h-3.5 w-3.5 rounded-[4px] border transition-transform ${
                    paintIdx === idx
                      ? "scale-110 border-[var(--accent-bright)]"
                      : "border-white/25 opacity-70 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setResetSignal((n) => n + 1)}
                title="Reset car to Start Grid (R)"
                className="font-mono-tech inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-subtle)] bg-white/[0.04] px-2 py-1 text-[10px] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
              <a
                href="#work"
                className="font-mono-tech inline-flex items-center gap-0.5 rounded-[4px] bg-[var(--ink-primary)] px-2.5 py-1 text-[10px] font-semibold text-[var(--paper)] transition-colors hover:bg-white"
              >
                <span>Portfolio</span>
                <ChevronDown className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Right Telemetry Cluster */}
        <div className="hud-glass flex w-full items-center justify-between gap-3 px-3.5 py-2 sm:w-auto sm:flex-col sm:items-stretch sm:gap-2 sm:p-3.5 sm:text-right">
          <div className="flex items-center gap-3 sm:justify-end sm:gap-4">
            <div>
              <div className="font-mono-tech flex items-center gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)] sm:justify-end sm:text-[10px]">
                <Gauge className="h-3 w-3 text-[var(--ink-secondary)]" />
                <span>LAP</span>
              </div>
              <div id="hud-lap-time" className="font-mono-tech text-xs font-semibold text-white sm:text-sm md:text-base">
                00:00.00
              </div>
            </div>

            <div className="h-6 w-px bg-[var(--border-subtle)] sm:h-7" />

            <div>
              <div className="font-mono-tech flex items-center gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)] sm:justify-end sm:text-[10px]">
                <Trophy className="h-3 w-3 text-[var(--ink-secondary)]" />
                <span>BEST</span>
              </div>
              <div id="hud-best-lap" className="font-mono-tech text-xs font-semibold text-zinc-200 sm:text-sm md:text-base">
                --:--.--
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:justify-between sm:gap-4 sm:border-t sm:border-[var(--border-subtle)] sm:pt-2">
            <div className="text-left">
              <span className="font-mono-tech block text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                SECTOR
              </span>
              <span id="hud-cp-val" className="font-mono-tech text-[11px] text-[var(--ink-secondary)] sm:text-xs">
                START
              </span>
            </div>

            <div className="text-right">
              <span className="font-mono-tech flex items-center justify-end gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                <Flame className="h-2.5 w-2.5 text-[var(--ink-secondary)]" />
                <span>DRIFT</span>
              </span>
              <span id="hud-drift-val" className="font-mono-tech text-[11px] font-semibold text-white sm:text-xs">
                0
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Drift Combo Strip */}
      <div className="pointer-events-none absolute inset-x-0 top-56 z-20 flex justify-center sm:top-44 md:top-24">
        <div
          id="hud-drift-live"
          style={{ opacity: 0 }}
          className="font-mono-tech rounded-[4px] border border-[var(--accent-line)] bg-[var(--paper)]/90 px-4 py-1 text-xs font-semibold tracking-wider text-[var(--accent-bright)] backdrop-blur-md transition-opacity duration-150"
        >
          DRIFT +0
        </div>
      </div>

      {/* Desktop Bottom-Right Digital Tachometer */}
      <div className="pointer-events-none absolute bottom-6 right-8 z-20 hidden items-end gap-4 md:flex">
        <div className="hud-glass px-4 py-3 text-right">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            WASD / ARROWS &middot; [SPACE] DRIFT &middot; [SHIFT] BOOST &middot; [R] RESET &middot; [ESC] EXIT
          </div>
          <div className="mt-2 flex items-center justify-end gap-3">
            <div className="w-28">
              <div className="font-mono-tech mb-1 flex items-center justify-between text-[9px] uppercase text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-2.5 w-2.5 text-[var(--accent-bright)]" /> TURBO
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-white/10">
                <div
                  id="hud-boost-bar"
                  className="h-full bg-[var(--accent-bright)] transition-[width] duration-75"
                  style={{ width: "100%" }}
                />
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--border-subtle)]" />

            <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[var(--border-strong)] bg-white/[0.04]">
              <span id="hud-gear-val" className="font-mono-tech text-base font-semibold text-white">
                N
              </span>
            </div>

            <div className="flex items-baseline gap-1">
              <span id="hud-speed-val" className="font-mono-tech text-2xl font-semibold tracking-tight text-white">
                000
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">KM/H</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pit-Bay Proximity Card */}
      {activeLandmark && (
        <div className="hud-glass absolute inset-x-4 bottom-24 z-30 mx-auto max-w-sm p-4 md:bottom-6 md:left-8 md:right-auto md:mx-0 md:w-88">
          <div className="flex items-center justify-between">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--accent-bright)]">
              PIT BAY {activeLandmark.index} &middot; {activeLandmark.label}
            </span>
            <span className="font-mono-tech rounded-[4px] border border-[var(--border-subtle)] bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-[var(--ink-secondary)]">
              [ENTER]
            </span>
          </div>
          <h3 className="font-display mt-1.5 text-base font-semibold text-white">
            {activeLandmark.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {activeLandmark.description}
          </p>
          <a
            href={activeLandmark.href}
            className="btn-primary mt-3 w-full px-4 py-2 text-xs"
          >
            <span>Open Section</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      )}

      {/* Mobile Touch Controls */}
      <div className="absolute inset-x-3 bottom-3 z-20 flex items-end justify-between md:hidden">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => handleTouch("left", true)}
            onPointerUp={() => handleTouch("left", false)}
            onPointerCancel={() => handleTouch("left", false)}
            onPointerLeave={() => handleTouch("left", false)}
            className="hud-glass flex h-14 w-14 items-center justify-center rounded-[6px] active:bg-white/20"
            aria-label="Steer Left"
          >
            <ArrowLeft className="h-6 w-6 text-white" />
          </button>
          <button
            type="button"
            onPointerDown={() => handleTouch("right", true)}
            onPointerUp={() => handleTouch("right", false)}
            onPointerCancel={() => handleTouch("right", false)}
            onPointerLeave={() => handleTouch("right", false)}
            className="hud-glass flex h-14 w-14 items-center justify-center rounded-[6px] active:bg-white/20"
            aria-label="Steer Right"
          >
            <ArrowRight className="h-6 w-6 text-white" />
          </button>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onPointerDown={() => handleTouch("boost", true)}
              onPointerUp={() => handleTouch("boost", false)}
              onPointerCancel={() => handleTouch("boost", false)}
              onPointerLeave={() => handleTouch("boost", false)}
              className="hud-glass font-mono-tech flex h-10 items-center justify-center rounded-[6px] px-3 text-[10px] font-semibold tracking-wider text-white active:bg-white/20"
              aria-label="Turbo Boost"
            >
              NITRO
            </button>
            <button
              type="button"
              onPointerDown={() => handleTouch("handbrake", true)}
              onPointerUp={() => handleTouch("handbrake", false)}
              onPointerCancel={() => handleTouch("handbrake", false)}
              onPointerLeave={() => handleTouch("handbrake", false)}
              className="hud-glass font-mono-tech flex h-12 items-center justify-center rounded-[6px] px-3 text-[10px] font-semibold tracking-wider text-white active:bg-white/20"
              aria-label="Handbrake Drift"
            >
              DRIFT
            </button>
          </div>

          <button
            type="button"
            onPointerDown={() => handleTouch("brake", true)}
            onPointerUp={() => handleTouch("brake", false)}
            onPointerCancel={() => handleTouch("brake", false)}
            onPointerLeave={() => handleTouch("brake", false)}
            className="hud-glass flex h-14 w-13 items-center justify-center rounded-[6px] active:bg-white/20"
            aria-label="Brake or Reverse"
          >
            <ArrowDown className="h-5 w-5 text-zinc-300" />
          </button>
          <button
            type="button"
            onPointerDown={() => handleTouch("gas", true)}
            onPointerUp={() => handleTouch("gas", false)}
            onPointerCancel={() => handleTouch("gas", false)}
            onPointerLeave={() => handleTouch("gas", false)}
            className="flex h-16 w-14 items-center justify-center rounded-[6px] bg-[var(--ink-primary)] text-[var(--paper)] active:bg-zinc-200"
            aria-label="Accelerate"
          >
            <ArrowUp className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   STATIC EDITORIAL FALLBACK & REDUCED-MOTION GATE
============================================================ */
function StaticFallback({
  reason,
  onSwitchToReader,
  onOptIn3D,
}: {
  reason: "webgl" | "reduced-motion";
  onSwitchToReader?: () => void;
  onOptIn3D?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-center bg-[var(--paper)] px-5 pt-[60px] md:px-10">
      <div className="mx-auto w-full max-w-5xl">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[var(--accent-bright)]">
          {reason === "reduced-motion"
            ? "REDUCED MOTION DETECTED · 3D CIRCUIT PAUSED"
            : "WEBGL UNAVAILABLE · EDITORIAL MODE"}
        </span>
        <h1 className="font-display mt-3 max-w-3xl text-3xl font-semibold leading-[1.06] tracking-tight text-[var(--ink-primary)] md:text-5xl">
          Naufal Ananta, S.Kom.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--ink-secondary)] md:text-base">
          {reason === "reduced-motion"
            ? "Your system prefers reduced motion, so continuous 3D camera motion is paused by default. Return to the editorial monograph or launch the interactive GT-R R34 circuit manually."
            : "Hardware WebGL context is unavailable in this browser session. Return to the editorial monograph or jump directly to any section below."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {onSwitchToReader && (
            <button
              type="button"
              onClick={onSwitchToReader}
              className="btn-primary px-4 py-2.5 text-xs"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Back to Scrollytelling</span>
            </button>
          )}
          {reason === "reduced-motion" && onOptIn3D && (
            <button
              type="button"
              onClick={onOptIn3D}
              className="btn-secondary px-4 py-2.5 text-xs"
            >
              <span>Launch 3D Circuit Anyway</span>
            </button>
          )}
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {landmarks.map((lm) => (
            <a
              key={lm.id}
              href={lm.href}
              className="glass-plate group p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">{lm.index}</span>
              <div className="mt-1 text-sm font-medium text-[var(--ink-primary)]">{lm.title}</div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   EXPORT WITH VIEWPORT AUTO-PAUSE, REDUCED MOTION & ESC EXIT
============================================================ */
export function WorldExperience({
  onSwitchToReader,
}: {
  onSwitchToReader?: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const [supported, setSupported] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [reducedMotionOptIn, setReducedMotionOptIn] = useState(false);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      setSupported(hasWebGL());
    }, 30);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!onSwitchToReader) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onSwitchToReader();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSwitchToReader]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const showReducedGate = reducedMotion && !reducedMotionOptIn;

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="Interactive 3D GT-R R34 Circuit"
      className="relative h-[100dvh] min-h-[600px] w-full overflow-hidden bg-[var(--paper)]"
    >
      {!mounted ? (
        <div className="absolute inset-0 bg-[var(--paper)]" />
      ) : !supported ? (
        <StaticFallback reason="webgl" onSwitchToReader={onSwitchToReader} />
      ) : showReducedGate ? (
        <StaticFallback
          reason="reduced-motion"
          onSwitchToReader={onSwitchToReader}
          onOptIn3D={() => setReducedMotionOptIn(true)}
        />
      ) : (
        <WorldHero
          isInView={isInView}
          reducedMotion={reducedMotion}
          onSwitchToReader={onSwitchToReader}
        />
      )}
    </section>
  );
}
