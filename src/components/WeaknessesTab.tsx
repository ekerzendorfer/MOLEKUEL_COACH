import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Columns2, Dumbbell, Search, Trash2 } from 'lucide-react';
import type { ErrorCategory, Level, Molecule, VseprDatabase, WeaknessRecord } from '../types';
import { Molecule3DViewer } from './Molecule3DViewer';
import { ChemFormula, ERROR_CATEGORY_LABELS, formatAxemCode } from '../utils/chemistry';

interface WeaknessesTabProps {
  db: VseprDatabase;
  weaknesses: Record<string, WeaknessRecord>;
  isDark: boolean;
  onTrainWeaknesses: (molIds: string[]) => void;
  onClearWeaknesses: () => void;
}

const COMPARE_PRESETS: { label: string; leftId: string; rightId: string }[] = [
  { label: 'Cyclohexan vs. Benzen', leftId: 'cyclohexan', rightId: 'benzen' },
  { label: 'Cyclohexan vs. Cyclopentan', leftId: 'cyclohexan', rightId: 'cyclopentan' },
  { label: 'CO₂ vs. SO₂', leftId: 'co2', rightId: 'so2' },
  { label: 'CH₄ vs. XeF₄', leftId: 'ch4', rightId: 'xef4' },
  { label: 'cis- vs. trans-DCE', leftId: 'cis_dce', rightId: 'trans_dce' },
];

export const WeaknessesTab: React.FC<WeaknessesTabProps> = ({
  db,
  weaknesses,
  isDark,
  onTrainWeaknesses,
  onClearWeaknesses,
}) => {
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [compareMode, setCompareMode] = useState(false);
  const [filterLevel, setFilterLevel] = useState<'all' | Level>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedMolId, setSelectedMolId] = useState<string>('cyclohexan');
  const [compareMolId, setCompareMolId] = useState<string>('benzen');

  const [showEp, setShowEp] = useState(true);
  const [showAngle, setShowAngle] = useState(true);
  const [showDipole, setShowDipole] = useState(false);

  const weakList = useMemo(() => {
    return Object.values(weaknesses)
      .filter((w) => w.mistakes > 0)
      .sort((a, b) => b.mistakes - a.mistakes || b.lastMissedAt - a.lastMissedAt);
  }, [weaknesses]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const w of weakList) {
      for (const [cat, count] of Object.entries(w.categories)) {
        totals[cat] = (totals[cat] ?? 0) + count;
      }
    }
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [weakList]);

  const filteredMols = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return db.molecules.filter((m) => {
      if (filterLevel !== 'all' && m.level !== filterLevel) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.formula.toLowerCase().includes(q) ||
        m.molecularGeometryName.toLowerCase().includes(q) ||
        (m.conformation?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [db.molecules, filterLevel, searchTerm]);

  const molMap = useMemo(() => {
    const map = new Map<string, Molecule>();
    for (const m of db.molecules) map.set(m.id, m);
    return map;
  }, [db.molecules]);

  const selectedMol = molMap.get(selectedMolId) ?? db.molecules[0];
  const compareMol = molMap.get(compareMolId) ?? db.molecules[1];

  return (
    <div className="flex flex-col gap-3 pb-24">
      {/* Weakness Summary Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Persönliche Schwächen
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {weakList.length === 0
                ? 'Aktuell keine offenen Problem-Moleküle gespeichert.'
                : `${weakList.length} Molekül${weakList.length === 1 ? '' : 'e'} zum gezielten Nachschärfen`}
            </p>
          </div>
          {weakList.length > 0 && (
            <button
              type="button"
              onClick={onClearWeaknesses}
              title="Schwächen zurücksetzen"
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {categoryTotals.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2">
            {categoryTotals.map(([cat, count]) => (
              <span key={cat}>
                {ERROR_CATEGORY_LABELS[cat as ErrorCategory] ?? cat}:{' '}
                <strong className="font-mono-num text-rose-600 dark:text-rose-400">{count}×</strong>
              </span>
            ))}
          </div>
        )}

        {weakList.length > 0 && (
          <>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
              {weakList.map((w) => {
                const mol = molMap.get(w.molId);
                if (!mol) return null;
                return (
                  <button
                    key={w.molId}
                    type="button"
                    onClick={() => {
                      setSelectedMolId(mol.id);
                      setLibraryOpen(true);
                      setCompareMode(false);
                    }}
                    className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 px-1 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-baseline gap-1.5">
                        <ChemFormula formula={mol.formula} />
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400 truncate">
                          {mol.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {mol.molecularGeometryName} · {mol.realAngle}
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-rose-600 dark:text-rose-400 shrink-0">
                      {w.mistakes} Fehler
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onTrainWeaknesses(weakList.map((w) => w.molId))}
              className="w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all"
            >
              <Dumbbell className="w-4 h-4" />
              <span>Problem-Moleküle gezielt trainieren</span>
            </button>
          </>
        )}
      </div>

      {/* Expandable 3D Molecule Library & Side-by-Side Comparison */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setLibraryOpen((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                3D-Molekül-Bibliothek ({db.molecules.length})
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Frei drehen, Overlays testen &amp; Konformationen vergleichen
              </div>
            </div>
          </div>
          {libraryOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {libraryOpen && (
          <div className="px-3.5 pb-4 pt-1 flex flex-col gap-3 border-t border-slate-100 dark:border-slate-800">
            {/* Compare toggle + quick compare presets */}
            <div className="flex items-center justify-between gap-2 pt-1.5">
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                  compareMode
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{compareMode ? 'Vergleich aktiv' : '2 Moleküle vergleichen'}</span>
              </button>

              <div className="flex items-center gap-1">
                {(['all', 1, 2, 3] as const).map((lvl) => (
                  <button
                    key={String(lvl)}
                    type="button"
                    onClick={() => setFilterLevel(lvl)}
                    className={`h-7 px-2 rounded-md text-[11px] font-semibold transition-colors ${
                      filterLevel === lvl
                        ? 'bg-teal-700 text-white dark:bg-teal-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lvl === 'all' ? 'Alle' : `S${lvl}`}
                  </button>
                ))}
              </div>
            </div>

            {compareMode && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {COMPARE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setSelectedMolId(p.leftId);
                      setCompareMolId(p.rightId);
                    }}
                    className="shrink-0 h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {/* 3D Inspector Canvas (Single or Dual Compare) */}
            {!compareMode ? (
              <div className="flex flex-col gap-2">
                <Molecule3DViewer
                  molecule={selectedMol}
                  enValues={db.meta.enValues}
                  showLonePairs={showEp}
                  onToggleLonePairs={() => setShowEp((v) => !v)}
                  showAngle={showAngle}
                  onToggleAngle={() => setShowAngle((v) => !v)}
                  showDipole={showDipole}
                  onToggleDipole={() => setShowDipole((v) => !v)}
                  heightClass="h-[200px]"
                  isDark={isDark}
                  resetTrigger={selectedMol.id}
                />
                <div className="px-1 flex flex-col gap-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      <ChemFormula formula={selectedMol.formula} /> · {selectedMol.name}
                    </div>
                    <span className="text-xs text-teal-700 dark:text-teal-300 shrink-0">
                      {formatAxemCode(selectedMol.axem.x, selectedMol.axem.e)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {selectedMol.molecularGeometryName} · {selectedMol.realAngle}
                    {selectedMol.hybridization ? ` · ${selectedMol.hybridization}` : ' · Oktetterweiterung'}
                    {selectedMol.dipole.enabled
                      ? selectedMol.dipole.isDipole
                        ? ' · Dipol'
                        : ' · Unpolar'
                      : ' · Ion'}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                    {selectedMol.diagnosis}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { mol: selectedMol, setMol: setSelectedMolId, label: 'Modell A' },
                  { mol: compareMol, setMol: setCompareMolId, label: 'Modell B' },
                ].map(({ mol, setMol, label }) => (
                  <div key={label} className="flex flex-col gap-1.5">
                    <select
                      aria-label={label}
                      value={mol.id}
                      onChange={(e) => setMol(e.target.value)}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
                    >
                      {db.molecules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.formula} – {m.name} (S{m.level})
                        </option>
                      ))}
                    </select>
                    <Molecule3DViewer
                      molecule={mol}
                      enValues={db.meta.enValues}
                      showLonePairs={showEp}
                      onToggleLonePairs={() => setShowEp((v) => !v)}
                      showAngle={showAngle}
                      onToggleAngle={() => setShowAngle((v) => !v)}
                      showDipole={showDipole}
                      onToggleDipole={() => setShowDipole((v) => !v)}
                      heightClass="h-[175px]"
                      compact
                      isDark={isDark}
                      resetTrigger={mol.id}
                    />
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 px-0.5">
                      <strong>{mol.molecularGeometryName}</strong> · {mol.realAngle}
                      {mol.hybridization ? ` · ${mol.hybridization}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Search & compact grid of all molecules */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Molekül, Formel oder Geometrie suchen..."
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
              {filteredMols.map((m) => {
                const isActive = m.id === selectedMol.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMolId(m.id)}
                    className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                      isActive
                        ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 text-teal-900 dark:text-teal-100'
                        : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-xs font-bold">
                        <ChemFormula formula={m.formula} />
                      </span>
                      <span className="text-[10px] font-mono-num text-slate-400">S{m.level}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {m.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
