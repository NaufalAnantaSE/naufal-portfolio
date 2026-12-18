"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowDown, FileText } from "lucide-react";
import { heroCopy } from "@/lib/copy";
import { socials } from "@/lib/data";
import { useSmoothScroll } from "@/components/providers/SmoothScrollProvider";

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

function clamp(v: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function hash01(seed: number) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

type BladeSpec = {
  length: number;
  baseW: number;
  sori: number;
  yokoteU: number;
};

/* Authentic torii-zori centerline curvature (upward arc in canvas coordinates) */
function spineCenterY(u: number, spec: BladeSpec): number {
  if (u >= 0) {
    return -spec.sori * (u * u * 0.78 + Math.sin(u * Math.PI * 0.5) * 0.22);
  }
  return -spec.sori * (u * u * 0.52 - u * 0.08);
}

/* Tangent slope dy/dx along blade curve at parameter u */
function spineTangentAngle(u: number, spec: BladeSpec): number {
  const eps = 0.004;
  const u0 = clamp(u - eps, 0, 1);
  const u1 = clamp(u + eps, 0, 1);
  const dx = (u1 - u0) * spec.length;
  const dy = spineCenterY(u1, spec) - spineCenterY(u0, spec);
  return Math.atan2(dy, dx || 1);
}

/* Distal width taper from motohaba (base) to sakihaba (yokote) */
function bladeBodyWidth(u: number, spec: BladeSpec): number {
  const cu = clamp(u, 0, spec.yokoteU);
  return spec.baseW * (1 - 0.23 * (cu / spec.yokoteU));
}

/* Evaluate mune (spine), shinogi (ridge), hamon (temper line), and ha (edge) at u in [0, 1] */
function sampleBlade(u: number, spec: BladeSpec) {
  const x = u * spec.length;
  const cy = spineCenterY(u, spec);

  if (u <= spec.yokoteU) {
    const w = bladeBodyWidth(u, spec);
    const muneY = cy - w * 0.42;
    const shinogiY = cy - w * 0.14;
    const haY = cy + w * 0.58;
    const wave =
      0.065 * Math.sin(u * 40 + 0.4) +
      0.036 * Math.sin(u * 89 + 1.7) +
      0.02 * Math.cos(u * 147 - 0.5);
    const hamonY = cy + w * (0.27 + wave);
    return { x, muneY, shinogiY, hamonY, haY };
  }

  const kt = clamp((u - spec.yokoteU) / (1 - spec.yokoteU), 0, 1);
  const ykW = bladeBodyWidth(spec.yokoteU, spec);
  const muneY = cy - ykW * lerp(0.42, 0.26, kt);
  const tipY = spineCenterY(1, spec) - ykW * 0.26;
  const fukuraStartY = spineCenterY(spec.yokoteU, spec) + ykW * 0.58;
  const haY = lerp(fukuraStartY, tipY, Math.pow(kt, 1.55));
  const shinogiStartY = spineCenterY(spec.yokoteU, spec) - ykW * 0.14;
  const shinogiY = lerp(shinogiStartY, tipY, kt);
  const hamonY = lerp(
    spineCenterY(spec.yokoteU, spec) + ykW * 0.28,
    tipY + 0.8,
    Math.pow(kt, 1.32)
  );
  return { x, muneY, shinogiY, hamonY, haY };
}

/* Forged gold-yellow & dark-orange anamorphic glint catchpoint */
function drawForgeGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);

  const rad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.48);
  rad.addColorStop(0, `rgba(254, 249, 195, ${0.95 * alpha})`);
  rad.addColorStop(0.32, `rgba(250, 204, 21, ${0.42 * alpha})`);
  rad.addColorStop(0.65, `rgba(234, 88, 12, ${0.18 * alpha})`);
  rad.addColorStop(1, "rgba(194, 65, 12, 0)");
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
  ctx.fill();

  const hGrad = ctx.createLinearGradient(-radius, 0, radius, 0);
  hGrad.addColorStop(0, "rgba(234, 88, 12, 0)");
  hGrad.addColorStop(0.32, `rgba(250, 204, 21, ${0.65 * alpha})`);
  hGrad.addColorStop(0.5, `rgba(255, 251, 235, ${0.98 * alpha})`);
  hGrad.addColorStop(0.68, `rgba(250, 204, 21, ${0.65 * alpha})`);
  hGrad.addColorStop(1, "rgba(234, 88, 12, 0)");
  ctx.strokeStyle = hGrad;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-radius, 0);
  ctx.lineTo(radius, 0);
  ctx.stroke();

  const vGrad = ctx.createLinearGradient(0, -radius * 0.52, 0, radius * 0.52);
  vGrad.addColorStop(0, "rgba(234, 88, 12, 0)");
  vGrad.addColorStop(0.5, `rgba(254, 240, 138, ${0.8 * alpha})`);
  vGrad.addColorStop(1, "rgba(234, 88, 12, 0)");
  ctx.strokeStyle = vGrad;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.52);
  ctx.lineTo(0, radius * 0.52);
  ctx.stroke();

  ctx.restore();
}

/* Draw Twilight-Forge steel blade (deep violet shinogi-ji, warm forged ji, fiery gold-orange hamon) */
function drawForgedBlade(
  ctx: CanvasRenderingContext2D,
  spec: BladeSpec,
  glintU: number,
  detailAlpha: number,
  clipMaxX: number | null
) {
  const N = 84;
  const pts: ReturnType<typeof sampleBlade>[] = [];
  for (let i = 0; i <= N; i++) {
    pts.push(sampleBlade(i / N, spec));
  }
  const ykIdx = Math.round(spec.yokoteU * N);
  const yk = sampleBlade(spec.yokoteU, spec);
  const tip = pts[N];
  const gX = glintU * spec.length;
  const gSpread = spec.length * 0.24;

  ctx.save();

  // Physical occlusion clip: sheathed steel remains strictly inside the Saya
  if (clipMaxX !== null) {
    ctx.beginPath();
    ctx.rect(
      -spec.length * 0.2,
      -spec.sori - spec.baseW * 4,
      clipMaxX + spec.length * 0.2,
      spec.sori + spec.baseW * 8
    );
    ctx.clip();
  }

  // Deep twilight shadow beneath blade
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].muneY + 10);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].muneY + 10);
  for (let i = N; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].haY + 14);
  ctx.closePath();
  ctx.fillStyle = "rgba(5, 2, 10, 0.62)";
  ctx.filter = "blur(10px)";
  ctx.fill();
  ctx.restore();

  // 1) SHINOGI-JI (Upper burnished flat reflecting deep twilight purple steel)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].muneY);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].muneY);
  for (let i = N; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].shinogiY);
  ctx.closePath();

  const upperGrad = ctx.createLinearGradient(0, -spec.sori - spec.baseW, spec.length, spec.baseW);
  const gStop = clamp(glintU, 0.08, 0.92);
  upperGrad.addColorStop(0, "#170d28");
  upperGrad.addColorStop(clamp(gStop - 0.16, 0.02, 0.96), "#3b1d63");
  upperGrad.addColorStop(gStop, "#b896f2");
  upperGrad.addColorStop(clamp(gStop + 0.14, 0.04, 0.98), "#261242");
  upperGrad.addColorStop(1, "#140a24");
  ctx.fillStyle = upperGrad;
  ctx.fill();

  // Recessed Bo-Hi (fuller groove) along upper flat
  ctx.save();
  ctx.beginPath();
  const hiStart = Math.floor(N * 0.03);
  const hiEnd = Math.floor(N * 0.79);
  for (let i = hiStart; i <= hiEnd; i++) {
    const p = pts[i];
    const y = lerp(p.muneY, p.shinogiY, 0.34);
    if (i === hiStart) ctx.moveTo(p.x, y);
    else ctx.lineTo(p.x, y);
  }
  for (let i = hiEnd; i >= hiStart; i--) {
    const p = pts[i];
    const y = lerp(p.muneY, p.shinogiY, 0.72);
    ctx.lineTo(p.x, y);
  }
  ctx.closePath();
  ctx.fillStyle = "rgba(9, 4, 18, 0.64)";
  ctx.fill();
  ctx.strokeStyle = "rgba(192, 132, 252, 0.24)";
  ctx.lineWidth = 0.65;
  ctx.stroke();
  ctx.restore();

  // 2) JI (Lower blade bevel: smoked violet-steel warming to burnt orange & forged gold edge)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].shinogiY);
  for (let i = 1; i <= ykIdx; i++) ctx.lineTo(pts[i].x, pts[i].shinogiY);
  ctx.lineTo(yk.x, yk.shinogiY);
  ctx.lineTo(yk.x, yk.haY);
  for (let i = ykIdx; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].haY);
  ctx.closePath();

  const jiGrad = ctx.createLinearGradient(0, -spec.baseW, 0, spec.baseW * 1.15);
  jiGrad.addColorStop(0, "#432c63");
  jiGrad.addColorStop(0.38, "#7b5e8f");
  jiGrad.addColorStop(0.72, "#c9855a");
  jiGrad.addColorStop(1, "#fde68a");
  ctx.fillStyle = jiGrad;
  ctx.fill();

  ctx.clip();

  // Sweeping forge-light reflection across steel (burnt orange -> luminous yellow)
  const sweepGrad = ctx.createLinearGradient(
    gX - gSpread,
    -spec.baseW * 2,
    gX + gSpread,
    spec.baseW * 2
  );
  sweepGrad.addColorStop(0, "rgba(11, 7, 18, 0.36)");
  sweepGrad.addColorStop(0.28, "rgba(194, 65, 12, 0.22)");
  sweepGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.62)");
  sweepGrad.addColorStop(0.72, "rgba(234, 88, 12, 0.18)");
  sweepGrad.addColorStop(1, "rgba(11, 7, 18, 0.44)");
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(-20, -spec.sori - spec.baseW * 2, spec.length + 40, spec.sori + spec.baseW * 4);

  // Subtle folded tamahagane grain (Jihada)
  if (detailAlpha > 0.05) {
    ctx.strokeStyle = `rgba(254, 240, 138, ${0.09 * detailAlpha})`;
    ctx.lineWidth = 0.6;
    for (let g = 0; g < 4; g++) {
      const ratio = 0.16 + g * 0.17;
      ctx.beginPath();
      for (let i = 0; i <= ykIdx; i++) {
        const p = pts[i];
        const y = lerp(p.shinogiY, p.haY, ratio) + Math.sin(i * 0.45 + g * 2.1) * 0.7;
        if (i === 0) ctx.moveTo(p.x, y);
        else ctx.lineTo(p.x, y);
      }
      ctx.stroke();
    }
  }

  // Fiery clay-tempered HAMON wave (dark burnt orange -> forged yellow edge)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].hamonY);
  for (let i = 1; i <= ykIdx; i++) ctx.lineTo(pts[i].x, pts[i].hamonY);
  ctx.lineTo(yk.x, yk.haY + 2);
  for (let i = ykIdx; i >= 0; i--) ctx.lineTo(pts[i].x, pts[i].haY + 2);
  ctx.closePath();

  const hamonFill = ctx.createLinearGradient(0, -spec.sori, 0, spec.baseW);
  hamonFill.addColorStop(0, "rgba(194, 65, 12, 0.42)");
  hamonFill.addColorStop(0.5, "rgba(234, 88, 12, 0.56)");
  hamonFill.addColorStop(0.84, "rgba(250, 204, 21, 0.78)");
  hamonFill.addColorStop(1, "rgba(254, 249, 195, 0.92)");
  ctx.fillStyle = hamonFill;
  ctx.fill();

  // Luminous ember Nioi-guchi border along the Hamon wave
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].hamonY);
  for (let i = 1; i <= ykIdx; i++) ctx.lineTo(pts[i].x, pts[i].hamonY);
  ctx.strokeStyle = "rgba(234, 88, 12, 0.72)";
  ctx.lineWidth = 2.8;
  ctx.stroke();
  ctx.strokeStyle = "rgba(254, 240, 138, 0.94)";
  ctx.lineWidth = 0.95;
  ctx.stroke();

  ctx.restore();

  // 3) KISSAKI (Burnished warm-gold & lilac geometric tip beyond Yokote)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(yk.x, yk.shinogiY);
  ctx.lineTo(tip.x, tip.haY);
  for (let i = N; i >= ykIdx; i--) ctx.lineTo(pts[i].x, pts[i].haY);
  ctx.closePath();

  const tipGlintBoost = smoothstep(0.62, 0.96, glintU);
  const kissakiGrad = ctx.createLinearGradient(yk.x, yk.shinogiY, tip.x, tip.haY);
  kissakiGrad.addColorStop(0, `rgba(186, 146, 214, ${0.88 + tipGlintBoost * 0.12})`);
  kissakiGrad.addColorStop(0.48, `rgba(245, 178, 86, ${0.92 + tipGlintBoost * 0.08})`);
  kissakiGrad.addColorStop(1, "#fef9c3");
  ctx.fillStyle = kissakiGrad;
  ctx.fill();

  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(yk.x, yk.hamonY);
  for (let i = ykIdx + 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].hamonY);
  ctx.strokeStyle = "rgba(254, 240, 138, 0.88)";
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.restore();

  // Crisp etched YOKOTE divider line
  ctx.strokeStyle = "rgba(20, 10, 34, 0.72)";
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(yk.x, yk.shinogiY);
  ctx.lineTo(yk.x, yk.haY);
  ctx.stroke();

  ctx.strokeStyle = "rgba(250, 204, 21, 0.8)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(yk.x + 1, yk.shinogiY);
  ctx.lineTo(yk.x + 1, yk.haY);
  ctx.stroke();

  // 4) RAZOR SPECULAR EDGES
  // Mune spine rim (soft lilac-purple)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].muneY);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].muneY);
  ctx.strokeStyle = "rgba(192, 132, 252, 0.52)";
  ctx.lineWidth = 0.95;
  ctx.stroke();

  // Shinogi ridge (purple -> forged yellow glint)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].shinogiY);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].shinogiY);
  const ridgeGrad = ctx.createLinearGradient(0, 0, spec.length, 0);
  ridgeGrad.addColorStop(0, "rgba(192, 132, 252, 0.45)");
  ridgeGrad.addColorStop(clamp(gStop - 0.14, 0.02, 0.96), "rgba(234, 88, 12, 0.78)");
  ridgeGrad.addColorStop(gStop, "#fef08a");
  ridgeGrad.addColorStop(clamp(gStop + 0.14, 0.04, 0.98), "rgba(192, 132, 252, 0.55)");
  ridgeGrad.addColorStop(1, "#fde047");
  ctx.strokeStyle = ridgeGrad;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Razor Ha cutting edge (forged dark orange -> pure yellow-gold -> white glint)
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].haY);
  for (let i = 1; i <= N; i++) ctx.lineTo(pts[i].x, pts[i].haY);
  const haGrad = ctx.createLinearGradient(0, 0, spec.length, 0);
  haGrad.addColorStop(0, "rgba(234, 88, 12, 0.78)");
  haGrad.addColorStop(clamp(gStop - 0.12, 0.02, 0.96), "#facc15");
  haGrad.addColorStop(gStop, "#fffbeb");
  haGrad.addColorStop(clamp(gStop + 0.12, 0.04, 0.98), "#facc15");
  haGrad.addColorStop(1, "#fef9c3");
  ctx.strokeStyle = haGrad;
  ctx.lineWidth = 1.75;
  ctx.stroke();

  // Localized forge glint catchpoint on exposed edge
  const glintPt = sampleBlade(clamp(glintU, 0.04, 0.99), spec);
  if (clipMaxX === null || glintPt.x <= clipMaxX - 4) {
    drawForgeGlint(ctx, glintPt.x, glintPt.haY - 1, spec.baseW * 1.48, 0.62 + 0.38 * detailAlpha);
  }

  ctx.restore();
}

/* Draw Koshirae: Forged Gold Habaki & Seppa, Purple-Iron Tsuba, Dark Burnt-Orange Tsuka-ito */
function drawKoshirae(ctx: CanvasRenderingContext2D, spec: BladeSpec) {
  const L = spec.length;
  const W = spec.baseW;

  ctx.save();

  // 1) HABAKI (Authentic Japanese gold-foiled kin-kise habaki!)
  const habStart = -0.058 * L;
  const habEnd = 0.004 * L;
  const habTop = -W * 0.51;
  const habBot = W * 0.67;

  const habGrad = ctx.createLinearGradient(habStart, habTop, habStart, habBot);
  habGrad.addColorStop(0, "#713f12");
  habGrad.addColorStop(0.25, "#ca8a04");
  habGrad.addColorStop(0.48, "#fef08a");
  habGrad.addColorStop(0.74, "#b45309");
  habGrad.addColorStop(1, "#451a03");

  ctx.beginPath();
  ctx.moveTo(habStart, habTop);
  ctx.lineTo(habEnd, habTop + 1.5);
  ctx.lineTo(habEnd - 2, habBot - 1.5);
  ctx.lineTo(habStart, habBot);
  ctx.closePath();
  ctx.fillStyle = habGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(254, 240, 138, 0.65)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.strokeStyle = "rgba(45, 16, 4, 0.32)";
  ctx.lineWidth = 0.65;
  for (let k = 1; k <= 5; k++) {
    const fx = lerp(habStart + 3, habEnd - 3, k / 6);
    ctx.beginPath();
    ctx.moveTo(fx, habTop + 2);
    ctx.lineTo(fx, habBot - 2);
    ctx.stroke();
  }

  // 2) TSUKA (Deep violet Samegawa rayskin + Dark Burnt-Orange Tsuka-ito diamond wrap)
  const hiltStartU = -0.355;
  const hiltEndU = -0.088;
  const hiltSamples = 20;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= hiltSamples; i++) {
    const u = lerp(hiltStartU, hiltEndU, i / hiltSamples);
    const x = u * L;
    const cy = spineCenterY(u, spec);
    const hw = W * lerp(0.52, 0.56, i / hiltSamples);
    if (i === 0) ctx.moveTo(x, cy - hw * 0.92);
    else ctx.lineTo(x, cy - hw * 0.92);
  }
  for (let i = hiltSamples; i >= 0; i--) {
    const u = lerp(hiltStartU, hiltEndU, i / hiltSamples);
    const x = u * L;
    const cy = spineCenterY(u, spec);
    const hw = W * lerp(0.52, 0.56, i / hiltSamples);
    ctx.lineTo(x, cy + hw * 1.15);
  }
  ctx.closePath();

  // Deep smoked violet samegawa base
  const sameGrad = ctx.createLinearGradient(0, -W, 0, W);
  sameGrad.addColorStop(0, "#1c0e33");
  sameGrad.addColorStop(0.45, "#3b1d63");
  sameGrad.addColorStop(0.58, "#4c2280");
  sameGrad.addColorStop(1, "#120822");
  ctx.fillStyle = sameGrad;
  ctx.fill();
  ctx.clip();

  // Subtle forged-gold pearl dimples visible through hishigami diamond windows
  ctx.fillStyle = "rgba(250, 204, 21, 0.34)";
  const segCount = 10;
  for (let s = 0; s < segCount; s++) {
    const su = lerp(hiltStartU + 0.025, hiltEndU - 0.022, (s + 0.5) / segCount);
    const sx = su * L;
    const sy = spineCenterY(su, spec) + W * 0.08;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (Math.abs(dx) + Math.abs(dy) <= 1) {
          ctx.beginPath();
          ctx.arc(sx + dx * 3.2, sy + dy * 3.0, 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Alternating folded Dark Burnt-Orange Tsuka-ito silk bands
  for (let s = 0; s <= segCount; s++) {
    const u0 = lerp(hiltStartU + 0.014, hiltEndU - 0.012, s / segCount);
    const uNext = lerp(hiltStartU + 0.014, hiltEndU - 0.012, (s + 1) / segCount);
    const x0 = u0 * L;
    const x1 = uNext * L;
    const cy0 = spineCenterY(u0, spec);
    const cy1 = spineCenterY(uNext, spec);
    const top0 = cy0 - W * 0.62;
    const bot0 = cy0 + W * 0.78;
    const top1 = cy1 - W * 0.62;
    const bot1 = cy1 + W * 0.78;
    const bandW = (x1 - x0) * 0.42;

    // Strand A (\) — deep ember rust-orange
    ctx.beginPath();
    ctx.moveTo(x0 - bandW * 0.45, top0);
    ctx.lineTo(x0 + bandW * 0.55, top0);
    ctx.lineTo(x1 + bandW * 0.45, bot1);
    ctx.lineTo(x1 - bandW * 0.55, bot1);
    ctx.closePath();
    ctx.fillStyle = "#5c1f0c";
    ctx.fill();
    ctx.strokeStyle = "rgba(234, 88, 12, 0.38)";
    ctx.lineWidth = 0.75;
    ctx.stroke();

    // Strand B (/) — rich dark burnt orange
    ctx.beginPath();
    ctx.moveTo(x1 - bandW * 0.55, top1);
    ctx.lineTo(x1 + bandW * 0.45, top1);
    ctx.lineTo(x0 + bandW * 0.55, bot0);
    ctx.lineTo(x0 - bandW * 0.45, bot0);
    ctx.closePath();
    ctx.fillStyle = "#7c2a0f";
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.24)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  const hiltSheen = ctx.createLinearGradient(0, -W * 0.6, 0, W * 0.8);
  hiltSheen.addColorStop(0, "rgba(250, 204, 21, 0.14)");
  hiltSheen.addColorStop(0.28, "rgba(234, 88, 12, 0.05)");
  hiltSheen.addColorStop(1, "rgba(11, 7, 18, 0.52)");
  ctx.fillStyle = hiltSheen;
  ctx.fillRect(hiltStartU * L - 10, -W * 2, (hiltEndU - hiltStartU) * L + 20, W * 4);
  ctx.restore();

  ctx.beginPath();
  for (let i = 0; i <= hiltSamples; i++) {
    const u = lerp(hiltStartU, hiltEndU, i / hiltSamples);
    const x = u * L;
    const cy = spineCenterY(u, spec);
    const hw = W * lerp(0.52, 0.56, i / hiltSamples);
    if (i === 0) ctx.moveTo(x, cy - hw * 0.92);
    else ctx.lineTo(x, cy - hw * 0.92);
  }
  ctx.strokeStyle = "rgba(234, 88, 12, 0.42)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 3) KASHIRA & FUCHI (Dark purple-iron collars with forged gold trim)
  const drawCollar = (uPos: number, widthPx: number, roundedLeft: boolean) => {
    const x = uPos * L;
    const cy = spineCenterY(uPos, spec);
    const hTop = cy - W * 0.54;
    const hBot = cy + W * 0.68;
    const cg = ctx.createLinearGradient(x, hTop, x, hBot);
    cg.addColorStop(0, "#4c1d95");
    cg.addColorStop(0.32, "#1f1038");
    cg.addColorStop(0.68, "#100820");
    cg.addColorStop(1, "#3b1d63");
    ctx.fillStyle = cg;
    ctx.beginPath();
    if (roundedLeft) {
      ctx.roundRect(x - widthPx, hTop, widthPx, hBot - hTop, [6, 1, 1, 6]);
    } else {
      ctx.roundRect(x, hTop, widthPx, hBot - hTop, 1.5);
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.52)";
    ctx.lineWidth = 0.85;
    ctx.stroke();
  };

  drawCollar(hiltStartU + 0.005, L * 0.022, true);
  drawCollar(hiltEndU - 0.018, L * 0.022, false);

  // 4) SEPPA (Gleaming gold-yellow washers)
  const tsubaX = -0.072 * L;
  const tsubaCy = spineCenterY(-0.072, spec) + W * 0.08;
  ctx.fillStyle = "#facc15";
  ctx.fillRect(tsubaX + 4.5, tsubaCy - W * 0.72, 2.2, W * 1.44);
  ctx.fillRect(tsubaX - 7.5, tsubaCy - W * 0.72, 2.2, W * 1.44);

  // 5) TSUBA (Forged deep purple-iron guard with forged-gold rim & sukashi)
  const tsubaRx = Math.max(5.2, W * 0.22);
  const tsubaRy = W * 1.48;

  ctx.beginPath();
  ctx.ellipse(tsubaX - 1.8, tsubaCy, tsubaRx, tsubaRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#5b21b6";
  ctx.fill();

  const tsubaGrad = ctx.createLinearGradient(tsubaX, tsubaCy - tsubaRy, tsubaX, tsubaCy + tsubaRy);
  tsubaGrad.addColorStop(0, "#6d28d9");
  tsubaGrad.addColorStop(0.24, "#241142");
  tsubaGrad.addColorStop(0.55, "#110821");
  tsubaGrad.addColorStop(0.84, "#3b1d63");
  tsubaGrad.addColorStop(1, "#0d0618");
  ctx.beginPath();
  ctx.ellipse(tsubaX, tsubaCy, tsubaRx, tsubaRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = tsubaGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(250, 204, 21, 0.74)";
  ctx.lineWidth = 1.15;
  ctx.stroke();

  ctx.fillStyle = "rgba(11, 7, 18, 0.94)";
  ctx.strokeStyle = "rgba(234, 88, 12, 0.58)";
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.ellipse(tsubaX, tsubaCy - tsubaRy * 0.62, tsubaRx * 0.34, tsubaRy * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(tsubaX, tsubaCy + tsubaRy * 0.62, tsubaRx * 0.34, tsubaRy * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/* Draw Murasaki-Urushi (deep royal purple-black lacquered) Saya + dark orange Sageo */
function drawSaya(ctx: CanvasRenderingContext2D, spec: BladeSpec, alpha: number) {
  if (alpha <= 0.01) return;
  const L = spec.length;
  const W = spec.baseW;
  const N = 48;

  ctx.save();
  ctx.globalAlpha = alpha;

  const startU = -0.058;
  const endU = 1.035;

  const topPts: [number, number][] = [];
  const botPts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = lerp(startU, endU, i / N);
    const x = u * L;
    const cy = spineCenterY(u, spec);
    const sw = W * lerp(0.72, 0.61, i / N);
    topPts.push([x, cy - sw * 0.88]);
    botPts.push([x, cy + sw * 1.12]);
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topPts[0][0], topPts[0][1] + 10);
  for (let i = 1; i <= N; i++) ctx.lineTo(topPts[i][0], topPts[i][1] + 10);
  for (let i = N; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1] + 14);
  ctx.closePath();
  ctx.fillStyle = "rgba(5, 2, 10, 0.72)";
  ctx.filter = "blur(10px)";
  ctx.fill();
  ctx.restore();

  // Deep royal purple Murasaki-Urushi lacquered body
  ctx.beginPath();
  ctx.moveTo(topPts[0][0], topPts[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
  const lastTop = topPts[N];
  const lastBot = botPts[N];
  ctx.quadraticCurveTo(lastTop[0] + W * 0.55, (lastTop[1] + lastBot[1]) * 0.5, lastBot[0], lastBot[1]);
  for (let i = N - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
  ctx.closePath();

  const lacquer = ctx.createLinearGradient(0, -W * 1.2, 0, W * 1.4);
  lacquer.addColorStop(0, "#3b1769");
  lacquer.addColorStop(0.2, "#160929");
  lacquer.addColorStop(0.44, "#2d1254");
  lacquer.addColorStop(0.72, "#0d0618");
  lacquer.addColorStop(1, "#220e3d");
  ctx.fillStyle = lacquer;
  ctx.fill();

  ctx.strokeStyle = "rgba(168, 85, 247, 0.42)";
  ctx.lineWidth = 1.0;
  ctx.stroke();

  // Gloss lilac-to-gold lacquer specular ribbon along spine
  ctx.beginPath();
  for (let i = 1; i < N; i++) {
    const x = topPts[i][0];
    const y = lerp(topPts[i][1], botPts[i][1], 0.22);
    if (i === 1) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  const sheen = ctx.createLinearGradient(0, 0, L, 0);
  sheen.addColorStop(0, "rgba(250, 204, 21, 0.14)");
  sheen.addColorStop(0.28, "rgba(192, 132, 252, 0.55)");
  sheen.addColorStop(0.64, "rgba(234, 88, 12, 0.24)");
  sheen.addColorStop(0.88, "rgba(250, 204, 21, 0.44)");
  sheen.addColorStop(1, "rgba(168, 85, 247, 0.08)");
  ctx.strokeStyle = sheen;
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Koiguchi reinforced mouth collar with forged gold rim
  const mouthW = L * 0.025;
  ctx.beginPath();
  ctx.moveTo(topPts[0][0], topPts[0][1]);
  ctx.lineTo(topPts[0][0] + mouthW, topPts[1][1]);
  ctx.lineTo(botPts[0][0] + mouthW, botPts[1][1]);
  ctx.lineTo(botPts[0][0], botPts[0][1]);
  ctx.closePath();
  ctx.fillStyle = "#2b1350";
  ctx.fill();
  ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Dark Burnt-Orange braided Sageo cord wrap & Kurikata knob
  const kStart = Math.floor(N * 0.22);
  const kEnd = Math.floor(N * 0.29);
  for (let i = kStart; i <= kEnd; i++) {
    ctx.strokeStyle = i % 2 === 0 ? "#c2410c" : "#7c2d12";
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(topPts[i][0], topPts[i][1] - 1);
    ctx.lineTo(botPts[i][0] - 2, botPts[i][1] + 1.5);
    ctx.stroke();
  }
  const kkIdx = Math.floor(N * 0.255);
  ctx.fillStyle = "#241042";
  ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.ellipse(botPts[kkIdx][0], botPts[kkIdx][1] + 3.5, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/* Minimalist museum-grade Japanese blade anatomy callout ticks (Desktop Act 1) */
function drawAnatomyCallouts(
  ctx: CanvasRenderingContext2D,
  spec: BladeSpec,
  alpha: number
) {
  if (alpha <= 0.02) return;
  const items = [
    { u: -0.028, label: "HABAKI", side: -1, lift: 44 },
    { u: 0.32, label: "SHINOGI", side: -1, lift: 48 },
    { u: 0.58, label: "HAMON", side: 1, lift: 46 },
    { u: 0.91, label: "KISSAKI", side: -1, lift: 46 },
  ];

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '500 10px "IBM Plex Mono", ui-monospace, monospace';

  for (const item of items) {
    const pt =
      item.u < 0
        ? {
            x: item.u * spec.length,
            muneY: -spec.baseW * 0.52,
            haY: spec.baseW * 0.68,
          }
        : sampleBlade(item.u, spec);

    const anchorY = item.side < 0 ? pt.muneY - 6 : pt.haY + 6;
    const endY = anchorY + item.side * item.lift;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(pt.x, anchorY);
    ctx.lineTo(pt.x, endY);
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(pt.x, anchorY, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(245, 245, 247, 0.88)";
    ctx.textAlign = "center";
    ctx.fillText(item.label, pt.x, endY + (item.side < 0 ? -7 : 13));
  }

  ctx.restore();
}

/* Draw dramatic Twilight-Forge Iaijutsu crescent slash arc (Purple -> Dark Orange -> Forged Yellow) */
function drawIaiSlash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  slashP: number,
  fadeOut: number,
  isMobile: boolean
) {
  if (slashP <= 0.01 || fadeOut <= 0.01) return;

  const alpha = fadeOut;
  const p0 = isMobile
    ? { x: width * 0.06, y: height * 0.44 }
    : { x: width * 0.09, y: height * 0.50 };
  const p1 = isMobile
    ? { x: width * 0.50, y: height * 0.16 }
    : { x: width * 0.50, y: height * 0.13 };
  const p2 = isMobile
    ? { x: width * 0.95, y: height * 0.25 }
    : { x: width * 0.92, y: height * 0.23 };

  const evalQuad = (t: number) => {
    const it = 1 - t;
    return {
      x: it * it * p0.x + 2 * it * t * p1.x + t * t * p2.x,
      y: it * it * p0.y + 2 * it * t * p1.y + t * t * p2.y,
      dx: 2 * it * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
      dy: 2 * it * (p1.y - p0.y) + 2 * t * (p2.y - p1.y),
    };
  };

  const head = clamp(slashP * 1.12, 0, 1);
  const tail = clamp(slashP * 0.48 - 0.12, 0, head * 0.62);
  const segs = 64;

  ctx.save();
  ctx.globalAlpha = alpha;

  const upper: [number, number][] = [];
  const lower: [number, number][] = [];
  const maxThick = isMobile ? 19 : 32;

  for (let i = 0; i <= segs; i++) {
    const frac = i / segs;
    const t = lerp(tail, head, frac);
    const q = evalQuad(t);
    const len = Math.hypot(q.dx, q.dy) || 1;
    const nx = -q.dy / len;
    const ny = q.dx / len;
    const envelope = Math.sin(Math.pow(frac, 0.72) * Math.PI) * (0.28 + 0.72 * frac);
    const thick = maxThick * envelope * (1 - smoothstep(0.84, 1, slashP) * 0.35);
    upper.push([q.x + nx * thick * 0.22, q.y + ny * thick * 0.22]);
    lower.push([q.x - nx * thick * 0.95, q.y - ny * thick * 0.95]);
  }

  ctx.beginPath();
  ctx.moveTo(upper[0][0], upper[0][1]);
  for (let i = 1; i <= segs; i++) ctx.lineTo(upper[i][0], upper[i][1]);
  for (let i = segs; i >= 0; i--) ctx.lineTo(lower[i][0], lower[i][1]);
  ctx.closePath();

  const slashGrad = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
  slashGrad.addColorStop(0, "rgba(124, 58, 237, 0)");
  slashGrad.addColorStop(0.24, "rgba(124, 58, 237, 0.34)");
  slashGrad.addColorStop(0.56, "rgba(194, 65, 12, 0.72)");
  slashGrad.addColorStop(0.82, "rgba(250, 204, 21, 0.92)");
  slashGrad.addColorStop(1, "#fef9c3");
  ctx.fillStyle = slashGrad;
  ctx.fill();

  // Razor forged-yellow leading edge filament
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const t = lerp(tail, head, i / segs);
    const q = evalQuad(t);
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  }
  const edgeGrad = ctx.createLinearGradient(p0.x, p0.y, p2.x, p2.y);
  edgeGrad.addColorStop(0, "rgba(168, 85, 247, 0.2)");
  edgeGrad.addColorStop(0.45, "#ea580c");
  edgeGrad.addColorStop(0.8, "#facc15");
  edgeGrad.addColorStop(1, "#fffbeb");
  ctx.strokeStyle = edgeGrad;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Kinetic wind-shear companion hairlines (purple upper, dark orange lower)
  const shearLines: Array<{ offset: number; color: string }> = [
    { offset: -15, color: "rgba(168, 85, 247, 0.36)" },
    { offset: 21, color: "rgba(234, 88, 12, 0.32)" },
  ];
  for (const shear of shearLines) {
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const t = lerp(clamp(tail + 0.06, 0, head), head, i / segs);
      const q = evalQuad(t);
      const len = Math.hypot(q.dx, q.dy) || 1;
      const nx = -q.dy / len;
      const ny = q.dx / len;
      const x = q.x + nx * shear.offset;
      const y = q.y + ny * shear.offset;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = shear.color;
    ctx.lineWidth = 0.85;
    ctx.stroke();
  }

  // Leading-edge forged gold glint
  const headPt = evalQuad(head);
  drawForgeGlint(
    ctx,
    headPt.x,
    headPt.y,
    isMobile ? 34 : 54,
    alpha * (1 - smoothstep(0.9, 1, slashP) * 0.5)
  );

  ctx.restore();
}

export function ScrollTelemetryHero() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameReadoutRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastActRef = useRef(0);

  const [activeAct, setActiveAct] = useState(0);
  const { scrollTo } = useSmoothScroll();
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const stage = stageRef.current;
    if (!canvas || !container || !stage) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { sequencePrefix, totalFrames } = heroCopy.scrubber;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pixelWidth = 0;
    let pixelHeight = 0;
    let isInViewport = true;
    let isDocumentVisible = typeof document === "undefined" ? true : !document.hidden;
    let rafId = 0;
    const startTime = performance.now();
    let prevNow = startTime;

    const updateTargetScroll = () => {
      if (reducedMotion) {
        targetProgressRef.current = 0.16;
        return;
      }
      const rect = container.getBoundingClientRect();
      const scrollable = Math.max(1, container.offsetHeight - window.innerHeight);
      targetProgressRef.current = clamp(-rect.top / scrollable, 0, 1);
    };

    const renderFrame = (now: number) => {
      if (width <= 0 || height <= 0) return;

      const dt = Math.min(0.08, Math.max(0.001, (now - prevNow) * 0.001));
      prevNow = now;
      const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;

      const target = reducedMotion ? 0.16 : targetProgressRef.current;
      const prev = smoothProgressRef.current;
      const factor = 1 - Math.exp(-dt * 12);
      const next = reducedMotion ? 0.16 : prev + (target - prev) * factor;
      smoothProgressRef.current = Math.abs(target - next) < 0.0005 ? target : next;
      const p = smoothProgressRef.current;

      if (frameReadoutRef.current) {
        const frame = Math.round(p * totalFrames);
        frameReadoutRef.current.textContent = `${sequencePrefix} ${String(frame).padStart(3, "0")} / ${totalFrames}`;
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.015, p)})`;
      }

      const nextAct = reducedMotion ? 0 : p < 0.3 ? 0 : p < 0.66 ? 1 : 2;
      if (nextAct !== lastActRef.current) {
        lastActRef.current = nextAct;
        setActiveAct(nextAct);
      }

      const isMobile = width < 768;

      // 1) Pure True Black Backdrop (#050506) — Katana carries the Dark Orange / Purple / Yellow color
      ctx.fillStyle = "#050506";
      ctx.fillRect(0, 0, width, height);

      // Whisper-tight localized rim light directly behind the Katana blade (keeps background pitch black)
      const forgeX = isMobile ? width * 0.52 : lerp(width * 0.74, width * 0.52, smoothstep(0.15, 0.7, p));
      const forgeY = isMobile ? height * 0.76 : lerp(height * 0.54, height * 0.39, smoothstep(0.15, 0.7, p));
      const forgeGlow = ctx.createRadialGradient(
        forgeX,
        forgeY,
        0,
        forgeX,
        forgeY,
        Math.min(width, height) * 0.44
      );
      forgeGlow.addColorStop(0, "rgba(194, 65, 12, 0.085)");
      forgeGlow.addColorStop(0.45, "rgba(109, 40, 217, 0.04)");
      forgeGlow.addColorStop(1, "rgba(5, 5, 6, 0)");
      ctx.fillStyle = forgeGlow;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural framing rules (neutral hairlines on pure black)
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      const marginX = isMobile ? 20 : Math.max(40, (width - 1152) * 0.5 + 40);
      ctx.beginPath();
      ctx.moveTo(marginX, 60);
      ctx.lineTo(marginX, height - 48);
      ctx.moveTo(width - marginX, 60);
      ctx.lineTo(width - marginX, height - 48);
      ctx.stroke();

      // Atmospheric floating forge embers (forged yellow, dark orange, and subtle violet motes)
      const moteCount = isMobile ? 20 : 38;
      const zanshinBoost = smoothstep(0.64, 0.84, p);
      for (let i = 0; i < moteCount; i++) {
        const sx = hash01(i * 1.37 + 0.2);
        const sy = hash01(i * 2.91 + 0.7);
        const spd = 0.008 + hash01(i * 4.13) * 0.015;
        const px = ((sx + elapsed * spd * 0.4 + p * (0.14 + (i % 3) * 0.06)) % 1) * width;
        const py = ((sy - elapsed * spd + 10) % 1) * (height - 120) + 64;
        const r = 0.8 + hash01(i * 7.11) * (1.4 + zanshinBoost * 0.75);
        const a = clamp((0.12 + hash01(i * 3.31) * 0.28) * (1 + zanshinBoost * 0.75), 0, 0.72);
        const pick = i % 3;
        ctx.fillStyle =
          pick === 0
            ? `rgba(250, 204, 21, ${a})`
            : pick === 1
              ? `rgba(234, 88, 12, ${a})`
              : `rgba(192, 132, 252, ${a * 0.8})`;
        ctx.fillRect(px, py, r, r);
      }

      // 2) KATANA CHOREOGRAPHY PARAMETERS
      const bladeLength = isMobile
        ? Math.min(width * 0.58, 224)
        : Math.min(width * 0.5, 650);
      const spec: BladeSpec = {
        length: bladeLength,
        baseW: bladeLength * 0.056,
        sori: bladeLength * 0.058,
        yokoteU: 0.855,
      };

      const breakSeal = smoothstep(0.06, 0.24, p);
      const fullDraw = smoothstep(0.20, 0.44, p);
      const drawProgress = clamp(breakSeal * 0.22 + fullDraw * 0.78, 0, 1);

      const toAct1 = smoothstep(0.20, 0.44, p);
      const toAct2 = smoothstep(0.64, 0.82, p);
      const exitFade = 1 - smoothstep(0.94, 1.0, p);

      // Calibrated rest anchors prevent blade overlap with Act 0 proof strip & CTAs across mobile/desktop
      const restCx = isMobile ? width * 0.34 : width * 0.62;
      const restCy = isMobile ? height * 0.81 : height * 0.56;

      const showcaseCx = isMobile ? width * 0.31 : width * 0.34;
      const showcaseCy = isMobile ? height * 0.37 : height * 0.41;

      const strikeCx = isMobile ? width * 0.34 : width * 0.46;
      const strikeCy = isMobile ? height * 0.44 : height * 0.49;

      const cx = lerp(lerp(restCx, showcaseCx, toAct1), strikeCx, toAct2);
      const cy = lerp(lerp(restCy, showcaseCy, toAct1), strikeCy, toAct2);

      const restAngle = isMobile ? -0.24 : -0.38;
      const showcaseAngle = isMobile ? -0.18 : -0.10;
      const strikeAngle = isMobile ? -0.12 : -0.18;
      const idleBreath = reducedMotion ? 0 : Math.sin(elapsed * 0.85) * 0.006;
      const angle = lerp(lerp(restAngle, showcaseAngle, toAct1), strikeAngle, toAct2) + idleBreath;

      const act1Zoom = smoothstep(0.36, 0.62, p);
      const scale = lerp(1.0, isMobile ? 1.03 : 1.08, act1Zoom) * lerp(1.0, 0.96, toAct2);

      const glintU = clamp(
        lerp(0.10, 0.94, smoothstep(0.04, 0.86, p)) +
          (reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.025),
        0.04,
        0.98
      );

      const sayaU = clamp(drawProgress * 1.12, 0, 1.18);
      const sayaPosU = clamp(sayaU, 0, 1);
      const sayaShiftX = sayaU * spec.length;
      const sayaShiftY = spineCenterY(sayaPosU, spec);
      const sayaTilt = spineTangentAngle(sayaPosU, spec) * smoothstep(0.02, 0.35, drawProgress);
      const sayaAlpha = (1 - smoothstep(0.34, 0.47, p)) * exitFade;

      const bladeClipMaxX = sayaAlpha > 0.02 ? sayaShiftX - spec.length * 0.045 : null;

      const detailAlpha = smoothstep(0.18, 0.42, p);
      const calloutAlpha = isMobile
        ? 0
        : smoothstep(0.42, 0.48, p) * (1 - smoothstep(0.61, 0.67, p));

      // Draw Katana Assembly
      ctx.save();
      ctx.globalAlpha = exitFade;
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.scale(scale, scale);

      const panX = lerp(0, -spec.length * (isMobile ? 0.03 : 0.06), act1Zoom);
      ctx.translate(panX, 0);

      const bladePullX = -drawProgress * spec.length * 0.05;
      ctx.translate(bladePullX, 0);

      const bladeAct2Dim = 1 - smoothstep(0.70, 0.92, p) * 0.2;
      ctx.save();
      ctx.globalAlpha = exitFade * bladeAct2Dim;
      drawForgedBlade(ctx, spec, glintU, detailAlpha, bladeClipMaxX);
      drawKoshirae(ctx, spec);
      drawAnatomyCallouts(ctx, spec, calloutAlpha);
      ctx.restore();

      if (sayaAlpha > 0.01) {
        ctx.save();
        ctx.translate(sayaShiftX, sayaShiftY);
        ctx.rotate(sayaTilt);
        drawSaya(ctx, spec, sayaAlpha);
        ctx.restore();
      }

      ctx.restore();

      // 3) ACT 2: TWILIGHT FORGE IAIJUTSU CRESCENT SLASH ARC
      const slashP = smoothstep(0.65, 0.88, p);
      const slashFade = (1 - smoothstep(0.92, 1.0, p)) * smoothstep(0.64, 0.70, p);
      drawIaiSlash(ctx, width, height, slashP, slashFade, isMobile);

      // Optical gold-to-orange horizon cleave line parting into Selected Work
      const cleave = smoothstep(0.86, 0.99, p);
      if (cleave > 0.01) {
        const y = height - 48;
        const cGrad = ctx.createLinearGradient(width * 0.2, y, width * 0.8, y);
        cGrad.addColorStop(0, "rgba(168, 85, 247, 0)");
        cGrad.addColorStop(0.3, `rgba(234, 88, 12, ${cleave * 0.7})`);
        cGrad.addColorStop(0.5, `rgba(250, 204, 21, ${cleave * 0.95})`);
        cGrad.addColorStop(0.7, `rgba(234, 88, 12, ${cleave * 0.7})`);
        cGrad.addColorStop(1, "rgba(168, 85, 247, 0)");
        ctx.strokeStyle = cGrad;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(width * (0.5 - cleave * 0.5), y);
        ctx.lineTo(width * (0.5 + cleave * 0.5), y);
        ctx.stroke();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (!isInViewport || !isDocumentVisible || reducedMotion) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (reducedMotion || !isInViewport || !isDocumentVisible || rafId) return;
      prevNow = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextWidth = Math.max(1, Math.floor(rect.width));
      const nextHeight = Math.max(1, Math.floor(rect.height));
      const nextPixelW = Math.floor(nextWidth * nextDpr);
      const nextPixelH = Math.floor(nextHeight * nextDpr);

      if (
        nextPixelW === pixelWidth &&
        nextPixelH === pixelHeight &&
        nextDpr === dpr
      ) {
        return;
      }

      dpr = nextDpr;
      width = nextWidth;
      height = nextHeight;
      pixelWidth = nextPixelW;
      pixelHeight = nextPixelH;

      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Synchronous immediate repaint after resize prevents any blank-frame flash
      updateTargetScroll();
      renderFrame(performance.now());
    };

    updateTargetScroll();
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);

    const handleOrientation = () => resize();
    window.addEventListener("orientationchange", handleOrientation, { passive: true });
    window.visualViewport?.addEventListener("resize", handleOrientation, { passive: true });

    const handleScroll = () => {
      updateTargetScroll();
      if (!reducedMotion && isInViewport && isDocumentVisible && !rafId) {
        startLoop();
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });

    const io = new IntersectionObserver(
      ([entry]) => {
        isInViewport = entry.isIntersecting;
        if (isInViewport) {
          updateTargetScroll();
          if (reducedMotion) {
            renderFrame(performance.now());
          } else {
            startLoop();
          }
        } else {
          stopLoop();
        }
      },
      { threshold: 0, rootMargin: "120px 0px" }
    );
    io.observe(container);

    const handleVisibility = () => {
      isDocumentVisible = !document.hidden;
      if (isDocumentVisible && isInViewport) {
        if (reducedMotion) {
          renderFrame(performance.now());
        } else {
          startLoop();
        }
      } else {
        stopLoop();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    if (!reducedMotion) {
      startLoop();
    }

    return () => {
      stopLoop();
      io.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("orientationchange", handleOrientation);
      window.visualViewport?.removeEventListener("resize", handleOrientation);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reducedMotion]);

  const scrollToAct = (fraction: number) => {
    const container = containerRef.current;
    if (!container) return;
    const top = container.offsetTop + fraction * Math.max(1, container.offsetHeight - window.innerHeight);
    scrollTo(top);
  };

  const scrollToWork = () => {
    scrollTo("#work");
  };

  const isAct0Visible = reducedMotion || activeAct === 0;
  const isAct1Visible = reducedMotion || activeAct === 1;
  const isAct2Visible = reducedMotion || activeAct === 2;

  return (
    <section
      id="top"
      ref={containerRef}
      aria-label={heroCopy.sectionAriaLabel}
      className={
        reducedMotion
          ? "relative min-h-[100dvh] w-full"
          : "relative h-[340vh] w-full md:h-[400vh]"
      }
    >
      <div
        ref={stageRef}
        className={
          reducedMotion
            ? "relative flex min-h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[var(--paper)]"
            : "sticky top-0 flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[var(--paper)]"
        }
      >
        {/* Full-bleed HiDPI Twilight Forge Katana Scrollytelling Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {/* Top Spacer for Fixed 60px Navbar */}
        <div className="h-[60px] shrink-0" />

        {/* Synchronized Editorial Overlays (static flow under prefers-reduced-motion) */}
        <div
          className={
            reducedMotion
              ? "relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-8 px-5 py-8 md:px-10 md:py-12"
              : "relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-start px-5 pt-4 sm:pt-6 md:items-center md:px-10 md:pt-0"
          }
        >
          {/* ACT 0: Opening 5-Second Recruiter Positioning */}
          <div
            className={`w-full max-w-[540px] transition-all ease-out ${
              isAct0Visible
                ? "translate-y-0 opacity-100 duration-300 delay-100"
                : "pointer-events-none -translate-y-3 opacity-0 duration-150"
            }`}
          >
            <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] text-[var(--ink-secondary)] md:text-xs">
              <span className="h-2 w-2 shrink-0 bg-[var(--accent-bright)]" aria-hidden="true" />
              <span>{heroCopy.act0.eyebrow}</span>
            </div>

            <h1 className="font-display mt-3 text-[clamp(2.25rem,5.2vw,4.5rem)] font-semibold leading-[1.0] tracking-[-0.04em] text-[var(--ink-primary)] [overflow-wrap:anywhere] md:mt-4">
              {heroCopy.act0.headline}
            </h1>

            <p className="mt-3 max-w-[46ch] text-[13.5px] leading-snug text-[var(--ink-secondary)] sm:text-sm md:mt-4 md:text-base md:leading-relaxed">
              {heroCopy.act0.subcopy}
            </p>

            {/* 3-Item Recruiter Proof Strip (Sharp 0px Architectural Hairlines) */}
            <dl className="mt-4 grid grid-cols-1 gap-1.5 border-y border-[var(--border-subtle)] bg-[var(--paper)]/72 py-2.5 sm:grid-cols-3 sm:gap-3.5 md:mt-5 md:py-3">
              {heroCopy.act0.proof.map((item, idx) => (
                <div
                  key={item.label}
                  className="flex min-w-0 items-baseline justify-between gap-2 sm:block"
                >
                  <dt className="shrink-0 font-mono-tech text-[10px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                    {item.label}
                  </dt>
                  <dd
                    className={`min-w-0 truncate font-mono-tech text-[11px] font-medium sm:mt-0.5 sm:whitespace-normal sm:leading-snug ${
                      idx === 1 ? "text-[var(--accent-bright)]" : "text-[var(--ink-primary)]"
                    }`}
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 md:mt-6 md:gap-3">
              <button
                type="button"
                tabIndex={isAct0Visible ? 0 : -1}
                onClick={scrollToWork}
                className="btn-primary px-4 py-2.5 text-xs tracking-wide md:px-5 md:py-3"
              >
                <span>{heroCopy.act0.primaryCta}</span>
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <a
                href={socials.cv}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={isAct0Visible ? 0 : -1}
                className="btn-secondary px-4 py-2.5 text-xs md:px-5 md:py-3"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--ink-secondary)]" aria-hidden="true" />
                <span>{heroCopy.act0.secondaryCta}</span>
              </a>
            </div>
          </div>

          {reducedMotion ? (
            /* Reduced-motion static monograph band: all 3 acts visible in flow with zero overlap */
            <div className="grid w-full gap-6 border-t border-[var(--border-subtle)] bg-[var(--paper)]/85 pt-6 md:grid-cols-2 md:gap-10">
              <div className="min-w-0">
                <div className="font-mono-tech text-[11px] text-[var(--accent-bright)]">
                  {heroCopy.act1.eyebrow}
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-3xl">
                  {heroCopy.act1.headline}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {heroCopy.act1.body}
                </p>
              </div>

              <div className="min-w-0">
                <div className="font-mono-tech text-[11px] text-[var(--accent-bright)]">
                  {heroCopy.act2.eyebrow}
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] [overflow-wrap:anywhere] md:text-3xl">
                  {heroCopy.act2.headline}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {heroCopy.act2.body}
                </p>
                <button
                  type="button"
                  onClick={scrollToWork}
                  className="mt-4 inline-flex items-center gap-1.5 font-mono-tech text-xs font-medium text-[var(--accent-bright)] underline decoration-[var(--accent-line)] underline-offset-4 transition-colors hover:decoration-[var(--accent-bright)]"
                >
                  <span>{heroCopy.act2.cta}</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* ACT 1: Battō — Unsheathed Blade & Systems Discipline */}
              <div
                className={`absolute bottom-14 left-5 right-5 max-w-lg transition-all ease-out md:bottom-18 md:left-10 ${
                  isAct1Visible
                    ? "translate-y-0 opacity-100 duration-300 delay-150"
                    : "pointer-events-none translate-y-3 opacity-0 duration-150"
                }`}
              >
                <div className="font-mono-tech text-[11px] text-[var(--accent-bright)]">
                  {heroCopy.act1.eyebrow}
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
                  {heroCopy.act1.headline}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {heroCopy.act1.body}
                </p>
              </div>

              {/* ACT 2: Zanshin — Measured Execution */}
              <div
                className={`absolute bottom-14 left-5 right-5 max-w-lg transition-all ease-out md:bottom-18 md:left-10 ${
                  isAct2Visible
                    ? "translate-y-0 opacity-100 duration-300 delay-150"
                    : "pointer-events-none translate-y-3 opacity-0 duration-150"
                }`}
              >
                <div className="font-mono-tech text-[11px] text-[var(--accent-bright)]">
                  {heroCopy.act2.eyebrow}
                </div>
                <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-[var(--ink-primary)] md:text-4xl">
                  {heroCopy.act2.headline}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {heroCopy.act2.body}
                </p>
                <button
                  type="button"
                  tabIndex={isAct2Visible ? 0 : -1}
                  onClick={scrollToWork}
                  className="mt-4 inline-flex items-center gap-1.5 font-mono-tech text-xs font-medium text-[var(--accent-bright)] underline decoration-[var(--accent-line)] underline-offset-4 transition-colors hover:decoration-[var(--accent-bright)]"
                >
                  <span>{heroCopy.act2.cta}</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Bottom Scrubber Instrument Bar */}
        <div className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--paper)]/85 backdrop-blur-sm">
          <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-4 px-5 md:px-10">
            <div className="flex items-center gap-4">
              <span
                ref={frameReadoutRef}
                className="font-mono-tech text-[11px] text-[var(--ink-secondary)]"
              >
                {heroCopy.scrubber.sequencePrefix} 000 / {heroCopy.scrubber.totalFrames}
              </span>

              {!reducedMotion && (
                <div
                  className="hidden items-center gap-1 sm:flex"
                  role="group"
                  aria-label={heroCopy.scrubber.chapterGroupAriaLabel}
                >
                  {heroCopy.scrubber.chapters.map((step) => (
                    <button
                      key={step.label}
                      type="button"
                      aria-label={`Jump to chapter ${step.label}: ${step.title}`}
                      aria-pressed={activeAct === step.idx}
                      onClick={() => scrollToAct(step.frac)}
                      className={`rounded-[4px] border px-2 py-0.5 font-mono-tech text-[11px] transition-colors ${
                        activeAct === step.idx
                          ? "border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent-bright)]"
                          : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {step.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Live Purple -> Dark Orange -> Forged Yellow Scrubber Track */}
            <div className="relative hidden h-[2px] flex-1 max-w-xs overflow-hidden bg-[var(--border-subtle)] md:block">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-gradient-to-r from-[#7c3aed] via-[#ea580c] to-[#facc15]"
                style={{ transform: "scaleX(0.015)" }}
              />
            </div>

            <button
              type="button"
              onClick={scrollToWork}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[4px] px-1 py-0.5 font-mono-tech text-[11px] text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-bright)]"
            >
              <span>
                {activeAct === 0
                  ? heroCopy.scrubber.skipAtStart
                  : heroCopy.scrubber.skipActive}
              </span>
              <ArrowDown className="h-3 w-3 text-[var(--accent-bright)]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
