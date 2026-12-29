import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EXERCISES } from '../data/exercises';
import { playCompleteChime, playPhaseStart, playRestCue, playTick } from '../lib/audio';
import { buildRouletteWorkout, formatClock, formatShortDate } from '../lib/engine';
import type { DeckRecord, SessionLog, StudioTool, UserProfile, WorkoutPlan } from '../types';

interface StudioViewProps {
  profile: UserProfile;
  deckRecords: DeckRecord[];
  initialTool?: StudioTool;
  onToggleSound: () => void;
  onStartPlan: (plan: WorkoutPlan) => void;
  onSaveDeckRecord: (record: Omit<DeckRecord, 'id' | 'dateIso'>) => void;
  onLogSession: (log: Omit<SessionLog, 'id' | 'dateIso'>) => void;
}

type SuitKey = 'spades' | 'hearts' | 'diamonds' | 'clubs';

interface PlayingCard {
  id: string;
  suit: SuitKey | 'joker';
  label: string;
  reps: number;
  exerciseName: string;
}

const SUIT_META: Record<SuitKey, { symbol: string; name: string; colorClass: string }> = {
  spades: { symbol: '♠', name: 'Spades', colorClass: 'text-ink' },
  hearts: { symbol: '♥', name: 'Hearts', colorClass: 'text-[#b5332a] dark:text-[#e56b62]' },
  diamonds: { symbol: '♦', name: 'Diamonds', colorClass: 'text-[#b5332a] dark:text-[#e56b62]' },
  clubs: { symbol: '♣', name: 'Clubs', colorClass: 'text-ink' },
};

function createShuffledDeck(
  deckSize: 16 | 26 | 52,
  suitMap: Record<SuitKey, string>,
  includeJokers: boolean,
): PlayingCard[] {
  const ranks =
    deckSize === 16
      ? [
          { label: '4', reps: 4 },
          { label: '6', reps: 6 },
          { label: '8', reps: 8 },
          { label: '10', reps: 10 },
        ]
      : deckSize === 26
        ? [
            { label: '3', reps: 3 },
            { label: '5', reps: 5 },
            { label: '7', reps: 7 },
            { label: '9', reps: 9 },
            { label: 'J', reps: 10 },
            { label: 'K', reps: 10 },
          ]
        : [
            { label: '2', reps: 2 },
            { label: '3', reps: 3 },
            { label: '4', reps: 4 },
            { label: '5', reps: 5 },
            { label: '6', reps: 6 },
            { label: '7', reps: 7 },
            { label: '8', reps: 8 },
            { label: '9', reps: 9 },
            { label: '10', reps: 10 },
            { label: 'J', reps: 10 },
            { label: 'Q', reps: 10 },
            { label: 'K', reps: 10 },
            { label: 'A', reps: 11 },
          ];

  const cards: PlayingCard[] = [];
  const suits: SuitKey[] = ['spades', 'hearts', 'diamonds', 'clubs'];

  if (deckSize === 26) {
    // 26 clean cards: take 6 per suit + 2 Ace finishers
    suits.forEach((suit) => {
      ranks.forEach((r) => {
        cards.push({
          id: `${suit}-${r.label}`,
          suit,
          label: r.label,
          reps: r.reps,
          exerciseName: suitMap[suit],
        });
      });
    });
    cards.push(
      { id: 'spades-A', suit: 'spades', label: 'A', reps: 11, exerciseName: suitMap.spades },
      { id: 'hearts-A', suit: 'hearts', label: 'A', reps: 11, exerciseName: suitMap.hearts },
    );
  } else {
    suits.forEach((suit) => {
      ranks.forEach((r) => {
        cards.push({
          id: `${suit}-${r.label}`,
          suit,
          label: r.label,
          reps: r.reps,
          exerciseName: suitMap[suit],
        });
      });
    });
  }

  if (includeJokers) {
    cards.push(
      { id: 'joker-1', suit: 'joker', label: 'W', reps: 45, exerciseName: '45s Forearm Plank Hold' },
      { id: 'joker-2', suit: 'joker', label: 'W', reps: 45, exerciseName: '45s Isometric Wall Sit' },
    );
  }

  // Fisher-Yates shuffle
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const TIMER_PRESETS = [
  { id: 'tabata', label: 'Tabata 20/10', work: 20, rest: 10, rounds: 8 },
  { id: 'hiit', label: 'Conditioning 40/20', work: 40, rest: 20, rounds: 10 },
  { id: 'emom', label: 'EMOM 10m', work: 60, rest: 0, rounds: 10 },
  { id: 'breath', label: 'Calm 45/15', work: 45, rest: 15, rounds: 5 },
] as const;

const ROULETTE_SEGMENTS = [
  { label: 'Full 10', minutes: 10 as const, focus: 'full' as const },
  { label: 'Core 5', minutes: 5 as const, focus: 'core' as const },
  { label: 'Upper 10', minutes: 10 as const, focus: 'upper' as const },
  { label: 'Mobility 5', minutes: 5 as const, focus: 'mobility' as const },
  { label: 'Lower 15', minutes: 15 as const, focus: 'lower' as const },
  { label: 'Full 15', minutes: 15 as const, focus: 'full' as const },
  { label: 'Core 10', minutes: 10 as const, focus: 'core' as const },
  { label: 'Mobility 10', minutes: 10 as const, focus: 'mobility' as const },
];

export function StudioView({
  profile,
  deckRecords,
  initialTool = 'deck',
  onToggleSound,
  onStartPlan,
  onSaveDeckRecord,
  onLogSession,
}: StudioViewProps) {
  const [tool, setTool] = useState<StudioTool>(initialTool);

  useEffect(() => {
    setTool(initialTool);
  }, [initialTool]);

  // --- DECK OF CARDS STATE ---
  const exerciseChoices = useMemo(
    () =>
      EXERCISES.filter((e) => e.pattern !== 'mobility' && (!profile.quietMode || e.quiet)).map(
        (e) => e.name,
      ),
    [profile.quietMode],
  );

  const [suitMap, setSuitMap] = useState<Record<SuitKey, string>>({
    spades: 'Tempo Bodyweight Squat',
    hearts: 'Tempo Push-Up',
    diamonds: 'Alternating Reverse Lunge',
    clubs: 'Slow Dead Bug',
  });
  const [deckSize, setDeckSize] = useState<16 | 26 | 52>(26);
  const [includeJokers, setIncludeJokers] = useState(true);
  const [deck, setDeck] = useState<PlayingCard[]>(() =>
    createShuffledDeck(26, {
      spades: 'Tempo Bodyweight Squat',
      hearts: 'Tempo Push-Up',
      diamonds: 'Alternating Reverse Lunge',
      clubs: 'Slow Dead Bug',
    }, true),
  );
  const [drawnIndex, setDrawnIndex] = useState(-1);
  const [deckRunning, setDeckRunning] = useState(false);
  const [deckElapsed, setDeckElapsed] = useState(0);
  const [deckSaved, setDeckSaved] = useState(false);

  const currentCard = drawnIndex >= 0 ? deck[drawnIndex] : null;
  const deckComplete = drawnIndex >= deck.length - 1 && deck.length > 0;
  const cardsDone = Math.max(0, drawnIndex + 1);
  const totalRepsDone = useMemo(
    () =>
      deck
        .slice(0, cardsDone)
        .reduce((acc, c) => acc + (c.suit === 'joker' ? 0 : c.reps), 0),
    [deck, cardsDone],
  );

  useEffect(() => {
    if (!deckRunning || deckComplete) return;
    const t = window.setInterval(() => setDeckElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [deckRunning, deckComplete]);

  const handleResetDeck = (nextSize = deckSize, nextJokers = includeJokers, nextMap = suitMap) => {
    setDeck(createShuffledDeck(nextSize, nextMap, nextJokers));
    setDrawnIndex(-1);
    setDeckRunning(false);
    setDeckElapsed(0);
    setDeckSaved(false);
  };

  const handleDrawCard = () => {
    if (deckComplete) return;
    if (!deckRunning) setDeckRunning(true);
    const nextIdx = drawnIndex + 1;
    setDrawnIndex(nextIdx);
    if (nextIdx >= deck.length - 1) {
      setDeckRunning(false);
      playCompleteChime(profile.soundEnabled);
    } else {
      playTick(profile.soundEnabled);
    }
  };

  const handleSaveDeck = () => {
    if (deckSaved) return;
    onSaveDeckRecord({
      deckSize,
      elapsedSeconds: deckElapsed,
      totalReps: totalRepsDone,
      suits: suitMap,
    });
    onLogSession({
      title: `Deck of Cards — ${deckSize} cards`,
      durationMinutes: Math.max(2, Math.round(deckElapsed / 60)),
      exercisesCompleted: cardsDone,
      source: 'deck',
    });
    setDeckSaved(true);
  };

  // --- INTERVAL TIMER STATE ---
  const [workSec, setWorkSec] = useState(40);
  const [restSec, setRestSec] = useState(20);
  const [rounds, setRounds] = useState(8);
  const [timerRound, setTimerRound] = useState(1);
  const [timerPhase, setTimerPhase] = useState<'work' | 'rest'>('work');
  const [timerLeft, setTimerLeft] = useState(40);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [timerLogged, setTimerLogged] = useState(false);

  const soundRef = useRef(profile.soundEnabled);
  soundRef.current = profile.soundEnabled;

  useEffect(() => {
    if (!timerRunning || timerDone) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 4 && prev > 1) playTick(soundRef.current);
        if (prev <= 1) {
          if (timerPhase === 'work' && restSec > 0) {
            playRestCue(soundRef.current);
            setTimerPhase('rest');
            return restSec;
          }
          if (timerRound < rounds) {
            playPhaseStart(soundRef.current);
            setTimerRound((r) => r + 1);
            setTimerPhase('work');
            return workSec;
          }
          playCompleteChime(soundRef.current);
          setTimerDone(true);
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerDone, timerPhase, timerRound, rounds, workSec, restSec]);

  const applyPreset = (w: number, r: number, n: number) => {
    setWorkSec(w);
    setRestSec(r);
    setRounds(n);
    setTimerRound(1);
    setTimerPhase('work');
    setTimerLeft(w);
    setTimerRunning(false);
    setTimerDone(false);
    setTimerLogged(false);
  };

  const resetTimer = () => applyPreset(workSec, restSec, rounds);

  const timerPhaseDuration = timerPhase === 'work' ? workSec : restSec;
  const timerFraction =
    timerPhaseDuration > 0 ? Math.min(1, (timerPhaseDuration - timerLeft) / timerPhaseDuration) : 1;

  // --- ROULETTE STATE ---
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [roulettePlan, setRoulettePlan] = useState<WorkoutPlan>(() =>
    buildRouletteWorkout(profile, { minutes: 10, focus: 'full', seed: 101 }),
  );
  const [selectedSegmentIdx, setSelectedSegmentIdx] = useState(0);

  const handleSpinWheel = () => {
    if (spinning) return;
    setSpinning(true);
    const targetIdx = Math.floor(Math.random() * ROULETTE_SEGMENTS.length);
    const segAngle = 360 / ROULETTE_SEGMENTS.length;
    const centerAngle = targetIdx * segAngle + segAngle / 2;
    const extraSpins = 4 * 360;
    const normalized = wheelAngle % 360;
    const nextAngle = wheelAngle + extraSpins + (360 - centerAngle) - normalized;
    setWheelAngle(nextAngle);
    playTick(profile.soundEnabled);

    window.setTimeout(() => {
      setSpinning(false);
      setSelectedSegmentIdx(targetIdx);
      const seg = ROULETTE_SEGMENTS[targetIdx];
      setRoulettePlan(
        buildRouletteWorkout(profile, {
          minutes: seg.minutes,
          focus: seg.focus,
          seed: Math.floor(Math.random() * 9999),
        }),
      );
      playPhaseStart(profile.soundEnabled);
    }, 1850);
  };

  const rSegAngle = 360 / ROULETTE_SEGMENTS.length;

  return (
    <section className="animate-panel-in">
      <div className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Training Studio
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-ink-muted">
            Practical, interactive formats to keep solo sessions sharp — deal a conditioning deck, run custom intervals, or spin up a focused draw.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
            {([
              { id: 'deck', label: 'Card Deck' },
              { id: 'timer', label: 'Interval Timer' },
              { id: 'roulette', label: 'Roulette' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tool === item.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink shrink-0"
            aria-label={profile.soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
          >
            {profile.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* TOOL 1: DECK OF CARDS */}
      {tool === 'deck' && (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-line bg-surface p-6 md:p-8">
              <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
                <span>
                  {cardsDone} / {deck.length} cards drawn
                </span>
                <span>Clock {formatClock(deckElapsed)}</span>
              </div>

              {/* Card Display */}
              <div className="card-flip-stage my-7 flex justify-center">
                <button
                  type="button"
                  onClick={handleDrawCard}
                  disabled={deckComplete}
                  className="group relative flex h-72 w-52 flex-col justify-between rounded-xl border border-line bg-canvas p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-default disabled:hover:translate-y-0"
                >
                  {currentCard ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-display text-3xl font-bold leading-none ${
                            currentCard.suit === 'joker'
                              ? 'text-accent'
                              : SUIT_META[currentCard.suit].colorClass
                          }`}
                        >
                          {currentCard.label}
                        </span>
                        <span
                          className={`text-2xl leading-none ${
                            currentCard.suit === 'joker'
                              ? 'text-accent'
                              : SUIT_META[currentCard.suit].colorClass
                          }`}
                        >
                          {currentCard.suit === 'joker' ? '★' : SUIT_META[currentCard.suit].symbol}
                        </span>
                      </div>

                      <div className="my-auto text-center">
                        <div className="font-mono-num text-4xl font-semibold text-ink">
                          {currentCard.suit === 'joker' ? '45s' : currentCard.reps}
                        </div>
                        <div className="mt-1 text-xs text-ink-muted">
                          {currentCard.suit === 'joker' ? 'Wildcard hold' : 'Clean repetitions'}
                        </div>
                        <div className="mt-3 text-sm font-semibold leading-snug text-ink">
                          {currentCard.exerciseName}
                        </div>
                      </div>

                      <div className="text-center text-xs text-ink-muted">
                        {deckComplete ? 'Deck finished' : 'Tap card for next draw'}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <div className="font-display text-3xl font-semibold tracking-tight text-ink">
                        Homefield
                      </div>
                      <div className="mt-2 text-xs text-ink-muted">
                        {deck.length} shuffled cards ready
                      </div>
                      <div className="mt-5 text-xs font-medium text-accent">
                        Tap to deal first card
                      </div>
                    </div>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!deckComplete ? (
                  <button
                    type="button"
                    onClick={handleDrawCard}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
                  >
                    {cardsDone === 0 ? 'Deal First Card' : 'Next Card'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveDeck}
                    disabled={deckSaved}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
                  >
                    {deckSaved ? 'Saved to Log' : 'Save Deck Result'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleResetDeck()}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
                >
                  <Shuffle className="h-4 w-4" />
                  Reshuffle
                </button>
              </div>

              <div className="mt-7 grid grid-cols-3 divide-x divide-line border-t border-line pt-5 text-center">
                <div>
                  <div className="font-mono-num text-xl font-semibold">{totalRepsDone}</div>
                  <div className="mt-0.5 text-xs text-ink-muted">Total reps</div>
                </div>
                <div>
                  <div className="font-mono-num text-xl font-semibold">{deck.length - cardsDone}</div>
                  <div className="mt-0.5 text-xs text-ink-muted">Remaining</div>
                </div>
                <div>
                  <div className="font-mono-num text-xl font-semibold">{formatClock(deckElapsed)}</div>
                  <div className="mt-0.5 text-xs text-ink-muted">Time</div>
                </div>
              </div>
            </div>
          </div>

          {/* Suit Mapping & Deck Setup */}
          <div className="space-y-6 lg:col-span-6">
            <div>
              <h2 className="text-lg font-semibold">Deck Rules &amp; Exercise Mapping</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Number cards equal reps, face cards are 10, Aces are 11. Assign one movement to each suit.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
                  {([16, 26, 52] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setDeckSize(sz);
                        handleResetDeck(sz, includeJokers, suitMap);
                      }}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        deckSize === sz ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {sz} cards
                    </button>
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={includeJokers}
                    onChange={(e) => {
                      setIncludeJokers(e.target.checked);
                      handleResetDeck(deckSize, e.target.checked, suitMap);
                    }}
                    className="h-4 w-4 rounded accent-[var(--hf-accent)]"
                  />
                  Include 2 Wildcard Holds
                </label>
              </div>
            </div>

            <div className="divide-y divide-line border-y border-line">
              {(['spades', 'hearts', 'diamonds', 'clubs'] as SuitKey[]).map((suit) => (
                <div key={suit} className="flex items-center gap-4 py-3">
                  <span className={`w-6 text-center text-xl ${SUIT_META[suit].colorClass}`}>
                    {SUIT_META[suit].symbol}
                  </span>
                  <label className="w-20 text-xs font-medium text-ink-muted shrink-0">
                    {SUIT_META[suit].name}
                  </label>
                  <select
                    value={suitMap[suit]}
                    onChange={(e) => {
                      const next = { ...suitMap, [suit]: e.target.value };
                      setSuitMap(next);
                      handleResetDeck(deckSize, includeJokers, next);
                    }}
                    className="h-9 flex-1 rounded-md border border-line bg-surface px-2.5 text-sm text-ink"
                  >
                    {exerciseChoices.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {deckRecords.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold">Recent Deck Finishes</h3>
                <div className="mt-2 divide-y divide-line border-y border-line text-sm">
                  {deckRecords.slice(0, 4).map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between py-2.5 tabular-nums">
                      <div className="text-ink-muted">
                        <span className="font-medium text-ink">{rec.deckSize}-card deck</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span>{formatShortDate(rec.dateIso)}</span>
                      </div>
                      <div className="font-mono-num text-xs text-ink">
                        {formatClock(rec.elapsedSeconds)} · {rec.totalReps} reps
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOOL 2: INTERVAL TIMER */}
      {tool === 'timer' && (
        <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-center rounded-xl border border-line bg-surface p-8 lg:col-span-6">
            <div className="text-xs font-medium text-ink-muted">
              {timerDone
                ? 'Intervals Complete'
                : `Round ${timerRound} of ${rounds} · ${timerPhase === 'work' ? 'Work' : 'Rest'}`}
            </div>

            <div className="relative my-6 flex h-60 w-60 items-center justify-center">
              <svg className="h-60 w-60 -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
                <circle
                  cx="120"
                  cy="120"
                  r="102"
                  fill="none"
                  stroke="var(--hf-surface-subtle)"
                  strokeWidth="7"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="102"
                  fill="none"
                  stroke={timerPhase === 'work' ? 'var(--hf-accent)' : 'var(--hf-ink-muted)'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 102}
                  strokeDashoffset={2 * Math.PI * 102 * (1 - timerFraction)}
                  style={{ transition: 'stroke-dashoffset 250ms linear' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-mono-num text-6xl font-semibold tracking-tight">
                  {formatClock(timerLeft)}
                </div>
                <div className="mt-1 text-xs text-ink-muted tabular-nums">
                  {workSec}s work / {restSec}s rest
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!timerDone ? (
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex h-11 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  {timerRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {timerRunning ? 'Pause' : 'Start Timer'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={timerLogged}
                  onClick={() => {
                    const totalMin = Math.max(1, Math.round(((workSec + restSec) * rounds) / 60));
                    onLogSession({
                      title: `Interval Timer (${rounds}× ${workSec}/${restSec})`,
                      durationMinutes: totalMin,
                      exercisesCompleted: rounds,
                      source: 'timer',
                    });
                    setTimerLogged(true);
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
                >
                  {timerLogged ? 'Logged' : 'Save to Log'}
                </button>
              )}
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-6">
            <div>
              <h2 className="text-lg font-semibold">Presets</h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {TIMER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.work, p.rest, p.rounds)}
                    className="flex flex-col items-start rounded-lg border border-line bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-subtle"
                  >
                    <span className="text-sm font-semibold text-ink">{p.label}</span>
                    <span className="mt-0.5 font-mono-num text-xs text-ink-muted">
                      {p.rounds} rounds · {Math.round(((p.work + p.rest) * p.rounds) / 60)} min
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4 border-t border-line pt-6">
              <h3 className="text-sm font-semibold">Custom Intervals</h3>
              {[
                { label: 'Work duration (sec)', value: workSec, min: 10, max: 180, step: 5, set: (v: number) => applyPreset(v, restSec, rounds) },
                { label: 'Rest duration (sec)', value: restSec, min: 0, max: 120, step: 5, set: (v: number) => applyPreset(workSec, v, rounds) },
                { label: 'Rounds', value: rounds, min: 1, max: 20, step: 1, set: (v: number) => applyPreset(workSec, restSec, v) },
              ].map((ctrl) => (
                <div key={ctrl.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{ctrl.label}</span>
                    <span className="font-mono-num font-semibold text-ink">{ctrl.value}</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={ctrl.value}
                    onChange={(e) => ctrl.set(Number(e.target.value))}
                    className="mt-2 w-full accent-[var(--hf-accent)]"
                  />
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-line pt-4 text-sm tabular-nums">
                <span className="text-ink-muted">Total session time</span>
                <span className="font-mono-num font-semibold text-ink">
                  {formatClock((workSec + restSec) * rounds)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOOL 3: SESSION ROULETTE */}
      {tool === 'roulette' && (
        <div className="mt-8 grid items-center gap-10 lg:grid-cols-12">
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative h-72 w-72 sm:h-80 sm:w-80">
              {/* Top precision pointer */}
              <div
                className="absolute left-1/2 -top-2 z-10 h-5 w-0.5 -translate-x-1/2 bg-accent"
                aria-hidden="true"
              />
              <div
                className="absolute left-1/2 -top-3 z-10 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-accent"
                aria-hidden="true"
              />

              <svg
                viewBox="0 0 320 320"
                className="h-full w-full"
                style={{
                  transform: `rotate(${wheelAngle}deg)`,
                  transition: spinning ? 'transform 1850ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
                }}
              >
                <circle cx="160" cy="160" r="154" fill="var(--hf-surface)" stroke="var(--hf-line)" strokeWidth="2" />
                {ROULETTE_SEGMENTS.map((seg, i) => {
                  const startRad = ((i * rSegAngle - 90) * Math.PI) / 180;
                  const endRad = (((i + 1) * rSegAngle - 90) * Math.PI) / 180;
                  const x1 = 160 + 152 * Math.cos(startRad);
                  const y1 = 160 + 152 * Math.sin(startRad);
                  const x2 = 160 + 152 * Math.cos(endRad);
                  const y2 = 160 + 152 * Math.sin(endRad);
                  const isAccent = i % 2 === 0;
                  const midAngle = i * rSegAngle + rSegAngle / 2 - 90;
                  const midRad = (midAngle * Math.PI) / 180;
                  const tx = 160 + 98 * Math.cos(midRad);
                  const ty = 160 + 98 * Math.sin(midRad);
                  return (
                    <g key={seg.label}>
                      <path
                        d={`M 160 160 L ${x1} ${y1} A 152 152 0 0 1 ${x2} ${y2} Z`}
                        fill={isAccent ? 'var(--hf-surface-subtle)' : 'var(--hf-surface)'}
                        stroke="var(--hf-line)"
                        strokeWidth="1"
                      />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${midAngle + 90}, ${tx}, ${ty})`}
                        fill="var(--hf-ink)"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="var(--font-sans)"
                      >
                        {seg.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="160" cy="160" r="24" fill="var(--hf-canvas)" stroke="var(--hf-line)" strokeWidth="1.5" />
                <circle cx="160" cy="160" r="5" fill="var(--hf-accent)" />
              </svg>
            </div>

            <button
              type="button"
              onClick={handleSpinWheel}
              disabled={spinning}
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-7 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover disabled:opacity-60 whitespace-nowrap"
            >
              <Shuffle className="h-4 w-4" />
              {spinning ? 'Selecting...' : 'Spin for a Session'}
            </button>
          </div>

          <div className="rounded-xl border border-line bg-surface p-6 lg:col-span-6 md:p-7">
            <div className="text-xs text-ink-muted">
              {ROULETTE_SEGMENTS[selectedSegmentIdx].label} · {roulettePlan.totalMinutes} min ·{' '}
              {roulettePlan.quiet ? 'Quiet mode' : 'Full impact'}
            </div>
            <h2 className="mt-1.5 font-display text-3xl font-semibold tracking-tight">
              {roulettePlan.title}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{roulettePlan.subtitle}</p>

            <div className="mt-5 divide-y divide-line border-y border-line">
              {Array.from(new Map(roulettePlan.steps.map((s) => [s.exercise.id, s])).values()).map(
                (step, idx) => (
                  <div key={step.exercise.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num text-xs text-ink-muted">0{idx + 1}</span>
                      <span className="font-medium text-ink">{step.exercise.name}</span>
                    </div>
                    <span className="font-mono-num text-xs text-ink-muted">
                      {step.durationSec}s
                    </span>
                  </div>
                ),
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onStartPlan(roulettePlan)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-6 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                Start Drawn Session
              </button>
              <button
                type="button"
                onClick={handleSpinWheel}
                disabled={spinning}
                className="inline-flex h-11 items-center rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle whitespace-nowrap"
              >
                Draw Again
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
