export type ThemeId = 'volt' | 'glacier' | 'violet' | 'emerald' | 'crimson' | 'obsidian';

export type Language = 'en' | 'am';

export type TabId = 'home' | 'split' | 'train' | 'progress' | 'fuel';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type FocusType = 'upper' | 'lower' | 'recovery';

export type ScaleCategory = 'bodyweight' | 'lateral' | 'push' | 'arms' | 'back' | 'legs';

export type TempoMode = '3-0-1' | '4-2-1';

export interface BilingualText {
  en: string;
  am: string;
}

export interface ThemeOption {
  id: ThemeId;
  name: BilingualText;
  accent: string;
  swatchBg: string;
  isDark?: boolean;
}

export interface ExerciseDefinition {
  id: string;
  name: BilingualText;
  muscleGroup: BilingualText;
  sets: number;
  repsLabel: string;
  minReps: number;
  maxReps: number;
  isTimed?: boolean;
  timedSeconds?: number;
  isPerLeg?: boolean;
  isBodyweight?: boolean;
  scaleCategory: ScaleCategory;
  searchQuery: string;
  fallbackQueries: string[];
  githubExactName?: string;
  safetyCue: BilingualText;
  formTip: BilingualText;
  equipmentNote: BilingualText;
  defaultWeightKg: number;
  singleLegUpgrade?: BilingualText;
  isCustom?: boolean;
}

export interface DayPlan {
  key: DayKey;
  weekdayIndex: number; // 0 = Sun, 1 = Mon, ...
  shortLabel: BilingualText;
  label: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  focus: FocusType;
  isRest: boolean;
  durationMin: number;
  exercises: ExerciseDefinition[];
  recoveryNote?: BilingualText;
  activeMuscles: BilingualText[];
}

export interface ExerciseProgressEntry {
  weightKg: number;
  lastReps: number;
  lastCompletedAt?: string;
  hitTopEasily?: boolean;
  setsCompleted?: number;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  dayKey: DayKey;
  durationMin: number;
  totalVolumeKg: number;
  exercisesCompleted: number;
  setsCompleted: number;
}

export interface BodyWeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface DailyRoutineState {
  date: string; // YYYY-MM-DD
  postSchoolMeal: boolean;
  rest30m: boolean;
  workoutDone: boolean;
  dinnerDone: boolean;
  extraBites: boolean;
  sleep8h: boolean;
  waterGlasses: number;
}

export interface ScaleProgressionRow {
  id: ScaleCategory;
  label: BilingualText;
  month1: string;
  month2: string;
  month3: string;
  exercisesNote: BilingualText;
}

export interface ExerciseMediaResult {
  source: 'custom' | 'exercisedb' | 'github' | 'none';
  gifUrl?: string;
  frames?: string[];
  mimeType?: string;
  title?: string;
  isVideo?: boolean;
}

export interface CustomMediaRecord {
  exerciseId: string;
  blob: Blob;
  mimeType: string;
  fileName: string;
  updatedAt: string;
}

export interface AppState {
  theme: ThemeId;
  language: Language;
  currentWeek: number; // 1 to 12
  soundEnabled: boolean;
  exerciseProgress: Record<string, ExerciseProgressEntry>;
  customExercises: Record<DayKey, ExerciseDefinition[]>;
  customExerciseOverrides: Record<string, ExerciseMediaResult>;
  sessionLogs: WorkoutSessionLog[];
  weightLogs: BodyWeightEntry[];
  routines: Record<string, DailyRoutineState>;
  activeStreak: number;
}
