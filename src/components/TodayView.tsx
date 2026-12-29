import { useMemo, useState } from 'react';
import { ArrowRight, Play, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/assets';
import { EQUIPMENT_LABELS } from '../data/exercises';
import { FITNESS_TESTS } from '../data/tests';
import {
  formatShortDate,
  getRolling7Days,
  getStreakDays,
  getWeeklyMinutes,
} from '../lib/engine';
import type {
  NavTab,
  SessionLog,
  StudioTool,
  TestRecord,
  UserProfile,
  WorkoutPlan,
} from '../types';

interface TodayViewProps {
  profile: UserProfile;
  todayPlan: WorkoutPlan;
  sessions: SessionLog[];
  testRecords: TestRecord[];
  onStartPlan: (plan: WorkoutPlan) => void;
  onShufflePlan: () => void;
  onOpenProfile: () => void;
  onNavigate: (tab: NavTab) => void;
  onOpenStudioTool: (tool: StudioTool) => void;
}

export function TodayView({
  profile,
  todayPlan,
  sessions,
  testRecords,
  onStartPlan,
  onShufflePlan,
  onOpenProfile,
  onNavigate,
  onOpenStudioTool,
}: TodayViewProps) {
  const weeklyMinutes = useMemo(() => getWeeklyMinutes(sessions), [sessions]);
  const weeklyPct = Math.min(100, Math.round((weeklyMinutes / Math.max(1, profile.weeklyTargetMinutes)) * 100));
  const streakDays = useMemo(() => getStreakDays(sessions), [sessions]);
  const rollingDays = useMemo(() => getRolling7Days(sessions), [sessions]);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(
    rollingDays[rollingDays.length - 1]?.key || '',
  );

  const selectedDay =
    rollingDays.find((d) => d.key === selectedDayKey) || rollingDays[rollingDays.length - 1];

  const pillarsMeasured = useMemo(() => {
    const keys = new Set<string>();
    testRecords.forEach((r) => {
      const t = FITNESS_TESTS.find((ft) => ft.id === r.testId);
      if (t) keys.add(t.radarKey);
    });
    return keys.size;
  }, [testRecords]);

  const uniqueExercises = useMemo(
    () =>
      Array.from(new Map(todayPlan.steps.map((s) => [s.exercise.id, s])).values()),
    [todayPlan.steps],
  );

  const eqSummary = profile.equipment
    .slice(0, 3)
    .map((e) => EQUIPMENT_LABELS[e] || e)
    .join(' · ');

  const greetingName = profile.name.trim() ? `, ${profile.name.trim()}` : '';

  return (
    <div className="space-y-12 animate-panel-in">
      {/* Asymmetric 2-Column Hero Split */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <div className="text-xs font-medium text-ink-muted tabular-nums">
            {profile.timeBudget} min · {profile.goal.charAt(0).toUpperCase() + profile.goal.slice(1)} ·{' '}
            {profile.quietMode ? 'Quiet mode' : 'Full impact'}
          </div>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-[0.98] tracking-tight text-ink sm:text-6xl">
            Good session ahead{greetingName}.
          </h1>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-muted">
            Today’s sequence is built around {eqSummary.toLowerCase()} with clear pacing, zero guesswork, and neighbor-friendly options whenever you need them.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onStartPlan(todayPlan)}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" />
              Start {todayPlan.totalMinutes}-Min Session
            </button>
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex h-12 items-center gap-2 rounded-lg border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Tune Profile
            </button>
          </div>
        </div>

        <div className="relative min-h-[260px] overflow-hidden rounded-xl bg-surface-subtle lg:col-span-6 lg:min-h-[380px]">
          <img
            src={EDITORIAL_IMAGES.hero}
            alt="Sunlit modern home workout corner with dark cork mat and cast-iron kettlebell"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover lg:absolute lg:inset-0"
          />
        </div>
      </section>

      {/* 4-Column Tabular KPI Strip (full width below hero split) */}
      <section className="grid grid-cols-2 divide-y divide-line border-y border-line lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="py-5 pr-4 lg:px-6 lg:first:pl-0">
          <div className="text-xs text-ink-muted">Weekly minutes</div>
          <div className="mt-1.5 font-mono-num text-2xl font-semibold text-ink">
            {weeklyMinutes}
            <span className="text-sm font-normal text-ink-muted">
              {' '}/ {profile.weeklyTargetMinutes}
            </span>
          </div>
          <div className="mt-2.5 h-1 w-full max-w-[140px] bg-surface-subtle">
            <div
              className="h-full bg-accent transition-transform duration-300 origin-left"
              style={{ transform: `scaleX(${weeklyPct / 100})` }}
            />
          </div>
        </div>

        <div className="py-5 pl-4 lg:px-6">
          <div className="text-xs text-ink-muted">Active streak</div>
          <div className="mt-1.5 font-mono-num text-2xl font-semibold text-ink">
            {streakDays}{' '}
            <span className="text-sm font-normal text-ink-muted">
              day{streakDays === 1 ? '' : 's'}
            </span>
          </div>
          <div className="mt-2 text-xs text-ink-muted">Keep a 10-min minimum</div>
        </div>

        <div className="py-5 pr-4 lg:px-6">
          <div className="text-xs text-ink-muted">Benchmark pillars</div>
          <div className="mt-1.5 font-mono-num text-2xl font-semibold text-ink">
            {pillarsMeasured}
            <span className="text-sm font-normal text-ink-muted"> / 5</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tests')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:opacity-80"
          >
            Open Tests
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="py-5 pl-4 lg:px-6 lg:last:pr-0">
          <div className="text-xs text-ink-muted">Sessions logged</div>
          <div className="mt-1.5 font-mono-num text-2xl font-semibold text-ink">
            {sessions.length}
          </div>
          <div className="mt-2 text-xs text-ink-muted">
            {sessions[0] ? `Last ${formatShortDate(sessions[0].dateIso)}` : 'Ready for first log'}
          </div>
        </div>
      </section>

      {/* Personalized Daily Sequence + 7-Day Consistency */}
      <section className="grid items-start gap-10 lg:grid-cols-12">
        {/* Today's Blueprint */}
        <div className="lg:col-span-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight">
                {todayPlan.title}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">{todayPlan.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onShufflePlan}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              New Mix
            </button>
          </div>

          <div className="mt-5 divide-y divide-line border-y border-line">
            {uniqueExercises.map((step, idx) => (
              <div
                key={step.exercise.id}
                className="flex items-center justify-between gap-4 py-3.5 text-sm"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono-num text-xs text-ink-muted shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">{step.exercise.name}</div>
                    <div className="truncate text-xs text-ink-muted">
                      {step.phase === 'warmup'
                        ? 'Warm-up'
                        : step.phase === 'cooldown'
                          ? 'Cool-down'
                          : `Tempo ${step.exercise.tempo}`}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {step.exercise.pattern}
                    </div>
                  </div>
                </div>
                <span className="font-mono-num text-xs text-ink-muted whitespace-nowrap shrink-0">
                  {step.phase === 'main' ? `${step.totalRounds}× ${step.durationSec}s` : `${step.durationSec}s`}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <span className="text-xs text-ink-muted tabular-nums">
              {todayPlan.steps.length} total intervals · approx. {todayPlan.totalMinutes} min
            </span>
            <button
              type="button"
              onClick={() => onStartPlan(todayPlan)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:opacity-80"
            >
              Begin guided timer
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 7-Day Activity Strip */}
        <div className="rounded-xl border border-line bg-surface p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-ink">Last 7 Days</h2>
            <span className="font-mono-num text-xs text-ink-muted">{weeklyMinutes} min total</span>
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2 items-end h-32">
            {rollingDays.map((day) => {
              const barPct = day.minutes > 0 ? Math.min(100, Math.max(18, Math.round((day.minutes / 40) * 100))) : 6;
              const isSelected = day.key === selectedDay?.key;
              return (
                <button
                  key={day.key}
                  type="button"
                  onClick={() => setSelectedDayKey(day.key)}
                  className="flex h-full flex-col items-center justify-end gap-2 group"
                  aria-label={`${day.dayShort} ${day.dayNum}: ${day.minutes} minutes`}
                >
                  <div className="flex flex-1 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[26px] rounded-t-sm transition-colors ${
                        day.minutes > 0
                          ? isSelected
                            ? 'bg-accent'
                            : 'bg-ink/25 dark:bg-ink/30 group-hover:bg-accent/70'
                          : isSelected
                            ? 'bg-line'
                            : 'bg-surface-subtle'
                      }`}
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <div
                    className={`text-[11px] tabular-nums leading-tight ${
                      isSelected ? 'font-semibold text-ink' : 'text-ink-muted'
                    }`}
                  >
                    <div>{day.dayShort[0]}</div>
                    <div>{day.dayNum}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 border-t border-line pt-4">
            {selectedDay && selectedDay.logs.length > 0 ? (
              <div className="space-y-2">
                {selectedDay.logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-ink">{log.title}</span>
                    <span className="font-mono-num text-ink-muted shrink-0 ml-2">
                      {log.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">
                No session recorded on {selectedDay?.dayShort} {selectedDay?.dayNum}. A 10-minute reset keeps momentum steady.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Studio Quick Modes — Clean Hairline Trio */}
      <section className="border-t border-line pt-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl font-semibold tracking-tight">
            Interactive Studio Tools
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="text-xs font-medium text-accent hover:opacity-80 whitespace-nowrap"
          >
            Open Studio
          </button>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {[
            {
              tool: 'deck' as StudioTool,
              title: 'Deck of Cards',
              detail:
                'Classic 16, 26, or 52-card conditioning game. Customize each suit to your equipment and log completion PRs.',
              meta: 'Conditioning · Tracked',
            },
            {
              tool: 'timer' as StudioTool,
              title: 'Interval Timer',
              detail:
                'Tabata, EMOM, HIIT, and calm recovery clocks with clean synthesized audio cues and round progress.',
              meta: 'Custom · Web Audio',
            },
            {
              tool: 'roulette' as StudioTool,
              title: 'Session Roulette',
              detail:
                'When decision fatigue hits, spin a balanced 5–15 minute micro-workout matched to your room and gear.',
              meta: 'Fast draw · Quiet-ready',
            },
          ].map((item) => (
            <button
              key={item.tool}
              type="button"
              onClick={() => onOpenStudioTool(item.tool)}
              className="group flex flex-col items-start rounded-xl border border-line bg-surface p-6 text-left transition-colors hover:bg-surface-subtle/60"
            >
              <div className="text-xs text-ink-muted">{item.meta}</div>
              <h3 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.detail}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                Launch
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
