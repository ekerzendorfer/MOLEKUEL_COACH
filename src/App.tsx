import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  Award,
  Boxes,
  CheckCircle2,
  Compass,
  Download,
  Flame,
  Heart,
  Layers,
  Magnet,
  Moon,
  RotateCcw,
  Settings,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sun,
  Swords,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AppTab,
  DuelEntry,
  Level,
  Molecule,
  PlayStyle,
  PresetFocus,
  ScheduledTask,
  TeacherPreset,
  TrainingMode,
  UserStats,
  VseprDatabase,
  WeaknessRecord,
} from './types';
import {
  buildDuelTasks,
  buildTaskPool,
  TaskScheduler,
} from './utils/scheduler';
import {
  loadDuels,
  loadPlayerName,
  loadStats,
  loadTheme,
  loadWeaknesses,
  recordWeakness,
  reduceWeakness,
  saveDuelEntry,
  savePlayerName,
  saveStats,
  saveTheme,
  saveWeaknesses,
} from './utils/storage';
import { LEVEL_SHORT_LABELS, vibrate } from './utils/chemistry';
import { ConstructorTask } from './components/modes/ConstructorTask';
import { InspectorTask } from './components/modes/InspectorTask';
import { DipoleTask } from './components/modes/DipoleTask';
import { SwipeTask } from './components/modes/SwipeTask';
import { DuelTab } from './components/DuelTab';
import { WeaknessesTab } from './components/WeaknessesTab';
import { RanksTab } from './components/RanksTab';
import { TeacherPresetModal } from './components/TeacherPresetModal';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';

interface ActiveSession {
  kind: 'practice' | 'weakness' | 'duel';
  level: Level;
  mode: TrainingMode;
  playStyle: PlayStyle;
  focus: PresetFocus;
  duelCode?: string;
  duelPlayer?: string;
  duelTasks?: ScheduledTask[];
  duelIndex?: number;
  startedAt: number;
  answered: number;
  correct: number;
  lives: number;
  timeLeft: number;
  finished: boolean;
}

const FOCUS_LABELS: Record<PresetFocus, string> = {
  all: 'Alle der Stufe',
  organik: 'Organik & Konformationen',
  hybridisierung: 'Hybridisierung',
  dipol: 'Dipol & Symmetrie',
  ion: 'Molekülionen',
  oktetterweiterung: 'Oktetterweiterung SZ 5–6',
};

const MODE_LABELS: Record<TrainingMode, string> = {
  constructor: 'Raumbau-Konstruktor',
  inspector: '3D-Inspektor',
  dipole: '3D-Dipol-Labor',
  swipe: 'Fehlersuche-Swipe',
  mixed: 'Misch-Modus',
};

export default function App() {
  const [db, setDb] = useState<VseprDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [selectedLevel, setSelectedLevel] = useState<Level>(1);
  const [playStyle, setPlayStyle] = useState<PlayStyle>('free');
  const [activeFocus, setActiveFocus] = useState<PresetFocus>('all');

  const [stats, setStats] = useState<UserStats>(() => loadStats());
  const [weaknesses, setWeaknesses] = useState<Record<string, WeaknessRecord>>(() => loadWeaknesses());
  const [duels, setDuels] = useState<DuelEntry[]>(() => loadDuels());
  const [playerName, setPlayerName] = useState<string>(() => loadPlayerName());

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [currentTask, setCurrentTask] = useState<ScheduledTask | null>(null);
  const [turnCounter, setTurnCounter] = useState<number>(0);
  const [duelShared, setDuelShared] = useState(false);

  const schedulerRef = useRef<TaskScheduler | null>(null);
  const urlAppliedRef = useRef(false);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Load database relatively via fetch('./vsepr_db.json')
  useEffect(() => {
    let mounted = true;
    fetch('./vsepr_db.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: VseprDatabase) => {
        if (mounted) setDb(data);
      })
      .catch((err) => {
        if (mounted) {
          setLoadError(`Datenbank konnte nicht geladen werden (${err instanceof Error ? err.message : 'Fehler'}).`);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const molMap = useMemo(() => {
    const map = new Map<string, Molecule>();
    if (db) {
      for (const m of db.molecules) map.set(m.id, m);
    }
    return map;
  }, [db]);

  const errorCardMap = useMemo(() => {
    const map = new Map<string, VseprDatabase['errorCards'][number]>();
    if (db) {
      for (const c of db.errorCards) map.set(c.id, c);
    }
    return map;
  }, [db]);

  const startPracticeSession = useCallback(
    (
      database: VseprDatabase,
      opts: {
        level: Level;
        mode: TrainingMode;
        style: PlayStyle;
        focus?: PresetFocus;
        weakMolIds?: string[];
      }
    ) => {
      const focus = opts.focus ?? 'all';
      const pool = buildTaskPool(database, {
        level: opts.level,
        mode: opts.mode,
        focus,
        weakMolIds: opts.weakMolIds,
      });

      if (pool.length === 0) return;

      const scheduler = new TaskScheduler(pool, {
        isMixed: opts.mode === 'mixed' || Boolean(opts.weakMolIds?.length),
        weaknesses,
      });
      schedulerRef.current = scheduler;
      const first = scheduler.nextTask();
      setCurrentTask(first);
      setTurnCounter((c) => c + 1);
      setActiveTab('practice');
      setSession({
        kind: opts.weakMolIds?.length ? 'weakness' : 'practice',
        level: opts.level,
        mode: opts.mode,
        playStyle: opts.style,
        focus,
        startedAt: Date.now(),
        answered: 0,
        correct: 0,
        lives: 3,
        timeLeft: 90,
        finished: false,
      });
    },
    [weaknesses]
  );

  const startDuelSession = useCallback(
    (database: VseprDatabase, code: string, name: string) => {
      const { level, tasks } = buildDuelTasks(database, code);
      if (tasks.length === 0) return;
      savePlayerName(name);
      setPlayerName(name);
      schedulerRef.current = null;
      setCurrentTask(tasks[0]);
      setTurnCounter((c) => c + 1);
      setDuelShared(false);
      setActiveTab('practice');
      setSession({
        kind: 'duel',
        level,
        mode: 'mixed',
        playStyle: 'free',
        focus: 'all',
        duelCode: code,
        duelPlayer: name,
        duelTasks: tasks,
        duelIndex: 0,
        startedAt: Date.now(),
        answered: 0,
        correct: 0,
        lives: 3,
        timeLeft: 90,
        finished: false,
      });
    },
    []
  );

  // Auto-apply URL preset or duel query parameters once DB is loaded
  useEffect(() => {
    if (!db || urlAppliedRef.current) return;
    urlAppliedRef.current = true;
    const params = new URLSearchParams(window.location.search);

    const duelParam = params.get('duel');
    if (duelParam && /^M[123]-[A-Z0-9]{3,8}$/i.test(duelParam)) {
      startDuelSession(db, duelParam.toUpperCase(), playerName || 'Gast');
      return;
    }

    const levelParam = params.get('level');
    const modeParam = params.get('mode') as TrainingMode | null;
    const focusParam = params.get('focus') as PresetFocus | null;

    if (levelParam || modeParam || focusParam) {
      const parsedLevel = ([1, 2, 3].includes(Number(levelParam)) ? Number(levelParam) : 1) as Level;
      const validModes: TrainingMode[] = ['constructor', 'inspector', 'dipole', 'swipe', 'mixed'];
      const parsedMode = modeParam && validModes.includes(modeParam) ? modeParam : 'mixed';
      const validFocus: PresetFocus[] = ['all', 'organik', 'hybridisierung', 'dipol', 'ion', 'oktetterweiterung'];
      const parsedFocus = focusParam && validFocus.includes(focusParam) ? focusParam : 'all';

      setSelectedLevel(parsedLevel);
      setActiveFocus(parsedFocus);
      startPracticeSession(db, {
        level: parsedLevel,
        mode: parsedMode,
        style: 'free',
        focus: parsedFocus,
      });
    }
  }, [db, playerName, startDuelSession, startPracticeSession]);

  // 90s Sprint countdown timer
  useEffect(() => {
    if (!session || session.finished || session.playStyle !== 'sprint') return;
    const timer = window.setInterval(() => {
      setSession((prev) => {
        if (!prev || prev.finished) return prev;
        if (prev.timeLeft <= 1) {
          // Record sprint highscore
          setStats((st) => {
            if (prev.correct > st.highScores.sprint) {
              const updated: UserStats = {
                ...st,
                highScores: { ...st.highScores, sprint: prev.correct },
              };
              saveStats(updated);
              return updated;
            }
            return st;
          });
          return { ...prev, timeLeft: 0, finished: true };
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session?.finished, session?.playStyle, session?.startedAt]);

  const handleTaskResult = (res: { correct: boolean; usedHint: boolean; mistakeCategory?: string }) => {
    if (!session || !currentTask) return;

    // Update Scheduler
    if (schedulerRef.current) {
      schedulerRef.current.recordOutcome(currentTask, res.correct, res.usedHint);
    }

    // Update Weakness records
    if (!res.correct) {
      setWeaknesses((prev) =>
        recordWeakness(prev, currentTask.molId, res.mistakeCategory ?? 'geometrie')
      );
    } else if (!res.usedHint) {
      setWeaknesses((prev) => reduceWeakness(prev, currentTask.molId));
    }

    // Update User Stats & XP
    const xpGain = res.correct ? (res.usedHint ? 8 : 15) : 2;
    setStats((prev) => {
      const nextStreak = res.correct ? prev.currentStreak + 1 : 0;
      const solvedSet = new Set(prev.solvedMoleculeIds);
      if (res.correct) solvedSet.add(currentTask.molId);
      const updated: UserStats = {
        ...prev,
        xp: prev.xp + xpGain,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (res.correct ? 1 : 0),
        currentStreak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        solvedMoleculeIds: Array.from(solvedSet),
        highScores: {
          sprint:
            session.playStyle === 'sprint'
              ? Math.max(prev.highScores.sprint, session.correct + (res.correct ? 1 : 0))
              : prev.highScores.sprint,
          survival:
            session.playStyle === 'survival'
              ? Math.max(prev.highScores.survival, session.correct + (res.correct ? 1 : 0))
              : prev.highScores.survival,
        },
      };
      saveStats(updated);
      return updated;
    });

    // Update Session counters (lives check happens on Next or immediately if 0 lives)
    setSession((prev) => {
      if (!prev) return prev;
      const nextLives =
        prev.playStyle === 'survival' && !res.correct ? Math.max(0, prev.lives - 1) : prev.lives;
      return {
        ...prev,
        answered: prev.answered + 1,
        correct: prev.correct + (res.correct ? 1 : 0),
        lives: nextLives,
      };
    });
  };

  const handleNextTask = () => {
    if (!session) return;
    vibrate(10);

    // Check Survival end condition
    if (session.playStyle === 'survival' && session.lives <= 0) {
      setSession((prev) => (prev ? { ...prev, finished: true } : prev));
      return;
    }

    // Check Duel progression (15 tasks without replacement)
    if (session.kind === 'duel' && session.duelTasks) {
      const nextIdx = (session.duelIndex ?? 0) + 1;
      if (nextIdx >= session.duelTasks.length) {
        const elapsed = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
        const entry: DuelEntry = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          code: session.duelCode ?? 'M2-0000',
          level: session.level,
          playerName: session.duelPlayer ?? 'Gast',
          score: session.correct,
          total: session.duelTasks.length,
          timeSec: elapsed,
          timestamp: Date.now(),
        };
        setDuels(saveDuelEntry(entry));
        setSession((prev) => (prev ? { ...prev, finished: true } : prev));
        return;
      }
      setSession((prev) => (prev ? { ...prev, duelIndex: nextIdx } : prev));
      setCurrentTask(session.duelTasks[nextIdx]);
      setTurnCounter((c) => c + 1);
      return;
    }

    // Standard Scheduler next task
    if (schedulerRef.current) {
      const next = schedulerRef.current.nextTask();
      setCurrentTask(next);
      setTurnCounter((c) => c + 1);
    }
  };

  const handleExitSession = () => {
    setSession(null);
    setCurrentTask(null);
    schedulerRef.current = null;
  };

  const handleShareDuelSummary = async () => {
    if (!session || session.kind !== 'duel') return;
    const elapsed = Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));
    const total = session.duelTasks?.length ?? 15;
    const text = `MOLEKÜL-COACH Klassen-Duell ${session.duelCode} (${session.duelPlayer}): ${session.correct}/${total} richtig in ${elapsed}s!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'MOLEKÜL-COACH Ergebnis', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setDuelShared(true);
      setTimeout(() => setDuelShared(false), 1800);
    } catch {
      // Ignore
    }
  };

  const levelMoleculeCounts = useMemo(() => {
    if (!db) return { 1: 0, 2: 0, 3: 0 };
    return {
      1: db.molecules.filter((m) => m.level === 1).length,
      2: db.molecules.filter((m) => m.level === 2).length,
      3: db.molecules.filter((m) => m.level === 3).length,
    };
  }, [db]);

  const activeMolecule = currentTask ? molMap.get(currentTask.molId) ?? null : null;
  const activeErrorCard =
    currentTask?.errorCardId ? errorCardMap.get(currentTask.errorCardId) ?? null : null;
  const taskInstanceKey = `${currentTask?.taskKey ?? 'none'}_${turnCounter}`;

  const weakCount = Object.values(weaknesses).filter((w) => w.mistakes > 0).length;

  return (
    <div className="h-dvh w-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-hidden">
      {/* Compact Fixed Top Header */}
      <header className="shrink-0 h-13 px-3.5 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md z-40">
        <div className="max-w-xl mx-auto h-full flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExitSession}
            className="flex items-center gap-2 min-w-0 text-left focus-visible:outline-none"
          >
            {/* Brand 3D Molecule Mark */}
            <svg viewBox="0 0 36 36" className="w-7 h-7 shrink-0" aria-hidden="true">
              <rect width="36" height="36" rx="9" className="fill-teal-700 dark:fill-teal-600" />
              <line x1="18" y1="19" x2="18" y2="9" stroke="#ccfbf1" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="18" y1="19" x2="10" y2="25" stroke="#ccfbf1" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="18" y1="19" x2="26" y2="25" stroke="#ccfbf1" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="18" cy="9" r="3.4" fill="#f87171" />
              <circle cx="10" cy="25" r="3.2" fill="#60a5fa" />
              <circle cx="26" cy="25" r="3.4" fill="#fbbf24" />
              <circle cx="18" cy="19" r="4.5" fill="#f8fafc" />
            </svg>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-display font-extrabold text-sm sm:text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                MOLEKÜL-COACH
              </span>
              <span className="font-mono-num text-[10px] font-medium text-slate-400 dark:text-slate-500">
                v1.1
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            {!isInstalled && isInstallable && !session && (
              <button
                type="button"
                onClick={install}
                title="Als App installieren"
                aria-label="Als App installieren"
                className="h-9 px-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 text-xs font-semibold flex items-center gap-1 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">App</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
              aria-label={theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus'}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setPresetModalOpen(true)}
              title="Lehrkraft-Preset & QR-Code"
              aria-label="Lehrkraft-Preset & QR-Code"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-3 pt-2.5">
        <div className="max-w-xl mx-auto w-full h-full">
          {!isOnline && (
            <div className="mb-2 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span>Offline-Modus aktiv – alle 42 Moleküle laufen lokal.</span>
            </div>
          )}

          {loadError ? (
            <div className="mt-8 rounded-2xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-5 text-center">
              <AlertTriangle className="w-7 h-7 text-rose-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{loadError}</p>
            </div>
          ) : !db ? (
            <div className="mt-16 flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
              <Atom className="w-7 h-7 animate-spin text-teal-600" />
              <span className="text-xs font-medium">Lade 3D-Moleküldatenbank…</span>
            </div>
          ) : session ? (
            /* ACTIVE SESSION OR SUMMARY */
            session.finished ? (
              <div className="mt-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col items-center text-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {session.kind === 'duel'
                      ? `Klassen-Duell ${session.duelCode}`
                      : session.playStyle === 'sprint'
                      ? '90s-Sprint beendet'
                      : '3-Leben-Survival beendet'}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                    {session.kind === 'duel'
                      ? `${session.correct} / ${session.duelTasks?.length ?? 15} richtig`
                      : `${session.correct} richtig gelöst`}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {session.answered} Aufgaben bearbeitet ·{' '}
                    {session.answered > 0
                      ? `${Math.round((session.correct / session.answered) * 100)}% Trefferquote`
                      : '0%'}
                  </p>
                </div>

                <div className="w-full flex flex-col gap-2">
                  {session.kind === 'duel' && (
                    <button
                      type="button"
                      onClick={handleShareDuelSummary}
                      className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{duelShared ? 'Ergebnis kopiert!' : 'Ergebnis teilen'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (session.kind === 'duel' && session.duelCode) {
                        startDuelSession(db, session.duelCode, session.duelPlayer ?? 'Gast');
                      } else {
                        startPracticeSession(db, {
                          level: session.level,
                          mode: session.mode,
                          style: session.playStyle,
                          focus: session.focus,
                        });
                      }
                    }}
                    className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Nochmal spielen</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExitSession}
                    className="w-full h-11 rounded-xl text-slate-600 dark:text-slate-400 text-sm font-medium"
                  >
                    Zurück zur Übersicht
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {/* Compact Session Status Strip */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={handleExitSession}
                      aria-label="Übung beenden"
                      className="h-7 w-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {session.kind === 'duel'
                        ? `Duell ${session.duelCode}`
                        : session.kind === 'weakness'
                        ? 'Schwächen-Training'
                        : `${MODE_LABELS[session.mode]} · S${session.level}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 font-mono-num font-semibold shrink-0">
                    {session.kind === 'duel' && session.duelTasks && (
                      <span className="text-teal-700 dark:text-teal-300">
                        {(session.duelIndex ?? 0) + 1}/{session.duelTasks.length}
                      </span>
                    )}
                    {session.kind !== 'duel' && schedulerRef.current && (
                      <span className="text-slate-500 dark:text-slate-400">
                        {schedulerRef.current.getSolvedCount()}/{schedulerRef.current.getPoolSize()}
                      </span>
                    )}
                    {session.playStyle === 'sprint' && (
                      <span
                        className={`flex items-center gap-1 ${
                          session.timeLeft <= 15 ? 'text-rose-600 dark:text-rose-400' : 'text-sky-700 dark:text-sky-400'
                        }`}
                      >
                        <Timer className="w-3.5 h-3.5" />
                        {session.timeLeft}s
                      </span>
                    )}
                    {session.playStyle === 'survival' && (
                      <span className="flex items-center gap-0.5 text-rose-500">
                        {[0, 1, 2].map((i) => (
                          <Heart
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < session.lives ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                    {stats.currentStreak >= 2 && (
                      <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                        <Flame className="w-3.5 h-3.5" />
                        {stats.currentStreak}
                      </span>
                    )}
                  </div>
                </div>

                {/* Active Task Renderer */}
                {currentTask && activeMolecule && (
                  <>
                    {currentTask.mode === 'constructor' && (
                      <ConstructorTask
                        key={taskInstanceKey}
                        molecule={activeMolecule}
                        db={db}
                        level={session.kind === 'weakness' ? activeMolecule.level : session.level}
                        isDark={theme === 'dark'}
                        taskSeed={taskInstanceKey}
                        onResult={handleTaskResult}
                        onNext={handleNextTask}
                      />
                    )}
                    {currentTask.mode === 'inspector' && (
                      <InspectorTask
                        key={taskInstanceKey}
                        molecule={activeMolecule}
                        db={db}
                        level={session.kind === 'weakness' ? activeMolecule.level : session.level}
                        isDark={theme === 'dark'}
                        taskSeed={taskInstanceKey}
                        onResult={handleTaskResult}
                        onNext={handleNextTask}
                      />
                    )}
                    {currentTask.mode === 'dipole' && (
                      <DipoleTask
                        key={taskInstanceKey}
                        molecule={activeMolecule}
                        db={db}
                        isDark={theme === 'dark'}
                        taskSeed={taskInstanceKey}
                        onResult={handleTaskResult}
                        onNext={handleNextTask}
                      />
                    )}
                    {currentTask.mode === 'swipe' && activeErrorCard && (
                      <SwipeTask
                        key={taskInstanceKey}
                        card={activeErrorCard}
                        molecule={activeMolecule}
                        db={db}
                        isDark={theme === 'dark'}
                        taskSeed={taskInstanceKey}
                        onResult={handleTaskResult}
                        onNext={handleNextTask}
                      />
                    )}
                  </>
                )}
              </div>
            )
          ) : (
            /* TAB VIEWS */
            <>
              {activeTab === 'practice' && (
                <div className="flex flex-col gap-3 pb-24">
                  {/* Active Focus Indicator (if set via preset) */}
                  {activeFocus !== 'all' && (
                    <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-200">
                      <span>
                        Fokus aktiv: <strong>{FOCUS_LABELS[activeFocus]}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveFocus('all')}
                        className="font-semibold underline underline-offset-2"
                      >
                        Zurücksetzen
                      </button>
                    </div>
                  )}

                  {/* Step 1: Level Selector (Stufe 1–3) */}
                  <section className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Schwierigkeitsstufe
                      </span>
                      <span className="text-[11px] font-mono-num text-slate-400">
                        {levelMoleculeCounts[selectedLevel]} Moleküle
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {([1, 2, 3] as Level[]).map((lvl) => {
                        const active = selectedLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => {
                              setSelectedLevel(lvl);
                              vibrate(8);
                            }}
                            className={`rounded-2xl border p-2.5 text-left transition-all active:scale-[0.98] ${
                              active
                                ? 'bg-teal-700 dark:bg-teal-600 border-teal-700 dark:border-teal-500 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-teal-400'
                            }`}
                          >
                            <div className="font-display text-sm font-bold leading-tight">
                              {LEVEL_SHORT_LABELS[lvl].title}
                            </div>
                            <div
                              className={`text-[10px] leading-snug mt-0.5 ${
                                active ? 'text-teal-100' : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {LEVEL_SHORT_LABELS[lvl].subtitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Play Style Segmented Bar */}
                  <section className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 px-0.5">
                      Spielmodus
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                      {(
                        [
                          { id: 'free', label: 'Freies Training' },
                          { id: 'sprint', label: '90s-Sprint' },
                          { id: 'survival', label: '3-Leben' },
                        ] as { id: PlayStyle; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPlayStyle(opt.id);
                            vibrate(8);
                          }}
                          className={`h-9 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                            playStyle === opt.id
                              ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* 4 Modes in 2x2 Grid */}
                  <section className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 px-0.5">
                      Übungsbereich wählen
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          id: 'constructor' as TrainingMode,
                          title: 'Raumbau-Konstruktor',
                          desc:
                            selectedLevel === 1
                              ? 'Strichformel → 3D-Form'
                              : 'Formel → AXₙEₘ → 3D-Form',
                          icon: Boxes,
                          accent: 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60',
                        },
                        {
                          id: 'inspector' as TrainingMode,
                          title: '3D-Inspektor',
                          desc:
                            selectedLevel === 1
                              ? 'Geometrie & Winkel'
                              : selectedLevel === 2
                              ? 'Geometrie & sp/sp²/sp³'
                              : 'σ/π-Analyse & SZ 5–6',
                          icon: Compass,
                          accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
                        },
                        {
                          id: 'dipole' as TrainingMode,
                          title: '3D-Dipol-Labor',
                          desc: 'ΔEN & 3D-Symmetrie',
                          icon: Magnet,
                          accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
                        },
                        {
                          id: 'swipe' as TrainingMode,
                          title: 'Fehlersuche-Swipe',
                          desc: 'Wischen + Begründung',
                          icon: SlidersHorizontal,
                          accent: 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
                        },
                      ].map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              startPracticeSession(db, {
                                level: selectedLevel,
                                mode: m.id,
                                style: playStyle,
                                focus: activeFocus,
                              })
                            }
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 dark:hover:border-teal-500 p-3.5 text-left flex flex-col gap-2.5 active:scale-[0.98] transition-all shadow-2xs"
                          >
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${m.accent}`}>
                              <Icon className="w-4.5 h-4.5" />
                            </div>
                            <div>
                              <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-50 leading-tight">
                                {m.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                {m.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Full-width Mixed Mode Primary CTA */}
                  <button
                    type="button"
                    onClick={() =>
                      startPracticeSession(db, {
                        level: selectedLevel,
                        mode: 'mixed',
                        style: playStyle,
                        focus: activeFocus,
                      })
                    }
                    className="w-full h-13 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-display font-bold text-sm flex items-center justify-center gap-2.5 active:scale-[0.99] transition-all shadow-sm"
                  >
                    <Shuffle className="w-4.5 h-4.5" />
                    <span>Misch-Modus starten · Stufe {selectedLevel}</span>
                  </button>

                  {/* Compact Suite Progress Footnote */}
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1 pt-0.5">
                    <span>
                      Gemeistert: <strong className="font-mono-num text-slate-700 dark:text-slate-200">{stats.solvedMoleculeIds.length}/{db.molecules.length}</strong>
                    </span>
                    <span>
                      XP: <strong className="font-mono-num text-teal-700 dark:text-teal-300">{stats.xp}</strong>
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'duel' && (
                <DuelTab
                  duels={duels}
                  playerName={playerName}
                  onPlayerNameChange={(n) => {
                    setPlayerName(n);
                    savePlayerName(n);
                  }}
                  onStartDuel={(code, name) => startDuelSession(db, code, name)}
                  defaultLevel={selectedLevel}
                />
              )}

              {activeTab === 'weaknesses' && (
                <WeaknessesTab
                  db={db}
                  weaknesses={weaknesses}
                  isDark={theme === 'dark'}
                  onTrainWeaknesses={(molIds) =>
                    startPracticeSession(db, {
                      level: selectedLevel,
                      mode: 'mixed',
                      style: 'free',
                      weakMolIds: molIds,
                    })
                  }
                  onClearWeaknesses={() => {
                    setWeaknesses({});
                    saveWeaknesses({});
                  }}
                />
              )}

              {activeTab === 'ranks' && (
                <RanksTab stats={stats} totalMolecules={db.molecules.length} />
              )}
            </>
          )}
        </div>
      </main>

      {/* Fixed Bottom 4-Tab Bar (visible when not inside an active task) */}
      {!session && (
        <nav
          aria-label="Hauptnavigation"
          className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pt-1.5"
          style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
        >
          <div className="max-w-xl mx-auto grid grid-cols-4 px-2">
            {(
              [
                { id: 'practice', label: 'Üben', icon: Layers },
                { id: 'duel', label: 'Duell', icon: Swords },
                { id: 'weaknesses', label: 'Schwächen', icon: AlertTriangle, badge: weakCount },
                { id: 'ranks', label: 'Ränge', icon: Award },
              ] as { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[]
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    vibrate(6);
                  }}
                  className={`relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                    active
                      ? 'text-teal-700 dark:text-teal-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {tab.badge && tab.badge > 0 ? (
                      <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white font-mono-num text-[10px] font-bold flex items-center justify-center">
                        {tab.badge}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-[11px] leading-none">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Teacher Preset Modal */}
      <TeacherPresetModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        initialPreset={{ level: selectedLevel, mode: 'mixed', focus: activeFocus }}
        onApplyPreset={(preset: TeacherPreset) => {
          setSelectedLevel(preset.level);
          setActiveFocus(preset.focus);
          if (db) {
            startPracticeSession(db, {
              level: preset.level,
              mode: preset.mode,
              style: 'free',
              focus: preset.focus,
            });
          }
        }}
      />
    </div>
  );
}
