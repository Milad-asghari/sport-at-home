import { useMemo, useState } from 'react';
import { Bookmark, Play, Search, Shuffle } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/assets';
import { EQUIPMENT_LABELS, EXERCISE_BY_ID } from '../data/exercises';
import { IDEA_PROTOCOLS } from '../data/ideas';
import { buildRouletteWorkout, buildWorkoutFromIdea, getRecommendedIdeaIds } from '../lib/engine';
import type { IdeaProtocol, UserProfile, WorkoutPlan } from '../types';

interface IdeasViewProps {
  profile: UserProfile;
  savedIdeaIds: string[];
  onToggleSaveIdea: (id: string) => void;
  onStartPlan: (plan: WorkoutPlan) => void;
}

const CATEGORIES = ['All', 'Recommended', 'Quick', 'Quiet', 'Strength', 'Mobility', 'Conditioning', 'Saved'] as const;

export function IdeasView({
  profile,
  savedIdeaIds,
  onToggleSaveIdea,
  onStartPlan,
}: IdeasViewProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');
  const [mixMinutes, setMixMinutes] = useState<5 | 10 | 15>(10);
  const [mixFocus, setMixFocus] = useState<'full' | 'upper' | 'lower' | 'core' | 'mobility'>('full');
  const [mixSeed, setMixSeed] = useState(11);

  const recommendedIds = useMemo(() => new Set(getRecommendedIdeaIds(profile)), [profile]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return IDEA_PROTOCOLS.filter((idea) => {
      if (category === 'Saved' && !savedIdeaIds.includes(idea.id)) return false;
      if (category === 'Recommended' && !recommendedIds.has(idea.id)) return false;
      if (
        category !== 'All' &&
        category !== 'Saved' &&
        category !== 'Recommended' &&
        idea.category !== category
      ) {
        return false;
      }
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.subtitle.toLowerCase().includes(q) ||
        idea.summary.toLowerCase().includes(q)
      );
    });
  }, [category, query, savedIdeaIds, recommendedIds]);

  const instantMix = useMemo(
    () => buildRouletteWorkout(profile, { minutes: mixMinutes, focus: mixFocus, seed: mixSeed }),
    [profile, mixMinutes, mixFocus, mixSeed],
  );

  const handleLaunchIdea = (idea: IdeaProtocol) => {
    onStartPlan(buildWorkoutFromIdea(idea));
  };

  return (
    <section className="animate-panel-in">
      <div className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Workout Ideas
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-muted">
            Structured protocols for real scenarios — hotel floors, silent apartments, low-energy mornings, and desk resets.
          </p>
        </div>

        <label className="relative block w-full md:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search protocols..."
            className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-3 text-sm text-ink"
          />
        </label>
      </div>

      {/* Instant Mix Builder */}
      <div className="mt-7 flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <div className="text-xs font-medium text-ink-muted">Quick protocol builder</div>
          <div className="mt-0.5 text-base font-semibold text-ink">
            Need a fresh {mixMinutes}-minute {mixFocus} plan right now?
          </div>
          <div className="mt-1 text-xs text-ink-muted">
            {Array.from(new Set(instantMix.steps.map((s) => s.exercise.name)))
              .slice(0, 4)
              .join(' · ')}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={mixMinutes}
            onChange={(e) => setMixMinutes(Number(e.target.value) as 5 | 10 | 15)}
            aria-label="Mix duration"
            className="h-10 rounded-lg border border-line bg-canvas px-2.5 text-xs font-medium text-ink"
          >
            <option value={5}>5 min</option>
            <option value={10}>10 min</option>
            <option value={15}>15 min</option>
          </select>
          <select
            value={mixFocus}
            onChange={(e) =>
              setMixFocus(e.target.value as 'full' | 'upper' | 'lower' | 'core' | 'mobility')
            }
            aria-label="Mix focus"
            className="h-10 rounded-lg border border-line bg-canvas px-2.5 text-xs font-medium text-ink"
          >
            <option value="full">Full body</option>
            <option value="upper">Upper</option>
            <option value="lower">Lower</option>
            <option value="core">Core</option>
            <option value="mobility">Mobility</option>
          </select>
          <button
            type="button"
            onClick={() => setMixSeed((s) => s + 17)}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
            aria-label="Shuffle mix"
          >
            <Shuffle className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onStartPlan(instantMix)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink hover:bg-accent-hover whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" />
            Launch
          </button>
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="mt-7 flex items-center gap-1 overflow-x-auto pb-1">
        <div className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Ideas Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-line bg-surface px-6 py-14 text-center">
          <p className="text-sm font-medium text-ink">No matching protocols found.</p>
          <p className="mt-1 text-xs text-ink-muted">
            Clear your search or switch to another category to view all routines.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="mt-4 h-9 rounded-lg border border-line px-4 text-xs font-medium text-ink hover:bg-surface-subtle"
          >
            Show All Ideas
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((idea) => {
            const isSaved = savedIdeaIds.includes(idea.id);
            const names = idea.exerciseIds
              .map((id) => EXERCISE_BY_ID[id]?.name)
              .filter(Boolean)
              .slice(0, 3);
            return (
              <article
                key={idea.id}
                className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-subtle">
                  <img
                    src={EDITORIAL_IMAGES[idea.imageKey]}
                    alt={idea.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <span className="truncate tabular-nums">
                      {idea.durationMinutes} min · {idea.category} ·{' '}
                      {idea.quiet ? 'Quiet' : 'Full impact'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleSaveIdea(idea.id)}
                      className={`p-1 transition-colors ${
                        isSaved ? 'text-accent' : 'text-ink-muted hover:text-ink'
                      }`}
                      aria-label={isSaved ? 'Remove bookmark' : 'Save workout idea'}
                    >
                      <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
                    {idea.title}
                  </h2>
                  <p className="mt-1 text-sm text-ink-muted">{idea.subtitle}</p>
                  <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                    {idea.exerciseIds.length} moves · {idea.rounds} rounds ·{' '}
                    {idea.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
                  </p>
                  <div className="mt-2 text-xs text-ink-muted truncate">{names.join(' · ')}</div>

                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      onClick={() => handleLaunchIdea(idea)}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-ink text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Start Session
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
