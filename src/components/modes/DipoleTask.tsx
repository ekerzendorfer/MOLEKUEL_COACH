import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, XCircle } from 'lucide-react';
import type { Molecule, VseprDatabase } from '../../types';
import { Molecule3DViewer } from '../Molecule3DViewer';
import { BottomActionBar } from '../BottomActionBar';
import { ChemFormula, getUniqueElements, vibrate } from '../../utils/chemistry';

interface DipoleTaskProps {
  molecule: Molecule;
  db: VseprDatabase;
  isDark: boolean;
  taskSeed: string;
  onResult: (res: { correct: boolean; usedHint: boolean; mistakeCategory?: string }) => void;
  onNext: () => void;
}

type DipoleCat = 'nonpolar_bonds' | 'symmetric_cancel' | 'dipole';

const OVERALL_OPTIONS: { id: DipoleCat; title: string; subtitle: string }[] = [
  { id: 'nonpolar_bonds', title: 'Unpolar', subtitle: 'unpolare Bindungen (ΔEN < 0,4)' },
  { id: 'symmetric_cancel', title: 'Unpolar', subtitle: 'Symmetrie hebt Dipole auf (Σ = 0)' },
  { id: 'dipole', title: 'Dipolmolekül', subtitle: 'asymmetrische Ladungsverteilung' },
];

export const DipoleTask: React.FC<DipoleTaskProps> = ({
  molecule,
  db,
  isDark,
  taskSeed,
  onResult,
  onNext,
}) => {
  const [polarChoice, setPolarChoice] = useState<boolean | null>(null);
  const [catChoice, setCatChoice] = useState<DipoleCat | null>(null);
  const [checked, setChecked] = useState(false);
  const [showEnStrip, setShowEnStrip] = useState(false);

  const [showEp, setShowEp] = useState(true);
  const [showAngle, setShowAngle] = useState(false);
  const [showDipole, setShowDipole] = useState(false);

  const elements = useMemo(() => getUniqueElements(molecule), [molecule]);

  const polarCorrect = polarChoice === molecule.dipole.polarBonds;
  const catCorrect = catChoice === molecule.dipole.category;
  const bothCorrect = polarCorrect && catCorrect;

  const handleCheck = () => {
    if (polarChoice === null || catChoice === null || checked) return;
    setChecked(true);
    setShowDipole(true);

    if (bothCorrect) {
      vibrate(20);
    } else {
      vibrate([30, 40, 30]);
    }

    onResult({
      correct: bothCorrect,
      usedHint: false,
      mistakeCategory: bothCorrect ? undefined : 'dipol',
    });
  };

  return (
    <div className="flex flex-col gap-2 pb-20">
      {/* Header + EN lookup toggle */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 shrink-0">
            <ChemFormula formula={molecule.formula} />
          </h2>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
            {molecule.name}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowEnStrip((v) => !v)}
          className="shrink-0 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <span>EN-Werte</span>
          {showEnStrip ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Collapsible EN reference strip */}
      {showEnStrip && (
        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">Pauling-EN:</span>
          {elements.map((el) => (
            <span key={el} className="font-mono-num text-slate-800 dark:text-slate-200">
              <strong>{el}</strong> = {String(db.meta.enValues[el] ?? '–').replace('.', ',')}
            </span>
          ))}
        </div>
      )}

      {/* 3D Viewer */}
      <Molecule3DViewer
        molecule={molecule}
        enValues={db.meta.enValues}
        showLonePairs={showEp}
        onToggleLonePairs={() => setShowEp((v) => !v)}
        showAngle={showAngle}
        onToggleAngle={() => setShowAngle((v) => !v)}
        showDipole={showDipole}
        onToggleDipole={() => setShowDipole((v) => !v)}
        allowOverlayToggles={{ ep: true, angle: true, dipole: checked }}
        heightClass="h-[188px] sm:h-[208px]"
        isDark={isDark}
        resetTrigger={taskSeed}
      />

      {/* Step 1: Polar bonds? */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          1. Polare Bindungen vorhanden (ΔEN ≥ 0,4)?
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { val: true, label: 'Ja (polar)' },
            { val: false, label: 'Nein (unpolar)' },
          ].map((opt) => {
            const isSel = polarChoice === opt.val;
            const isRight = molecule.dipole.polarBonds === opt.val;
            let cls =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100';
            if (checked) {
              if (isRight) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
              else if (isSel) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
              else cls = 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400';
            } else if (isSel) {
              cls = 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-400 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/30';
            }
            return (
              <button
                key={String(opt.val)}
                type="button"
                disabled={checked}
                onClick={() => {
                  setPolarChoice(opt.val);
                  if (!opt.val && catChoice === null) {
                    setCatChoice('nonpolar_bonds');
                  }
                  vibrate(8);
                }}
                className={`h-11 rounded-xl border text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] ${cls}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Overall Assessment */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          2. Gesamt-Beurteilung (3D-Symmetrie prüfen)
        </div>
        <div className="flex flex-col gap-1.5">
          {OVERALL_OPTIONS.map((opt) => {
            const isSel = catChoice === opt.id;
            const isRight = molecule.dipole.category === opt.id;
            let cls =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100';
            if (checked) {
              if (isRight) cls = 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
              else if (isSel) cls = 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
              else cls = 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400';
            } else if (isSel) {
              cls = 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-400 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/30';
            }
            return (
              <button
                key={opt.id}
                type="button"
                disabled={checked}
                onClick={() => {
                  setCatChoice(opt.id);
                  vibrate(8);
                }}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-all active:scale-[0.99] flex items-center justify-between gap-2 ${cls}`}
              >
                <div className="text-xs sm:text-sm leading-tight">
                  <span className="font-semibold">{opt.title}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-normal"> · {opt.subtitle}</span>
                </div>
                {checked && isRight && (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                {checked && isSel && !isRight && (
                  <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Explanation after check */}
      {checked && (
        <div
          className={`px-3 py-2 rounded-xl border text-xs leading-snug ${
            bothCorrect
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="font-semibold mb-0.5 flex items-center gap-1.5">
            {bothCorrect ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
            )}
            <span>{molecule.dipole.deltaEN}</span>
          </div>
          <p>{molecule.dipole.explanation}</p>
        </div>
      )}

      {/* Fixed Bottom CTA */}
      <BottomActionBar>
        {!checked ? (
          <button
            type="button"
            disabled={polarChoice === null || catChoice === null}
            onClick={handleCheck}
            className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 text-white font-semibold text-sm transition-colors active:scale-[0.99] shadow-sm"
          >
            Dipol prüfen
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="w-full h-12 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.99] shadow-sm"
          >
            <span>Nächste Aufgabe</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </BottomActionBar>
    </div>
  );
};
