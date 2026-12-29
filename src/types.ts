export type NavTab = 'today' | 'studio' | 'tests' | 'ideas' | 'tips';

export type StudioTool = 'deck' | 'timer' | 'roulette';

export type EquipmentId =
  | 'bodyweight'
  | 'dumbbells'
  | 'kettlebell'
  | 'band'
  | 'pullup_bar'
  | 'chair';

export type GoalId = 'strength' | 'conditioning' | 'mobility' | 'longevity' | 'posture';

export type ExperienceLevel = 'foundation' | 'intermediate' | 'advanced';

export type JointConcern = 'knees' | 'wrists' | 'lower_back' | 'shoulders';

export type SexReference = 'male' | 'female' | 'neutral';

export type MovementPattern = 'push' | 'pull' | 'legs' | 'hinge' | 'core' | 'cardio' | 'mobility';

export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  name: string;
  goal: GoalId;
  level: ExperienceLevel;
  timeBudget: 10 | 20 | 30 | 45;
  equipment: EquipmentId[];
  quietMode: boolean;
  concerns: JointConcern[];
  age: number;
  sexRef: SexReference;
  units: 'metric' | 'imperial';
  soundEnabled: boolean;
  theme: ThemeMode;
  weeklyTargetMinutes: number;
}

export interface Exercise {
  id: string;
  name: string;
  pattern: MovementPattern;
  equipment: EquipmentId[];
  quiet: boolean;
  unfriendlyJoints: JointConcern[];
  defaultSeconds: number;
  defaultReps?: number;
  cue: string;
  tempo: string;
  regression: string;
  progression: string;
  levelMin: ExperienceLevel;
}

export interface WorkoutStep {
  exercise: Exercise;
  durationSec: number;
  restSec: number;
  targetLabel: string;
  round: number;
  totalRounds: number;
  phase: 'warmup' | 'main' | 'cooldown';
}

export interface WorkoutPlan {
  id: string;
  title: string;
  subtitle: string;
  totalMinutes: number;
  estimatedSeconds: number;
  focusLabel: string;
  quiet: boolean;
  steps: WorkoutStep[];
  source: 'personalized' | 'idea' | 'roulette' | 'custom';
}

export interface SessionLog {
  id: string;
  dateIso: string;
  title: string;
  durationMinutes: number;
  exercisesCompleted: number;
  source: 'personalized' | 'idea' | 'roulette' | 'deck' | 'timer';
  notes?: string;
}

export type TestToolMode = 'countdown_reps' | 'stopwatch' | 'scale' | 'step_recovery';

export interface NormBand {
  label: 'Foundational' | 'Solid' | 'Athletic' | 'Peak';
  min: number;
  description: string;
}

export interface FitnessTest {
  id: string;
  title: string;
  shortTitle: string;
  category: 'Strength' | 'Core' | 'Lower Endurance' | 'Mobility' | 'Recovery';
  unit: string;
  higherIsBetter: boolean;
  toolMode: TestToolMode;
  defaultSeconds: number;
  setup: string;
  protocol: string[];
  formCue: string;
  scaleOptions?: { value: number; label: string; detail: string }[];
  radarKey: 'push' | 'core' | 'legs' | 'mobility' | 'cardio';
}

export interface TestRecord {
  id: string;
  testId: string;
  dateIso: string;
  value: number;
  note?: string;
}

export interface DeckRecord {
  id: string;
  dateIso: string;
  deckSize: 16 | 26 | 52;
  elapsedSeconds: number;
  totalReps: number;
  suits: Record<'spades' | 'hearts' | 'diamonds' | 'clubs', string>;
}

export interface IdeaProtocol {
  id: string;
  title: string;
  subtitle: string;
  category: 'Quick' | 'Quiet' | 'Strength' | 'Mobility' | 'Conditioning';
  durationMinutes: number;
  equipment: EquipmentId[];
  quiet: boolean;
  level: ExperienceLevel;
  imageKey: 'hero' | 'strength' | 'mobility' | 'conditioning' | 'corner';
  summary: string;
  exerciseIds: string[];
  rounds: number;
  workSec: number;
  restSec: number;
}

export interface TipGuide {
  id: string;
  title: string;
  category: 'Setup' | 'Strength' | 'Conditioning' | 'Habits' | 'Recovery';
  readMinutes: number;
  summary: string;
  keyPrinciple: string;
  paragraphs: string[];
  checklist: string[];
  imageKey?: 'hero' | 'strength' | 'mobility' | 'conditioning' | 'corner';
  hasProgressionHelper?: boolean;
}

export interface AppState {
  profile: UserProfile;
  sessions: SessionLog[];
  testRecords: TestRecord[];
  deckRecords: DeckRecord[];
  savedIdeaIds: string[];
  savedTipIds: string[];
  checkedTips: Record<string, string[]>;
  onboardedNoteDismissed: boolean;
}
