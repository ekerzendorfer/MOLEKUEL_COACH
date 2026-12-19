export type Level = 1 | 2 | 3;

export type BondType = 'single' | 'double' | 'triple' | 'aromatic';

export interface Atom3D {
  id: string;
  el: string;
  x: number;
  y: number;
  z: number;
}

export interface Bond3D {
  from: string;
  to: string;
  type: BondType;
}

export interface LonePair3D {
  atomId: string;
  dx: number;
  dy: number;
  dz: number;
}

export interface DipoleInfo {
  enabled: boolean;
  polarBonds: boolean;
  isDipole: boolean;
  category: 'nonpolar_bonds' | 'symmetric_cancel' | 'dipole' | null;
  deltaEN: string;
  netVector: [number, number, number];
  explanation: string;
}

export interface LigandBondInfo {
  el: string;
  bondType: BondType;
}

export interface CenterAtomInfo {
  el: string;
  ligandElements: string[];
  ligandBonds: LigandBondInfo[];
  lonePairs: number;
}

export interface Molecule {
  id: string;
  level: Level;
  name: string;
  formula: string;
  charge: number;
  tags: string[];
  lewisSummary: string;
  conformation: string | null;
  focusAtomId: string;
  focusLabel: string | null;
  axem: {
    x: number;
    e: number;
    stericNumber: number;
    code: string;
  };
  electronGeometry: string;
  molecularGeometryId: string;
  molecularGeometryName: string;
  idealAngle: string;
  realAngle: string;
  angleCategory: string;
  angleAtoms: [string, string, string];
  hybridization: 'sp' | 'sp²' | 'sp³' | null;
  hybridNote: string | null;
  sigmaPi: {
    sigma: number;
    pi: number;
  } | null;
  dipole: DipoleInfo;
  atoms: Atom3D[];
  bonds: Bond3D[];
  lonePairs: LonePair3D[];
  hint: string;
  diagnosis: string;
  constructorEnabled: boolean;
  centerAtomInfo: CenterAtomInfo;
}

export type ErrorCategory =
  | 'mehrfachbindung'
  | 'geometrie'
  | 'winkel'
  | 'dipol'
  | 'hybridisierung'
  | 'sz5_regel'
  | 'freie_ep'
  | 'raumform'
  | 'konformation';

export interface CorrectionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface ErrorCard {
  id: string;
  level: Level;
  molId: string;
  claim: string;
  isCorrect: boolean;
  errorCategory: ErrorCategory | null;
  correctionOptions: CorrectionOption[];
  explanation: string;
}

export interface GeometryCatalogEntry {
  id: string;
  name: string;
  level: Level;
  idealAngle: string;
  axem: string;
}

export interface VseprDatabase {
  meta: {
    version: string;
    levels: Record<string, string>;
    enValues: Record<string, number>;
    angleCategories: string[];
    geometryCatalog: GeometryCatalogEntry[];
  };
  molecules: Molecule[];
  errorCards: ErrorCard[];
}

export type TrainingMode = 'constructor' | 'inspector' | 'dipole' | 'swipe' | 'mixed';
export type ConcreteMode = 'constructor' | 'inspector' | 'dipole' | 'swipe';
export type PlayStyle = 'free' | 'sprint' | 'survival';
export type AppTab = 'practice' | 'duel' | 'weaknesses' | 'ranks';

export type PresetFocus =
  | 'all'
  | 'organik'
  | 'hybridisierung'
  | 'dipol'
  | 'ion'
  | 'oktetterweiterung';

export interface TeacherPreset {
  level: Level;
  mode: TrainingMode;
  focus: PresetFocus;
}

export interface ScheduledTask {
  taskKey: string;
  mode: ConcreteMode;
  molId: string;
  errorCardId?: string;
  priorityGroup?: number;
}

export interface WeaknessRecord {
  molId: string;
  mistakes: number;
  categories: Record<string, number>;
  lastMissedAt: number;
}

export interface UserStats {
  xp: number;
  totalAnswered: number;
  totalCorrect: number;
  currentStreak: number;
  bestStreak: number;
  solvedMoleculeIds: string[];
  highScores: {
    sprint: number;
    survival: number;
  };
}

export interface DuelEntry {
  id: string;
  code: string;
  level: Level;
  playerName: string;
  score: number;
  total: number;
  timeSec: number;
  timestamp: number;
}
