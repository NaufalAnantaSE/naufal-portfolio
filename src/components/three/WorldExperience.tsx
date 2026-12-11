"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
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
} from "lucide-react";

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
    title: "Featured Systems",
    description:
      "Londri 3-App POS & Accrual Suite, IEEE Xplore gRPC Benchmark, and EMVCo Dynamic QRIS Gateway.",
    href: "#work",
    position: [21.5, 0, 24.8],
    faceTarget: [15, 19],
    color: "#3b82f6",
  },
  {
    id: "about",
    label: "RESEARCH",
    index: "02",
    title: "About & IEEE Xplore",
    description:
      "B.Eng. Software Engineering (S.Kom., GPA 3.52) & First-Author Presenter at 10th ICITISEE 2026.",
    href: "#about",
    position: [31.8, 0, -9.5],
    faceTarget: [25, -8],
    color: "#f59e0b",
  },
  {
    id: "stack",
    label: "ARSENAL",
    index: "03",
    title: "Engineering Matrix",
    description:
      "TypeScript, NestJS, Express, Next.js, Vue 3, FastAPI, PostgreSQL, Docker, Prometheus & K6.",
    href: "#stack",
    position: [0, 0, -29.8],
    faceTarget: [0, -23],
    color: "#10b981",
  },
  {
    id: "contact",
    label: "CONTACT",
    index: "04",
    title: "Connect & Resume",
    description:
      "Direct ATS Curriculum Vitae (EN/ID), LinkedIn, GitHub repositories, and direct inbox.",
    href: "#contact",
    position: [-31.5, 0, 11.5],
    faceTarget: [-25, 9],
    color: "#60a5fa",
  },
];

const PAINT_SWATCHES = [
  { name: "Bayside Blue", hex: "#1d4ed8" },
  { name: "Midnight Purple", hex: "#4c1d95" },
  { name: "Millenium Jade", hex: "#4d6b5d" },
  { name: "Championship White", hex: "#e2e8f0" },
] as const;

const BOUND = 42.0;
const CAR_R = 1.05;
const ROAD_HALF_W = 3.2;
const MAX_SPEED = 16.5;
const BOOST_MAX_SPEED = 22.5;
const START_POS: [number, number, number] = [-4.5, 0, 19.9];
const START_ROT = Math.PI / 2; // Facing +X directly toward Start/Finish gantry

type Obstacle = { x: number; z: number; r: number; bouncy: boolean };

const CONE_SPOTS: Array<[number, number]> = [
  [8.5, 16.2],
  [12.5, 16.2],
  [-8.0, -20.2],
  [-12.0, -19.5],
];

const OBSTACLES: Obstacle[] = (() => {
  const out: Obstacle[] = [];
  for (const lm of landmarks) {
    out.push({ x: lm.position[0], z: lm.position[2], r: 1.95, bouncy: false });
  }
  for (const [cx, cz] of CONE_SPOTS) {
    out.push({ x: cx, z: cz, r: 0.28, bouncy: true });
  }
  // Start/Finish gantry pillars (outside curbs at u = 0.015 => x ≈ 1.8, z ≈ 20 ± 4.3)
  out.push({ x: 1.8, z: 24.3, r: 0.38, bouncy: false });
  out.push({ x: 1.8, z: 15.7, r: 0.38, bouncy: false });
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

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function getLabelTexture(lm: LandmarkData): THREE.CanvasTexture {
  const key = `label-v2-${lm.id}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const W = 768;
  const H = 384;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  roundedRect(ctx, 12, 12, W - 24, H - 24, 24);
  ctx.fillStyle = "rgba(12, 15, 22, 0.96)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = lm.color;
  ctx.stroke();

  // Left technical bar
  ctx.fillStyle = lm.color;
  ctx.fillRect(12, 36, 12, H - 72);

  // Sector index
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = "700 34px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText(`PIT BAY // ${lm.index}`, W - 44, 72);

  // Main label
  ctx.textAlign = "left";
  ctx.fillStyle = lm.color;
  ctx.font = "800 84px system-ui, -apple-system, sans-serif";
  ctx.fillText(lm.label, 54, 174);

  // Subtitle
  ctx.fillStyle = "#f3f5f8";
  ctx.font = "600 38px system-ui, -apple-system, sans-serif";
  ctx.fillText(lm.title, 56, 238);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(56, 268, W - 112, 2);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 26px ui-monospace, monospace";
  ctx.fillText("PULL IN + PRESS [ENTER] TO OPEN →", 56, 322);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getGantryBannerTexture(): THREE.CanvasTexture {
  const key = "gantry-banner";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const W = 1024;
  const H = 192;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0b0e15";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, W - 8, H - 8);

  // Checkered left & right strips
  const sq = 24;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#1e293b";
      ctx.fillRect(20 + c * sq, 24 + r * sq, sq, sq);
      ctx.fillRect(W - 20 - (c + 1) * sq, 24 + r * sq, sq, sq);
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#60a5fa";
  ctx.font = "700 28px ui-monospace, monospace";
  ctx.fillText("START / FINISH  •  TIME ATTACK CIRCUIT", W / 2, 66);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 62px system-ui, -apple-system, sans-serif";
  ctx.fillText("NAUFAL ANANTA // GT-R R34", W / 2, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

function getConcreteTexture(): THREE.CanvasTexture {
  const key = "paddock-concrete-v2";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#111620";
  ctx.fillRect(0, 0, S, S);

  ctx.strokeStyle = "#18202e";
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, S, S);
  ctx.beginPath();
  ctx.moveTo(S / 2, 0);
  ctx.lineTo(S / 2, S);
  ctx.moveTo(0, S / 2);
  ctx.lineTo(S, S / 2);
  ctx.strokeStyle = "rgba(255,255,255,0.025)";
  ctx.lineWidth = 1;
  ctx.stroke();

  for (let i = 0; i < 180; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.16)";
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
  const key = "asphalt-v2";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#171c26";
  ctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 900; i++) {
    const v = 20 + ((i * 29) % 24);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 11})`;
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
  grad.addColorStop(0, "rgba(0,0,0,0.72)");
  grad.addColorStop(0.6, "rgba(0,0,0,0.34)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

function getSmokeTexture(): THREE.CanvasTexture {
  const key = "smoke-puff-v2";
  const cached = textureCache.get(key);
  if (cached) return cached;

  const S = 128;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  grad.addColorStop(0, "rgba(226, 232, 240, 0.55)");
  grad.addColorStop(0.45, "rgba(203, 213, 225, 0.28)");
  grad.addColorStop(1, "rgba(148, 163, 184, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  const tex = new THREE.CanvasTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

/* ============================================================
   STUDIO ENVIRONMENT (Zero-download PMREM reflections for PBR paint)
============================================================ */
function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.78;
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
   MERGED SINGLE-DRAW-CALL CIRCUIT + START GANTRY + SKYLINE HORIZON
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
    const white = new THREE.Color("#e2e8f0");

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

        // Per-segment flat-colored FIA curbs (left & right)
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

        // Dashed center racing line + continuous edge lines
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

    // 4 Sector Checkpoints around spline: u = 0.015 (Finish/CP0), 0.26 (CP1), 0.52 (CP2), 0.77 (CP3)
    const cpU = [0.015, 0.26, 0.52, 0.77];
    const cps = cpU.map((u, idx) => {
      const p = spline.getPointAt(u);
      const t = spline.getTangentAt(u).normalize();
      const yaw = Math.atan2(t.x, t.z);
      return { idx, pos: p, yaw };
    });

    return { roadGeo: rGeo, curbGeo: cGeo, lineGeo: lGeo, checkpoints: cps };
  }, [spline]);

  const finishCp = checkpoints[0];

  return (
    <group>
      {/* Industrial Paddock Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={concreteTex} roughness={0.78} metalness={0.12} />
      </mesh>

      {/* Merged Continuous Asphalt Ribbon (1 draw call) */}
      <mesh geometry={roadGeo} receiveShadow>
        <meshStandardMaterial map={asphaltTex} roughness={0.48} metalness={0.22} />
      </mesh>

      {/* Merged FIA Red/White Rumble Curbs (1 draw call) */}
      <mesh geometry={curbGeo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.5} metalness={0.1} />
      </mesh>

      {/* Merged Racing Lane Markings (1 draw call) */}
      <mesh geometry={lineGeo}>
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>

      {/* Start / Finish Overhead Motorsport Gantry */}
      <group position={[finishCp.pos.x, 0, finishCp.pos.z]} rotation-y={finishCp.yaw}>
        {/* Checkered Start Line Strip */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.023, 0]}>
          <planeGeometry args={[6.4, 0.75]} />
          <meshBasicMaterial color="#f8fafc" transparent opacity={0.88} />
        </mesh>
        {/* Left & Right Truss Columns */}
        {[-4.25, 4.25].map((xOff, k) => (
          <group key={k} position={[xOff, 0, 0]}>
            <mesh position={[0, 2.3, 0]} castShadow>
              <boxGeometry args={[0.32, 4.6, 0.32]} />
              <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[0.65, 0.24, 0.65]} />
              <meshStandardMaterial color="#0f172a" roughness={0.7} />
            </mesh>
          </group>
        ))}
        {/* Overhead Gantry Beam + Banner */}
        <mesh position={[0, 4.35, 0]} castShadow>
          <boxGeometry args={[8.9, 0.95, 0.36]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 4.35, -0.19]} rotation-y={Math.PI}>
          <planeGeometry args={[8.2, 0.86]} />
          <meshBasicMaterial map={gantryTex} toneMapped={false} />
        </mesh>
        <mesh position={[0, 4.35, 0.19]}>
          <planeGeometry args={[8.2, 0.86]} />
          <meshBasicMaterial map={gantryTex} toneMapped={false} />
        </mesh>
      </group>

      {/* Intermediate Sector Checkpoint Beacons (CP 1..3) */}
      {checkpoints.slice(1).map((cp) => {
        const isNext = activeCp === cp.idx;
        const beaconCol = isNext ? "#f59e0b" : "#334155";
        return (
          <group key={cp.idx} position={[cp.pos.x, 0, cp.pos.z]} rotation-y={cp.yaw}>
            {[-4.05, 4.05].map((xOff, k) => (
              <group key={k} position={[xOff, 0, 0]}>
                <mesh position={[0, 1.15, 0]}>
                  <cylinderGeometry args={[0.07, 0.1, 2.3, 8]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
                </mesh>
                <mesh position={[0, 2.35, 0]}>
                  <sphereGeometry args={[isNext ? 0.2 : 0.13, 12, 12]} />
                  <meshBasicMaterial color={beaconCol} />
                </mesh>
              </group>
            ))}
            {isNext && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]}>
                <planeGeometry args={[6.3, 0.26]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.65} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/* ============================================================
   ARCHITECTURAL HORIZON + FLOODLIGHTS + CONES (Instanced / Low Draw Calls)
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
      {/* Distant Architectural Skyline Silhouette (1 draw call) */}
      <instancedMesh ref={towersRef} args={[undefined, undefined, towerData.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0d121c" roughness={0.85} metalness={0.2} />
      </instancedMesh>

      {/* Infield Floodlight Masts */}
      {floodlights.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.13, 6.4, 8]} />
            <meshStandardMaterial color="#1e2636" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[0, 6.45, 0]}>
            <boxGeometry args={[0.9, 0.24, 0.35]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
        </group>
      ))}

      {/* Apex Slalom Cones */}
      {CONE_SPOTS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.28, 0]} castShadow>
            <coneGeometry args={[0.18, 0.56, 10]} />
            <meshStandardMaterial color="#f97316" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <coneGeometry args={[0.125, 0.28, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ============================================================
   INSTANCED TIRE SKIDMARKS & DRIFT SMOKE (2 Draw Calls Total!)
============================================================ */
const SKID_COUNT = 260;
const SMOKE_COUNT = 56;

function DriftEffects({
  carPosRef,
  carRotRef,
  isDriftingRef,
}: {
  carPosRef: React.MutableRefObject<THREE.Vector3>;
  carRotRef: React.MutableRefObject<number>;
  isDriftingRef: React.MutableRefObject<boolean>;
}) {
  const smokeTex = useMemo(() => getSmokeTexture(), []);
  const skidMeshRef = useRef<THREE.InstancedMesh>(null);
  const smokeMeshRef = useRef<THREE.InstancedMesh>(null);

  const skidCursor = useRef(0);
  const skidTimer = useRef(0);
  const smokeCursor = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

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

  useEffect(() => {
    // Initialize all instances underground
    dummy.position.set(0, -20, 0);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    if (skidMeshRef.current) {
      for (let i = 0; i < SKID_COUNT; i++) skidMeshRef.current.setMatrixAt(i, dummy.matrix);
      skidMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (smokeMeshRef.current) {
      for (let i = 0; i < SMOKE_COUNT; i++) smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dummy]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const drifting = isDriftingRef.current;
    const rot = carRotRef.current;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);

    // 1. Lay persistent rubber skidmarks under rear tires at fixed time interval
    skidTimer.current += delta;
    if (drifting && skidTimer.current >= 0.032 && skidMeshRef.current) {
      skidTimer.current = 0;
      for (const side of [-0.78, 0.78]) {
        const localZ = -1.26;
        const wx = carPosRef.current.x + side * cos + localZ * sin;
        const wz = carPosRef.current.z - side * sin + localZ * cos;

        dummy.position.set(wx, 0.022, wz);
        dummy.rotation.set(-Math.PI / 2, 0, -rot);
        dummy.scale.set(0.24, 0.62, 1);
        dummy.updateMatrix();

        skidMeshRef.current.setMatrixAt(skidCursor.current, dummy.matrix);
        skidCursor.current = (skidCursor.current + 1) % SKID_COUNT;
      }
      skidMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Spawn & update instanced tire smoke puffs
    if (drifting) {
      for (const side of [-0.82, 0.82]) {
        const idx = smokeCursor.current;
        smokeCursor.current = (smokeCursor.current + 1) % SMOKE_COUNT;
        const p = smokePool.current[idx];
        const localZ = -1.35;
        p.active = true;
        p.life = 0;
        p.x = carPosRef.current.x + side * cos + localZ * sin + (Math.random() - 0.5) * 0.16;
        p.y = 0.24 + Math.random() * 0.1;
        p.z = carPosRef.current.z - side * sin + localZ * cos + (Math.random() - 0.5) * 0.16;
        p.scale = 0.55;
        p.vx = (Math.random() - 0.5) * 0.7;
        p.vz = (Math.random() - 0.5) * 0.7;
      }
    }

    if (smokeMeshRef.current) {
      let dirty = false;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const p = smokePool.current[i];
        if (!p.active) continue;
        dirty = true;
        p.life += delta * 1.75;
        if (p.life >= 1) {
          p.active = false;
          dummy.position.set(0, -20, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        } else {
          p.x += p.vx * delta;
          p.z += p.vz * delta;
          p.y += delta * 0.75;
          p.scale += delta * 1.65;
          const fadeScale = p.scale * (1 - p.life * 0.35);
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(-Math.PI / 3, 0, i * 0.7);
          dummy.scale.set(fadeScale, fadeScale, fadeScale);
        }
        dummy.updateMatrix();
        smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (dirty) smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={skidMeshRef} args={[undefined, undefined, SKID_COUNT]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#07090e" transparent opacity={0.62} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={smokeMeshRef} args={[undefined, undefined, SMOKE_COUNT]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={smokeTex}
          transparent
          opacity={0.48}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}

/* ============================================================
   SHOWROOM PBR NISSAN SKYLINE GT-R R34 (Full 11-Material Mapping)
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
          color: new THREE.Color("#070b13"),
          metalness: 0.85,
          roughness: 0.06,
          transparent: true,
          opacity: 0.84,
        });

        const clearLens = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color("#dbeafe"),
          metalness: 0.15,
          roughness: 0.05,
          transparent: true,
          opacity: 0.42,
        });

        const carbonTrim = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#11151e"),
          metalness: 0.28,
          roughness: 0.52,
        });

        const chromeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#d8dee9"),
          metalness: 0.94,
          roughness: 0.15,
        });

        const headlightMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color("#e0f2fe"),
          emissive: new THREE.Color("#bae6fd"),
          emissiveIntensity: 2.4,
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

        const mapMaterial = (rawMat: THREE.Material): THREE.Material => {
          const n = (rawMat.name || "").toLowerCase();
          if (n.includes("skyline") || n.includes("blue")) return bodyPaint;
          if (n.includes("windows") || n === "glass.001") return darkGlass;
          if (n.includes("glass")) return clearLens;
          if (n.includes("ligt1")) return headlightMat;
          if (n.includes("ligt2")) return taillightMat;
          if (n.includes("metal")) return chromeMat;
          if (n.includes("black")) return carbonTrim;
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
          }
        });

        paintMatsRef.current = paintMats;
        brakeMatsRef.current = brakeMats;
        cleanGroup.scale.set(0.95, 0.95, 0.95);
        cleanGroup.position.set(0, 0.05, 0);
        setModel(cleanGroup);
      },
      undefined,
      (err) => console.warn("OBJ load failed:", err)
    );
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
      {/* Non-spinning Brembo brake caliper mounted to knuckle */}
      <mesh position={[caliperX, 0.05, -0.09]}>
        <boxGeometry args={[0.045, 0.14, 0.09]} />
        <meshStandardMaterial color="#dc2626" metalness={0.5} roughness={0.3} />
      </mesh>

      <group ref={spinGroupRef}>
        {/* Tire tread */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[radius, radius, 0.235, 24]} />
          <meshStandardMaterial color="#0b0d12" roughness={0.9} metalness={0.08} />
        </mesh>

        {/* Brushed Steel Brake Rotor Disc */}
        <mesh position={[caliperX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.6, radius * 0.6, 0.02, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.28} />
        </mesh>

        {/* Deep Dish Forged Barrel Lip */}
        <mesh position={[rimX, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.73, radius * 0.78, 0.045, 24, 1, true]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.12} />
        </mesh>

        {/* 6-Spoke Volk TE37 Bronze Spokes */}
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

        {/* Center Lock Nut */}
        <mesh position={[rimX * 0.96, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, 0.05, 16]} />
          <meshStandardMaterial color="#181b22" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

function SkylineCar({
  carRef,
  steerRef,
  tiltRef,
  brakingRef,
  boostingRef,
  paintColor,
}: {
  carRef: React.MutableRefObject<{
    pos: THREE.Vector3;
    rot: number;
    speed: number;
  }>;
  steerRef: React.MutableRefObject<number>;
  tiltRef: React.MutableRefObject<{ roll: number; pitch: number }>;
  brakingRef: React.MutableRefObject<boolean>;
  boostingRef: React.MutableRefObject<boolean>;
  paintColor: string;
}) {
  const blobTex = useMemo(() => getBlobTexture(), []);
  const rootGroup = useRef<THREE.Group>(null);
  const chassisGroup = useRef<THREE.Group>(null);
  const brakeMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const brakeLightRef = useRef<THREE.PointLight>(null);
  const exhaustFlameL = useRef<THREE.Mesh>(null);
  const exhaustFlameR = useRef<THREE.Mesh>(null);

  const flSteer = useRef<THREE.Group>(null);
  const frSteer = useRef<THREE.Group>(null);
  const flSpin = useRef<THREE.Group>(null);
  const frSpin = useRef<THREE.Group>(null);
  const rlSpin = useRef<THREE.Group>(null);
  const rrSpin = useRef<THREE.Group>(null);

  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.1, 11);
    return o;
  }, []);

  useEffect(() => {
    if (spotRef.current) spotRef.current.target = spotTarget;
  }, [spotTarget]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const car = carRef.current;

    if (rootGroup.current) {
      rootGroup.current.position.set(car.pos.x, 0.02, car.pos.z);
      rootGroup.current.rotation.y = car.rot;
    }

    if (chassisGroup.current) {
      chassisGroup.current.rotation.z = THREE.MathUtils.damp(
        chassisGroup.current.rotation.z,
        tiltRef.current.roll,
        9,
        delta
      );
      chassisGroup.current.rotation.x = THREE.MathUtils.damp(
        chassisGroup.current.rotation.x,
        tiltRef.current.pitch,
        9,
        delta
      );
    }

    // Dynamic R34 Quad Afterburner Brake Lights
    const targetEmissive = brakingRef.current ? 4.8 : 1.25;
    for (const m of brakeMatsRef.current) {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, targetEmissive, 16, delta);
    }
    if (brakeLightRef.current) {
      brakeLightRef.current.intensity = THREE.MathUtils.damp(
        brakeLightRef.current.intensity,
        brakingRef.current ? 4.2 : 0.45,
        16,
        delta
      );
    }

    // Twin-Turbo Boost Exhaust Backfire Pulse
    const showBoost = boostingRef.current;
    if (exhaustFlameL.current && exhaustFlameR.current) {
      exhaustFlameL.current.visible = showBoost;
      exhaustFlameR.current.visible = showBoost;
      if (showBoost) {
        const flicker = 0.75 + Math.sin(state.clock.elapsedTime * 55) * 0.3;
        exhaustFlameL.current.scale.set(1, flicker, 1);
        exhaustFlameR.current.scale.set(1, flicker, 1);
      }
    }

    const spinDelta = (car.speed * delta) / 0.32;
    if (flSpin.current) flSpin.current.rotation.x += spinDelta;
    if (frSpin.current) frSpin.current.rotation.x += spinDelta;
    if (rlSpin.current) rlSpin.current.rotation.x += spinDelta;
    if (rrSpin.current) rrSpin.current.rotation.x += spinDelta;

    if (flSteer.current) flSteer.current.rotation.y = steerRef.current;
    if (frSteer.current) frSteer.current.rotation.y = steerRef.current;
  });

  return (
    <group ref={rootGroup}>
      <group ref={chassisGroup}>
        <RealSkylineModel paintColor={paintColor} brakeMatsRef={brakeMatsRef} />

        {/* Xenon Headlight Beam */}
        <spotLight
          ref={spotRef}
          position={[0, 0.65, 1.7]}
          angle={0.5}
          penumbra={0.55}
          intensity={36}
          distance={25}
          decay={1.4}
          color="#e0f2fe"
        />
        <primitive object={spotTarget} />

        {/* Rear Taillight Ground Spill */}
        <pointLight
          ref={brakeLightRef}
          position={[0, 0.55, -2.35]}
          color="#ef4444"
          intensity={0.5}
          distance={5.5}
          decay={1.8}
        />

        {/* RB26 Twin-Turbo Boost Flames */}
        {[-0.48, 0.48].map((xOff, idx) => (
          <mesh
            key={idx}
            ref={idx === 0 ? exhaustFlameL : exhaustFlameR}
            position={[xOff, 0.25, -2.36]}
            rotation={[-Math.PI / 2, 0, 0]}
            visible={false}
          >
            <coneGeometry args={[0.085, 0.42, 8]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.88} toneMapped={false} />
          </mesh>
        ))}
      </group>

      <Wheel position={[-0.82, 0.32, 1.34]} steerGroupRef={flSteer} spinGroupRef={flSpin} radius={0.32} isLeft={true} />
      <Wheel position={[0.82, 0.32, 1.34]} steerGroupRef={frSteer} spinGroupRef={frSpin} radius={0.32} isLeft={false} />
      <Wheel position={[-0.82, 0.32, -1.26]} spinGroupRef={rlSpin} radius={0.32} isLeft={true} />
      <Wheel position={[0.82, 0.32, -1.26]} spinGroupRef={rrSpin} radius={0.32} isLeft={false} />

      {/* Ground Contact Ambient Occlusion Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <planeGeometry args={[2.25, 4.5]} />
        <meshBasicMaterial map={blobTex} transparent depthWrite={false} opacity={0.9} />
      </mesh>
    </group>
  );
}

/* ============================================================
   TRACKSIDE PIT-BAY BILLBOARD (Reactive proximity glow)
============================================================ */
function LandmarkBillboard({
  landmark,
  isNearby,
}: {
  landmark: LandmarkData;
  isNearby: boolean;
}) {
  const labelTex = useMemo(() => getLabelTexture(landmark), [landmark]);
  const ringRef = useRef<THREE.Mesh>(null);

  const faceRotation = useMemo(() => {
    const dx = landmark.faceTarget[0] - landmark.position[0];
    const dz = landmark.faceTarget[1] - landmark.position[2];
    return Math.atan2(dx, dz);
  }, [landmark]);

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * (isNearby ? 1.8 : 0.45);
    }
  });

  return (
    <group position={landmark.position} rotation-y={faceRotation}>
      {/* Interactive Pit-Bay Parking Zone Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 2.2]}>
        <ringGeometry args={[1.85, 2.15, 36]} />
        <meshBasicMaterial color={landmark.color} transparent opacity={isNearby ? 0.95 : 0.38} />
      </mesh>
      {isNearby && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 2.2]}>
          <circleGeometry args={[1.85, 36]} />
          <meshBasicMaterial color={landmark.color} transparent opacity={0.14} />
        </mesh>
      )}

      {/* Steel Support Columns */}
      {[-1.55, 1.55].map((xOff, i) => (
        <mesh key={i} position={[xOff, 0.8, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 1.6, 10]} />
          <meshStandardMaterial color="#1e2636" metalness={0.65} roughness={0.35} />
        </mesh>
      ))}

      {/* Billboard Housing */}
      <mesh position={[0, 2.0, 0]} castShadow>
        <boxGeometry args={[3.6, 1.84, 0.16]} />
        <meshStandardMaterial
          color={isNearby ? "#172033" : "#0e121b"}
          roughness={0.4}
          metalness={0.55}
        />
      </mesh>

      {/* High-Contrast Front Display */}
      <mesh position={[0, 2.0, 0.088]}>
        <planeGeometry args={[3.44, 1.68]} />
        <meshBasicMaterial map={labelTex} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.0, -0.088]} rotation-y={Math.PI}>
        <planeGeometry args={[3.44, 1.68]} />
        <meshBasicMaterial color="#090c12" />
      </mesh>
    </group>
  );
}

/* ============================================================
   WORLD SIMULATION — Arcade-Drift Slip Physics, Lap Timer & Checkpoints
============================================================ */
export type MobileControls = {
  gas: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  boost: boolean;
};

function World({
  onActiveLandmark,
  activeLandmarkId,
  mobileControls,
  resetSignal,
  paintColor,
}: {
  onActiveLandmark: (landmark: LandmarkData | null) => void;
  activeLandmarkId: string | null;
  mobileControls: MobileControls;
  resetSignal: number;
  paintColor: string;
}) {
  const camera = useThree((s) => s.camera);
  const trackSpline = useMemo(() => createTrackSpline(), []);

  const checkpointPositions = useMemo(() => {
    return [0.015, 0.26, 0.52, 0.77].map((u) => trackSpline.getPointAt(u));
  }, [trackSpline]);

  const carState = useRef({
    pos: new THREE.Vector3(...START_POS),
    rot: START_ROT,
    speed: 0,
  });
  const vel = useRef({ x: 0, z: 0 });
  const steerAngle = useRef(0);
  const tilt = useRef({ roll: 0, pitch: 0 });
  const isDriftingRef = useRef(false);
  const brakingRef = useRef(false);
  const boostingRef = useRef(false);
  const boostFuel = useRef(100);

  const keys = useRef(new Set<string>());
  const nearbyId = useRef<string | null>(null);
  const camAnchor = useMemo(() => new THREE.Vector3(), []);
  const carPosExport = useRef(carState.current.pos);
  const carRotExport = useRef(START_ROT);

  // Time-Attack & Drift Telemetry Refs
  const [activeCpState, setActiveCpState] = useState(0); // 0 = waiting to cross Start/Finish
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
    carState.current.pos.set(...START_POS);
    carState.current.rot = START_ROT;
    carState.current.speed = 0;
    vel.current.x = 0;
    vel.current.z = 0;
    steerAngle.current = 0;
    isDriftingRef.current = false;
    lapRunningRef.current = false;
    nextCpRef.current = 0;
    setActiveCpState(0);
    currentDriftPtsRef.current = 0;
    const lapEl = document.getElementById("hud-lap-time");
    if (lapEl) lapEl.textContent = "00:00.00";
    const cpEl = document.getElementById("hud-cp-val");
    if (cpEl) cpEl.textContent = "START";
  }, []);

  useEffect(() => {
    if (resetSignal > 0) resetCarToGrid();
  }, [resetSignal, resetCarToGrid]);

  // Manual Camera Orbit Drag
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
    if (sunRef.current) sunRef.current.target = sunTarget;
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        // Only prevent default arrow/space scroll if user is near top of page (inside arena)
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
          const sec = document.querySelector(target.href);
          sec?.scrollIntoView({ behavior: "smooth" });
        }
      }
      keys.current.add(k);
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    window.addEventListener("keydown", down, { passive: false });
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [sunTarget, resetCarToGrid]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const car = carState.current;

    // Return orbit angle gently back behind car when driving & not dragging
    if (!isDragging.current && Math.abs(orbitAngle.current) > 0.001 && Math.abs(car.speed) > 1.5) {
      orbitAngle.current = THREE.MathUtils.damp(orbitAngle.current, 0, 3.2, delta);
    }

    /* ---- Inputs ---- */
    const gas = keys.current.has("w") || keys.current.has("arrowup") || mobileControls.gas;
    const rev = keys.current.has("s") || keys.current.has("arrowdown") || mobileControls.brake;
    const left = keys.current.has("a") || keys.current.has("arrowleft") || mobileControls.left;
    const right = keys.current.has("d") || keys.current.has("arrowright") || mobileControls.right;
    const handbrake = keys.current.has(" ") || mobileControls.handbrake;
    const wantBoost = keys.current.has("shift") || mobileControls.boost;

    /* ---- Boost Fuel Management ---- */
    const isBoosting = wantBoost && gas && boostFuel.current > 4;
    boostingRef.current = isBoosting;
    if (isBoosting) {
      boostFuel.current = Math.max(0, boostFuel.current - 34 * delta);
    } else {
      boostFuel.current = Math.min(100, boostFuel.current + 16 * delta);
    }

    /* ---- Forward & Lateral Velocity Decomposition (True 2D Slip Model) ---- */
    const fx = Math.sin(car.rot);
    const fz = Math.cos(car.rot);
    const rx = Math.cos(car.rot);
    const rz = -Math.sin(car.rot);

    let vFwd = vel.current.x * fx + vel.current.z * fz;
    let vLat = vel.current.x * rx + vel.current.z * rz;

    const topSpeed = isBoosting ? BOOST_MAX_SPEED : MAX_SPEED;
    const accelRate = isBoosting ? 16.5 : 10.8;
    const brakeRate = 19.0;
    const rollingDrag = 3.2;

    if (gas) {
      vFwd = Math.min(topSpeed, vFwd + accelRate * delta);
    } else if (rev) {
      if (vFwd > 0.8) {
        vFwd = Math.max(0, vFwd - brakeRate * delta);
      } else {
        vFwd = Math.max(-6.2, vFwd - 8.5 * delta);
      }
    } else {
      if (vFwd > 0) vFwd = Math.max(0, vFwd - rollingDrag * delta);
      else if (vFwd < 0) vFwd = Math.min(0, vFwd + rollingDrag * delta);
    }

    if (handbrake) {
      vFwd = THREE.MathUtils.damp(vFwd, 0, 2.2, delta);
    }

    brakingRef.current = handbrake || (rev && vFwd > 0.3);

    /* ---- Speed-Sensitive Steering & Counter-Steer ---- */
    const maxSteer = 0.5;
    const targetSteer = left ? maxSteer : right ? -maxSteer : 0;
    steerAngle.current = THREE.MathUtils.damp(steerAngle.current, targetSteer, 11.5, delta);

    const absFwd = Math.abs(vFwd);
    const steerAuthority = Math.min(absFwd / 3.2, 1.0) * (1.0 - Math.min(absFwd / 42, 0.28));
    const dir = vFwd >= -0.1 ? 1 : -1;
    const yawBoost = handbrake && absFwd > 3.5 ? 1.32 : 1.0;
    car.rot += steerAngle.current * 2.55 * steerAuthority * yawBoost * dir * delta;

    /* ---- Lateral Grip vs Drift Transition ---- */
    const highSpeedCut = absFwd > 7.5 && Math.abs(steerAngle.current) > 0.34;
    const latGrip = handbrake ? 1.75 : highSpeedCut ? 3.9 : 10.5;
    vLat = THREE.MathUtils.damp(vLat, 0, latGrip, delta);

    // Reconstruct world velocity from new car heading
    const nfx = Math.sin(car.rot);
    const nfz = Math.cos(car.rot);
    const nrx = Math.cos(car.rot);
    const nrz = -Math.sin(car.rot);

    vel.current.x = nfx * vFwd + nrx * vLat;
    vel.current.z = nfz * vFwd + nrz * vLat;

    car.pos.x += vel.current.x * delta;
    car.pos.z += vel.current.z * delta;

    const totalSpeed = Math.hypot(vel.current.x, vel.current.z);
    const slipSpeed = Math.abs(vLat);

    // REAL drift condition: zero smoke when parked or crawling!
    const realDrift =
      totalSpeed > 4.0 && (slipSpeed > 1.85 || (handbrake && totalSpeed > 4.5));
    isDriftingRef.current = realDrift;

    /* ---- Drift Score Accumulation ---- */
    if (realDrift) {
      currentDriftPtsRef.current += (slipSpeed * 18 + totalSpeed * 4) * delta;
    } else if (currentDriftPtsRef.current > 0) {
      if (currentDriftPtsRef.current >= 25) {
        totalDriftScoreRef.current += Math.round(currentDriftPtsRef.current);
      }
      currentDriftPtsRef.current = 0;
    }

    /* ---- Obstacle & Wall Collisions ---- */
    let collidedHard = false;
    for (const ob of OBSTACLES) {
      const dx = car.pos.x - ob.x;
      const dz = car.pos.z - ob.z;
      const minDist = ob.r + CAR_R;
      const d2 = dx * dx + dz * dz;
      if (d2 < minDist * minDist && d2 > 1e-8) {
        const d = Math.sqrt(d2);
        const nx = dx / d;
        const nz = dz / d;
        car.pos.x = ob.x + nx * minDist;
        car.pos.z = ob.z + nz * minDist;
        const vInNormal = vel.current.x * nx + vel.current.z * nz;
        if (vInNormal < 0) {
          const bounce = ob.bouncy ? 0.45 : 0.2;
          vel.current.x -= (1 + bounce) * vInNormal * nx;
          vel.current.z -= (1 + bounce) * vInNormal * nz;
          vFwd *= ob.bouncy ? 0.72 : 0.42;
          if (!ob.bouncy) collidedHard = true;
        }
      }
    }

    if (Math.abs(car.pos.x) > BOUND) {
      const n = Math.sign(car.pos.x);
      car.pos.x = n * BOUND;
      if (vel.current.x * n > 0) vel.current.x *= -0.35;
      vFwd *= 0.6;
      collidedHard = true;
    }
    if (Math.abs(car.pos.z) > BOUND) {
      const n = Math.sign(car.pos.z);
      car.pos.z = n * BOUND;
      if (vel.current.z * n > 0) vel.current.z *= -0.35;
      vFwd *= 0.6;
      collidedHard = true;
    }

    if (collidedHard) {
      // Cancel unbanked drift combo on hard wall/pillar crash
      currentDriftPtsRef.current = 0;
    }

    car.speed = vFwd;
    carPosExport.current.copy(car.pos);
    carRotExport.current = car.rot;

    /* ---- Suspension Body Roll & Pitch ---- */
    tilt.current.roll = THREE.MathUtils.clamp(-vLat * 0.028 - steerAngle.current * (vFwd / MAX_SPEED) * 0.14, -0.14, 0.14);
    const pitchTarget = brakingRef.current ? 0.045 : isBoosting ? -0.055 : -vFwd * 0.004;
    tilt.current.pitch = THREE.MathUtils.clamp(pitchTarget, -0.08, 0.08);

    /* ---- Time-Attack Checkpoint & Lap Detection ---- */
    const targetCpIdx = nextCpRef.current;
    const cpPos = checkpointPositions[targetCpIdx];
    const distToCp = Math.hypot(car.pos.x - cpPos.x, car.pos.z - cpPos.z);

    if (distToCp < 6.8) {
      if (targetCpIdx === 0) {
        const now = performance.now();
        if (lapRunningRef.current) {
          const lapMs = now - lapStartMsRef.current;
          if (lapMs > 6000) {
            if (bestLapMsRef.current === null || lapMs < bestLapMsRef.current) {
              bestLapMsRef.current = lapMs;
              const bestEl = document.getElementById("hud-best-lap");
              if (bestEl) bestEl.textContent = formatLapTime(lapMs);
              try {
                window.localStorage.setItem("r34_best_lap_ms", String(Math.round(lapMs)));
              } catch {}
            }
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

    /* ---- Zero-Rerender Direct DOM Telemetry HUD ---- */
    if (lapRunningRef.current) {
      const elapsed = performance.now() - lapStartMsRef.current;
      const lapEl = document.getElementById("hud-lap-time");
      if (lapEl) lapEl.textContent = formatLapTime(elapsed);
    }

    const kmh = Math.round(totalSpeed * 7.4);
    const gear =
      vFwd < -0.4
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

    const boostPct = Math.round(boostFuel.current);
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

    /* ---- Dynamic Chase Camera ---- */
    const camDist = 6.9 + (totalSpeed / BOOST_MAX_SPEED) * 2.1;
    const camAngle = car.rot + orbitAngle.current;
    const camX = Math.sin(camAngle);
    const camZ = Math.cos(camAngle);

    camAnchor.set(
      car.pos.x - camX * camDist,
      3.85 + (totalSpeed / BOOST_MAX_SPEED) * 0.55,
      car.pos.z - camZ * camDist
    );
    camera.position.x = THREE.MathUtils.damp(camera.position.x, camAnchor.x, 9.0, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camAnchor.y, 9.0, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camAnchor.z, 9.0, delta);
    camera.lookAt(car.pos.x + nfx * 1.8, 0.95, car.pos.z + nfz * 1.8);

    /* ---- Crisp Car-Following Directional Shadow Light ---- */
    if (sunRef.current) {
      sunRef.current.position.set(car.pos.x + 9, 16, car.pos.z + 7);
      sunTarget.position.set(car.pos.x, 0, car.pos.z);
      sunTarget.updateMatrixWorld();
    }

    /* ---- Trackside Pit-Bay Proximity Detection ---- */
    let closest: LandmarkData | null = null;
    let minD = 6.8;
    for (const lm of landmarks) {
      const d = Math.hypot(car.pos.x - lm.position[0], car.pos.z - lm.position[2]);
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
      <color attach="background" args={["#0a0e17"]} />
      <fog attach="fog" args={["#0a0e17", 36, 88]} />
      <StudioEnvironment />

      <hemisphereLight args={["#cbd5e1", "#1e293b", 0.75]} />
      <directionalLight
        ref={sunRef}
        position={[12, 22, 8]}
        intensity={2.4}
        color="#f8fafc"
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
      <ambientLight intensity={0.28} color="#94a3b8" />

      <MergedCircuit spline={trackSpline} activeCp={activeCpState} />
      <ArenaPerimeter />
      <DriftEffects
        carPosRef={carPosExport}
        carRotRef={carRotExport}
        isDriftingRef={isDriftingRef}
      />

      {landmarks.map((lm) => (
        <LandmarkBillboard
          key={lm.id}
          landmark={lm}
          isNearby={activeLandmarkId === lm.id}
        />
      ))}

      <SkylineCar
        carRef={carState}
        steerRef={steerAngle}
        tiltRef={tilt}
        brakingRef={brakingRef}
        boostingRef={boostingRef}
        paintColor={paintColor}
      />
    </>
  );
}

/* ============================================================
   HERO WRAPPER — Auto-Pause Canvas, Telemetry HUD & Mobile Touch Controls
============================================================ */
function WorldHero({ isInView }: { isInView: boolean }) {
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
        />
      </Canvas>

      {/* Top Editorial & Telemetry HUD (positioned cleanly below floating Navbar) */}
      <div className="pointer-events-none absolute inset-x-0 top-16 z-20 mx-auto flex max-w-7xl flex-col items-stretch gap-2 px-3 pt-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-4 sm:pt-3 md:top-20 md:px-10">
        {/* Left Identity Plaque */}
        <div className="hud-glass pointer-events-auto w-full rounded-2xl p-3 sm:max-w-[270px] md:max-w-xs md:p-4">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--signal-emerald)]" />
            <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--ink-secondary)]">
              GT-R R34 // TEST CIRCUIT
            </span>
          </div>
          <h1 className="mt-1 text-base font-bold leading-tight tracking-tight text-[var(--ink-primary)] sm:mt-1.5 sm:text-lg md:text-xl">
            Naufal Ananta, S.Kom.
          </h1>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)] sm:text-xs">
            Backend &amp; Full-Stack Engineer &middot; IEEE Xplore Author
          </p>

          {/* OEM Paint Swatcher + Reset + Skip */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 sm:mt-3 sm:pt-2.5">
            <div className="flex items-center gap-1.5" role="group" aria-label="Car paint color">
              {PAINT_SWATCHES.map((sw, idx) => (
                <button
                  key={sw.name}
                  type="button"
                  title={sw.name}
                  aria-label={`Paint: ${sw.name}`}
                  onClick={() => setPaintIdx(idx)}
                  className={`h-4 w-4 rounded-full border transition-transform ${
                    paintIdx === idx
                      ? "scale-115 border-white ring-2 ring-white/30"
                      : "border-white/25 opacity-75 hover:opacity-100"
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
                className="font-mono-tech inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>RESET</span>
              </button>
              <a
                href="#about"
                className="font-mono-tech inline-flex items-center gap-0.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-[var(--accent-bright)]"
              >
                <span>PORTFOLIO</span>
                <ChevronDown className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Right Time-Attack & Drift Telemetry Cluster */}
        <div className="hud-glass flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2 sm:w-auto sm:flex-col sm:items-stretch sm:gap-2 sm:p-3 sm:text-right md:p-4">
          <div className="flex items-center gap-3 sm:justify-end sm:gap-4">
            <div>
              <div className="font-mono-tech flex items-center gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)] sm:justify-end sm:text-[10px]">
                <Gauge className="h-3 w-3 text-[var(--accent-bright)]" />
                <span>LAP</span>
              </div>
              <div id="hud-lap-time" className="font-mono-tech text-xs font-bold text-white sm:text-sm md:text-base">
                00:00.00
              </div>
            </div>

            <div className="h-6 w-px bg-[var(--border-subtle)] sm:h-7" />

            <div>
              <div className="font-mono-tech flex items-center gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)] sm:justify-end sm:text-[10px]">
                <Trophy className="h-3 w-3 text-[var(--signal-amber)]" />
                <span>BEST</span>
              </div>
              <div id="hud-best-lap" className="font-mono-tech text-xs font-bold text-[var(--signal-amber)] sm:text-sm md:text-base">
                --:--.--
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:justify-between sm:gap-4 sm:border-t sm:border-[var(--border-subtle)] sm:pt-2">
            <div className="text-left">
              <span className="font-mono-tech block text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                SECTOR
              </span>
              <span id="hud-cp-val" className="font-mono-tech text-[11px] font-semibold text-[var(--ink-secondary)] sm:text-xs">
                START
              </span>
            </div>

            <div className="text-right">
              <span className="font-mono-tech flex items-center justify-end gap-1 text-[9px] uppercase tracking-wider text-[var(--ink-muted)]">
                <Flame className="h-2.5 w-2.5 text-orange-400" />
                <span>DRIFT</span>
              </span>
              <span id="hud-drift-val" className="font-mono-tech text-[11px] font-bold text-white sm:text-xs">
                0
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Drift Combo Floating Pill */}
      <div className="pointer-events-none absolute inset-x-0 top-56 z-20 flex justify-center sm:top-44 md:top-24">
        <div
          id="hud-drift-live"
          style={{ opacity: 0 }}
          className="font-mono-tech rounded-full border border-amber-500/40 bg-amber-500/15 px-4 py-1 text-xs font-bold tracking-wider text-amber-300 backdrop-blur-md transition-opacity duration-200"
        >
          DRIFT +0
        </div>
      </div>

      {/* Desktop Bottom-Right Digital Tachometer & Controls Legend */}
      <div className="pointer-events-none absolute bottom-6 right-8 z-20 hidden items-end gap-4 md:flex">
        <div className="hud-glass rounded-2xl px-4 py-3 text-right">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            WASD / ARROWS &middot; [SPACE] DRIFT &middot; [SHIFT] BOOST &middot; [R] RESET
          </div>
          <div className="mt-2 flex items-center justify-end gap-3">
            {/* Boost Gauge */}
            <div className="w-28">
              <div className="font-mono-tech mb-1 flex items-center justify-between text-[9px] uppercase text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <Zap className="h-2.5 w-2.5 text-[var(--accent-bright)]" /> TURBO
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  id="hud-boost-bar"
                  className="h-full bg-[var(--accent-bright)] transition-[width] duration-75"
                  style={{ width: "100%" }}
                />
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--border-subtle)]" />

            {/* Gear Indicator */}
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white/[0.04]">
              <span id="hud-gear-val" className="font-mono-tech text-base font-bold text-[var(--accent-bright)]">
                N
              </span>
            </div>

            {/* Digital Speed */}
            <div className="flex items-baseline gap-1">
              <span id="hud-speed-val" className="font-mono-tech text-2xl font-bold tracking-tight text-white">
                000
              </span>
              <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">KM/H</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trackside Pit-Bay Proximity Card */}
      {activeLandmark && (
        <div className="hud-glass absolute inset-x-4 bottom-24 z-30 mx-auto max-w-sm rounded-2xl p-4 shadow-2xl md:bottom-6 md:left-8 md:right-auto md:mx-0 md:w-88">
          <div className="flex items-center justify-between">
            <span
              className="font-mono-tech text-[10px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: activeLandmark.color }}
            >
              PIT BAY {activeLandmark.index} // {activeLandmark.label}
            </span>
            <span className="font-mono-tech rounded border border-[var(--border-subtle)] bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-[var(--ink-secondary)]">
              [ENTER]
            </span>
          </div>
          <h3 className="mt-1.5 text-base font-bold text-white">{activeLandmark.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {activeLandmark.description}
          </p>
          <a
            href={activeLandmark.href}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-[#0a0c10] transition-transform hover:bg-white active:scale-[0.98]"
          >
            <span>Open Section</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        </div>
      )}

      {/* Mobile Touch Controls (>= 52px targets, Drift + Boost + Gas/Brake) */}
      <div className="absolute inset-x-3 bottom-3 z-20 flex items-end justify-between md:hidden">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => handleTouch("left", true)}
            onPointerUp={() => handleTouch("left", false)}
            onPointerCancel={() => handleTouch("left", false)}
            onPointerLeave={() => handleTouch("left", false)}
            className="hud-glass flex h-14 w-14 items-center justify-center rounded-2xl active:bg-white/20"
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
            className="hud-glass flex h-14 w-14 items-center justify-center rounded-2xl active:bg-white/20"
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
              className="hud-glass font-mono-tech flex h-10 px-3 items-center justify-center rounded-xl border-sky-500/40 text-[10px] font-bold tracking-wider text-sky-300 active:bg-sky-500/30"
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
              className="hud-glass font-mono-tech flex h-12 px-3 items-center justify-center rounded-xl border-amber-500/40 text-[10px] font-bold tracking-wider text-amber-300 active:bg-amber-500/30"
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
            className="hud-glass flex h-14 w-13 items-center justify-center rounded-2xl active:bg-red-500/30"
            aria-label="Brake or Reverse"
          >
            <ArrowDown className="h-5 w-5 text-neutral-300" />
          </button>
          <button
            type="button"
            onPointerDown={() => handleTouch("gas", true)}
            onPointerUp={() => handleTouch("gas", false)}
            onPointerCancel={() => handleTouch("gas", false)}
            onPointerLeave={() => handleTouch("gas", false)}
            className="hud-glass flex h-16 w-14 items-center justify-center rounded-2xl border-[var(--accent)] bg-[var(--accent)]/30 active:bg-[var(--accent)]"
            aria-label="Accelerate"
          >
            <ArrowUp className="h-6 w-6 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   STATIC EDITORIAL FALLBACK (When browser WebGL is unavailable)
============================================================ */
function StaticFallback() {
  return (
    <div className="tech-grid-bg absolute inset-0 flex flex-col justify-center bg-[var(--paper)] px-6 md:px-16">
      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <span className="eyebrow">SOFTWARE ENGINEER // BACKEND &amp; FULL-STACK</span>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.05] tracking-tight text-white md:text-7xl">
          Naufal Ananta, S.Kom.
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] md:text-lg">
          IEEE Xplore published researcher and software engineer building high-throughput
          backend systems, multi-role POS platforms, and distributed microservices.
        </p>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {landmarks.map((lm) => (
            <a
              key={lm.id}
              href={lm.href}
              className="panel group rounded-xl p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
            >
              <span className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                {lm.index}
              </span>
              <div className="mt-1 text-sm font-semibold text-white group-hover:text-[var(--accent-bright)]">
                {lm.title}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   EXPORT WITH VIEWPORT AUTO-PAUSE OBSERVER
============================================================ */
export function WorldExperience() {
  const sectionRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);
  const [supported, setSupported] = useState(false);
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMounted(true);
      setSupported(hasWebGL());
    }, 40);
    return () => window.clearTimeout(timer);
  }, []);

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

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative h-[100dvh] min-h-[600px] w-full overflow-hidden bg-[var(--paper)]"
    >
      {!mounted ? (
        <div className="absolute inset-0 bg-[var(--paper)]" />
      ) : supported ? (
        <WorldHero isInView={isInView} />
      ) : (
        <StaticFallback />
      )}
    </section>
  );
}
