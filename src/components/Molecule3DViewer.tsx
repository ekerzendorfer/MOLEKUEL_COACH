import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Atom3D, Bond3D, DipoleInfo, LonePair3D, Molecule } from '../types';

type Mat3 = [number, number, number, number, number, number, number, number, number];
type Vec3 = [number, number, number];

interface CPKStyle {
  base: string;
  highlight: string;
  shadow: string;
  text: string;
  stroke?: string;
  radius: number;
}

const CPK_PALETTE: Record<string, CPKStyle> = {
  C: { base: '#334155', highlight: '#94a3b8', shadow: '#0f172a', text: '#f8fafc', radius: 0.42 },
  H: { base: '#e2e8f0', highlight: '#ffffff', shadow: '#94a3b8', text: '#1e293b', stroke: '#94a3b8', radius: 0.28 },
  O: { base: '#ef4444', highlight: '#fca5a5', shadow: '#991b1b', text: '#ffffff', radius: 0.39 },
  N: { base: '#2563eb', highlight: '#93c5fd', shadow: '#1e3a8a', text: '#ffffff', radius: 0.40 },
  Cl: { base: '#16a34a', highlight: '#86efac', shadow: '#14532d', text: '#ffffff', radius: 0.47 },
  F: { base: '#84cc16', highlight: '#d9f99d', shadow: '#3f6212', text: '#0f172a', radius: 0.36 },
  Br: { base: '#991b1b', highlight: '#f87171', shadow: '#450a0a', text: '#ffffff', radius: 0.50 },
  S: { base: '#eab308', highlight: '#fef08a', shadow: '#854d0e', text: '#1e293b', radius: 0.47 },
  P: { base: '#f97316', highlight: '#fdba74', shadow: '#9a3412', text: '#ffffff', radius: 0.46 },
  B: { base: '#f43f5e', highlight: '#fda4af', shadow: '#9f1239', text: '#ffffff', radius: 0.42 },
  Be: { base: '#14b8a6', highlight: '#99f6e4', shadow: '#115e59', text: '#ffffff', radius: 0.41 },
  Xe: { base: '#7c3aed', highlight: '#c4b5fd', shadow: '#4c1d95', text: '#ffffff', radius: 0.52 },
  A: { base: '#0f766e', highlight: '#5eead4', shadow: '#115e59', text: '#ffffff', radius: 0.46 },
  X: { base: '#3b82f6', highlight: '#bfdbfe', shadow: '#1d4ed8', text: '#ffffff', radius: 0.37 },
};

function getCpk(el: string): CPKStyle {
  return CPK_PALETTE[el] ?? {
    base: '#64748b',
    highlight: '#cbd5e1',
    shadow: '#334155',
    text: '#ffffff',
    radius: 0.42,
  };
}

function mulMat3(a: Mat3, b: Mat3): Mat3 {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function rotX(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

function rotY(rad: number): Mat3 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function transformVec(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

function orthonormalize(m: Mat3): Mat3 {
  const r0: Vec3 = [m[0], m[1], m[2]];
  const l0 = Math.hypot(r0[0], r0[1], r0[2]) || 1;
  const u0: Vec3 = [r0[0] / l0, r0[1] / l0, r0[2] / l0];

  const r1: Vec3 = [m[3], m[4], m[5]];
  const dot01 = u0[0] * r1[0] + u0[1] * r1[1] + u0[2] * r1[2];
  const o1: Vec3 = [r1[0] - dot01 * u0[0], r1[1] - dot01 * u0[1], r1[2] - dot01 * u0[2]];
  const l1 = Math.hypot(o1[0], o1[1], o1[2]) || 1;
  const u1: Vec3 = [o1[0] / l1, o1[1] / l1, o1[2] / l1];

  const u2: Vec3 = [
    u0[1] * u1[2] - u0[2] * u1[1],
    u0[2] * u1[0] - u0[0] * u1[2],
    u0[0] * u1[1] - u0[1] * u1[0],
  ];
  return [u0[0], u0[1], u0[2], u1[0], u1[1], u1[2], u2[0], u2[1], u2[2]];
}

const DEFAULT_ROT: Mat3 = mulMat3(rotX((22 * Math.PI) / 180), rotY((28 * Math.PI) / 180));

export interface Molecule3DViewerProps {
  /** Real molecule from database */
  molecule?: Molecule | null;
  /** Generic VSEPR preview atoms/bonds/LPs when in constructor step 1 */
  previewModel?: {
    atoms: Atom3D[];
    bonds: Bond3D[];
    lonePairs: LonePair3D[];
    angleAtoms?: [string, string, string];
    approxAngleLabel?: string;
    axemLabel?: string;
  } | null;
  enValues?: Record<string, number>;
  showLonePairs: boolean;
  onToggleLonePairs?: () => void;
  showAngle: boolean;
  onToggleAngle?: () => void;
  showDipole: boolean;
  onToggleDipole?: () => void;
  allowOverlayToggles?: {
    ep?: boolean;
    angle?: boolean;
    dipole?: boolean;
  };
  hideConformation?: boolean;
  heightClass?: string;
  compact?: boolean;
  isDark?: boolean;
  resetTrigger?: string | number;
}

export const Molecule3DViewer: React.FC<Molecule3DViewerProps> = ({
  molecule,
  previewModel,
  enValues = {},
  showLonePairs,
  onToggleLonePairs,
  showAngle,
  onToggleAngle,
  showDipole,
  onToggleDipole,
  allowOverlayToggles = { ep: true, angle: true, dipole: true },
  hideConformation = false,
  heightClass = 'h-[205px] sm:h-[225px]',
  compact = false,
  isDark = false,
  resetTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const rotRef = useRef<Mat3>([...DEFAULT_ROT] as Mat3);
  const targetRotRef = useRef<Mat3 | null>(null);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTapRef = useRef<number>(0);

  // Smooth morph state for atoms and lone pairs
  const prevAtomsRef = useRef<Map<string, Vec3>>(new Map());
  const prevLpsRef = useRef<Map<string, Vec3>>(new Map());

  const [hasRotated, setHasRotated] = useState(false);

  const activeAtoms = previewModel ? previewModel.atoms : molecule?.atoms ?? [];
  const activeBonds = previewModel ? previewModel.bonds : molecule?.bonds ?? [];
  const activeLps = previewModel ? previewModel.lonePairs : molecule?.lonePairs ?? [];
  const activeAngleAtoms = previewModel ? previewModel.angleAtoms : molecule?.angleAtoms;
  const activeAngleLabel = previewModel ? previewModel.approxAngleLabel ?? '' : molecule?.realAngle ?? '';
  const activeDipole: DipoleInfo | null = previewModel ? null : molecule?.dipole ?? null;
  const focusAtomId = previewModel ? null : molecule?.focusLabel ? molecule.focusAtomId : null;
  const conformationText =
    !previewModel && !hideConformation && molecule?.conformation ? molecule.conformation : null;

  // Reset rotation softly when molecule changes
  useEffect(() => {
    targetRotRef.current = [...DEFAULT_ROT] as Mat3;
  }, [resetTrigger]);

  const handleReset = () => {
    targetRotRef.current = [...DEFAULT_ROT] as Mat3;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;
    let width = container.clientWidth || 340;
    let height = container.clientHeight || 210;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(180, rect.width);
      height = Math.max(150, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const render = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = canvas.width / width;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Smoothly interpolate toward target rotation if resetting
      if (targetRotRef.current) {
        const cur = rotRef.current;
        const tgt = targetRotRef.current;
        let diff = 0;
        const next: Mat3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let i = 0; i < 9; i++) {
          const d = tgt[i] - cur[i];
          diff += Math.abs(d);
          next[i] = cur[i] + d * 0.16;
        }
        rotRef.current = orthonormalize(next);
        if (diff < 0.008) {
          rotRef.current = [...tgt] as Mat3;
          targetRotRef.current = null;
        }
      }

      // Compute centroid & bounding radius
      let cx = 0;
      let cy = 0;
      let cz = 0;
      if (activeAtoms.length > 0) {
        for (const a of activeAtoms) {
          cx += a.x;
          cy += a.y;
          cz += a.z;
        }
        cx /= activeAtoms.length;
        cy /= activeAtoms.length;
        cz /= activeAtoms.length;
      }

      // Smoothly interpolate atom positions for live VSEPR morphing
      const lerpedPositions = new Map<string, Vec3>();
      for (const a of activeAtoms) {
        const targetPos: Vec3 = [a.x - cx, a.y - cy, a.z - cz];
        const prev = prevAtomsRef.current.get(a.id);
        if (prev && previewModel) {
          const lp: Vec3 = [
            prev[0] + (targetPos[0] - prev[0]) * 0.24,
            prev[1] + (targetPos[1] - prev[1]) * 0.24,
            prev[2] + (targetPos[2] - prev[2]) * 0.24,
          ];
          lerpedPositions.set(a.id, lp);
          prevAtomsRef.current.set(a.id, lp);
        } else {
          lerpedPositions.set(a.id, targetPos);
          prevAtomsRef.current.set(a.id, targetPos);
        }
      }
      // Clean stale IDs
      if (prevAtomsRef.current.size > activeAtoms.length + 4) {
        const valid = new Set(activeAtoms.map((a) => a.id));
        for (const key of prevAtomsRef.current.keys()) {
          if (!valid.has(key)) prevAtomsRef.current.delete(key);
        }
      }

      let maxR = 1.35;
      for (const a of activeAtoms) {
        const p = lerpedPositions.get(a.id)!;
        const r = Math.hypot(p[0], p[1], p[2]) + getCpk(a.el).radius + (showLonePairs ? 0.45 : 0.15);
        if (r > maxR) maxR = r;
      }
      if (showLonePairs && activeLps.length > 0) {
        for (const lp of activeLps) {
          const base = lerpedPositions.get(lp.atomId);
          if (base) {
            const r = Math.hypot(base[0] + lp.dx * 1.15, base[1] + lp.dy * 1.15, base[2] + lp.dz * 1.15) + 0.45;
            if (r > maxR) maxR = r;
          }
        }
      }

      const rot = rotRef.current;
      const fov = 9.5;
      const camDist = 7.2;
      const minDim = Math.min(width, height);
      const scale = (minDim * 0.43) / maxR;
      const centerX = width / 2;
      const centerY = height / 2 + (compact ? 2 : 6);

      const project = (p: Vec3): { sx: number; sy: number; z: number; persp: number } => {
        const r = transformVec(rot, p);
        const persp = fov / (camDist - r[2]);
        return {
          sx: centerX + r[0] * scale * persp,
          sy: centerY - r[1] * scale * persp,
          z: r[2],
          persp,
        };
      };

      // Subtle laboratory radial spotlight backdrop
      const bgGrad = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, Math.max(width, height) * 0.62);
      if (isDark) {
        bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.55)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      } else {
        bgGrad.addColorStop(0, 'rgba(241, 245, 249, 0.9)');
        bgGrad.addColorStop(1, 'rgba(248, 250, 252, 0)');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      interface DrawItem {
        z: number;
        draw: () => void;
      }
      const drawQueue: DrawItem[] = [];

      const atomMap = new Map<string, Atom3D>();
      const projMap = new Map<string, { sx: number; sy: number; z: number; persp: number }>();
      for (const a of activeAtoms) {
        atomMap.set(a.id, a);
        projMap.set(a.id, project(lerpedPositions.get(a.id)!));
      }

      // 1. Bonds
      for (const b of activeBonds) {
        const p1 = projMap.get(b.from);
        const p2 = projMap.get(b.to);
        if (!p1 || !p2) continue;

        const zAvg = (p1.z + p2.z) * 0.5 - 0.05;
        drawQueue.push({
          z: zAvg,
          draw: () => {
            const dx = p2.sx - p1.sx;
            const dy = p2.sy - p1.sy;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const depthFactor = Math.max(0.75, Math.min(1.25, (p1.persp + p2.persp) * 0.5));
            const baseStroke = isDark ? '#94a3b8' : '#64748b';
            const hiStroke = isDark ? '#cbd5e1' : '#94a3b8';

            const drawCyl = (ox: number, oy: number, w: number, dashed = false) => {
              ctx.save();
              ctx.beginPath();
              if (dashed) ctx.setLineDash([4.5, 4]);
              ctx.moveTo(p1.sx + ox, p1.sy + oy);
              ctx.lineTo(p2.sx + ox, p2.sy + oy);
              ctx.lineWidth = w;
              ctx.lineCap = 'round';
              ctx.strokeStyle = baseStroke;
              ctx.stroke();

              if (!dashed && w >= 4) {
                ctx.beginPath();
                ctx.moveTo(p1.sx + ox - nx * 0.9, p1.sy + oy - ny * 0.9);
                ctx.lineTo(p2.sx + ox - nx * 0.9, p2.sy + oy - ny * 0.9);
                ctx.lineWidth = Math.max(1.2, w * 0.28);
                ctx.strokeStyle = hiStroke;
                ctx.stroke();
              }
              ctx.restore();
            };

            if (b.type === 'single') {
              drawCyl(0, 0, Math.max(3.2, 5.2 * depthFactor * Math.min(1.15, scale / 32)));
            } else if (b.type === 'double') {
              const sep = Math.max(2.6, 3.6 * depthFactor);
              const w = Math.max(2.4, 3.4 * depthFactor);
              drawCyl(nx * sep, ny * sep, w);
              drawCyl(-nx * sep, -ny * sep, w);
            } else if (b.type === 'triple') {
              const sep = Math.max(3.6, 4.8 * depthFactor);
              const w = Math.max(2.0, 2.7 * depthFactor);
              drawCyl(0, 0, w);
              drawCyl(nx * sep, ny * sep, w);
              drawCyl(-nx * sep, -ny * sep, w);
            } else if (b.type === 'aromatic') {
              const sep = Math.max(2.6, 3.6 * depthFactor);
              const w = Math.max(2.4, 3.4 * depthFactor);
              drawCyl(nx * sep * 0.8, ny * sep * 0.8, w, false);
              drawCyl(-nx * sep * 0.8, -ny * sep * 0.8, Math.max(1.8, w * 0.72), true);
            }
          },
        });
      }

      // 2. Lone Pairs (Amber-Gold Orbital Lobes)
      if (showLonePairs && activeLps.length > 0) {
        activeLps.forEach((lp, idx) => {
          const basePos = lerpedPositions.get(lp.atomId);
          if (!basePos) return;
          const lpKey = `${lp.atomId}_${idx}`;
          const targetDir: Vec3 = [lp.dx, lp.dy, lp.dz];
          const prevDir = prevLpsRef.current.get(lpKey);
          let dir: Vec3 = targetDir;
          if (prevDir && previewModel) {
            dir = [
              prevDir[0] + (targetDir[0] - prevDir[0]) * 0.24,
              prevDir[1] + (targetDir[1] - prevDir[1]) * 0.24,
              prevDir[2] + (targetDir[2] - prevDir[2]) * 0.24,
            ];
            const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
            dir = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
          }
          prevLpsRef.current.set(lpKey, dir);

          const lobeLen = 1.08;
          const tip3D: Vec3 = [
            basePos[0] + dir[0] * lobeLen,
            basePos[1] + dir[1] * lobeLen,
            basePos[2] + dir[2] * lobeLen,
          ];
          const mid3D: Vec3 = [
            basePos[0] + dir[0] * (lobeLen * 0.62),
            basePos[1] + dir[1] * (lobeLen * 0.62),
            basePos[2] + dir[2] * (lobeLen * 0.62),
          ];

          const pBase = project(basePos);
          const pTip = project(tip3D);
          const pMid = project(mid3D);

          drawQueue.push({
            z: pMid.z,
            draw: () => {
              const dx = pTip.sx - pBase.sx;
              const dy = pTip.sy - pBase.sy;
              const dist = Math.hypot(dx, dy);
              const angle = Math.atan2(dy, dx);
              const lobeR = Math.max(12, 0.42 * scale * pTip.persp);

              ctx.save();
              ctx.translate(pBase.sx, pBase.sy);
              ctx.rotate(angle);

              // Glossy teardrop orbital lobe
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.bezierCurveTo(
                dist * 0.42,
                -lobeR * 1.18,
                dist + lobeR * 0.62,
                -lobeR * 0.92,
                dist + lobeR * 0.45,
                0
              );
              ctx.bezierCurveTo(
                dist + lobeR * 0.62,
                lobeR * 0.92,
                dist * 0.42,
                lobeR * 1.18,
                0,
                0
              );
              ctx.closePath();

              const grad = ctx.createRadialGradient(
                dist * 0.72,
                -lobeR * 0.25,
                lobeR * 0.1,
                dist * 0.75,
                0,
                lobeR * 1.2
              );
              grad.addColorStop(0, 'rgba(254, 240, 138, 0.86)');
              grad.addColorStop(0.55, 'rgba(245, 158, 11, 0.56)');
              grad.addColorStop(1, 'rgba(180, 83, 9, 0.22)');
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.strokeStyle = 'rgba(217, 119, 6, 0.62)';
              ctx.lineWidth = 1.2;
              ctx.stroke();

              // Two dark electron dots inside the lobe head
              const dotX = Math.max(dist * 0.78, lobeR * 0.5);
              const dotSep = Math.max(3.2, lobeR * 0.28);
              const dotR = Math.max(2.1, lobeR * 0.14);
              ctx.fillStyle = '#451a03';
              ctx.beginPath();
              ctx.arc(dotX, -dotSep, dotR, 0, Math.PI * 2);
              ctx.arc(dotX, dotSep, dotR, 0, Math.PI * 2);
              ctx.fill();

              ctx.restore();
            },
          });
        });
      }

      // 3. Atoms (CPK spheres with specular highlight + element label)
      for (const a of activeAtoms) {
        const p = projMap.get(a.id)!;
        const style = getCpk(a.el);
        const radius = Math.max(8.5, style.radius * scale * p.persp);
        const isFocus = focusAtomId === a.id;

        drawQueue.push({
          z: p.z,
          draw: () => {
            ctx.save();

            // Focus atom indigo ring halo
            if (isFocus) {
              ctx.beginPath();
              ctx.arc(p.sx, p.sy, radius + 5.5, 0, Math.PI * 2);
              ctx.strokeStyle = isDark ? 'rgba(129, 140, 248, 0.92)' : 'rgba(79, 70, 229, 0.88)';
              ctx.lineWidth = 2.6;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(p.sx, p.sy, radius + 9, 0, Math.PI * 2);
              ctx.strokeStyle = isDark ? 'rgba(129, 140, 248, 0.28)' : 'rgba(79, 70, 229, 0.22)';
              ctx.lineWidth = 3;
              ctx.stroke();
            }

            // 3D sphere shading
            const grad = ctx.createRadialGradient(
              p.sx - radius * 0.34,
              p.sy - radius * 0.36,
              radius * 0.08,
              p.sx,
              p.sy,
              radius
            );
            grad.addColorStop(0, style.highlight);
            grad.addColorStop(0.45, style.base);
            grad.addColorStop(1, style.shadow);

            ctx.beginPath();
            ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();

            if (style.stroke) {
              ctx.strokeStyle = style.stroke;
              ctx.lineWidth = 1.1;
              ctx.stroke();
            }

            // Element symbol
            if (radius >= 9.5) {
              const fontSize = Math.max(8.5, Math.min(15, radius * (a.el.length > 1 ? 0.72 : 0.88)));
              ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = style.text;
              ctx.fillText(a.el, p.sx, p.sy + 0.5);
            }

            ctx.restore();
          },
        });
      }

      // Sort back-to-front (Painter's Algorithm)
      drawQueue.sort((a, b) => a.z - b.z);
      for (const item of drawQueue) {
        item.draw();
      }

      // 4. 3D Bond Angle Arc Overlay (drawn crisply on top)
      if (showAngle && activeAngleAtoms) {
        const [aId, cId, bId] = activeAngleAtoms;
        const pA = lerpedPositions.get(aId);
        const pC = lerpedPositions.get(cId);
        const pB = lerpedPositions.get(bId);
        if (pA && pC && pB) {
          const v1: Vec3 = [pA[0] - pC[0], pA[1] - pC[1], pA[2] - pC[2]];
          const v2: Vec3 = [pB[0] - pC[0], pB[1] - pC[1], pB[2] - pC[2]];
          const l1 = Math.hypot(v1[0], v1[1], v1[2]) || 1;
          const l2 = Math.hypot(v2[0], v2[1], v2[2]) || 1;
          const u1: Vec3 = [v1[0] / l1, v1[1] / l1, v1[2] / l1];
          const u2: Vec3 = [v2[0] / l2, v2[1] / l2, v2[2] / l2];

          const arcRadius = Math.min(l1, l2) * 0.52;
          const steps = 18;
          const dot = Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1] + u1[2] * u2[2]));
          const omega = Math.acos(dot);

          // Handle 180° straight line cleanly by choosing a perpendicular axis
          let midNormal: Vec3 = [0, 1, 0];
          if (omega > 3.05) {
            const perp: Vec3 = Math.abs(u1[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
            const d = perp[0] * u1[0] + perp[1] * u1[1] + perp[2] * u1[2];
            const o: Vec3 = [perp[0] - d * u1[0], perp[1] - d * u1[1], perp[2] - d * u1[2]];
            const ol = Math.hypot(o[0], o[1], o[2]) || 1;
            midNormal = [o[0] / ol, o[1] / ol, o[2] / ol];
          }

          const arcPts: { sx: number; sy: number }[] = [];
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            let ptDir: Vec3;
            if (omega > 3.05) {
              const ang = t * Math.PI;
              ptDir = [
                Math.cos(ang) * u1[0] + Math.sin(ang) * midNormal[0],
                Math.cos(ang) * u1[1] + Math.sin(ang) * midNormal[1],
                Math.cos(ang) * u1[2] + Math.sin(ang) * midNormal[2],
              ];
            } else if (omega < 0.05) {
              ptDir = u1;
            } else {
              const sinO = Math.sin(omega);
              const w1 = Math.sin((1 - t) * omega) / sinO;
              const w2 = Math.sin(t * omega) / sinO;
              ptDir = [w1 * u1[0] + w2 * u2[0], w1 * u1[1] + w2 * u2[1], w1 * u1[2] + w2 * u2[2]];
            }
            const worldPt: Vec3 = [
              pC[0] + ptDir[0] * arcRadius,
              pC[1] + ptDir[1] * arcRadius,
              pC[2] + ptDir[2] * arcRadius,
            ];
            const proj = project(worldPt);
            arcPts.push({ sx: proj.sx, sy: proj.sy });
          }

          ctx.save();
          ctx.beginPath();
          arcPts.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          });
          ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Angle label pill near midpoint
          const midPt = arcPts[Math.floor(steps / 2)];
          if (midPt && activeAngleLabel) {
            const label = activeAngleLabel.replace(/\s*\([^)]*\)/g, '');
            ctx.font = '600 11px "IBM Plex Mono", monospace';
            const tw = ctx.measureText(label).width;
            const bx = midPt.sx - tw / 2 - 5;
            const by = midPt.sy - 16;
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.92)';
            ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(bx, by, tw + 10, 18, 5);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isDark ? '#e0f2fe' : '#0369a1';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, midPt.sx, by + 9.5);
          }
          ctx.restore();
        }
      }

      // 5. 3D Dipole Vectors Overlay (δ+ → δ- partial bond arrows + net dipole vector)
      if (showDipole && activeDipole) {
        const drawArrow2D = (
          x1: number,
          y1: number,
          x2: number,
          y2: number,
          color: string,
          lineWidth: number,
          headLen: number,
          withPlusTail = true
        ) => {
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len = Math.hypot(dx, dy);
          if (len < 10) return;
          const ux = dx / len;
          const uy = dy / len;
          const px = -uy;
          const py = ux;

          ctx.save();
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = lineWidth;
          ctx.lineCap = 'round';

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2 - ux * (headLen * 0.6), y2 - uy * (headLen * 0.6));
          ctx.stroke();

          // Crossbar at δ+ tail
          if (withPlusTail) {
            const cxTail = x1 + ux * Math.min(7, len * 0.22);
            const cyTail = y1 + uy * Math.min(7, len * 0.22);
            const bar = lineWidth * 1.9;
            ctx.beginPath();
            ctx.moveTo(cxTail - px * bar, cyTail - py * bar);
            ctx.lineTo(cxTail + px * bar, cyTail + py * bar);
            ctx.stroke();
          }

          // Arrowhead
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - ux * headLen + px * (headLen * 0.52), y2 - uy * headLen + py * (headLen * 0.52));
          ctx.lineTo(x2 - ux * headLen - px * (headLen * 0.52), y2 - uy * headLen - py * (headLen * 0.52));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        // Partial bond dipole arrows (ΔEN >= 0.4)
        for (const b of activeBonds) {
          const a1 = atomMap.get(b.from);
          const a2 = atomMap.get(b.to);
          if (!a1 || !a2) continue;
          const en1 = enValues[a1.el];
          const en2 = enValues[a2.el];
          if (en1 == null || en2 == null) continue;
          const delta = Math.abs(en1 - en2);
          if (delta < 0.4) continue;

          const fromPos = lerpedPositions.get(en1 < en2 ? a1.id : a2.id)!;
          const toPos = lerpedPositions.get(en1 < en2 ? a2.id : a1.id)!;

          // Slightly inset along bond so arrows don't cover element text
          const start3D: Vec3 = [
            fromPos[0] + (toPos[0] - fromPos[0]) * 0.22,
            fromPos[1] + (toPos[1] - fromPos[1]) * 0.22,
            fromPos[2] + (toPos[2] - fromPos[2]) * 0.22,
          ];
          const end3D: Vec3 = [
            fromPos[0] + (toPos[0] - fromPos[0]) * 0.78,
            fromPos[1] + (toPos[1] - fromPos[1]) * 0.78,
            fromPos[2] + (toPos[2] - fromPos[2]) * 0.78,
          ];
          const pStart = project(start3D);
          const pEnd = project(end3D);
          drawArrow2D(pStart.sx, pStart.sy, pEnd.sx, pEnd.sy, '#f97316', 2.2, 7.5, true);
        }

        // Prominent overall net dipole vector
        const nv = activeDipole.netVector;
        const nvLen = Math.hypot(nv[0], nv[1], nv[2]);
        if (activeDipole.isDipole && nvLen > 0.01) {
          const u: Vec3 = [nv[0] / nvLen, nv[1] / nvLen, nv[2] / nvLen];
          const span = Math.min(maxR * 0.85, 1.55);
          const pTail = project([-u[0] * span * 0.65, -u[1] * span * 0.65, -u[2] * span * 0.65]);
          const pHead = project([u[0] * span * 0.95, u[1] * span * 0.95, u[2] * span * 0.95]);
          const netColor = isDark ? '#34d399' : '#059669';

          // Soft glow backing
          drawArrow2D(pTail.sx, pTail.sy, pHead.sx, pHead.sy, isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.85)', 6.5, 13, true);
          drawArrow2D(pTail.sx, pTail.sy, pHead.sx, pHead.sy, netColor, 3.6, 11, true);

          // δ+ and δ- badges near ends
          ctx.save();
          ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = netColor;
          ctx.fillText('δ⁻', pHead.sx + (pHead.sx - pTail.sx >= 0 ? 11 : -11), pHead.sy - 8);
          ctx.fillText('δ⁺', pTail.sx - (pHead.sx - pTail.sx >= 0 ? 11 : -11), pTail.sy + 8);
          ctx.restore();
        } else if (activeDipole.category === 'symmetric_cancel') {
          ctx.save();
          const label = 'Σ = 0 (Symmetrie)';
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          const tw = ctx.measureText(label).width;
          const bx = centerX - tw / 2 - 8;
          const by = height - 28;
          ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 255, 255, 0.92)';
          ctx.strokeStyle = isDark ? '#fb923c' : '#ea580c';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(bx, by, tw + 16, 20, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = isDark ? '#fed7aa' : '#c2410c';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, centerX, by + 10.5);
          ctx.restore();
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [
    activeAtoms,
    activeBonds,
    activeLps,
    activeAngleAtoms,
    activeAngleLabel,
    activeDipole,
    enValues,
    focusAtomId,
    showLonePairs,
    showAngle,
    showDipole,
    isDark,
    compact,
    previewModel,
  ]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      handleReset();
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    draggingRef.current = true;
    targetRotRef.current = null;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };

    if (Math.abs(dx) + Math.abs(dy) > 1.2 && !hasRotated) {
      setHasRotated(true);
    }

    const sensitivity = 0.011;
    const deltaRot = mulMat3(rotX(dy * sensitivity), rotY(dx * sensitivity));
    rotRef.current = orthonormalize(mulMat3(deltaRot, rotRef.current));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const canToggleEp = allowOverlayToggles.ep !== false && !!onToggleLonePairs;
  const canToggleAngle = allowOverlayToggles.angle !== false && !!onToggleAngle;
  const canToggleDipole = allowOverlayToggles.dipole !== false && !!onToggleDipole && !previewModel && !!molecule?.dipole.enabled;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${heightClass} rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden select-none`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="block w-full h-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'none' }}
        aria-label={molecule ? `3D-Modell von ${molecule.name}` : 'Interaktives 3D-VSEPR-Modell'}
      />

      {/* Top Overlay Toggle Controls */}
      <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          {canToggleEp && (
            <button
              type="button"
              onClick={onToggleLonePairs}
              aria-pressed={showLonePairs}
              title="Freie Elektronenpaare (EP) ein-/ausblenden"
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                showLonePairs
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-700 dark:text-amber-300'
                  : 'bg-white/85 dark:bg-slate-900/85 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              EP
            </button>
          )}
          {canToggleAngle && (
            <button
              type="button"
              onClick={onToggleAngle}
              aria-pressed={showAngle}
              title="Bindungswinkel ein-/ausblenden"
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                showAngle
                  ? 'bg-sky-500/15 border-sky-500/50 text-sky-700 dark:text-sky-300'
                  : 'bg-white/85 dark:bg-slate-900/85 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              ∠
            </button>
          )}
          {canToggleDipole && (
            <button
              type="button"
              onClick={onToggleDipole}
              aria-pressed={showDipole}
              title="3D-Dipolvektoren ein-/ausblenden"
              className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                showDipole
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-white/85 dark:bg-slate-900/85 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              δ±
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleReset}
          title="3D-Ansicht zurücksetzen"
          aria-label="3D-Ansicht zurücksetzen"
          className="pointer-events-auto h-7 w-7 flex items-center justify-center rounded-lg bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Live Preview indicator */}
      {previewModel?.axemLabel && (
        <div className="absolute bottom-2 left-2.5 pointer-events-none px-2 py-0.5 rounded-md bg-teal-600/10 dark:bg-teal-400/15 text-teal-800 dark:text-teal-200 text-xs font-mono-num font-semibold">
          {previewModel.axemLabel}
        </div>
      )}

      {/* Conformation info chip (bottom-left) */}
      {conformationText && (
        <div className="absolute bottom-2 left-2.5 max-w-[70%] truncate pointer-events-none px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200/80 dark:border-slate-700/80">
          {conformationText}
        </div>
      )}

      {/* Focus atom indicator when multi-center molecule */}
      {!previewModel && molecule?.focusLabel && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 pointer-events-none px-2 py-0.5 rounded-md bg-indigo-50/90 dark:bg-indigo-950/85 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold border border-indigo-200/80 dark:border-indigo-800/80 whitespace-nowrap">
          Fokus: {molecule.focusLabel}
        </div>
      )}

      {/* Drag hint badge - fades after first rotation */}
      <div
        className={`absolute bottom-2 right-2.5 pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/70 dark:bg-slate-100/15 text-white dark:text-slate-200 text-[10px] font-medium transition-opacity duration-300 ${
          hasRotated ? 'opacity-0' : 'opacity-100'
        }`}
      >
        3D drehen
      </div>
    </div>
  );
};
