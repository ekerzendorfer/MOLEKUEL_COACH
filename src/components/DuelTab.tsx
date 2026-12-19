import React, { useState } from 'react';
import { Copy, Check, RefreshCw, Share2, Swords, Trophy } from 'lucide-react';
import type { DuelEntry, Level } from '../types';
import { generateDuelCode } from '../utils/scheduler';
import { vibrate } from '../utils/chemistry';

interface DuelTabProps {
  duels: DuelEntry[];
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  onStartDuel: (code: string, playerName: string) => void;
  defaultLevel: Level;
}

export const DuelTab: React.FC<DuelTabProps> = ({
  duels,
  playerName,
  onPlayerNameChange,
  onStartDuel,
  defaultLevel,
}) => {
  const [duelLevel, setDuelLevel] = useState<Level>(defaultLevel);
  const [code, setCode] = useState<string>(() => generateDuelCode(defaultLevel));
  const [copied, setCopied] = useState(false);

  const handleGenerate = (lvl: Level) => {
    setDuelLevel(lvl);
    setCode(generateDuelCode(lvl));
    vibrate(10);
  };

  const handleShareCode = async () => {
    const clean = code.trim().toUpperCase();
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('duel', clean);
    const shareText = `MOLEKÜL-COACH Klassen-Duell (15 Aufgaben) · Code: ${clean}\n${url.toString()}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: 'MOLEKÜL-COACH Klassen-Duell', text: shareText, url: url.toString() });
        return;
      }
    } catch {
      // Fall back to clipboard
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleShareEntry = async (entry: DuelEntry) => {
    const text = `MOLEKÜL-COACH Duell ${entry.code} (${entry.playerName}): ${entry.score}/${entry.total} richtig in ${entry.timeSec}s!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'MOLEKÜL-COACH Ergebnis', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const normalizedCode = code.trim().toUpperCase();
  const isValidCode = /^M[123]-[A-Z0-9]{3,8}$/.test(normalizedCode);

  const matchingDuels = duels
    .filter((d) => d.code === normalizedCode)
    .sort((a, b) => b.score - a.score || a.timeSec - b.timeSec);

  const displayedDuels = matchingDuels.length > 0 ? matchingDuels : duels.slice(0, 8);

  return (
    <div className="flex flex-col gap-3 pb-24">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            Klassen-Duell (15 Aufgaben)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Alle mit demselben Seed-Code erhalten offline exakt dieselben 15 Aufgaben ohne Wiederholung.
          </p>
        </div>

        {/* Level selector for new code */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {([1, 2, 3] as Level[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => handleGenerate(lvl)}
              className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
                duelLevel === lvl
                  ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Stufe {lvl}
            </button>
          ))}
        </div>

        {/* Code input + regenerate */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label htmlFor="duel-code-input" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Duell-Code
            </label>
            <input
              id="duel-code-input"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="z. B. M2-6148"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono-num text-sm font-semibold tracking-wider text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
            />
          </div>
          <button
            type="button"
            onClick={() => handleGenerate(duelLevel)}
            title="Neuen Code würfeln"
            className="mt-5 h-11 w-11 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleShareCode}
            title="Code & Link teilen"
            className="mt-5 h-11 w-11 shrink-0 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Player name */}
        <div>
          <label htmlFor="duel-player-input" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Dein Name / Kürzel
          </label>
          <input
            id="duel-player-input"
            type="text"
            maxLength={20}
            value={playerName}
            onChange={(e) => onPlayerNameChange(e.target.value)}
            placeholder="z. B. Lena 7B"
            className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
          />
        </div>

        <button
          type="button"
          disabled={!isValidCode}
          onClick={() => onStartDuel(normalizedCode, playerName.trim() || 'Gast')}
          className="w-full h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all shadow-sm"
        >
          <Swords className="w-4 h-4" />
          <span>Duell {normalizedCode} starten</span>
        </button>
      </div>

      {/* Local Class Leaderboard */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              {matchingDuels.length > 0 ? `Klassen-Tabelle · ${normalizedCode}` : 'Lokale Duell-Ergebnisse'}
            </h3>
          </div>
          {copied && (
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Kopiert!
            </span>
          )}
        </div>

        {displayedDuels.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
            Noch keine Duell-Runden gespeichert. Starte das erste 15-Aufgaben-Duell!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayedDuels.map((entry, idx) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 text-center font-mono-num text-xs font-bold text-slate-400">
                    {idx + 1}.
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {entry.playerName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                      {entry.code} · {entry.timeSec}s
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-sm font-bold text-teal-700 dark:text-teal-300">
                    {entry.score}/{entry.total}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleShareEntry(entry)}
                    aria-label="Ergebnis teilen"
                    className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
