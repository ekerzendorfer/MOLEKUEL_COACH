import React from 'react';
import type { BondType, CenterAtomInfo } from '../types';

interface Lewis2DSvgProps {
  centerAtomInfo: CenterAtomInfo;
  charge?: number;
  className?: string;
}

type Direction = [number, number];

/**
 * Neutral 2D Lewis dash formula SVG (strictly 90° cross / horizontal layout)
 * so SEK-1 learners can visually count bonded atoms and amber lone-pair dashes
 * without spoiling the true 3D VSEPR angle!
 */
export const Lewis2DSvg: React.FC<Lewis2DSvgProps> = ({
  centerAtomInfo,
  charge = 0,
  className = '',
}) => {
  const { el, ligandBonds, lonePairs } = centerAtomInfo;
  const cx = 64;
  const cy = 34;

  // Cardinal 90° directions: Left, Right, Bottom, Top (neutral cross — never reveals 104.5° or 107°!)
  let ligandDirs: Direction[];
  let lpDirs: Direction[];

  const n = ligandBonds.length;
  if (n === 2) {
    // Always horizontal Left–Center–Right so bent molecules (H2O, SO2, H2S) aren't spoiled!
    ligandDirs = [
      [-1, 0],
      [1, 0],
    ];
    lpDirs = [
      [0, -1],
      [0, 1],
      [-0.72, -0.72],
    ];
  } else if (n === 3) {
    // Neutral T-cross (Left, Right, Bottom) + lone pair slots Top / diagonals
    ligandDirs = [
      [-1, 0],
      [1, 0],
      [0, 1],
    ];
    lpDirs = [
      [0, -1],
      [-0.74, -0.68],
      [0.74, -0.68],
    ];
  } else if (n === 4) {
    // Neutral 90° cross (Left, Right, Top, Bottom)
    ligandDirs = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    lpDirs = [
      [0.72, -0.72],
      [-0.72, 0.72],
      [-0.72, -0.72],
    ];
  } else if (n === 5) {
    ligandDirs = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [0.92, -0.4],
      [0.92, 0.4],
    ];
    lpDirs = [
      [-0.76, -0.66],
      [-0.76, 0.66],
    ];
  } else {
    // 6 ligands: symmetric 6-spoke neutral star
    ligandDirs = [
      [0, -1],
      [0, 1],
      [-0.92, -0.4],
      [-0.92, 0.4],
      [0.92, -0.4],
      [0.92, 0.4],
    ];
    lpDirs = [];
  }

  const bondStart = 11.5;
  const bondEnd = 25.5;
  const atomDist = 35;

  const renderBond = (dx: number, dy: number, type: BondType, key: number) => {
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;

    const x1 = cx + ux * bondStart;
    const y1 = cy + uy * bondStart;
    const x2 = cx + ux * bondEnd;
    const y2 = cy + uy * bondEnd;

    if (type === 'single') {
      return (
        <line
          key={key}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          className="stroke-slate-700 dark:stroke-slate-300"
          strokeWidth={1.9}
          strokeLinecap="round"
        />
      );
    }

    if (type === 'double') {
      const sep = 2.2;
      return (
        <g key={key} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} strokeLinecap="round">
          <line x1={x1 + px * sep} y1={y1 + py * sep} x2={x2 + px * sep} y2={y2 + py * sep} />
          <line x1={x1 - px * sep} y1={y1 - py * sep} x2={x2 - px * sep} y2={y2 - py * sep} />
        </g>
      );
    }

    if (type === 'triple') {
      const sep = 3.0;
      return (
        <g key={key} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.4} strokeLinecap="round">
          <line x1={x1} y1={y1} x2={x2} y2={y2} />
          <line x1={x1 + px * sep} y1={y1 + py * sep} x2={x2 + px * sep} y2={y2 + py * sep} />
          <line x1={x1 - px * sep} y1={y1 - py * sep} x2={x2 - px * sep} y2={y2 - py * sep} />
        </g>
      );
    }

    // aromatic: 1 solid + 1 dashed
    const sep = 2.0;
    return (
      <g key={key} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.5} strokeLinecap="round">
        <line x1={x1 + px * sep} y1={y1 + py * sep} x2={x2 + px * sep} y2={y2 + py * sep} />
        <line
          x1={x1 - px * sep}
          y1={y1 - py * sep}
          x2={x2 - px * sep}
          y2={y2 - py * sep}
          strokeDasharray="2.4 2.2"
        />
      </g>
    );
  };

  const renderLonePairBar = (dx: number, dy: number, key: number) => {
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Perpendicular tangent bar for lone pair dash
    const px = -uy;
    const py = ux;
    const dist = 12.2;
    const halfLen = 5.4;
    const mx = cx + ux * dist;
    const my = cy + uy * dist;
    return (
      <line
        key={key}
        x1={mx - px * halfLen}
        y1={my - py * halfLen}
        x2={mx + px * halfLen}
        y2={my + py * halfLen}
        className="stroke-amber-600 dark:stroke-amber-400"
        strokeWidth={2.7}
        strokeLinecap="round"
      />
    );
  };

  const formatCharge = (c: number) => {
    if (c === 0) return '';
    if (c === 1) return '+';
    if (c === -1) return '−';
    return c > 0 ? `${c}+` : `${Math.abs(c)}−`;
  };

  return (
    <svg
      viewBox="0 0 128 68"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label={`2D-Strichformel von ${el} mit ${ligandBonds.length} Bindungen und ${lonePairs} freien Elektronenpaaren`}
    >
      {/* Subtle brackets for ions */}
      {charge !== 0 && (
        <g className="stroke-slate-400 dark:stroke-slate-500" strokeWidth={1.4} fill="none">
          <path d="M 16 10 L 10 10 L 10 58 L 16 58" />
          <path d="M 106 10 L 112 10 L 112 58 L 106 58" />
          <text
            x="119"
            y="18"
            textAnchor="middle"
            className="fill-slate-600 dark:fill-slate-300 font-bold"
            style={{ fontSize: '10px', stroke: 'none' }}
          >
            {formatCharge(charge)}
          </text>
        </g>
      )}

      {/* Bonds & Ligand Labels */}
      {ligandBonds.map((bond, i) => {
        const dir = ligandDirs[i] ?? [1, 0];
        const len = Math.hypot(dir[0], dir[1]) || 1;
        const ux = dir[0] / len;
        const uy = dir[1] / len;
        // Slightly tighter vertical distance for top/bottom so text fits comfortably inside 68px height
        const dist = Math.abs(uy) > 0.75 ? 27.5 : atomDist;
        const lx = cx + ux * dist;
        const ly = cy + uy * dist;
        return (
          <g key={i}>
            {renderBond(
              ux,
              uy,
              bond.bondType,
              i
            )}
            <text
              x={lx}
              y={ly + 3.8}
              textAnchor="middle"
              className="fill-slate-700 dark:fill-slate-200 font-semibold"
              style={{ fontSize: bond.el.length > 1 ? '10.5px' : '11.5px', fontFamily: 'var(--font-display)' }}
            >
              {bond.el}
            </text>
          </g>
        );
      })}

      {/* Amber Lone Pair Dashes */}
      {Array.from({ length: lonePairs }).map((_, i) => {
        const dir = lpDirs[i] ?? [0, -1];
        return renderLonePairBar(dir[0], dir[1], i);
      })}

      {/* Central Atom Symbol */}
      <text
        x={cx}
        y={cy + 4.4}
        textAnchor="middle"
        className="fill-slate-900 dark:fill-white font-extrabold"
        style={{ fontSize: el.length > 1 ? '12px' : '13px', fontFamily: 'var(--font-display)' }}
      >
        {el}
      </text>
    </svg>
  );
};
