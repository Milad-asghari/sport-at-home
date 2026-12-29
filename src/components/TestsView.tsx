import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { FITNESS_TESTS } from '../data/tests';
import { playCompleteChime, playMetronomeBeat, playTick } from '../lib/audio';
import {
  evaluateTestValue,
  formatClock,
  formatShortDate,
  getNormBands,
} from '../lib/engine';
import type { FitnessTest, TestRecord, UserProfile } from '../types';

interface TestsViewProps {
  profile: UserProfile;
  records: TestRecord[];
  onSaveRecord: (testId: string, value: number, note?: string) => void;
  onDeleteRecord: (recordId: string) => void;
}

export function TestsView({ profile, records, onSaveRecord, onDeleteRecord }: TestsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(FITNESS_TESTS[0].id);
  const selectedTest: FitnessTest =
    FITNESS_TESTS.find((t) => t.id === selectedId) || FITNESS_TESTS[0];

  // Live tool states
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(selectedTest.defaultSeconds || 60);
  const [tapReps, setTapReps] = useState(0);
  const [manualValue, setManualValue] = useState('');
  const [scaleChoice, setScaleChoice] = useState(3);
  const [note, setNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [metronomeBeat, setMetronomeBeat] = useState(0);

  const soundRef = useRef(profile.soundEnabled);
  soundRef.current = profile.soundEnabled;

  // Reset tool when changing test
  useEffect(() => {
    setRunning(false);
    setElapsedSec(0);
    setRemainingSec(selectedTest.defaultSeconds || 60);
    setTapReps(0);
    setManualValue('');
    setNote('');
    setSavedNotice(false);
    setMetronomeBeat(0);
  }, [selectedTest.id, selectedTest.defaultSeconds]);

  // Stopwatch or Countdown timer
  useEffect(() => {
    if (!running) return;
    if (selectedTest.toolMode === 'stopwatch') {
      const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
      return () => window.clearInterval(id);
    }
    if (selectedTest.toolMode === 'countdown_reps' || selectedTest.toolMode === 'step_recovery') {
      const id = window.setInterval(() => {
        setRemainingSec((prev) => {
          if (prev <= 4 && prev > 1) playTick(soundRef.current);
          if (prev <= 1) {
            playCompleteChime(soundRef.current);
            setRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }
    return undefined;
  }, [running, selectedTest.toolMode]);

  // 96 BPM metronome for 3-minute step test
  useEffect(() => {
    if (!running || selectedTest.toolMode !== 'step_recovery') return;
    let beat = 0;
    const id = window.setInterval(() => {
      beat = (beat + 1) % 4;
      setMetronomeBeat(beat);
      playMetronomeBeat(soundRef.current, beat === 0);
    }, 625); // 96 BPM
    return () => window.clearInterval(id);
  }, [running, selectedTest.toolMode]);

  const testHistory = useMemo(
    () =>
      records
        .filter((r) => r.testId === selectedTest.id)
        .sort((a, b) => new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime()),
    [records, selectedTest.id],
  );

  const latestByTest = useMemo(() => {
    const map: Record<string, TestRecord | undefined> = {};
    FITNESS_TESTS.forEach((t) => {
      const list = records
        .filter((r) => r.testId === t.id)
        .sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime());
      map[t.id] = list[0];
    });
    return map;
  }, [records]);

  const handleLogResult = () => {
    let val = 0;
    if (selectedTest.toolMode === 'scale') {
      val = scaleChoice;
    } else if (manualValue.trim() !== '') {
      val = Number(manualValue);
    } else if (selectedTest.toolMode === 'stopwatch') {
      val = elapsedSec;
    } else if (selectedTest.toolMode === 'countdown_reps') {
      val = tapReps;
    }

    if (!Number.isFinite(val) || val <= 0) return;
    onSaveRecord(selectedTest.id, Math.round(val), note.trim() || undefined);
    setNote('');
    setManualValue('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  // Radar values across 5 athletic pillars
  const radarData = useMemo(() => {
    const axes: { key: FitnessTest['radarKey']; label: string }[] = [
      { key: 'push', label: 'Push' },
      { key: 'core', label: 'Core' },
      { key: 'legs', label: 'Legs' },
      { key: 'mobility', label: 'Mobility' },
      { key: 'cardio', label: 'Recovery' },
    ];
    return axes.map((axis) => {
      const matching = FITNESS_TESTS.filter((t) => t.radarKey === axis.key)
        .map((t) => latestByTest[t.id])
        .filter((r): r is TestRecord => Boolean(r));
      if (matching.length === 0) return { ...axis, pct: 0, hasData: false };
      const avg =
        matching.reduce((acc, r) => acc + evaluateTestValue(r.testId, r.value, profile).scorePct, 0) /
        matching.length;
      return { ...axis, pct: Math.round(avg), hasData: true };
    });
  }, [latestByTest, profile]);

  const latestSelected = latestByTest[selectedTest.id];
  const latestEval = latestSelected
    ? evaluateTestValue(selectedTest.id, latestSelected.value, profile)
    : null;
  const norms = getNormBands(selectedTest.id, profile);

  const radarSize = 216;
  const radarCenter = radarSize / 2;
  const radarMaxR = 76;

  const polygonPoints = (pcts: number[]) =>
    pcts
      .map((pct, i) => {
        const angle = (Math.PI * 2 * i) / pcts.length - Math.PI / 2;
        const r = (pct / 100) * radarMaxR;
        return `${radarCenter + r * Math.cos(angle)},${radarCenter + r * Math.sin(angle)}`;
      })
      .join(' ');

  const anyRadarLogged = radarData.some((d) => d.hasData);

  return (
    <section className="animate-panel-in">
      <div className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Fitness Benchmarks
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-muted">
            Six repeatable home assessments with built-in timers, cadence cues, and norm bands tuned to your profile ({profile.age} yrs · {profile.sexRef === 'neutral' ? 'general' : profile.sexRef} reference).
          </p>
        </div>
        <div className="text-xs text-ink-muted tabular-nums">
          {records.length} logged test{records.length === 1 ? '' : 's'} · Re-test every 4–6 weeks
        </div>
      </div>

      {/* Overview row: Test Selector + Balance Radar */}
      <div className="mt-8 grid items-stretch gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="divide-y divide-line border-y border-line">
            {FITNESS_TESTS.map((test) => {
              const latest = latestByTest[test.id];
              const ev = latest ? evaluateTestValue(test.id, latest.value, profile) : null;
              const active = test.id === selectedTest.id;
              return (
                <button
                  key={test.id}
                  type="button"
                  onClick={() => setSelectedId(test.id)}
                  className={`flex w-full items-center justify-between gap-4 px-3 py-3.5 text-left transition-colors ${
                    active ? 'bg-accent-soft' : 'hover:bg-surface-subtle'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink">{test.title}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">
                      {test.category}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {latest ? `Last ${formatShortDate(latest.dateIso)}` : 'Not logged yet'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {latest && ev ? (
                      <>
                        <div className="font-mono-num text-sm font-semibold text-ink">
                          {latest.value} {test.unit}
                        </div>
                        <div className="text-xs text-accent">{ev.label}</div>
                      </>
                    ) : (
                      <div className="text-xs text-ink-muted">Run test</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Athletic Balance Radar */}
        <div className="flex flex-col items-center justify-between rounded-xl border border-line bg-surface p-5 lg:col-span-4">
          <div className="w-full text-left">
            <h2 className="text-sm font-semibold text-ink">Balance Profile</h2>
            <p className="text-xs text-ink-muted">
              {anyRadarLogged ? 'Based on your latest test per pillar' : 'Log tests to populate your profile'}
            </p>
          </div>
          <svg
            viewBox={`0 0 ${radarSize} ${radarSize}`}
            className="my-2 h-48 w-48"
            aria-label="Athletic balance radar chart"
          >
            {[25, 50, 75, 100].map((level) => (
              <polygon
                key={level}
                points={polygonPoints(radarData.map(() => level))}
                fill="none"
                stroke="var(--hf-line)"
                strokeWidth="1"
              />
            ))}
            {radarData.map((axis, i) => {
              const angle = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
              const x = radarCenter + radarMaxR * Math.cos(angle);
              const y = radarCenter + radarMaxR * Math.sin(angle);
              const lx = radarCenter + (radarMaxR + 18) * Math.cos(angle);
              const ly = radarCenter + (radarMaxR + 18) * Math.sin(angle);
              return (
                <g key={axis.key}>
                  <line
                    x1={radarCenter}
                    y1={radarCenter}
                    x2={x}
                    y2={y}
                    stroke="var(--hf-line)"
                    strokeWidth="1"
                  />
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="10"
                    fontWeight="500"
                    fill="var(--hf-ink-muted)"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}
            {anyRadarLogged && (
              <>
                <polygon
                  points={polygonPoints(radarData.map((d) => (d.hasData ? d.pct : 10)))}
                  fill="var(--hf-accent-soft)"
                  stroke="var(--hf-accent)"
                  strokeWidth="2"
                />
                {radarData.map((d, i) => {
                  const angle = (Math.PI * 2 * i) / radarData.length - Math.PI / 2;
                  const r = ((d.hasData ? d.pct : 10) / 100) * radarMaxR;
                  return (
                    <circle
                      key={d.key}
                      cx={radarCenter + r * Math.cos(angle)}
                      cy={radarCenter + r * Math.sin(angle)}
                      r="3"
                      fill="var(--hf-accent)"
                    />
                  );
                })}
              </>
            )}
          </svg>
          <div className="w-full text-center text-xs text-ink-muted tabular-nums">
            {radarData.filter((d) => d.hasData).length} / 5 pillars measured
          </div>
        </div>
      </div>

      {/* Selected Test Runner */}
      <div className="mt-10 grid items-start gap-8 border-t border-line pt-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="text-xs text-ink-muted">
            {selectedTest.category} · Measured in {selectedTest.unit}
          </div>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {selectedTest.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{selectedTest.setup}</p>

          <ol className="mt-5 space-y-2.5 text-sm text-ink">
            {selectedTest.protocol.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="font-mono-num text-xs text-ink-muted mt-0.5">0{i + 1}</span>
                <span className="leading-relaxed text-ink-muted">{step}</span>
              </li>
            ))}
          </ol>

          <p className="mt-5 text-xs text-ink-muted">
            <strong className="font-semibold text-ink">Form standard:</strong> {selectedTest.formCue}
          </p>

          {/* Norm Bands */}
          <div className="mt-7 border-t border-line pt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">Reference bands</span>
              {latestEval && latestSelected && (
                <span className="text-accent font-medium tabular-nums">
                  Your latest: {latestSelected.value} {selectedTest.unit} ({latestEval.label})
                </span>
              )}
            </div>
            <div className="mt-3 divide-y divide-line border-y border-line text-xs">
              {norms.bands.map((b) => {
                const isCurrent = latestEval?.label === b.label;
                return (
                  <div
                    key={b.label}
                    className={`flex items-center justify-between py-2 ${
                      isCurrent ? 'font-semibold text-ink' : 'text-ink-muted'
                    }`}
                  >
                    <span>
                      {b.label}
                      {isCurrent ? ' · Current' : ''}
                    </span>
                    <span className="font-mono-num">
                      {selectedTest.id === 'step-recovery'
                        ? b.description.split('—')[0].trim()
                        : `≥ ${b.min} ${selectedTest.unit}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Tool Card */}
        <div className="rounded-xl border border-line bg-surface p-6 lg:col-span-6 md:p-7">
          {selectedTest.toolMode === 'stopwatch' && (
            <div className="text-center">
              <div className="text-xs text-ink-muted">Live hold stopwatch</div>
              <div className="my-4 font-mono-num text-6xl font-semibold tracking-tight">
                {formatClock(elapsedSec)}
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex h-11 min-w-[130px] items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Stop' : elapsedSec > 0 ? 'Resume' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setElapsedSec(0);
                  }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            </div>
          )}

          {selectedTest.toolMode === 'countdown_reps' && (
            <div className="text-center">
              <div className="text-xs text-ink-muted">Countdown &amp; tap counter</div>
              <div className="my-3 font-mono-num text-6xl font-semibold tracking-tight">
                {formatClock(remainingSec)}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  disabled={remainingSec === 0}
                  className="inline-flex h-11 min-w-[125px] items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-50"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={() => setTapReps((c) => c + 1)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-line bg-canvas px-5 text-sm font-semibold text-ink hover:bg-surface-subtle tabular-nums"
                >
                  <Plus className="h-4 w-4" />
                  Rep ({tapReps})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setRemainingSec(selectedTest.defaultSeconds);
                    setTapReps(0);
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-line px-3 text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  aria-label="Reset test timer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {selectedTest.toolMode === 'step_recovery' && (
            <div className="text-center">
              <div className="text-xs text-ink-muted">3-minute step clock · 96 BPM cadence</div>
              <div className="my-3 font-mono-num text-6xl font-semibold tracking-tight">
                {formatClock(remainingSec)}
              </div>
              <div className="my-4 grid grid-cols-4 gap-2 text-xs">
                {['Up', 'Up', 'Down', 'Down'].map((cue, idx) => (
                  <div
                    key={`${cue}-${idx}`}
                    className={`rounded-md border py-2 font-medium transition-colors ${
                      running && metronomeBeat === idx
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-canvas text-ink-muted'
                    }`}
                  >
                    {cue}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  disabled={remainingSec === 0}
                  className="inline-flex h-11 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-50"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {running ? 'Pause Step' : 'Start Metronome'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setRemainingSec(180);
                    setMetronomeBeat(0);
                  }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            </div>
          )}

          {selectedTest.toolMode === 'scale' && selectedTest.scaleOptions && (
            <div className="space-y-2.5">
              <div className="text-xs text-ink-muted">Select your current movement range</div>
              {selectedTest.scaleOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setScaleChoice(opt.value)}
                  className={`flex w-full flex-col items-start rounded-lg border px-4 py-3 text-left transition-colors ${
                    scaleChoice === opt.value
                      ? 'border-accent bg-accent-soft'
                      : 'border-line bg-canvas hover:bg-surface-subtle'
                  }`}
                >
                  <span className="text-sm font-semibold text-ink">{opt.label}</span>
                  <span className="mt-0.5 text-xs text-ink-muted">{opt.detail}</span>
                </button>
              ))}
            </div>
          )}

          {/* Save Result Form */}
          <div className="mt-6 space-y-3 border-t border-line pt-5">
            {selectedTest.toolMode !== 'scale' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs text-ink-muted">
                    Result ({selectedTest.unit})
                  </span>
                  <input
                    type="number"
                    min={1}
                    placeholder={
                      selectedTest.toolMode === 'stopwatch'
                        ? String(elapsedSec || '')
                        : selectedTest.toolMode === 'countdown_reps'
                          ? String(tapReps || '')
                          : 'e.g. 92'
                    }
                    value={manualValue}
                    onChange={(e) => setManualValue(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm font-mono-num text-ink"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-ink-muted">Note (optional)</span>
                  <input
                    type="text"
                    placeholder="e.g. Morning, rested"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogResult}
              className="h-11 w-full rounded-lg bg-ink text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
            >
              {savedNotice ? 'Result Saved' : 'Save Benchmark Result'}
            </button>
          </div>

          {/* Test History */}
          {testHistory.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink">History</span>
                <span className="text-ink-muted tabular-nums">
                  {testHistory.length} entr{testHistory.length === 1 ? 'y' : 'ies'}
                </span>
              </div>
              <div className="mt-2 divide-y divide-line">
                {testHistory
                  .slice()
                  .reverse()
                  .slice(0, 5)
                  .map((rec) => {
                    const ev = evaluateTestValue(selectedTest.id, rec.value, profile);
                    return (
                      <div key={rec.id} className="flex items-center justify-between py-2 text-xs">
                        <div>
                          <span className="font-mono-num font-semibold text-ink">
                            {rec.value} {selectedTest.unit}
                          </span>
                          <span className="mx-2 text-ink-muted" aria-hidden="true">·</span>
                          <span className="text-ink-muted">{ev.label}</span>
                          {rec.note && (
                            <>
                              <span className="mx-2 text-ink-muted" aria-hidden="true">·</span>
                              <span className="text-ink-muted">{rec.note}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-ink-muted">
                          <span className="tabular-nums">{formatShortDate(rec.dateIso)}</span>
                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            className="p-1 text-ink-muted transition-colors hover:text-ink"
                            aria-label="Delete test entry"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
