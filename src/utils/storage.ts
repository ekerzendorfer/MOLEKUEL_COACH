import type { DuelEntry, UserStats, WeaknessRecord } from '../types';

const KEYS = {
  STATS: 'molekuel_coach_stats',
  WEAKNESSES: 'molekuel_coach_weaknesses',
  DUELS: 'molekuel_coach_duels',
  THEME: 'molekuel_coach_theme',
  PLAYER_NAME: 'molekuel_coach_player',
} as const;

export const DEFAULT_STATS: UserStats = {
  xp: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  currentStreak: 0,
  bestStreak: 0,
  solvedMoleculeIds: [],
  highScores: {
    sprint: 0,
    survival: 0,
  },
};

export function loadStats(): UserStats {
  try {
    const raw = localStorage.getItem(KEYS.STATS);
    if (!raw) return { ...DEFAULT_STATS, highScores: { ...DEFAULT_STATS.highScores }, solvedMoleculeIds: [] };
    const parsed = JSON.parse(raw) as Partial<UserStats>;
    return {
      xp: Number(parsed.xp) || 0,
      totalAnswered: Number(parsed.totalAnswered) || 0,
      totalCorrect: Number(parsed.totalCorrect) || 0,
      currentStreak: Number(parsed.currentStreak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      solvedMoleculeIds: Array.isArray(parsed.solvedMoleculeIds) ? parsed.solvedMoleculeIds : [],
      highScores: {
        sprint: Number(parsed.highScores?.sprint) || 0,
        survival: Number(parsed.highScores?.survival) || 0,
      },
    };
  } catch {
    return { ...DEFAULT_STATS, highScores: { ...DEFAULT_STATS.highScores }, solvedMoleculeIds: [] };
  }
}

export function saveStats(stats: UserStats): void {
  try {
    localStorage.setItem(KEYS.STATS, JSON.stringify(stats));
  } catch {
    // Storage unavailable or full
  }
}

export function loadWeaknesses(): Record<string, WeaknessRecord> {
  try {
    const raw = localStorage.getItem(KEYS.WEAKNESSES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWeaknesses(weaknesses: Record<string, WeaknessRecord>): void {
  try {
    localStorage.setItem(KEYS.WEAKNESSES, JSON.stringify(weaknesses));
  } catch {
    // Ignore storage errors
  }
}

export function recordWeakness(
  current: Record<string, WeaknessRecord>,
  molId: string,
  category: string
): Record<string, WeaknessRecord> {
  const existing = current[molId] ?? {
    molId,
    mistakes: 0,
    categories: {},
    lastMissedAt: Date.now(),
  };
  const updated: Record<string, WeaknessRecord> = {
    ...current,
    [molId]: {
      molId,
      mistakes: existing.mistakes + 1,
      categories: {
        ...existing.categories,
        [category]: (existing.categories[category] ?? 0) + 1,
      },
      lastMissedAt: Date.now(),
    },
  };
  saveWeaknesses(updated);
  return updated;
}

export function reduceWeakness(
  current: Record<string, WeaknessRecord>,
  molId: string
): Record<string, WeaknessRecord> {
  const existing = current[molId];
  if (!existing) return current;
  const next = { ...current };
  if (existing.mistakes <= 1) {
    delete next[molId];
  } else {
    next[molId] = { ...existing, mistakes: existing.mistakes - 1 };
  }
  saveWeaknesses(next);
  return next;
}

export function loadDuels(): DuelEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.DUELS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDuelEntry(entry: DuelEntry): DuelEntry[] {
  const existing = loadDuels();
  const next = [entry, ...existing].slice(0, 60);
  try {
    localStorage.setItem(KEYS.DUELS, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}

export function loadPlayerName(): string {
  try {
    return localStorage.getItem(KEYS.PLAYER_NAME) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(KEYS.PLAYER_NAME, name);
  } catch {
    // Ignore
  }
}
