import type { Atom3D, Bond3D, CenterAtomInfo, LonePair3D } from '../types';

export interface GenericVseprModel {
  atoms: Atom3D[];
  bonds: Bond3D[];
  lonePairs: LonePair3D[];
  angleAtoms?: [string, string, string];
  approxAngleLabel: string;
  axemLabel: string;
  geometryHint: string;
}

function norm(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function formatSub(n: number): string {
  const map: Record<string, string> = {
    '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  };
  return String(n).split('').map((c) => map[c] ?? c).join('');
}

/**
 * Generates authentic 3D VSEPR preview coordinates for any (x, e) pair
 * so students watch the 3D geometry deform live as they adjust X (2..6) and E (0..3).
 */
export function buildGenericVseprPreview(
  x: number,
  e: number,
  centerAtomInfo?: CenterAtomInfo,
  friendlyLabels = false
): GenericVseprModel {
  const steric = x + e;
  const bondLen = 1.45;
  const ligandDirs: [number, number, number][] = [];
  const lpDirs: [number, number, number][] = [];
  let approxAngleLabel = '';
  let geometryHint = '';

  const deg = (a: number) => (a * Math.PI) / 180;

  if (steric <= 2) {
    // AX2 linear
    ligandDirs.push([-1, 0, 0], [1, 0, 0]);
    approxAngleLabel = '180°';
    geometryHint = 'Linear (SZ 2)';
  } else if (steric === 3) {
    if (e === 0) {
      // AX3 trigonal planar
      ligandDirs.push(
        [0, 1, 0],
        [-Math.sin(deg(120)), Math.cos(deg(120)), 0],
        [Math.sin(deg(120)), Math.cos(deg(120)), 0]
      );
      approxAngleLabel = '120°';
      geometryHint = 'Trigonal-planar (SZ 3)';
    } else {
      // AX2E1 bent (~118°)
      lpDirs.push([0, 1, 0]);
      const half = deg(59);
      ligandDirs.push([-Math.sin(half), -Math.cos(half), 0], [Math.sin(half), -Math.cos(half), 0]);
      approxAngleLabel = '< 120°';
      geometryHint = 'Gewinkelt (SZ 3)';
    }
  } else if (steric === 4) {
    if (e === 0) {
      // AX4 tetrahedral (109.5°)
      const t = deg(109.4712);
      const s = Math.sin(t);
      const c = Math.cos(t);
      ligandDirs.push(
        [0, 1, 0],
        [0, c, s],
        [s * Math.sin(deg(120)), c, s * Math.cos(deg(120))],
        [-s * Math.sin(deg(120)), c, s * Math.cos(deg(120))]
      );
      approxAngleLabel = '109,5°';
      geometryHint = 'Tetraedrisch (SZ 4)';
    } else if (e === 1) {
      // AX3E1 trigonal pyramidal (~107°)
      lpDirs.push([0, 1, 0]);
      const cone = deg(111.5);
      const s = Math.sin(cone);
      const c = Math.cos(cone);
      ligandDirs.push(
        [0, c, s],
        [s * Math.sin(deg(120)), c, s * Math.cos(deg(120))],
        [-s * Math.sin(deg(120)), c, s * Math.cos(deg(120))]
      );
      approxAngleLabel = '~107°';
      geometryHint = 'Trigonal-pyramidal (SZ 4)';
    } else {
      // AX2E2 bent (~104.5°)
      const half = deg(52.25);
      ligandDirs.push([-Math.sin(half), -Math.cos(half), 0], [Math.sin(half), -Math.cos(half), 0]);
      const lpHalf = deg(57);
      lpDirs.push([0, Math.cos(lpHalf), Math.sin(lpHalf)], [0, Math.cos(lpHalf), -Math.sin(lpHalf)]);
      approxAngleLabel = '~104,5°';
      geometryHint = 'Gewinkelt (SZ 4)';
    }
  } else if (steric === 5) {
    // Trigonal bipyramidal: 2 axial (±Y), 3 equatorial in XZ plane. Lone pairs always equatorial first!
    const ax: [number, number, number][] = [
      [0, 1, 0],
      [0, -1, 0],
    ];
    const eq: [number, number, number][] = [
      [1, 0, 0],
      [-0.5, 0, Math.sqrt(3) / 2],
      [-0.5, 0, -Math.sqrt(3) / 2],
    ];

    if (e === 0) {
      ligandDirs.push(...ax, ...eq);
      approxAngleLabel = '90° / 120°';
      geometryHint = 'Trigonal-bipyramidal (SZ 5)';
    } else if (e === 1) {
      // AX4E1 Seesaw: 1 LP at eq[0], axial bent slightly away (~173°), eq bent to ~102°
      lpDirs.push(eq[0]);
      ligandDirs.push(
        norm([-0.08, 1, 0]),
        norm([-0.08, -1, 0]),
        norm([-0.63, 0, 0.78]),
        norm([-0.63, 0, -0.78])
      );
      approxAngleLabel = '< 120° / < 90°';
      geometryHint = 'Wippe / Seesaw (SZ 5)';
    } else if (e === 2) {
      // AX3E2 T-shaped: 2 LP equatorial, 1 ligand at -X, 2 axial slightly tilted toward -X
      lpDirs.push([0.5, 0, Math.sqrt(3) / 2], [0.5, 0, -Math.sqrt(3) / 2]);
      ligandDirs.push(
        [-1, 0, 0],
        norm([-0.07, 1, 0]),
        norm([-0.07, -1, 0])
      );
      approxAngleLabel = '< 90°';
      geometryHint = 'T-förmig (SZ 5)';
    } else {
      // AX2E3 Linear: 3 LP equatorial belt, 2 ligands axial
      lpDirs.push(...eq);
      ligandDirs.push(...ax);
      approxAngleLabel = '180°';
      geometryHint = 'Linear (SZ 5)';
    }
  } else if (steric === 6) {
    // Octahedral (±X, ±Y, ±Z)
    if (e === 0) {
      ligandDirs.push([1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]);
      approxAngleLabel = '90°';
      geometryHint = 'Oktaedrisch (SZ 6)';
    } else if (e === 1) {
      // AX5E1 Square pyramidal: 1 LP at -Y, 4 basal ligands slightly pushed upward
      lpDirs.push([0, -1, 0]);
      const up = 0.09;
      ligandDirs.push(
        [0, 1, 0],
        norm([1, up, 0]),
        norm([-1, up, 0]),
        norm([0, up, 1]),
        norm([0, up, -1])
      );
      approxAngleLabel = '< 90°';
      geometryHint = 'Quadratisch-pyramidal (SZ 6)';
    } else if (e === 2) {
      // AX4E2 Square planar: 2 LP trans at ±Y
      lpDirs.push([0, 1, 0], [0, -1, 0]);
      ligandDirs.push([1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]);
      approxAngleLabel = '90°';
      geometryHint = 'Quadratisch-planar (SZ 6)';
    } else {
      // AX3E3 T-shaped (rare fallback)
      lpDirs.push([0, 1, 0], [0, -1, 0], [1, 0, 0]);
      ligandDirs.push([-1, 0, 0], [0, 0, 1], [0, 0, -1]);
      approxAngleLabel = '90°';
      geometryHint = 'T-förmig (SZ 6)';
    }
  } else {
    // SZ 7+ fallback (pentagonal bipyramidal distribution so any UI combination works cleanly)
    const total = x + e;
    const dirs: [number, number, number][] = [];
    // Fibonacci sphere distribution for smooth generic preview
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i++) {
      const y = 1 - (i / Math.max(1, total - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      dirs.push(norm([Math.cos(theta) * radius, y, Math.sin(theta) * radius]));
    }
    for (let i = 0; i < x; i++) ligandDirs.push(dirs[i]);
    for (let i = x; i < total; i++) lpDirs.push(dirs[i]);
    approxAngleLabel = 'SZ ' + steric;
    geometryHint = `Sterische Zahl ${steric}`;
  }

  const centerEl = centerAtomInfo?.el ?? 'A';
  const ligands = centerAtomInfo?.ligandElements ?? [];
  const atoms: Atom3D[] = [{ id: 'a0', el: centerEl, x: 0, y: 0, z: 0 }];
  const bonds: Bond3D[] = [];

  ligandDirs.forEach((d, idx) => {
    const n = norm(d);
    const id = `x${idx + 1}`;
    const ligandEl = ligands[idx] ?? ligands[0] ?? 'X';
    atoms.push({ id, el: ligandEl, x: n[0] * bondLen, y: n[1] * bondLen, z: n[2] * bondLen });
    bonds.push({ from: 'a0', to: id, type: 'single' });
  });

  const lonePairs: LonePair3D[] = lpDirs.map((d) => {
    const n = norm(d);
    return { atomId: 'a0', dx: n[0], dy: n[1], dz: n[2] };
  });

  const rawAxem = e > 0 ? `AX${formatSub(x)}E${formatSub(e)}` : `AX${formatSub(x)}`;
  const axemLabel = friendlyLabels
    ? `${x} Bindungen · ${e} ${e === 1 ? 'freies EP' : 'freie EP'}`
    : `Vorschau: ${rawAxem}`;
  const angleAtoms: [string, string, string] | undefined =
    ligandDirs.length >= 2 ? ['x1', 'a0', 'x2'] : undefined;

  return {
    atoms,
    bonds,
    lonePairs,
    angleAtoms,
    approxAngleLabel,
    axemLabel,
    geometryHint,
  };
}
