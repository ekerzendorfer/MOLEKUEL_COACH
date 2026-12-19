import React, { useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, Minus, Plus, XCircle, ArrowRight } from 'lucide-react';
import type { Level, Molecule, VseprDatabase } from '../../types';
import { Molecule3DViewer } from '../Molecule3DViewer';
import { BottomActionBar } from '../BottomActionBar';
import { Lewis2DSvg } from '../Lewis2DSvg';
import { GeometryIcon } from '../GeometryIcon';
import { buildGenericVseprPreview } from '../../utils/vseprPreview';
import { buildGeometryChoices } from '../../utils/scheduler';
import {
  ChemFormula,
  formatAxemCode,
  getGeometryMistakeDiagnosis,
  vibrate,
} from '../../utils/chemistry';

interface ConstructorTaskProps {
  molecule: Molecule;
  db: VseprDatabase;
  level: Level;
  isDark: boolean;
  taskSeed: string;
  onResult: (res: { correct: boolean; usedHint: boolean; mistakeCategory?: string }) => void;
  onNext: () => void;
}

export const ConstructorTask: React.FC<ConstructorTaskProps> = ({
  molecule,
  db,
  level,
  isDark,
  taskSeed,
  onResult,
  onNext,
}) => {
  const isLevel1 = level === 1;

  const [step, setStep] = useState<'axem' | 'geometry'>('axem');
  const [xVal, setXVal] = useState<number>(2);
  const [eVal, setEVal] = useState<number>(0);
  const [usedHint, setUsedHint] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [axemFeedback, setAxemFeedback] = useState<string | null>(null);
  const [axemMistakes, setAxemMistakes] = useState<number>(0);

  const [selectedGeomId, setSelectedGeomId] = useState<string | null>(null);
  const [checkedGeom, setCheckedGeom] = useState<boolean>(false);
  const [geomCorrect, setGeomCorrect] = useState<boolean>(false);
  const [diagnosisText, setDiagnosisText] = useState<string>('');

  const [showEp, setShowEp] = useState<boolean>(true);
  const [showAngle, setShowAngle] = useState<boolean>(false);
  const [showDipole, setShowDipole] = useState<boolean>(false);

  const previewModel = useMemo(
    () => buildGenericVseprPreview(xVal, eVal, molecule.centerAtomInfo, isLevel1),
    [xVal, eVal, molecule.centerAtomInfo, isLevel1]
  );
  const choices = useMemo(
    () => buildGeometryChoices(molecule, db.meta.geometryCatalog, `${taskSeed}:geom`),
    [molecule, db.meta.geometryCatalog, taskSeed]
  );

  const handleToggleHint = () => {
    setUsedHint(true);
    setShowHint((s) => !s);
    vibrate(10);
  };

  const handleCheckAxem = () => {
    const targetX = molecule.axem.x;
    const targetE = molecule.axem.e;

    if (xVal === targetX && eVal === targetE) {
      vibrate(18);
      setAxemFeedback(null);
      setStep('geometry');
      setShowEp(true);
      return;
    }

    vibrate([25, 35, 25]);
    const nextMistakes = axemMistakes + 1;
    setAxemMistakes(nextMistakes);

    if (nextMistakes >= 2) {
      // Reveal right counts so student is never stuck, still mark mistake
      setXVal(targetX);
      setEVal(targetE);
      setAxemFeedback(
        isLevel1
          ? `Richtig sind ${targetX} Atome am Zentrum und ${targetE} ${
              targetE === 1 ? 'freies Elektronenpaar' : 'freie Elektronenpaare'
            }. ${molecule.hint}`
          : `Richtig ist X = ${targetX}, E = ${targetE}. ${molecule.hint}`
      );
      setStep('geometry');
      setShowEp(true);
      return;
    }

    if (isLevel1) {
      if (xVal !== targetX && eVal !== targetE) {
        setAxemFeedback(
          `Schau auf die Strichformel: Zähle die Atome direkt am ${molecule.centerAtomInfo.el} und die gelben Striche (freie EP).`
        );
      } else if (xVal !== targetX) {
        setAxemFeedback(
          `Die Anzahl der Atome am ${molecule.centerAtomInfo.el} stimmt noch nicht (Doppel- oder Dreifachbindungen zählen als 1 Atom!).`
        );
      } else {
        setAxemFeedback(
          `${targetX} Atome am Zentrum passen! Zähle noch die gelben freien Elektronenpaare am ${molecule.centerAtomInfo.el}.`
        );
      }
    } else if (xVal !== targetX && eVal !== targetE) {
      setAxemFeedback(`Weder X noch E stimmen ganz. Tipp: ${molecule.hint}`);
    } else if (xVal !== targetX) {
      setAxemFeedback(
        `Bindungspartner X stimmt noch nicht (Mehrfachbindungen zählen als 1 X!). ${molecule.hint}`
      );
    } else {
      setAxemFeedback(
        `X = ${targetX} passt! Prüfe nochmal die freien Elektronenpaare E am Zentralatom.`
      );
    }
  };

  const handleCheckGeometry = () => {
    if (!selectedGeomId || checkedGeom) return;
    const isGeomOk = selectedGeomId === molecule.molecularGeometryId;
    const overallCorrect = isGeomOk && axemMistakes === 0;

    setCheckedGeom(true);
    setGeomCorrect(isGeomOk);
    setShowAngle(true);
    setShowEp(true);

    if (isGeomOk) {
      vibrate(20);
      setDiagnosisText(molecule.diagnosis);
    } else {
      vibrate([30, 40, 30]);
      setDiagnosisText(getGeometryMistakeDiagnosis(molecule, selectedGeomId));
    }

    onResult({
      correct: overallCorrect,
      usedHint,
      mistakeCategory: overallCorrect ? undefined : 'geometrie',
    });
  };

  const showInlineLewis = isLevel1;

  return (
    <div className="flex flex-col gap-2 pb-20">
      {/* Compact Molecule Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 leading-tight">
              <ChemFormula formula={molecule.formula} />
            </h2>
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
              {molecule.name}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {isLevel1
              ? `Zentralatom: ${molecule.centerAtomInfo.el} · Strichformel → 3D-Bau`
              : checkedGeom
              ? molecule.lewisSummary
              : `Zentralatom: ${molecule.centerAtomInfo.el}${
                  molecule.focusLabel ? ` · Fokus: ${molecule.focusLabel}` : ''
                }`}
          </p>
        </div>

        {/* Non-spoiling 2D Lewis dash formula in Level 1 */}
        {showInlineLewis && (
          <div
            className="shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 flex items-center justify-center shadow-2xs"
            title="2D-Strichformel (neutral, ohne Raumwinkel)"
          >
            <Lewis2DSvg
              centerAtomInfo={molecule.centerAtomInfo}
              charge={molecule.charge}
              className="w-[88px] h-[48px]"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleToggleHint}
          className={`shrink-0 h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1 border transition-colors ${
            showHint
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Tipp</span>
        </button>
      </div>

      {showHint && (
        <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 leading-snug flex items-center justify-between gap-2.5">
          <span className="flex-1">{molecule.hint}</span>
          {!showInlineLewis && (
            <div className="shrink-0 rounded-lg border border-amber-300/70 dark:border-amber-700/70 bg-white/90 dark:bg-slate-900/90 px-1 py-0.5">
              <Lewis2DSvg
                centerAtomInfo={molecule.centerAtomInfo}
                charge={molecule.charge}
                className="w-[84px] h-[46px]"
              />
            </div>
          )}
        </div>
      )}

      {/* 3D Canvas Viewer */}
      <Molecule3DViewer
        molecule={step === 'geometry' ? molecule : null}
        previewModel={step === 'axem' ? previewModel : null}
        enValues={db.meta.enValues}
        showLonePairs={showEp}
        onToggleLonePairs={() => setShowEp((v) => !v)}
        showAngle={showAngle}
        onToggleAngle={() => setShowAngle((v) => !v)}
        showDipole={showDipole}
        onToggleDipole={() => setShowDipole((v) => !v)}
        allowOverlayToggles={{ ep: true, angle: step === 'geometry' && checkedGeom, dipole: checkedGeom }}
        hideConformation={!checkedGeom}
        heightClass="h-[188px] sm:h-[212px]"
        isDark={isDark}
        resetTrigger={`${taskSeed}:${step}`}
      />

      {/* Step 1: Steppers */}
      {step === 'axem' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-0.5">
            <span>
              {isLevel1
                ? 'Schritt 1/2 · Atome & freie EP zählen'
                : 'Schritt 1/2 · Elektronengruppen bestimmen'}
            </span>
            {!isLevel1 && (
              <span className="text-teal-700 dark:text-teal-300 font-semibold">
                {formatAxemCode(xVal, eVal)} (SZ {xVal + eVal})
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* X / Atoms at Center Counter */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex flex-col gap-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
                {isLevel1 ? (
                  <span className="text-slate-700 dark:text-slate-200 font-semibold">
                    Atome am Zentrum
                  </span>
                ) : (
                  <>
                    Bindungspartner <strong className="text-slate-800 dark:text-slate-200">X</strong>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setXVal((v) => Math.max(2, v - 1));
                    vibrate(8);
                  }}
                  disabled={xVal <= 2}
                  aria-label={isLevel1 ? 'Atome am Zentrum verringern' : 'X verringern'}
                  className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center disabled:opacity-35 active:scale-95 transition-transform"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                  {xVal}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setXVal((v) => Math.min(6, v + 1));
                    vibrate(8);
                  }}
                  disabled={xVal >= 6}
                  aria-label={isLevel1 ? 'Atome am Zentrum erhöhen' : 'X erhöhen'}
                  className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center disabled:opacity-35 active:scale-95 transition-transform"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* E / Free Electron Pairs Counter */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex flex-col gap-1.5">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
                {isLevel1 ? (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    Freie Elektronenpaare
                  </span>
                ) : (
                  <>
                    Freie EP <strong className="text-amber-700 dark:text-amber-400">E</strong>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEVal((v) => Math.max(0, v - 1));
                    vibrate(8);
                  }}
                  disabled={eVal <= 0}
                  aria-label={isLevel1 ? 'Freie Elektronenpaare verringern' : 'E verringern'}
                  className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center disabled:opacity-35 active:scale-95 transition-transform"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num text-xl font-bold text-amber-700 dark:text-amber-400">
                  {eVal}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEVal((v) => Math.min(3, v + 1));
                    vibrate(8);
                  }}
                  disabled={eVal >= 3}
                  aria-label={isLevel1 ? 'Freie Elektronenpaare erhöhen' : 'E erhöhen'}
                  className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center disabled:opacity-35 active:scale-95 transition-transform"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {axemFeedback && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-800 dark:text-rose-200 leading-snug">
              {axemFeedback}
            </div>
          )}
        </div>
      )}

      {/* Step 2: Molecular Geometry Selection */}
      {step === 'geometry' && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs px-0.5">
            <span className="text-slate-600 dark:text-slate-400">
              {isLevel1
                ? 'Schritt 2/2 · 3D-Raumform wählen'
                : 'Schritt 2/2 · Exakte Molekülgeometrie wählen'}
            </span>
            <span className="text-teal-700 dark:text-teal-300 font-semibold">
              {isLevel1
                ? `${molecule.axem.x} Bindungen · ${molecule.axem.e} ${
                    molecule.axem.e === 1 ? 'freies EP' : 'freie EP'
                  } ✓`
                : `${formatAxemCode(molecule.axem.x, molecule.axem.e)} passt ✓`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {choices.map((g) => {
              const isSelected = selectedGeomId === g.id;
              const isCorrectChoice = g.id === molecule.molecularGeometryId;
              let btnStyle =
                'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-400 dark:hover:border-teal-600';

              if (checkedGeom) {
                if (isCorrectChoice) {
                  btnStyle =
                    'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200';
                } else if (isSelected && !isCorrectChoice) {
                  btnStyle =
                    'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                } else {
                  btnStyle =
                    'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500';
                }
              } else if (isSelected) {
                btnStyle =
                  'bg-teal-50 dark:bg-teal-950/60 border-teal-600 dark:border-teal-400 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500/30';
              }

              const showIcon = isLevel1 || level === 2 || (level === 3 && checkedGeom);

              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={checkedGeom}
                  onClick={() => {
                    setSelectedGeomId(g.id);
                    vibrate(8);
                  }}
                  className={`min-h-[48px] px-2.5 py-1.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] flex items-center justify-between gap-1.5 ${btnStyle}`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {showIcon && (
                      <GeometryIcon
                        geometryId={g.id}
                        size={isLevel1 ? 'md' : 'sm'}
                        className={isLevel1 ? '' : 'opacity-80'}
                      />
                    )}
                    <span className="leading-tight truncate whitespace-normal">{g.name}</span>
                  </div>
                  {checkedGeom && isCorrectChoice && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {checkedGeom && isSelected && !isCorrectChoice && (
                    <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {checkedGeom && (
            <div
              className={`px-3 py-2.5 rounded-xl border text-xs leading-relaxed ${
                geomCorrect && axemMistakes === 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100'
              }`}
            >
              <div className="font-semibold mb-0.5 flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {geomCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {molecule.molecularGeometryName} ({molecule.realAngle})
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                      <span className="truncate">Richtig: {molecule.molecularGeometryName}</span>
                    </>
                  )}
                </div>
                <span className="font-mono-num text-[10px] opacity-75 shrink-0">
                  {formatAxemCode(molecule.axem.x, molecule.axem.e)}
                </span>
              </div>
              <p>{diagnosisText}</p>
            </div>
          )}
        </div>
      )}

      {/* Fixed Bottom CTA */}
      <BottomActionBar>
        {step === 'axem' ? (
          <button
            type="button"
            onClick={handleCheckAxem}
            className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-semibold text-sm transition-colors active:scale-[0.99] shadow-sm"
          >
            {isLevel1 ? 'Prüfen' : 'AXₙEₘ prüfen'}
          </button>
        ) : !checkedGeom ? (
          <button
            type="button"
            disabled={!selectedGeomId}
            onClick={handleCheckGeometry}
            className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 text-white font-semibold text-sm transition-colors active:scale-[0.99] shadow-sm"
          >
            {isLevel1 ? 'Raumform prüfen' : 'Geometrie prüfen'}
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
