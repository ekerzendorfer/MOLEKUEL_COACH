import React from 'react';
import { Award, CheckCircle2, Flame, Heart, Timer } from 'lucide-react';
import type { UserStats } from '../types';
import { getRankForXp, RANKS } from '../utils/chemistry';

interface RanksTabProps {
  stats: UserStats;
  totalMolecules: number;
}

export const RanksTab: React.FC<RanksTabProps> = ({ stats, totalMolecules }) => {
  const { current, next, currentIndex, progress } = getRankForXp(stats.xp);
  const accuracy =
    stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0;

  return (
    <div className="flex flex-col gap-3 pb-24">
      {/* Current Rank Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-teal-700 dark:text-teal-400">
              Aktueller Rang · {currentIndex + 1} / {RANKS.length}
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 mt-0.5">
              {current.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{current.subtitle}</p>
          </div>
          <div className="text-right">
            <div className="font-mono-num text-lg font-bold text-teal-700 dark:text-teal-300">
              {stats.xp} XP
            </div>
            {next && (
              <div className="text-[11px] text-slate-400 font-mono-num">
                noch {Math.max(0, next.minXp - stats.xp)} XP
              </div>
            )}
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Key Stats Row */}
        <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Trefferquote</div>
            <div className="font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
              {accuracy}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Beste Serie</div>
            <div className="font-mono-num text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              {stats.bestStreak}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Moleküle</div>
            <div className="font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
              {stats.solvedMoleculeIds.length}/{totalMolecules}
            </div>
          </div>
        </div>
      </div>

      {/* Personal Highscores */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Timer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>90s-Sprint Rekord</span>
          </div>
          <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
            {stats.highScores.sprint}
            <span className="text-xs font-normal text-slate-400 ml-1">richtig</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            <span>Survival Rekord</span>
          </div>
          <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1">
            {stats.highScores.survival}
            <span className="text-xs font-normal text-slate-400 ml-1">richtig</span>
          </div>
        </div>
      </div>

      {/* All 6 Ranks Ladder */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 mb-0.5">
          <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Chemie-Rangliste
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {RANKS.map((rank, idx) => {
            const reached = stats.xp >= rank.minXp;
            const isCurrent = idx === currentIndex;
            return (
              <div
                key={rank.name}
                className={`py-2.5 flex items-center justify-between gap-2 ${
                  reached ? '' : 'opacity-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono-num font-bold shrink-0 ${
                      isCurrent
                        ? 'bg-teal-600 text-white'
                        : reached
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    {reached && !isCurrent ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {rank.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {rank.subtitle}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                  {rank.minXp} XP
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
