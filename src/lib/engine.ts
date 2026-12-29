import { EXERCISE_BY_ID, EXERCISES } from '../data/exercises';
import { IDEA_PROTOCOLS } from '../data/ideas';
import type {
  AppState,
  Exercise,
  GoalId,
  IdeaProtocol,
  MovementPattern,
  NormBand,
  SessionLog,
  TestRecord,
  UserProfile,
  WorkoutPlan,
  WorkoutStep,
} from '../types';

export const STORAGE_KEY = 'homefield_state_v1';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  goal: 'strength',
  level: 'intermediate',
  timeBudget: 20,
  equipment: ['bodyweight', 'dumbbells', 'chair'],
  quietMode: true,
  concerns: [],
  age: 32,
  sexRef: 'neutral',
  units: 'metric',
  soundEnabled: true,
  theme: 'light',
  weeklyTargetMinutes: 120,
};

function makeSeedSessions(): SessionLog[] {
  const now = new Date();
  const daysAgo = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    d.setHours(8, 30, 0, 0);
    return d.toISOString();
  };
  return [
    {
      id: 'seed-s1',
      dateIso: daysAgo(1),
      title: 'Silent Apartment Sweat',
      durationMinutes: 18,
      exercisesCompleted: 12,
      source: 'personalized',
    },
    {
      id: 'seed-s2',
      dateIso: daysAgo(2),
      title: 'Midday Desk Reset',
      durationMinutes: 9,
      exercisesCompleted: 8,
      source: 'idea',
    },
    {
      id: 'seed-s3',
      dateIso: daysAgo(4),
      title: 'One-Pair Dumbbell Full Body',
      durationMinutes: 24,
      exercisesCompleted: 18,
      source: 'idea',
    },
    {
      id: 'seed-s4',
      dateIso: daysAgo(6),
      title: 'Deck of Cards — Half Deck',
      durationMinutes: 16,
      exercisesCompleted: 26,
      source: 'deck',
    },
  ];
}

function makeSeedTests(): TestRecord[] {
  const now = new Date();
  const daysAgo = (n: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    return d.toISOString();
  };
  return [
    { id: 'seed-t1', testId: 'pushup-2min', dateIso: daysAgo(35), value: 26 },
    { id: 'seed-t2', testId: 'pushup-2min', dateIso: daysAgo(5), value: 33 },
    { id: 'seed-t3', testId: 'plank-hold', dateIso: daysAgo(35), value: 65 },
    { id: 'seed-t4', testId: 'plank-hold', dateIso: daysAgo(5), value: 92 },
    { id: 'seed-t5', testId: 'squat-1min', dateIso: daysAgo(35), value: 31 },
    { id: 'seed-t6', testId: 'squat-1min', dateIso: daysAgo(5), value: 38 },
    { id: 'seed-t7', testId: 'wall-sit', dateIso: daysAgo(5), value: 78 },
    { id: 'seed-t8', testId: 'mobility-reach', dateIso: daysAgo(5), value: 3 },
  ];
}

export function createInitialState(): AppState {
  return {
    profile: DEFAULT_PROFILE,
    sessions: makeSeedSessions(),
    testRecords: makeSeedTests(),
    deckRecords: [],
    savedIdeaIds: ['silent-apartment-20', 'desk-reset-10'],
    savedTipIds: ['quiet-apartment-conditioning'],
    checkedTips: {},
    onboardedNoteDismissed: false,
  };
}

const VALID_GOALS = new Set<UserProfile['goal']>([
  'strength',
  'conditioning',
  'mobility',
  'longevity',
  'posture',
]);
const VALID_LEVELS = new Set<UserProfile['level']>(['foundation', 'intermediate', 'advanced']);
const VALID_BUDGETS = new Set<UserProfile['timeBudget']>([10, 20, 30, 45]);
const VALID_EQUIPMENT = new Set<UserProfile['equipment'][number]>([
  'bodyweight',
  'dumbbells',
  'kettlebell',
  'band',
  'pullup_bar',
  'chair',
]);
const VALID_CONCERNS = new Set<UserProfile['concerns'][number]>([
  'knees',
  'wrists',
  'lower_back',
  'shoulders',
]);
const VALID_SEX_REF = new Set<UserProfile['sexRef']>(['male', 'female', 'neutral']);
const VALID_SOURCES = new Set<SessionLog['source']>([
  'personalized',
  'idea',
  'roulette',
  'deck',
  'timer',
]);
const VALID_TEST_IDS = new Set<string>([
  'pushup-2min',
  'plank-hold',
  'wall-sit',
  'squat-1min',
  'mobility-reach',
  'step-recovery',
]);
const VALID_DECK_SIZES = new Set<number>([16, 26, 52]);
const FORBIDDEN_KEYS = new Set<string>(['__proto__', 'constructor', 'prototype']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeString(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, maxLen);
}

function safeNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function safeIsoDate(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 40) return null;
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
}

export function createEmptyState(): AppState {
  return {
    profile: { ...DEFAULT_PROFILE, name: '' },
    sessions: [],
    testRecords: [],
    deckRecords: [],
    savedIdeaIds: [],
    savedTipIds: [],
    checkedTips: {},
    onboardedNoteDismissed: true,
  };
}

export function sanitizeAppState(raw: unknown): AppState | null {
  if (!isPlainObject(raw)) return null;
  const rawProfile = raw.profile;
  if (!isPlainObject(rawProfile)) return null;

  const rawEq = Array.isArray(rawProfile.equipment) ? rawProfile.equipment : [];
  const equipment = Array.from(
    new Set([
      'bodyweight' as const,
      ...rawEq.filter(
        (item): item is UserProfile['equipment'][number] =>
          typeof item === 'string' && VALID_EQUIPMENT.has(item as UserProfile['equipment'][number]),
      ),
    ]),
  );

  const rawConcerns = Array.isArray(rawProfile.concerns) ? rawProfile.concerns : [];
  const concerns = Array.from(
    new Set(
      rawConcerns.filter(
        (item): item is UserProfile['concerns'][number] =>
          typeof item === 'string' && VALID_CONCERNS.has(item as UserProfile['concerns'][number]),
      ),
    ),
  );

  const profile: UserProfile = {
    name: safeString(rawProfile.name, 24, DEFAULT_PROFILE.name),
    goal:
      typeof rawProfile.goal === 'string' && VALID_GOALS.has(rawProfile.goal as UserProfile['goal'])
        ? (rawProfile.goal as UserProfile['goal'])
        : DEFAULT_PROFILE.goal,
    level:
      typeof rawProfile.level === 'string' &&
      VALID_LEVELS.has(rawProfile.level as UserProfile['level'])
        ? (rawProfile.level as UserProfile['level'])
        : DEFAULT_PROFILE.level,
    timeBudget:
      typeof rawProfile.timeBudget === 'number' &&
      VALID_BUDGETS.has(rawProfile.timeBudget as UserProfile['timeBudget'])
        ? (rawProfile.timeBudget as UserProfile['timeBudget'])
        : DEFAULT_PROFILE.timeBudget,
    equipment,
    quietMode:
      typeof rawProfile.quietMode === 'boolean' ? rawProfile.quietMode : DEFAULT_PROFILE.quietMode,
    concerns,
    age: safeNumber(rawProfile.age, 16, 90, DEFAULT_PROFILE.age),
    sexRef:
      typeof rawProfile.sexRef === 'string' &&
      VALID_SEX_REF.has(rawProfile.sexRef as UserProfile['sexRef'])
        ? (rawProfile.sexRef as UserProfile['sexRef'])
        : DEFAULT_PROFILE.sexRef,
    units: rawProfile.units === 'imperial' ? 'imperial' : 'metric',
    soundEnabled:
      typeof rawProfile.soundEnabled === 'boolean'
        ? rawProfile.soundEnabled
        : DEFAULT_PROFILE.soundEnabled,
    theme: rawProfile.theme === 'dark' ? 'dark' : 'light',
    weeklyTargetMinutes: safeNumber(
      rawProfile.weeklyTargetMinutes,
      30,
      600,
      DEFAULT_PROFILE.weeklyTargetMinutes,
    ),
  };

  const sessions: SessionLog[] = [];
  if (Array.isArray(raw.sessions)) {
    for (const item of raw.sessions.slice(0, 2000)) {
      if (!isPlainObject(item)) continue;
      const dateIso = safeIsoDate(item.dateIso);
      const title = safeString(item.title, 80);
      if (!dateIso || !title) continue;
      sessions.push({
        id: safeString(item.id, 64, `sess-${sessions.length}`),
        dateIso,
        title,
        durationMinutes: safeNumber(item.durationMinutes, 1, 300, 10),
        exercisesCompleted: safeNumber(item.exercisesCompleted, 1, 500, 1),
        source:
          typeof item.source === 'string' && VALID_SOURCES.has(item.source as SessionLog['source'])
            ? (item.source as SessionLog['source'])
            : 'personalized',
        ...(safeString(item.notes, 160) ? { notes: safeString(item.notes, 160) } : {}),
      });
    }
  }

  const testRecords: TestRecord[] = [];
  if (Array.isArray(raw.testRecords)) {
    for (const item of raw.testRecords.slice(0, 1000)) {
      if (!isPlainObject(item)) continue;
      const dateIso = safeIsoDate(item.dateIso);
      if (!dateIso || typeof item.testId !== 'string' || !VALID_TEST_IDS.has(item.testId)) {
        continue;
      }
      const value = safeNumber(item.value, 1, 9999, 0);
      if (value <= 0) continue;
      const cleanNote = safeString(item.note, 160);
      testRecords.push({
        id: safeString(item.id, 64, `test-${testRecords.length}`),
        testId: item.testId,
        dateIso,
        value,
        ...(cleanNote ? { note: cleanNote } : {}),
      });
    }
  }

  const deckRecords: AppState['deckRecords'] = [];
  if (Array.isArray(raw.deckRecords)) {
    for (const item of raw.deckRecords.slice(0, 500)) {
      if (!isPlainObject(item)) continue;
      const dateIso = safeIsoDate(item.dateIso);
      if (!dateIso) continue;
      const sz =
        typeof item.deckSize === 'number' && VALID_DECK_SIZES.has(item.deckSize)
          ? (item.deckSize as 16 | 26 | 52)
          : 26;
      const rawSuits = isPlainObject(item.suits) ? item.suits : {};
      deckRecords.push({
        id: safeString(item.id, 64, `deck-${deckRecords.length}`),
        dateIso,
        deckSize: sz,
        elapsedSeconds: safeNumber(item.elapsedSeconds, 1, 14400, 60),
        totalReps: safeNumber(item.totalReps, 0, 5000, 0),
        suits: {
          spades: safeString(rawSuits.spades, 60, 'Tempo Bodyweight Squat'),
          hearts: safeString(rawSuits.hearts, 60, 'Tempo Push-Up'),
          diamonds: safeString(rawSuits.diamonds, 60, 'Alternating Reverse Lunge'),
          clubs: safeString(rawSuits.clubs, 60, 'Slow Dead Bug'),
        },
      });
    }
  }

  const savedIdeaIds = Array.isArray(raw.savedIdeaIds)
    ? Array.from(
        new Set(
          raw.savedIdeaIds
            .slice(0, 200)
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64),
        ),
      )
    : [];

  const savedTipIds = Array.isArray(raw.savedTipIds)
    ? Array.from(
        new Set(
          raw.savedTipIds
            .slice(0, 200)
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64),
        ),
      )
    : [];

  const checkedTips: Record<string, string[]> = {};
  if (isPlainObject(raw.checkedTips)) {
    for (const key of Object.keys(raw.checkedTips).slice(0, 100)) {
      if (FORBIDDEN_KEYS.has(key) || key.length > 64) continue;
      const list = raw.checkedTips[key];
      if (!Array.isArray(list)) continue;
      checkedTips[key] = list
        .slice(0, 40)
        .map((entry) => safeString(entry, 200))
        .filter(Boolean);
    }
  }

  return {
    profile,
    sessions,
    testRecords,
    deckRecords,
    savedIdeaIds,
    savedTipIds,
    checkedTips,
    onboardedNoteDismissed: Boolean(raw.onboardedNoteDismissed),
  };
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed: unknown = JSON.parse(raw);
    return sanitizeAppState(parsed) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or privacy mode fallback — silently ignore.
  }
}

const LEVEL_RANK = { foundation: 0, intermediate: 1, advanced: 2 } as const;

export function filterExercisesForProfile(
  profile: UserProfile,
  pattern?: MovementPattern,
): Exercise[] {
  const eqSet = new Set([...profile.equipment, 'bodyweight']);
  const userLevel = LEVEL_RANK[profile.level];

  const strict = EXERCISES.filter((ex) => {
    if (pattern && ex.pattern !== pattern) return false;
    if (profile.quietMode && !ex.quiet) return false;
    if (LEVEL_RANK[ex.levelMin] > userLevel) return false;
    const hasEq = ex.equipment.every((req) => eqSet.has(req)) || ex.equipment.some((req) => eqSet.has(req) && req !== 'bodyweight');
    if (!hasEq) return false;
    const hitsConcern = ex.unfriendlyJoints.some((j) => profile.concerns.includes(j));
    if (hitsConcern) return false;
    return true;
  });

  if (strict.length > 0) return strict;

  // Fallback allowing bodyweight variations if strict filters exhaust a pattern
  return EXERCISES.filter((ex) => {
    if (pattern && ex.pattern !== pattern) return false;
    if (profile.quietMode && !ex.quiet) return false;
    return ex.equipment.includes('bodyweight');
  });
}

function deterministicPick<T>(items: T[], seed: number): T {
  const idx = Math.abs(seed) % items.length;
  return items[idx];
}

export function getDaySeed(offset = 0): number {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

const GOAL_META: Record<
  GoalId,
  { title: string; subtitle: string; patterns: MovementPattern[]; workSec: number; restSec: number }
> = {
  strength: {
    title: 'Balanced Home Strength',
    subtitle: 'Controlled tempo, full range, clean rest intervals',
    patterns: ['legs', 'push', 'hinge', 'pull', 'core'],
    workSec: 45,
    restSec: 25,
  },
  conditioning: {
    title: 'Aerobic & Muscular Engine',
    subtitle: 'Sustained cadence built for steady cardiovascular output',
    patterns: ['cardio', 'legs', 'push', 'core', 'hinge'],
    workSec: 40,
    restSec: 20,
  },
  mobility: {
    title: 'Full-Range Mobility Session',
    subtitle: 'Unrushed joint articulation paired with nasal pacing',
    patterns: ['mobility', 'mobility', 'core', 'hinge', 'mobility'],
    workSec: 50,
    restSec: 12,
  },
  longevity: {
    title: 'Daily Athletic Maintenance',
    subtitle: 'Even coverage of balance, strength, trunk, and mobility',
    patterns: ['legs', 'push', 'pull', 'core', 'mobility'],
    workSec: 42,
    restSec: 20,
  },
  posture: {
    title: 'Posture & Back Reset',
    subtitle: 'Thoracic extension, posterior chain, and anti-rotation work',
    patterns: ['pull', 'hinge', 'core', 'mobility', 'pull'],
    workSec: 45,
    restSec: 18,
  },
};

export function generatePersonalizedWorkout(
  profile: UserProfile,
  variationSeed = 0,
): WorkoutPlan {
  const meta = GOAL_META[profile.goal];
  const baseSeed = getDaySeed() + variationSeed * 17;

  const rounds =
    profile.timeBudget <= 10 ? 2 : profile.timeBudget <= 20 ? 3 : profile.timeBudget <= 30 ? 4 : 5;
  const exerciseCount = profile.timeBudget <= 10 ? 3 : profile.timeBudget <= 20 ? 4 : 5;

  const warmups = filterExercisesForProfile(profile, 'mobility');
  const warmupEx = deterministicPick(
    warmups.length > 0 ? warmups : [EXERCISE_BY_ID['worlds-greatest']],
    baseSeed + 3,
  );
  const cooldownEx = EXERCISE_BY_ID['box-breathing'];

  const usedIds = new Set<string>([warmupEx.id]);
  const mainExercises: Exercise[] = [];

  for (let i = 0; i < exerciseCount; i++) {
    const pattern = meta.patterns[i % meta.patterns.length];
    const pool = filterExercisesForProfile(profile, pattern).filter((e) => !usedIds.has(e.id));
    const fallbackPool = filterExercisesForProfile(profile, pattern);
    const chosen =
      pool.length > 0
        ? deterministicPick(pool, baseSeed + i * 11)
        : fallbackPool.length > 0
          ? deterministicPick(fallbackPool, baseSeed + i * 7)
          : EXERCISE_BY_ID['tempo-squat'];
    usedIds.add(chosen.id);
    mainExercises.push(chosen);
  }

  const steps: WorkoutStep[] = [
    {
      exercise: warmupEx,
      durationSec: 45,
      restSec: 10,
      targetLabel: 'Warm-up · 45 sec',
      round: 1,
      totalRounds: 1,
      phase: 'warmup',
    },
  ];

  for (let r = 1; r <= rounds; r++) {
    mainExercises.forEach((ex, idx) => {
      const isLast = r === rounds && idx === mainExercises.length - 1;
      steps.push({
        exercise: ex,
        durationSec: meta.workSec,
        restSec: isLast ? 15 : meta.restSec,
        targetLabel:
          ex.tempo === 'Hold'
            ? `${meta.workSec} sec hold`
            : ex.defaultReps
              ? `${ex.defaultReps} reps · ${meta.workSec}s`
              : `${meta.workSec} sec`,
        round: r,
        totalRounds: rounds,
        phase: 'main',
      });
    });
  }

  steps.push({
    exercise: cooldownEx,
    durationSec: 60,
    restSec: 0,
    targetLabel: 'Cool-down · 60 sec',
    round: 1,
    totalRounds: 1,
    phase: 'cooldown',
  });

  const estimatedSeconds = steps.reduce((acc, s) => acc + s.durationSec + s.restSec, 0);
  const totalMinutes = Math.max(5, Math.round(estimatedSeconds / 60));

  return {
    id: `plan-${profile.goal}-${profile.timeBudget}-${variationSeed}`,
    title: meta.title,
    subtitle: meta.subtitle,
    totalMinutes,
    estimatedSeconds,
    focusLabel: `${profile.goal.charAt(0).toUpperCase() + profile.goal.slice(1)} · ${
      profile.quietMode ? 'Quiet' : 'Full impact'
    }`,
    quiet: profile.quietMode,
    steps,
    source: 'personalized',
  };
}

export function buildWorkoutFromIdea(idea: IdeaProtocol): WorkoutPlan {
  const steps: WorkoutStep[] = [];
  const mainExercises = idea.exerciseIds
    .map((id) => EXERCISE_BY_ID[id])
    .filter((ex): ex is Exercise => Boolean(ex));

  for (let r = 1; r <= idea.rounds; r++) {
    mainExercises.forEach((ex, idx) => {
      const isLast = r === idea.rounds && idx === mainExercises.length - 1;
      steps.push({
        exercise: ex,
        durationSec: idea.workSec,
        restSec: isLast ? 0 : idea.restSec,
        targetLabel:
          ex.tempo === 'Hold'
            ? `${idea.workSec} sec hold`
            : ex.defaultReps
              ? `${ex.defaultReps} reps · ${idea.workSec}s`
              : `${idea.workSec} sec`,
        round: r,
        totalRounds: idea.rounds,
        phase: 'main',
      });
    });
  }

  const estimatedSeconds = steps.reduce((acc, s) => acc + s.durationSec + s.restSec, 0);

  return {
    id: `idea-${idea.id}`,
    title: idea.title,
    subtitle: idea.subtitle,
    totalMinutes: Math.max(4, Math.round(estimatedSeconds / 60)),
    estimatedSeconds,
    focusLabel: `${idea.category} · ${idea.quiet ? 'Quiet' : 'Full impact'}`,
    quiet: idea.quiet,
    steps,
    source: 'idea',
  };
}

export function buildRouletteWorkout(
  profile: UserProfile,
  options: { minutes: 5 | 10 | 15; focus: 'full' | 'upper' | 'lower' | 'core' | 'mobility'; seed: number },
): WorkoutPlan {
  const patternMap: Record<typeof options.focus, MovementPattern[]> = {
    full: ['legs', 'push', 'hinge', 'pull', 'core'],
    upper: ['push', 'pull', 'push', 'core', 'mobility'],
    lower: ['legs', 'hinge', 'legs', 'core', 'mobility'],
    core: ['core', 'core', 'hinge', 'core', 'mobility'],
    mobility: ['mobility', 'mobility', 'hinge', 'mobility', 'mobility'],
  };
  const patterns = patternMap[options.focus];
  const exCount = options.minutes === 5 ? 3 : options.minutes === 10 ? 4 : 5;
  const rounds = options.minutes === 5 ? 2 : options.minutes === 10 ? 3 : 3;
  const workSec = options.minutes === 5 ? 35 : 40;
  const restSec = options.minutes === 5 ? 12 : 18;

  const used = new Set<string>();
  const picked: Exercise[] = [];

  for (let i = 0; i < exCount; i++) {
    const pool = filterExercisesForProfile(profile, patterns[i % patterns.length]).filter(
      (e) => !used.has(e.id),
    );
    const ex =
      pool.length > 0
        ? deterministicPick(pool, options.seed + i * 19)
        : deterministicPick(EXERCISES, options.seed + i * 13);
    used.add(ex.id);
    picked.push(ex);
  }

  const steps: WorkoutStep[] = [];
  for (let r = 1; r <= rounds; r++) {
    picked.forEach((ex, idx) => {
      const isLast = r === rounds && idx === picked.length - 1;
      steps.push({
        exercise: ex,
        durationSec: workSec,
        restSec: isLast ? 0 : restSec,
        targetLabel: `${workSec} sec work`,
        round: r,
        totalRounds: rounds,
        phase: 'main',
      });
    });
  }

  const estimatedSeconds = steps.reduce((acc, s) => acc + s.durationSec + s.restSec, 0);

  return {
    id: `roulette-${options.focus}-${options.seed}`,
    title: `${options.minutes}-Min ${
      options.focus.charAt(0).toUpperCase() + options.focus.slice(1)
    } Draw`,
    subtitle: 'Generated from your equipment and comfort filters',
    totalMinutes: Math.max(4, Math.round(estimatedSeconds / 60)),
    estimatedSeconds,
    focusLabel: `Roulette · ${profile.quietMode ? 'Quiet' : 'Full impact'}`,
    quiet: profile.quietMode,
    steps,
    source: 'roulette',
  };
}

export function getSwapExercise(current: Exercise, profile: UserProfile, excludeIds: string[]): Exercise {
  const exclude = new Set([...excludeIds, current.id]);
  const samePattern = filterExercisesForProfile(profile, current.pattern).filter(
    (e) => !exclude.has(e.id),
  );
  if (samePattern.length > 0) return samePattern[0];
  const anyPattern = filterExercisesForProfile(profile).filter((e) => !exclude.has(e.id));
  if (anyPattern.length > 0) return anyPattern[0];
  return EXERCISES.find((e) => e.id !== current.id) || current;
}

export function getNormBands(
  testId: string,
  profile: UserProfile,
): { bands: NormBand[]; maxScale: number } {
  const ageFactor = profile.age >= 50 ? 0.8 : profile.age >= 40 ? 0.9 : 1;
  const sexFactor = profile.sexRef === 'female' ? 0.72 : profile.sexRef === 'neutral' ? 0.86 : 1;

  switch (testId) {
    case 'pushup-2min': {
      const f = ageFactor * sexFactor;
      return {
        maxScale: 70,
        bands: [
          { label: 'Foundational', min: 0, description: 'Building baseline pressing control' },
          { label: 'Solid', min: Math.round(20 * f), description: 'Consistent everyday upper strength' },
          { label: 'Athletic', min: Math.round(36 * f), description: 'Strong muscular endurance' },
          { label: 'Peak', min: Math.round(52 * f), description: 'Top-tier home bodyweight standard' },
        ],
      };
    }
    case 'plank-hold': {
      const f = ageFactor;
      return {
        maxScale: 210,
        bands: [
          { label: 'Foundational', min: 0, description: 'Developing deep trunk stability' },
          { label: 'Solid', min: Math.round(60 * f), description: 'Dependable daily posture brace' },
          { label: 'Athletic', min: Math.round(120 * f), description: 'High isometric endurance' },
          { label: 'Peak', min: Math.round(180 * f), description: 'Exceptional core resilience' },
        ],
      };
    }
    case 'wall-sit': {
      const f = ageFactor;
      return {
        maxScale: 180,
        bands: [
          { label: 'Foundational', min: 0, description: 'Initial isometric quad conditioning' },
          { label: 'Solid', min: Math.round(60 * f), description: 'Solid lower-body tolerance' },
          { label: 'Athletic', min: Math.round(105 * f), description: 'Strong sustained leg stamina' },
          { label: 'Peak', min: Math.round(150 * f), description: 'Elite bodyweight endurance' },
        ],
      };
    }
    case 'squat-1min': {
      const f = ageFactor;
      return {
        maxScale: 60,
        bands: [
          { label: 'Foundational', min: 0, description: 'Grooving squat depth & cadence' },
          { label: 'Solid', min: Math.round(28 * f), description: 'Healthy rhythmic leg capacity' },
          { label: 'Athletic', min: Math.round(40 * f), description: 'Brisk, sustainable conditioning' },
          { label: 'Peak', min: Math.round(50 * f), description: 'Fast full-range pace' },
        ],
      };
    }
    case 'mobility-reach':
      return {
        maxScale: 4,
        bands: [
          { label: 'Foundational', min: 1, description: 'Priority area for daily gentle flow' },
          { label: 'Solid', min: 2, description: 'Workable range with light tightness' },
          { label: 'Athletic', min: 3, description: 'Balanced joint freedom' },
          { label: 'Peak', min: 4, description: 'Unrestricted functional range' },
        ],
      };
    case 'step-recovery': {
      // Lower bpm is better — handled in scoreTestRecord
      return {
        maxScale: 140,
        bands: [
          { label: 'Peak', min: 0, description: 'Under 84 bpm — rapid recovery' },
          { label: 'Athletic', min: 85, description: '85–99 bpm — strong aerobic base' },
          { label: 'Solid', min: 100, description: '100–116 bpm — steady baseline' },
          { label: 'Foundational', min: 117, description: '117+ bpm — room to build aerobic base' },
        ],
      };
    }
    default:
      return {
        maxScale: 100,
        bands: [{ label: 'Solid', min: 0, description: 'Baseline' }],
      };
  }
}

export function evaluateTestValue(
  testId: string,
  value: number,
  profile: UserProfile,
): { label: NormBand['label']; scorePct: number; description: string } {
  const { bands, maxScale } = getNormBands(testId, profile);
  if (testId === 'step-recovery') {
    const label =
      value < 85 ? 'Peak' : value < 100 ? 'Athletic' : value < 117 ? 'Solid' : 'Foundational';
    const band = bands.find((b) => b.label === label) || bands[bands.length - 1];
    const scorePct = Math.max(15, Math.min(100, Math.round(((140 - value) / 70) * 100)));
    return { label, scorePct, description: band.description };
  }

  let matched = bands[0];
  for (const band of bands) {
    if (value >= band.min) matched = band;
  }
  const scorePct = Math.max(15, Math.min(100, Math.round((value / maxScale) * 100)));
  return { label: matched.label, scorePct, description: matched.description };
}

export function getWeeklyMinutes(sessions: SessionLog[]): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  cutoff.setHours(0, 0, 0, 0);
  return sessions
    .filter((s) => new Date(s.dateIso) >= cutoff)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
}

export function getDayKey(dateIso: string): string {
  const d = new Date(dateIso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function getStreakDays(sessions: SessionLog[]): number {
  if (sessions.length === 0) return 0;
  const activeDays = new Set(sessions.map((s) => getDayKey(s.dateIso)));
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  // Allow streak to stay alive if user hasn't worked out yet today
  const todayKey = getDayKey(cursor.toISOString());
  if (!activeDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (activeDays.has(getDayKey(cursor.toISOString()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getRolling7Days(sessions: SessionLog[]) {
  const days: { key: string; dayShort: string; dayNum: number; minutes: number; logs: SessionLog[] }[] =
    [];
  const now = new Date();
  const shortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = getDayKey(d.toISOString());
    const logs = sessions.filter((s) => getDayKey(s.dateIso) === key);
    days.push({
      key,
      dayShort: shortNames[d.getDay()],
      dayNum: d.getDate(),
      minutes: logs.reduce((acc, s) => acc + s.durationMinutes, 0),
      logs,
    });
  }
  return days;
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatShortDate(dateIso: string): string {
  return new Date(dateIso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function getRecommendedIdeaIds(profile: UserProfile): string[] {
  return IDEA_PROTOCOLS.filter((idea) => {
    if (profile.quietMode && !idea.quiet) return false;
    return idea.equipment.every((eq) => profile.equipment.includes(eq) || eq === 'bodyweight');
  }).map((i) => i.id);
}
