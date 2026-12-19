import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { Level, Molecule, VseprDatabase } from '../../types';
import { Molecule3DViewer } from '../Molecule3DViewer';
import { BottomActionBar } from '../BottomActionBar';
import { GeometryIcon } from '../GeometryIcon';
import { buildGeometryChoices, buildSigmaPiChoices } from '../../utils/scheduler';
import { ChemFormula, formatAxemCode, getGeometryMistakeDiagnosis, vibrate } from '../../utils/chemistry';

interface InspectorTaskProps {
  molecule: Molecule;
  db: VseprDatabase;
  level: Level;
  isDark: boolean;
  taskSeed: string;
  onResult: (res: { correct: boolean; usedHint: boolean; mistakeCategory?: string }) => void;
  onNext: () => void;
}

const ANGLE_CHOICES_L1 = ['180°', '120°', '< 120°', '109,5°', '< 109,5°'];
const HYBRID_CHOICES: ('sp' | 'sp²' | 'sp³')[] = ['sp', 'sp²', 'sp³'];
const LP_COUNT_CHOICES = [0, 1, 2, 3];

export const InspectorTask: React.FC<InspectorTaskProps> = ({
  molecule,
  db,
  level,
  isDark,
  taskSeed,
  onResult,
  onNext,
}) => {
  // Determine variant strictly according to level & molecule properties
  const variant: 'l1_geom_angle' | 'l2_geom_hybrid' | 'l3_hybrid_sigmapi' | 'l3_sz56_geom_lp' =
    molecule.hybridization === null
      ? 'l3_sz56_geom_lp'
      : level === 1
      ? 'l1_geom_angle'
      : level === 2
      ? 'l2_geom_hybrid'
      : 'l3_hybrid_sigmapi';

  const geomChoices = useMemo(
    () => buildGeometryChoices(molecule, db.meta.geometryCatalog, `${taskSeed}:insp`),
    [molecule, db.meta.geometryCatalog, taskSeed]
  );

  const sigmaPiChoices = useMemo(() => {
    const sp = molecule.sigmaPi ?? { sigma: 4, pi: 0 };
    return buildSigmaPiChoices(sp.sigma, sp.pi);
  }, [molecule.sigmaPi]);

  const [selA, setSelA] = useState<string | null>(null);
  const [selB, setSelB] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  // Overlays OFF before checking so nothing is spoiled; automatically ON after checking!
  const [showEp, setShowEp] = useState(false);
  const [showAngle, setShowAngle] = useState(false);
  const [showDipole, setShowDipole] = useState(false);

  const expectedA =
    variant === 'l3_hybrid_sigmapi'
      ? molecule.hybridization ?? 'sp³'
      : molecule.molecularGeometryId;

  const expectedB =
    variant === 'l1_geom_angle'
      ? molecule.angleCategory
      : variant === 'l2_geom_hybrid'
      ? molecule.hybridization ?? 'sp³'
      : variant === 'l3_hybrid_sigmapi'
      ? `${molecule.sigmaPi?.sigma ?? 4} σ, ${molecule.sigmaPi?.pi ?? 0} π`
      : String(molecule.axem.e);

  const isACorrect = selA === expectedA;
  const isBCorrect = selB === expectedB;
  const bothCorrect = isACorrect && isBCorrect;

  const handleCheck = () => {
    if (!selA || !selB || checked) return;
    setChecked(true);
    setShowEp(true);
    setShowAngle(true);

    if (bothCorrect) {
      vibrate(20);
    } else {
      vibrate([30, 40, 30]);
    }

    let mistakeCategory: string | undefined;
    if (!bothCorrect) {
      if (variant === 'l3_hybrid_sigmapi') mistakeCategory = 'hybridisierung';
      else if (variant === 'l3_sz56_geom_lp') mistakeCategory = 'sz5_regel';
      else if (!isACorrect) mistakeCategory = 'geometrie';
      else if (variant === 'l1_geom_angle') mistakeCategory = 'winkel';
      else mistakeCategory = 'hybridisierung';
    }

    onResult({ correct: bothCorrect, usedHint: false, mistakeCategory });
  };

  const renderChipClass = (isSelected: boolean, isCorrectVal: boolean) => {
    if (checked) {
      if (isCorrectVal) {
        return 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
      }
      if (isSelected && !isCorrectVal) {
        return 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
      }
      return 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500';
    }
    if (isSelected) {
      return 'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-400 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/30';
    }
    return 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-400 dark:hover:border-teal-600';
  };

  return (
    <div className="flex flex-col gap-2 pb-20">
      {/* Molecule title line */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 shrink-0">
            <ChemFormula formula={molecule.formula} />
          </h2>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
            {molecule.name}
          </span>
        </div>
        {checked && (
          <span className="text-xs text-teal-700 dark:text-teal-300 shrink-0">
            {formatAxemCode(molecule.axem.x, molecule.axem.e)}
          </span>
        )}
      </div>

      {/* 3D Viewer (EP & Angle hidden until checked) */}
      <Molecule3DViewer
        molecule={molecule}
        enValues={db.meta.enValues}
        showLonePairs={showEp}
        onToggleLonePairs={() => setShowEp((v) => !v)}
        showAngle={showAngle}
        onToggleAngle={() => setShowAngle((v) => !v)}
        showDipole={showDipole}
        onToggleDipole={() => setShowDipole((v) => !v)}
        allowOverlayToggles={{ ep: checked, angle: checked, dipole: checked }}
        hideConformation={!checked}
        heightClass="h-[192px] sm:h-[212px]"
        isDark={isDark}
        resetTrigger={taskSeed}
      />

      {/* Question A */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {variant === 'l3_hybrid_sigmapi'
            ? `1. Hybridisierung${molecule.focusLabel ? ` am ${molecule.focusLabel}` : ''}`
            : '1. Molekülgeometrie'}
        </div>

        {variant === 'l3_hybrid_sigmapi' ? (
          <div className="grid grid-cols-3 gap-2">
            {HYBRID_CHOICES.map((h) => (
              <button
                key={h}
                type="button"
                disabled={checked}
                onClick={() => {
                  setSelA(h);
                  vibrate(8);
                }}
                className={`h-11 rounded-xl border text-sm font-semibold transition-all active:scale-[0.98] ${renderChipClass(
                  selA === h,
                  h === expectedA
                )}`}
              >
                {h}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {geomChoices.map((g) => {
              const showIcon = level === 1 || level === 2 || (level === 3 && checked);
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={checked}
                  onClick={() => {
                    setSelA(g.id);
                    vibrate(8);
                  }}
                  className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold text-left transition-all active:scale-[0.98] leading-tight flex items-center gap-1.5 ${renderChipClass(
                    selA === g.id,
                    g.id === expectedA
                  )}`}
                >
                  {showIcon && (
                    <GeometryIcon
                      geometryId={g.id}
                      size={level === 1 ? 'md' : 'sm'}
                      className={level === 1 ? '' : 'opacity-80'}
                    />
                  )}
                  <span className="leading-tight">{g.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Question B */}
      <div className="flex flex-col gap-1.5">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {variant === 'l1_geom_angle' && '2. Bindungswinkel-Bereich'}
          {variant === 'l2_geom_hybrid' &&
            `2. Hybridisierung${molecule.focusLabel ? ` (${molecule.focusLabel})` : ''}`}
          {variant === 'l3_hybrid_sigmapi' && '2. Bindungen am Fokus-Atom'}
          {variant === 'l3_sz56_geom_lp' && '2. Freie Elektronenpaare am Zentralatom'}
        </div>

        {variant === 'l1_geom_angle' && (
          <div className="grid grid-cols-5 gap-1.5">
            {ANGLE_CHOICES_L1.map((ang) => (
              <button
                key={ang}
                type="button"
                disabled={checked}
                onClick={() => {
                  setSelB(ang);
                  vibrate(8);
                }}
                className={`h-11 rounded-xl border text-[11px] sm:text-xs font-mono-num font-semibold transition-all active:scale-[0.98] ${renderChipClass(
                  selB === ang,
                  ang === expectedB
                )}`}
              >
                {ang}
              </button>
            ))}
          </div>
        )}

        {variant === 'l2_geom_hybrid' && (
          <div className="grid grid-cols-3 gap-2">
            {HYBRID_CHOICES.map((h) => (
              <button
                key={h}
                type="button"
                disabled={checked}
                onClick={() => {
                  setSelB(h);
                  vibrate(8);
                }}
                className={`h-11 rounded-xl border text-sm font-semibold transition-all active:scale-[0.98] ${renderChipClass(
                  selB === h,
                  h === expectedB
                )}`}
              >
                {h}
              </button>
            ))}
          </div>
        )}

        {variant === 'l3_hybrid_sigmapi' && (
          <div className="grid grid-cols-2 gap-1.5">
            {sigmaPiChoices.map((sp) => (
              <button
                key={sp}
                type="button"
                disabled={checked}
                onClick={() => {
                  setSelB(sp);
                  vibrate(8);
                }}
                className={`h-11 rounded-xl border text-xs sm:text-sm font-mono-num font-semibold transition-all active:scale-[0.98] ${renderChipClass(
                  selB === sp,
                  sp === expectedB
                )}`}
              >
                {sp}
              </button>
            ))}
          </div>
        )}

        {variant === 'l3_sz56_geom_lp' && (
          <div className="grid grid-cols-4 gap-2">
            {LP_COUNT_CHOICES.map((cnt) => {
              const s = String(cnt);
              return (
                <button
                  key={cnt}
                  type="button"
                  disabled={checked}
                  onClick={() => {
                    setSelB(s);
                    vibrate(8);
                  }}
                  className={`h-11 rounded-xl border text-sm font-mono-num font-semibold transition-all active:scale-[0.98] ${renderChipClass(
                    selB === s,
                    s === expectedB
                  )}`}
                >
                  {cnt} EP
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Feedback Box */}
      {checked && (
        <div
          className={`px-3 py-2 rounded-xl border text-xs leading-snug ${
            bothCorrect
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="font-semibold flex items-center gap-1.5 mb-0.5">
            {bothCorrect ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Stark analysiert! {molecule.molecularGeometryName} · {molecule.realAngle}
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>
                  Lösung: {molecule.molecularGeometryName} · {molecule.realAngle}
                  {molecule.hybridization ? ` · ${molecule.hybridization}` : ''}
                </span>
              </>
            )}
          </div>
          <p>
            {!isACorrect && variant !== 'l3_hybrid_sigmapi' && selA
              ? getGeometryMistakeDiagnosis(molecule, selA)
              : molecule.diagnosis}
          </p>
          {molecule.hybridNote && (
            <p className="mt-1 font-medium text-indigo-800 dark:text-indigo-300">
              Hinweis: {molecule.hybridNote}
            </p>
          )}
        </div>
      )}

      {/* Fixed Bottom CTA */}
      <BottomActionBar>
        {!checked ? (
          <button
            type="button"
            disabled={!selA || !selB}
            onClick={handleCheck}
            className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 text-white font-semibold text-sm transition-colors active:scale-[0.99] shadow-sm"
          >
            Prüfen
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
