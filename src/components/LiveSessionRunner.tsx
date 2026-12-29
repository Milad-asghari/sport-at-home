import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { playCompleteChime, playPhaseStart, playRestCue, playTick } from '../lib/audio';
import { formatClock, getSwapExercise } from '../lib/engine';
import type { SessionLog, UserProfile, WorkoutPlan, WorkoutStep } from '../types';

interface LiveSessionRunnerProps {
  plan: WorkoutPlan;
  profile: UserProfile;
  onToggleSound: () => void;
  onClose: () => void;
  onComplete: (log: Omit<SessionLog, 'id' | 'dateIso'>) => void;
}

export function LiveSessionRunner({
  plan,
  profile,
  onToggleSound,
  onClose,
  onComplete,
}: LiveSessionRunnerProps) {
  const [steps, setSteps] = useState<WorkoutStep[]>(plan.steps);
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'work' | 'rest'>('work');
  const [remaining, setRemaining] = useState(plan.steps[0]?.durationSec ?? 40);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);
  const [elapsedTotal, setElapsedTotal] = useState(0);
  const [showNote, setShowNote] = useState<'cue' | 'easier' | 'harder'>('cue');

  const soundRef = useRef(profile.soundEnabled);
  soundRef.current = profile.soundEnabled;

  const currentStep = steps[stepIdx];
  const nextStep = steps[stepIdx + 1];

  const totalDuration = useMemo(
    () => (phase === 'work' ? currentStep?.durationSec ?? 40 : currentStep?.restSec ?? 15),
    [phase, currentStep],
  );

  const progressFraction =
    totalDuration > 0 ? Math.min(1, Math.max(0, (totalDuration - remaining) / totalDuration)) : 1;

  const overallProgress =
    steps.length > 0
      ? ((stepIdx + (phase === 'rest' ? 0.75 : progressFraction * 0.75)) / steps.length) * 100
      : 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ' && !finished) {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, onClose]);

  useEffect(() => {
    if (!running || finished || !currentStep) return;

    const timer = window.setInterval(() => {
      setElapsedTotal((t) => t + 1);
      setRemaining((prev) => {
        if (prev <= 4 && prev > 1) {
          playTick(soundRef.current);
        }
        if (prev <= 1) {
          if (phase === 'work' && currentStep.restSec > 0) {
            playRestCue(soundRef.current);
            setPhase('rest');
            return currentStep.restSec;
          }
          if (stepIdx < steps.length - 1) {
            playPhaseStart(soundRef.current);
            const nextIdx = stepIdx + 1;
            setStepIdx(nextIdx);
            setPhase('work');
            return steps[nextIdx].durationSec;
          }
          playCompleteChime(soundRef.current);
          setFinished(true);
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running, finished, phase, stepIdx, steps, currentStep]);

  const jumpToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, nextIdx));
    setStepIdx(clamped);
    setPhase('work');
    setRemaining(steps[clamped].durationSec);
  };

  const handleSwapExercise = () => {
    if (!currentStep) return;
    const oldId = currentStep.exercise.id;
    const replacement = getSwapExercise(
      currentStep.exercise,
      profile,
      steps.map((s) => s.exercise.id),
    );
    setSteps((prev) =>
      prev.map((step) =>
        step.exercise.id === oldId ? { ...step, exercise: replacement } : step,
      ),
    );
  };

  const handleLogAndExit = () => {
    const mins = Math.max(1, Math.round(Math.max(elapsedTotal, 60) / 60));
    onComplete({
      title: plan.title,
      durationMinutes: mins,
      exercisesCompleted: finished ? steps.length : Math.max(1, stepIdx + 1),
      source: plan.source === 'custom' ? 'timer' : plan.source,
    });
    onClose();
  };

  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressFraction);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-canvas text-ink"
      role="dialog"
      aria-modal="true"
      aria-label={`Live session: ${plan.title}`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3 md:px-8">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{plan.title}</div>
          <div className="flex items-center gap-2 text-xs text-ink-muted tabular-nums">
            <span>
              Step {Math.min(stepIdx + 1, steps.length)} of {steps.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>Elapsed {formatClock(elapsedTotal)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            aria-label={profile.soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
          >
            {profile.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap shrink-0"
          >
            <X className="h-4 w-4" />
            Exit
          </button>
        </div>
      </div>

      {/* Slim overall progress bar */}
      <div className="h-1 w-full bg-surface-subtle">
        <div
          className="h-full bg-accent transition-transform duration-300 origin-left"
          style={{ transform: `scaleX(${finished ? 1 : overallProgress / 100})` }}
        />
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-6 md:px-8">
        {finished ? (
          <div className="w-full max-w-md text-center animate-panel-in">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
              <Check className="h-7 w-7" />
            </div>
            <h2 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
              Session Complete
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              {plan.title} finished cleanly. Save it to update your weekly minutes and streak.
            </p>

            <div className="mt-8 grid grid-cols-2 divide-x divide-line border-y border-line py-5">
              <div>
                <div className="font-mono-num text-2xl font-semibold">{formatClock(elapsedTotal)}</div>
                <div className="mt-1 text-xs text-ink-muted">Active duration</div>
              </div>
              <div>
                <div className="font-mono-num text-2xl font-semibold">{steps.length}</div>
                <div className="mt-1 text-xs text-ink-muted">Intervals cleared</div>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleLogAndExit}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
              >
                Save to Log
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
              >
                Close Without Saving
              </button>
            </div>
          </div>
        ) : currentStep ? (
          <div className="grid w-full max-w-4xl items-center gap-8 lg:grid-cols-12">
            {/* Timer Dial */}
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="mb-3 text-xs font-medium tracking-wide text-ink-muted">
                {phase === 'work'
                  ? `${currentStep.phase === 'warmup' ? 'Warm-up' : currentStep.phase === 'cooldown' ? 'Cool-down' : `Round ${currentStep.round} of ${currentStep.totalRounds}`} · Work`
                  : 'Recovery Interval'}
              </div>

              <div className="relative flex h-64 w-64 items-center justify-center">
                <svg className="h-64 w-64 -rotate-90" viewBox="0 0 256 256" aria-hidden="true">
                  <circle
                    cx="128"
                    cy="128"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--hf-surface-subtle)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="128"
                    cy="128"
                    r={ringRadius}
                    fill="none"
                    stroke={phase === 'work' ? 'var(--hf-accent)' : 'var(--hf-ink-muted)'}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 250ms linear' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="font-mono-num text-6xl font-semibold tracking-tight">
                    {formatClock(remaining)}
                  </div>
                  <div className="mt-1 text-xs text-ink-muted">
                    {phase === 'work' ? currentStep.exercise.tempo : nextStep ? `Next: ${nextStep.exercise.name}` : 'Finish'}
                  </div>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => jumpToStep(stepIdx - 1)}
                  disabled={stepIdx === 0}
                  className="flex h-12 w-12 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-surface-subtle disabled:opacity-35"
                  aria-label="Previous exercise"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (stepIdx < steps.length - 1) {
                      jumpToStep(stepIdx + 1);
                    } else {
                      playCompleteChime(soundRef.current);
                      setFinished(true);
                      setRunning(false);
                    }
                  }}
                  className="flex h-12 w-12 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-surface-subtle"
                  aria-label="Next exercise"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Exercise Coaching Panel */}
            <div className="lg:col-span-7 lg:border-l lg:border-line lg:pl-10">
              <div className="text-xs text-ink-muted">
                {phase === 'rest' ? 'Coming up next' : currentStep.targetLabel}
              </div>
              <h2 className="mt-1.5 font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
                {phase === 'rest' && nextStep ? nextStep.exercise.name : currentStep.exercise.name}
              </h2>

              <div className="mt-5 flex items-center gap-1 rounded-lg bg-surface-subtle p-1 w-fit">
                {(['cue', 'easier', 'harder'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setShowNote(tab)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      showNote === tab
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab === 'cue' ? 'Form cue' : tab === 'easier' ? 'Make easier' : 'Progress'}
                  </button>
                ))}
              </div>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-muted">
                {(() => {
                  const target = phase === 'rest' && nextStep ? nextStep.exercise : currentStep.exercise;
                  if (showNote === 'easier') return target.regression;
                  if (showNote === 'harder') return target.progression;
                  return target.cue;
                })()}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-line pt-5">
                <button
                  type="button"
                  onClick={handleSwapExercise}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-4 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Swap Exercise
                </button>
                <button
                  type="button"
                  onClick={handleLogAndExit}
                  className="inline-flex h-10 items-center gap-2 text-xs font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline whitespace-nowrap"
                >
                  Finish early &amp; save
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
