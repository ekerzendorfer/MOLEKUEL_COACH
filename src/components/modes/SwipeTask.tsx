import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, X, XCircle } from 'lucide-react';
import type { CorrectionOption, ErrorCard, Molecule, VseprDatabase } from '../../types';
import { Molecule3DViewer } from '../Molecule3DViewer';
import { BottomActionBar } from '../BottomActionBar';
import { createSeededRng, fisherYatesShuffle } from '../../utils/scheduler';
import { ChemFormula, vibrate } from '../../utils/chemistry';

interface SwipeTaskProps {
  card: ErrorCard;
  molecule: Molecule;
  db: VseprDatabase;
  isDark: boolean;
  taskSeed: string;
  onResult: (res: { correct: boolean; usedHint: boolean; mistakeCategory?: string }) => void;
  onNext: () => void;
}

export const SwipeTask: React.FC<SwipeTaskProps> = ({
  card,
  molecule,
  db,
  isDark,
  taskSeed,
  onResult,
  onNext,
}) => {
  const [phase, setPhase] = useState<'swipe' | 'reason' | 'done'>('swipe');
  const [userSaidCorrect, setUserSaidCorrect] = useState<boolean | null>(null);
  const [chosenOptionId, setChosenOptionId] = useState<string | null>(null);
  const [wasSuccess, setWasSuccess] = useState<boolean>(false);

  const [showEp, setShowEp] = useState<boolean>(true);
  const [showAngle, setShowAngle] = useState<boolean>(false);
  const [showDipole, setShowDipole] = useState<boolean>(false);

  // Deterministically shuffle the 3 level-adapted correction options per task instance
  const shuffledOptions = useMemo(() => {
    if (!card.correctionOptions || card.correctionOptions.length === 0) return [];
    return fisherYatesShuffle(card.correctionOptions, createSeededRng(`${taskSeed}:corr`));
  }, [card.correctionOptions, taskSeed]);

  // Horizontal swipe gesture state on statement card
  const [dragX, setDragX] = useState<number>(0);
  const draggingRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);

  const revealRelevantOverlays = () => {
    if (card.errorCategory === 'dipol') setShowDipole(true);
    if (card.errorCategory === 'winkel') setShowAngle(true);
  };

  const handleDecision = (claimIsCorrect: boolean) => {
    if (phase !== 'swipe') return;
    setUserSaidCorrect(claimIsCorrect);
    setDragX(0);

    if (!claimIsCorrect && !card.isCorrect && shuffledOptions.length > 0) {
      // Correctly spotted a false statement -> open 3-option reason check!
      vibrate(14);
      setPhase('reason');
      return;
    }

    const ok = claimIsCorrect === card.isCorrect;
    setWasSuccess(ok);
    setPhase('done');
    revealRelevantOverlays();
    vibrate(ok ? 20 : [30, 40, 30]);

    onResult({
      correct: ok,
      usedHint: false,
      mistakeCategory: ok ? undefined : card.errorCategory ?? 'geometrie',
    });
  };

  const handlePickOption = (opt: CorrectionOption) => {
    if (phase !== 'reason') return;
    setChosenOptionId(opt.id);
    const ok = opt.isCorrect;
    setWasSuccess(ok);
    setPhase('done');
    revealRelevantOverlays();
    vibrate(ok ? 20 : [30, 40, 30]);

    onResult({
      correct: ok,
      usedHint: false,
      mistakeCategory: ok ? undefined : card.errorCategory ?? 'geometrie',
    });
  };

  const onCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'swipe') return;
    draggingRef.current = true;
    startXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || phase !== 'swipe') return;
    const dx = Math.max(-130, Math.min(130, e.clientX - startXRef.current));
    setDragX(dx);
  };

  const onCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    if (dragX <= -68) {
      handleDecision(false);
    } else if (dragX >= 68) {
      handleDecision(true);
    } else {
      setDragX(0);
    }
  };

  const tiltDeg = dragX * 0.06;
  const swipeTint =
    dragX < -24
      ? 'border-rose-400 bg-rose-50/70 dark:bg-rose-950/40'
      : dragX > 24
      ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40'
      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

  const showReasonList =
    shuffledOptions.length > 0 && (phase === 'reason' || (phase === 'done' && chosenOptionId !== null));

  return (
    <div className="flex flex-col gap-2 pb-20">
      {/* Molecule Header */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-50 shrink-0">
            <ChemFormula formula={molecule.formula} />
          </h2>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300 truncate">
            {molecule.name}
          </span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
          Wischen oder tippen
        </span>
      </div>

      {/* 3D Molecule Viewer */}
      <Molecule3DViewer
        molecule={molecule}
        enValues={db.meta.enValues}
        showLonePairs={showEp}
        onToggleLonePairs={() => setShowEp((v) => !v)}
        showAngle={showAngle}
        onToggleAngle={() => setShowAngle((v) => !v)}
        showDipole={showDipole}
        onToggleDipole={() => setShowDipole((v) => !v)}
        allowOverlayToggles={{ ep: true, angle: true, dipole: phase === 'done' }}
        heightClass={showReasonList ? 'h-[168px] sm:h-[192px]' : 'h-[192px] sm:h-[212px]'}
        isDark={isDark}
        resetTrigger={taskSeed}
      />

      {/* Swipeable Claim Card */}
      <div
        onPointerDown={onCardPointerDown}
        onPointerMove={onCardPointerMove}
        onPointerUp={onCardPointerUp}
        onPointerCancel={onCardPointerUp}
        style={{
          transform: `translateX(${dragX}px) rotate(${tiltDeg}deg)`,
          transition: draggingRef.current ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          touchAction: 'pan-y',
        }}
        className={`relative rounded-2xl border px-3.5 py-2.5 shadow-sm transition-colors ${swipeTint} ${
          phase === 'swipe' ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {dragX < -28 && (
          <div className="absolute top-2 right-2.5 text-xs font-bold text-rose-600 dark:text-rose-400">
            ← FEHLER!
          </div>
        )}
        {dragX > 28 && (
          <div className="absolute top-2 left-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
            KORREKT →
          </div>
        )}
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
          Aussage prüfen:
        </div>
        <p className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug">
          „{card.claim}“
        </p>
      </div>

      {/* Level-Adapted 3-Option Anti-Rate-Check */}
      {showReasonList && (
        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-semibold text-teal-800 dark:text-teal-300 px-0.5">
            {phase === 'reason' ? 'Warum stimmt die Aussage nicht?' : 'Begründung:'}
          </div>
          <div className="flex flex-col gap-1.5">
            {shuffledOptions.map((opt) => {
              const isChosen = chosenOptionId === opt.id;
              let btnStyle =
                'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 dark:hover:border-teal-500 text-slate-800 dark:text-slate-100';

              if (phase === 'done') {
                if (opt.isCorrect) {
                  btnStyle =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100';
                } else if (isChosen && !opt.isCorrect) {
                  btnStyle =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-950 dark:text-rose-100';
                } else {
                  btnStyle =
                    'border-slate-200/70 dark:border-slate-800/70 bg-slate-50/70 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={phase === 'done'}
                  onClick={() => handlePickOption(opt)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-left text-xs sm:text-[13px] font-medium leading-snug transition-all active:scale-[0.99] flex items-center justify-between gap-2 ${btnStyle}`}
                >
                  <span>{opt.text}</span>
                  {phase === 'done' && opt.isCorrect && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  )}
                  {phase === 'done' && isChosen && !opt.isCorrect && (
                    <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Done feedback */}
      {phase === 'done' && (
        <div
          className={`px-3 py-2 rounded-xl border text-xs leading-snug ${
            wasSuccess
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-100'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/70 text-rose-950 dark:text-rose-100'
          }`}
        >
          <div className="font-semibold mb-0.5 flex items-center gap-1.5">
            {wasSuccess ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {card.isCorrect
                    ? 'Richtig erkannt: Die Aussage stimmt!'
                    : 'Stark begründet! Fehler genau erkannt.'}
                </span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>
                  {userSaidCorrect === false && card.isCorrect
                    ? 'Diese Aussage war tatsächlich korrekt!'
                    : chosenOptionId !== null
                    ? 'Nicht ganz – schau dir die markierte Begründung an:'
                    : 'Hier steckt ein Fehler in der Aussage!'}
                </span>
              </>
            )}
          </div>
          <p>{card.explanation}</p>
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <BottomActionBar>
        {phase === 'swipe' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDecision(false)}
              className="h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-sm"
            >
              <X className="w-4 h-4" />
              <span>Fehler!</span>
            </button>
            <button
              type="button"
              onClick={() => handleDecision(true)}
              className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all shadow-sm"
            >
              <Check className="w-4 h-4" />
              <span>Korrekt</span>
            </button>
          </div>
        ) : phase === 'reason' ? (
          <div className="h-12 flex items-center justify-center text-xs font-medium text-slate-500 dark:text-slate-400">
            Wähle oben die passende Begründung
          </div>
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
