import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Check, X } from 'lucide-react';
import { EDITORIAL_IMAGES } from '../data/assets';
import { TIP_GUIDES } from '../data/tips';
import type { TipGuide } from '../types';

interface TipsViewProps {
  savedTipIds: string[];
  checkedTips: Record<string, string[]>;
  onToggleSaveTip: (id: string) => void;
  onToggleCheckItem: (guideId: string, item: string) => void;
}

const CATEGORIES = ['All', 'Setup', 'Strength', 'Conditioning', 'Habits', 'Recovery', 'Saved'] as const;

export function TipsView({
  savedTipIds,
  checkedTips,
  onToggleSaveTip,
  onToggleCheckItem,
}: TipsViewProps) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [activeGuide, setActiveGuide] = useState<TipGuide | null>(null);

  // Embedded practical 4-week bodyweight progression helper
  const [baseReps, setBaseReps] = useState(10);
  const [baseTempo, setBaseTempo] = useState<'2-0-1' | '3-1-1' | '4-1-1'>('2-0-1');

  const filtered = useMemo(
    () =>
      TIP_GUIDES.filter((tip) => {
        if (category === 'Saved') return savedTipIds.includes(tip.id);
        if (category === 'All') return true;
        return tip.category === category;
      }),
    [category, savedTipIds],
  );

  const progressionWeeks = useMemo(
    () => [
      { week: 'Week 1', reps: baseReps, tempo: baseTempo, cue: 'Baseline clean form' },
      { week: 'Week 2', reps: baseReps + 2, tempo: baseTempo, cue: 'Add 2 crisp reps per set' },
      { week: 'Week 3', reps: baseReps + 1, tempo: '3-1-1', cue: 'Slow down the lowering phase' },
      { week: 'Week 4', reps: baseReps + 3, tempo: '3-1-1', cue: 'Consolidate & prepare re-test' },
    ],
    [baseReps, baseTempo],
  );

  return (
    <section className="animate-panel-in">
      <div className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Field Guides &amp; Tips
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-muted">
            No fluff or trendy slogans — practical advice on building a quiet floor corner, progressing without racks of iron, and staying consistent.
          </p>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1">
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
      </div>

      {/* Editorial Feature Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {filtered.map((tip) => {
          const isSaved = savedTipIds.includes(tip.id);
          const doneCount = (checkedTips[tip.id] || []).length;
          return (
            <article
              key={tip.id}
              className="flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:bg-surface-subtle/50"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="tabular-nums">
                  {tip.category} · {tip.readMinutes} min read
                  {doneCount > 0 ? ` · ${doneCount}/${tip.checklist.length} checked` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleSaveTip(tip.id)}
                  className={`p-1 transition-colors ${
                    isSaved ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  }`}
                  aria-label={isSaved ? 'Remove saved guide' : 'Save guide'}
                >
                  <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              </div>

              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
                {tip.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{tip.summary}</p>
              <div className="mt-4 text-xs font-medium text-ink">
                Key rule: <span className="font-normal text-ink-muted">{tip.keyPrinciple}</span>
              </div>

              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={() => setActiveGuide(tip)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-opacity hover:opacity-80"
                >
                  Read guide
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Standalone Practical Tool: 4-Week Progression Estimator */}
      <div className="mt-10 rounded-xl border border-line bg-surface p-6 md:p-8">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-semibold tracking-tight">
              4-Week Progression Planner
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Stuck on the same dumbbell weight or bodyweight move? Plug in today’s clean reps to map a calm month of progressive tension.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-ink-muted">Current clean reps</span>
                <input
                  type="number"
                  min={3}
                  max={50}
                  value={baseReps}
                  onChange={(e) => setBaseReps(Math.max(3, Math.min(50, Number(e.target.value) || 8)))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm font-mono-num text-ink"
                />
              </label>
              <label className="block">
                <span className="text-xs text-ink-muted">Starting tempo</span>
                <select
                  value={baseTempo}
                  onChange={(e) => setBaseTempo(e.target.value as '2-0-1' | '3-1-1' | '4-1-1')}
                  className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-2.5 text-sm font-mono-num text-ink"
                >
                  <option value="2-0-1">2-0-1</option>
                  <option value="3-1-1">3-1-1</option>
                  <option value="4-1-1">4-1-1</option>
                </select>
              </label>
            </div>
          </div>

          <div className="divide-y divide-line border-y border-line lg:col-span-7">
            {progressionWeeks.map((row) => (
              <div key={row.week} className="flex flex-wrap items-center justify-between gap-4 py-3.5 text-sm">
                <div className="flex items-center gap-4">
                  <span className="w-16 font-semibold text-ink">{row.week}</span>
                  <span className="text-ink-muted">{row.cue}</span>
                </div>
                <div className="font-mono-num text-xs font-medium text-ink">
                  {row.reps} reps · {row.tempo}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Guide Reader Slide-Over */}
      {activeGuide && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
          onClick={() => setActiveGuide(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeGuide.title}
        >
          <div
            className="flex h-full w-full max-w-xl flex-col bg-surface text-ink shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <span className="text-xs text-ink-muted">
                {activeGuide.category} · {activeGuide.readMinutes} min read
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSaveTip(activeGuide.id)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink"
                  aria-label="Bookmark guide"
                >
                  <Bookmark
                    className="h-4 w-4"
                    fill={savedTipIds.includes(activeGuide.id) ? 'currentColor' : 'none'}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuide(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink-muted hover:text-ink"
                  aria-label="Close guide"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {activeGuide.imageKey && (
                <div className="mb-6 aspect-[16/10] overflow-hidden rounded-xl bg-surface-subtle">
                  <img
                    src={EDITORIAL_IMAGES[activeGuide.imageKey]}
                    alt={activeGuide.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
                {activeGuide.title}
              </h2>
              <p className="mt-3 text-sm font-medium text-accent">{activeGuide.keyPrinciple}</p>

              <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-ink-muted">
                {activeGuide.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <div className="mt-8 border-t border-line pt-6">
                <h3 className="text-sm font-semibold text-ink">Action Checklist</h3>
                <div className="mt-3 space-y-2.5">
                  {activeGuide.checklist.map((item) => {
                    const checked = (checkedTips[activeGuide.id] || []).includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => onToggleCheckItem(activeGuide.id, item)}
                        className="flex w-full items-start gap-3 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-surface-subtle"
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-accent bg-accent text-accent-ink'
                              : 'border-line bg-surface'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className={checked ? 'text-ink-muted line-through' : 'text-ink'}>
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
