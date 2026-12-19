import type {
  ConcreteMode,
  GeometryCatalogEntry,
  Level,
  Molecule,
  PresetFocus,
  ScheduledTask,
  TrainingMode,
  VseprDatabase,
  WeaknessRecord,
} from '../types';

/** Deterministic PRNG (Mulberry32) for serverless Class Duels */
export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fisherYatesShuffle<T>(arr: T[], rng: () => number = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function filterMoleculesByFocus(molecules: Molecule[], focus: PresetFocus): Molecule[] {
  if (focus === 'all') return molecules;
  if (focus === 'organik') {
    return molecules.filter((m) => m.tags.includes('organik') || m.tags.includes('konformation'));
  }
  if (focus === 'hybridisierung') {
    return molecules.filter((m) => m.hybridization !== null && m.tags.includes('hybridisierung'));
  }
  if (focus === 'dipol') {
    return molecules.filter((m) => m.dipole.enabled);
  }
  if (focus === 'ion') {
    return molecules.filter((m) => m.tags.includes('ion') || m.charge !== 0);
  }
  if (focus === 'oktetterweiterung') {
    return molecules.filter((m) => m.tags.includes('oktetterweiterung'));
  }
  return molecules;
}

export interface RetryItem {
  task: ScheduledTask;
  dueAtTurn: number;
}

/**
 * Deterministic deck-based TaskScheduler:
 * - Each taskKey appears at most once per deck (Fisher-Yates shuffled)
 * - Known weaknesses are sorted closer to the front without duplicating tasks
 * - Solved cleanly (no hint) -> solvedKeys, excluded until full deck finishes
 * - Wrong or hint used -> retryQueue with cooldown = min(4, max(2, poolSize - 1))
 * - Mixed mode maintains >= 3 task distance between identical molIds (graceful fallback down to 1)
 */
export class TaskScheduler {
  private pool: ScheduledTask[];
  private deck: ScheduledTask[];
  private solvedKeys: Set<string>;
  private retryQueue: RetryItem[];
  private recentMolIds: string[];
  private currentTurn: number;
  private isMixed: boolean;
  private weaknesses: Record<string, WeaknessRecord>;
  private rng: () => number;
  private cycleCount: number;

  constructor(
    tasks: ScheduledTask[],
    options: {
      isMixed: boolean;
      weaknesses?: Record<string, WeaknessRecord>;
      rng?: () => number;
    }
  ) {
    // Deduplicate strictly by taskKey
    const seen = new Set<string>();
    this.pool = tasks.filter((t) => {
      if (seen.has(t.taskKey)) return false;
      seen.add(t.taskKey);
      return true;
    });
    this.isMixed = options.isMixed;
    this.weaknesses = options.weaknesses ?? {};
    this.rng = options.rng ?? Math.random;
    this.solvedKeys = new Set();
    this.retryQueue = [];
    this.recentMolIds = [];
    this.currentTurn = 0;
    this.cycleCount = 0;
    this.deck = this.buildFreshDeck();
  }

  private buildFreshDeck(): ScheduledTask[] {
    const remaining = this.pool.filter((t) => !this.solvedKeys.has(t.taskKey));
    const source = remaining.length > 0 ? remaining : this.pool;

    // Group by priorityGroup (0 before 1, etc.) so primary level tasks surface first,
    // while keeping known weaknesses prioritized within each tier without duplicating tasks.
    const groups = new Map<number, ScheduledTask[]>();
    for (const task of source) {
      const tier = task.priorityGroup ?? 0;
      const bucket = groups.get(tier);
      if (bucket) bucket.push(task);
      else groups.set(tier, [task]);
    }

    const sortedTiers = Array.from(groups.keys()).sort((a, b) => a - b);
    const ordered: ScheduledTask[] = [];
    for (const tier of sortedTiers) {
      const bucket = groups.get(tier)!;
      const weakTasks = fisherYatesShuffle(
        bucket.filter((t) => (this.weaknesses[t.molId]?.mistakes ?? 0) > 0),
        this.rng
      );
      const normalTasks = fisherYatesShuffle(
        bucket.filter((t) => (this.weaknesses[t.molId]?.mistakes ?? 0) === 0),
        this.rng
      );
      ordered.push(...weakTasks, ...normalTasks);
    }

    return this.isMixed ? this.spaceMixedDeck(ordered) : ordered;
  }

  /**
   * Greedily reorders mixed-mode deck to enforce >= 3 gap between identical molIds
   * (with automatic graceful fallback to 2 or 1 for small pools).
   */
  private spaceMixedDeck(items: ScheduledTask[]): ScheduledTask[] {
    const remaining = [...items];
    const result: ScheduledTask[] = [];
    const recent: string[] = [...this.recentMolIds];

    while (remaining.length > 0) {
      let chosenIdx = -1;
      for (const gap of [3, 2, 1, 0]) {
        const forbidden = gap > 0 ? new Set(recent.slice(-gap)) : new Set<string>();
        chosenIdx = remaining.findIndex((t) => !forbidden.has(t.molId));
        if (chosenIdx !== -1) break;
      }
      if (chosenIdx === -1) chosenIdx = 0;
      const [picked] = remaining.splice(chosenIdx, 1);
      result.push(picked);
      recent.push(picked.molId);
    }

    return result;
  }

  public getPoolSize(): number {
    return this.pool.length;
  }

  public getSolvedCount(): number {
    return this.solvedKeys.size;
  }

  public getCycleCount(): number {
    return this.cycleCount;
  }

  public nextTask(): ScheduledTask | null {
    if (this.pool.length === 0) return null;
    this.currentTurn += 1;

    // 1. Check retryQueue for due tasks
    const dueIndex = this.retryQueue.findIndex((item) => item.dueAtTurn <= this.currentTurn);
    if (dueIndex !== -1) {
      const [due] = this.retryQueue.splice(dueIndex, 1);
      this.recentMolIds.push(due.task.molId);
      if (this.recentMolIds.length > 6) this.recentMolIds.shift();
      return due.task;
    }

    // 2. Pull next non-solved task from deck (respecting mixed spacing when possible)
    this.deck = this.deck.filter((t) => !this.solvedKeys.has(t.taskKey));
    if (this.deck.length === 0) {
      // If retries exist even if not yet due, serve earliest retry before resetting full cycle
      if (this.retryQueue.length > 0) {
        this.retryQueue.sort((a, b) => a.dueAtTurn - b.dueAtTurn);
        const [earliest] = this.retryQueue.splice(0, 1);
        this.recentMolIds.push(earliest.task.molId);
        return earliest.task;
      }
      // Entire deck mastered! Reset solvedKeys for a fresh cycle
      this.solvedKeys.clear();
      this.cycleCount += 1;
      this.deck = this.buildFreshDeck();
    }

    let pickIdx = 0;
    if (this.isMixed && this.deck.length > 1) {
      for (const gap of [3, 2, 1]) {
        const forbidden = new Set(this.recentMolIds.slice(-gap));
        const idx = this.deck.findIndex((t) => !forbidden.has(t.molId));
        if (idx !== -1) {
          pickIdx = idx;
          break;
        }
      }
    }

    const [task] = this.deck.splice(pickIdx, 1);
    this.recentMolIds.push(task.molId);
    if (this.recentMolIds.length > 6) this.recentMolIds.shift();
    return task;
  }

  public recordOutcome(task: ScheduledTask, correct: boolean, usedHint: boolean): void {
    if (correct && !usedHint) {
      this.solvedKeys.add(task.taskKey);
      this.retryQueue = this.retryQueue.filter((r) => r.task.taskKey !== task.taskKey);
    } else {
      const poolSize = this.pool.length;
      const cooldown = Math.min(4, Math.max(2, poolSize - 1));
      const alreadyQueued = this.retryQueue.some((r) => r.task.taskKey === task.taskKey);
      if (!alreadyQueued) {
        this.retryQueue.push({
          task,
          dueAtTurn: this.currentTurn + cooldown,
        });
      }
    }
  }
}

/**
 * Builds the task pool for any training mode, level, focus filter, or targeted weakness list.
 */
export function buildTaskPool(
  db: VseprDatabase,
  options: {
    level: Level;
    mode: TrainingMode;
    focus?: PresetFocus;
    weakMolIds?: string[];
  }
): ScheduledTask[] {
  const { level, mode, focus = 'all', weakMolIds } = options;

  const hasWeakList = Boolean(weakMolIds && weakMolIds.length > 0);

  let mols: Molecule[];
  if (hasWeakList) {
    const idSet = new Set(weakMolIds);
    mols = db.molecules.filter((m) => idSet.has(m.id));
  } else if (focus === 'oktetterweiterung') {
    mols = filterMoleculesByFocus(db.molecules, focus);
  } else {
    const levelMols = db.molecules.filter((m) => m.level === level);
    const focused = filterMoleculesByFocus(levelMols, focus);
    // Fallback to all levels with that focus if selected level has no matches
    mols = focused.length > 0 ? focused : filterMoleculesByFocus(db.molecules, focus);
  }

  const molIdSet = new Set(mols.map((m) => m.id));
  const tasks: ScheduledTask[] = [];

  const addConstructor = (expandedPool: boolean) => {
    if (expandedPool && !hasWeakList && focus === 'all') {
      const l1Ctor = db.molecules.filter((m) => m.level === 1 && m.constructorEnabled);
      const l2Ctor = db.molecules.filter((m) => m.level === 2 && m.constructorEnabled);
      const l3Ctor = db.molecules.filter((m) => m.level === 3 && m.constructorEnabled);

      if (level === 1) {
        for (const m of l1Ctor) {
          tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 0 });
        }
      } else if (level === 2) {
        // All 8 S2 constructor molecules first, followed by 6 representative S1 basis molecules
        for (const m of l2Ctor) {
          tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 0 });
        }
        const preferredBasis = ['co2', 'bf3', 'so2', 'ch4', 'nh3', 'h2o'];
        const basisOrdered = [
          ...l1Ctor.filter((m) => preferredBasis.includes(m.id)),
          ...fisherYatesShuffle(l1Ctor.filter((m) => !preferredBasis.includes(m.id))),
        ].slice(0, 6);
        for (const m of basisOrdered) {
          tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 1 });
        }
      } else {
        // All 7 S3 expanded-octet molecules first, followed by all 8 S2 single-center molecules
        for (const m of l3Ctor) {
          tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 0 });
        }
        for (const m of l2Ctor) {
          tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 1 });
        }
      }
      return;
    }

    // Strict constructorEnabled filter for mixed, focus, or weakness sessions
    for (const m of mols) {
      if (!m.constructorEnabled) continue;
      tasks.push({ taskKey: `constructor:${m.id}`, mode: 'constructor', molId: m.id, priorityGroup: 0 });
    }
  };

  const addInspector = () => {
    for (const m of mols) {
      tasks.push({ taskKey: `inspector:${m.id}`, mode: 'inspector', molId: m.id, priorityGroup: 0 });
    }
  };

  const addDipole = (expandedPool: boolean) => {
    if (expandedPool && !hasWeakList && focus === 'all') {
      const l1Dip = db.molecules.filter((m) => m.level === 1 && m.dipole.enabled);
      const l2Dip = db.molecules.filter((m) => m.level === 2 && m.dipole.enabled);
      const l3Dip = db.molecules.filter((m) => m.level === 3 && m.dipole.enabled);

      if (level === 1) {
        // All 11 neutral Level-1 molecules
        for (const m of l1Dip) {
          tasks.push({ taskKey: `dipole:${m.id}`, mode: 'dipole', molId: m.id, priorityGroup: 0 });
        }
      } else if (level === 2) {
        // 11 S2 in front half + 11 S1 in second half (= 22 unique molecules)
        for (const m of l2Dip) {
          tasks.push({ taskKey: `dipole:${m.id}`, mode: 'dipole', molId: m.id, priorityGroup: 0 });
        }
        for (const m of l1Dip) {
          tasks.push({ taskKey: `dipole:${m.id}`, mode: 'dipole', molId: m.id, priorityGroup: 1 });
        }
      } else {
        // 14 S3 + 11 S2 (= 25 unique molecules): S3 prioritized in front third (~8-9 cards), rest cleanly mixed
        const shuffledL3 = fisherYatesShuffle(l3Dip);
        const frontCount = Math.min(9, shuffledL3.length);
        for (let i = 0; i < shuffledL3.length; i++) {
          const m = shuffledL3[i];
          tasks.push({
            taskKey: `dipole:${m.id}`,
            mode: 'dipole',
            molId: m.id,
            priorityGroup: i < frontCount ? 0 : 1,
          });
        }
        for (const m of l2Dip) {
          tasks.push({ taskKey: `dipole:${m.id}`, mode: 'dipole', molId: m.id, priorityGroup: 1 });
        }
      }
      return;
    }

    const dipoleMols = mols.filter((m) => m.dipole.enabled);
    for (const m of dipoleMols) {
      tasks.push({ taskKey: `dipole:${m.id}`, mode: 'dipole', molId: m.id, priorityGroup: 0 });
    }
  };

  const addSwipe = (expandedPool: boolean) => {
    if (expandedPool && !hasWeakList && focus === 'all') {
      const primary = db.errorCards.filter((c) => c.level === level);
      for (const c of primary) {
        tasks.push({
          taskKey: `swipe:${c.id}`,
          mode: 'swipe',
          molId: c.molId,
          errorCardId: c.id,
          priorityGroup: 0,
        });
      }
      if (level === 2 || level === 3) {
        const prevLevel = (level - 1) as Level;
        const supplemental = db.errorCards.filter((c) => c.level === prevLevel);
        for (const c of supplemental) {
          tasks.push({
            taskKey: `swipe:${c.id}`,
            mode: 'swipe',
            molId: c.molId,
            errorCardId: c.id,
            priorityGroup: 1,
          });
        }
      }
      return;
    }

    let cards = db.errorCards.filter((c) => c.level === level && (focus === 'all' || molIdSet.has(c.molId)));
    if (hasWeakList) {
      cards = db.errorCards.filter((c) => molIdSet.has(c.molId));
    }
    if (cards.length === 0) {
      cards = db.errorCards.filter((c) => c.level === level);
    }
    for (const c of cards) {
      tasks.push({
        taskKey: `swipe:${c.id}`,
        mode: 'swipe',
        molId: c.molId,
        errorCardId: c.id,
        priorityGroup: 0,
      });
    }
  };

  if (mode === 'constructor') addConstructor(true);
  else if (mode === 'inspector') addInspector();
  else if (mode === 'dipole') addDipole(true);
  else if (mode === 'swipe') addSwipe(true);
  else {
    addConstructor(false);
    addInspector();
    addDipole(false);
    addSwipe(false);
  }

  return tasks;
}

/**
 * Generates strictly 15 distinct tasks without replacement for a Class Duel seed code (e.g. M2-6148).
 */
export function buildDuelTasks(db: VseprDatabase, code: string): { level: Level; tasks: ScheduledTask[] } {
  const normalized = code.trim().toUpperCase();
  const match = normalized.match(/^M([123])-/);
  const level = (match ? Number(match[1]) : 2) as Level;

  const rng = createSeededRng(normalized);
  const fullPool = buildTaskPool(db, { level, mode: 'mixed', focus: 'all' });
  const shuffled = fisherYatesShuffle(fullPool, rng);

  // Space molecules nicely and draw strictly 15 unique taskKeys without replacement
  const picked: ScheduledTask[] = [];
  const usedKeys = new Set<string>();
  const recentMols: string[] = [];
  const remaining = [...shuffled];

  while (picked.length < 15 && remaining.length > 0) {
    let idx = -1;
    for (const gap of [3, 2, 1, 0]) {
      const recentSet = gap > 0 ? new Set(recentMols.slice(-gap)) : new Set<string>();
      idx = remaining.findIndex((t) => !usedKeys.has(t.taskKey) && !recentSet.has(t.molId));
      if (idx !== -1) break;
    }
    if (idx === -1) break;
    const [task] = remaining.splice(idx, 1);
    usedKeys.add(task.taskKey);
    picked.push(task);
    recentMols.push(task.molId);
  }

  return { level, tasks: picked };
}

export function generateDuelCode(level: Level): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `M${level}-${num}`;
}

/**
 * Builds 4 pedagogically smart geometry choices including classic misconceptions
 * (e.g., electron geometry vs. molecular geometry).
 */
export function buildGeometryChoices(
  molecule: Molecule,
  catalog: GeometryCatalogEntry[],
  seedStr?: string
): GeometryCatalogEntry[] {
  const rng = seedStr ? createSeededRng(seedStr) : Math.random;
  const correct = catalog.find((g) => g.id === molecule.molecularGeometryId);
  if (!correct) return catalog.slice(0, 4);

  const isExpanded = molecule.axem.stericNumber >= 5;
  const preferredDistractorIds: string[] = [];

  // Pedagogical traps first!
  if (molecule.axem.e > 0) {
    if (molecule.axem.stericNumber === 4) preferredDistractorIds.push('tetrahedral');
    if (molecule.axem.stericNumber === 3) preferredDistractorIds.push('trigonal_planar');
    if (molecule.axem.stericNumber === 5) preferredDistractorIds.push('trigonal_bipyramidal');
    if (molecule.axem.stericNumber === 6) preferredDistractorIds.push('octahedral');
  }
  if (molecule.molecularGeometryId === 'bent') preferredDistractorIds.push('linear', 'trigonal_pyramidal');
  if (molecule.molecularGeometryId === 'trigonal_pyramidal') preferredDistractorIds.push('trigonal_planar', 'bent');
  if (molecule.molecularGeometryId === 'square_planar') preferredDistractorIds.push('tetrahedral', 'square_pyramidal');
  if (molecule.molecularGeometryId === 'seesaw') preferredDistractorIds.push('tetrahedral', 'square_planar');
  if (molecule.molecularGeometryId === 't_shaped') preferredDistractorIds.push('trigonal_planar', 'trigonal_pyramidal');
  if (molecule.molecularGeometryId === 'linear' && isExpanded) {
    preferredDistractorIds.push('bent', 't_shaped', 'trigonal_bipyramidal');
  }

  const chosen: GeometryCatalogEntry[] = [correct];
  const used = new Set<string>([correct.id]);

  // Add targeted distractors
  for (const id of preferredDistractorIds) {
    if (chosen.length >= 4) break;
    if (used.has(id)) continue;
    const found = catalog.find((g) => g.id === id);
    if (found) {
      chosen.push(found);
      used.add(id);
    }
  }

  // Fill remaining from appropriate level pool
  const fallbackPool = fisherYatesShuffle(
    catalog.filter((g) => !used.has(g.id) && (isExpanded ? g.level === 3 || g.id === 'linear' : g.level === 1)),
    rng
  );
  for (const g of fallbackPool) {
    if (chosen.length >= 4) break;
    chosen.push(g);
    used.add(g.id);
  }

  // Ultimate fallback across entire catalog
  for (const g of fisherYatesShuffle(catalog, rng)) {
    if (chosen.length >= 4) break;
    if (!used.has(g.id)) {
      chosen.push(g);
      used.add(g.id);
    }
  }

  return fisherYatesShuffle(chosen, rng);
}

/**
 * Builds 4 compact σ/π choice strings for Level 3 Inspector (always includes the real answer).
 */
export function buildSigmaPiChoices(sigma: number, pi: number): string[] {
  const real = `${sigma} σ, ${pi} π`;
  const canonical = ['4 σ, 0 π', '3 σ, 1 π', '2 σ, 2 π', '3 σ, 0 π', '2 σ, 0 π', '2 σ, 1 π'];
  const list = [real];
  for (const opt of canonical) {
    if (list.length >= 4) break;
    if (!list.includes(opt)) list.push(opt);
  }
  return list.sort();
}
