import React from 'react';
import type { ErrorCategory, Molecule } from '../types';

export const ERROR_CATEGORY_LABELS: Record<ErrorCategory, string> = {
  mehrfachbindung: 'Mehrfachbindung',
  geometrie: 'Geometrie / Freie EP',
  winkel: 'Bindungswinkel',
  dipol: 'Dipol / Symmetrie',
  hybridisierung: 'Hybridisierung / π-Bindung',
  sz5_regel: 'SZ-5-Äquatorialregel',
  freie_ep: 'Freie Elektronenpaare',
  raumform: '3D-Raumform',
  konformation: 'Konformation',
};

export const LEVEL_SHORT_LABELS: Record<1 | 2 | 3, { title: string; subtitle: string }> = {
  1: { title: 'Stufe 1', subtitle: 'Einstieg & Strichformel' },
  2: { title: 'Stufe 2', subtitle: 'Dipol, Organik & Ionen' },
  3: { title: 'Stufe 3', subtitle: 'Ringe, σ/π & SZ 5–6' },
};

export const RANKS = [
  { name: '2D-Einsteiger', minXp: 0, subtitle: 'Erste räumliche Strukturen' },
  { name: 'Winkel-Scout', minXp: 120, subtitle: 'Bindungswinkel & freie EP im Blick' },
  { name: 'VSEPR-Architekt', minXp: 320, subtitle: 'Sicher in AXₙEₘ & Geometrien' },
  { name: 'Dipol-Detektiv', minXp: 650, subtitle: 'Durchschaut 3D-Symmetriefallen' },
  { name: 'Hybrid-Stratege', minXp: 1100, subtitle: 'Meistert sp/sp²/sp³ & Konformationen' },
  { name: '3D-Molekül-Meister', minXp: 1800, subtitle: 'Matura- & Studienbrücken-Niveau' },
] as const;

export function getRankForXp(xp: number) {
  let currentIndex = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      currentIndex = i;
    }
  }
  const current = RANKS[currentIndex];
  const next = RANKS[currentIndex + 1] ?? null;
  const progress = next
    ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  return { current, next, currentIndex, progress };
}

export function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

const SUB_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};

const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁺': '+', '⁻': '−',
};

/**
 * Renders chemical formulas with clean HTML <sub> and <sup> tags for crisp typography.
 */
export function ChemFormula({ formula, className = '' }: { formula: string; className?: string }) {
  const parts: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < formula.length) {
    const ch = formula[i];
    if (SUB_MAP[ch]) {
      let run = '';
      while (i < formula.length && SUB_MAP[formula[i]]) {
        run += SUB_MAP[formula[i]];
        i++;
      }
      parts.push(
        <sub key={key++} className="text-[0.72em] leading-none font-semibold">
          {run}
        </sub>
      );
    } else if (SUP_MAP[ch]) {
      let run = '';
      while (i < formula.length && SUP_MAP[formula[i]]) {
        run += SUP_MAP[formula[i]];
        i++;
      }
      parts.push(
        <sup key={key++} className="text-[0.68em] leading-none font-semibold ml-[0.5px]">
          {run}
        </sup>
      );
    } else {
      let run = '';
      while (i < formula.length && !SUB_MAP[formula[i]] && !SUP_MAP[formula[i]]) {
        run += formula[i];
        i++;
      }
      parts.push(<span key={key++}>{run}</span>);
    }
  }

  return <span className={className}>{parts}</span>;
}

export function formatAxemCode(x: number, e: number): React.ReactNode {
  return (
    <span className="font-mono-num font-semibold tracking-tight">
      AX<sub className="text-[0.72em]">{x}</sub>
      {e > 0 && (
        <>
          E<sub className="text-[0.72em]">{e}</sub>
        </>
      )}
    </span>
  );
}

/**
 * Generates targeted pedagogical diagnosis if a student confuses electron geometry
 * with molecular geometry (e.g. tetrahedral instead of bent for H2O or trigonal-pyramidal for NH3).
 */
export function getGeometryMistakeDiagnosis(molecule: Molecule, chosenId: string): string {
  const { e, x, stericNumber } = molecule.axem;

  if (e > 0) {
    if (
      (chosenId === 'tetrahedral' && stericNumber === 4) ||
      (chosenId === 'trigonal_planar' && stericNumber === 3) ||
      (chosenId === 'trigonal_bipyramidal' && stericNumber === 5) ||
      (chosenId === 'octahedral' && stericNumber === 6)
    ) {
      return `Klassische VSEPR-Falle! „${molecule.electronGeometry}“ beschreibt die Anordnung ALLER ${stericNumber} Elektronengruppen. Da ${e} freie${e === 1 ? 's' : ''} Elektronenpaar${e === 1 ? '' : 'e'} unsichtbar für die Atomform ${e === 1 ? 'ist' : 'sind'}, ist die Molekülgeometrie ${molecule.molecularGeometryName}!`;
    }
  }

  if (chosenId === 'linear' && molecule.molecularGeometryId === 'bent') {
    return `Achtung: ${molecule.formula} besitzt ${e} freie${e === 1 ? 's' : ''} Elektronenpaar${e === 1 ? '' : 'e'} am Zentralatom. Diese drücken die Bindungen aus der 180°-Geraden → ${molecule.molecularGeometryName} (${molecule.realAngle})!`;
  }

  if (chosenId === 'tetrahedral' && molecule.molecularGeometryId === 'square_planar') {
    return `Trotz 4 Bindungspartnern (X = 4) trägt das Zentralatom 2 freie Elektronenpaare in trans-Stellung (SZ 6) → ${molecule.molecularGeometryName} (90°), nicht tetraedrisch!`;
  }

  if (chosenId === 'trigonal_planar' && molecule.molecularGeometryId === 'trigonal_pyramidal') {
    return `Bei X = 3 darf das ${e} freie Elektronenpaar am Zentralatom nicht übersehen werden: Es drückt die 3 Bindungen aus der Ebene → ${molecule.molecularGeometryName} (${molecule.realAngle}).`;
  }

  if (chosenId === 'trigonal_pyramidal' && molecule.molecularGeometryId === 't_shaped') {
    return `Hier liegt Sterische Zahl 5 (AX₃E₂) vor: Beide freien EP sitzen äquatorial → die 3 Atome bilden ein „T“ (${molecule.realAngle}), keine Pyramide!`;
  }

  return `${molecule.formula} hat ${x} Bindungspartner und ${e} freie${e === 1 ? 's' : ''} EP → ${molecule.molecularGeometryName} (${molecule.realAngle}). ${molecule.diagnosis}`;
}

export function getUniqueElements(molecule: Molecule): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const a of molecule.atoms) {
    if (!seen.has(a.el)) {
      seen.add(a.el);
      ordered.push(a.el);
    }
  }
  return ordered;
}
