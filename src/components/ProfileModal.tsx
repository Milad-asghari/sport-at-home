import { useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Trash2, Upload, X } from 'lucide-react';
import { EQUIPMENT_LABELS } from '../data/exercises';
import { sanitizeAppState } from '../lib/engine';
import type {
  AppState,
  EquipmentId,
  ExperienceLevel,
  GoalId,
  JointConcern,
  SexReference,
  UserProfile,
} from '../types';

interface ProfileModalProps {
  profile: UserProfile;
  state: AppState;
  onClose: () => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onImportState: (imported: AppState) => void;
  onResetState: () => void;
  onClearAllData: () => void;
}

const GOALS: { id: GoalId; label: string; detail: string }[] = [
  { id: 'strength', label: 'Strength', detail: 'Controlled tempo & lean muscle' },
  { id: 'conditioning', label: 'Conditioning', detail: 'Heart rate & aerobic stamina' },
  { id: 'mobility', label: 'Mobility', detail: 'Joint range & daily ease' },
  { id: 'longevity', label: 'Balanced Health', detail: 'All-around weekly maintenance' },
  { id: 'posture', label: 'Posture & Back', detail: 'Desk counterbalance & trunk' },
];

const CONCERNS: { id: JointConcern; label: string }[] = [
  { id: 'knees', label: 'Knees' },
  { id: 'wrists', label: 'Wrists' },
  { id: 'lower_back', label: 'Lower back' },
  { id: 'shoulders', label: 'Shoulders' },
];

const ALL_EQUIPMENT: EquipmentId[] = [
  'bodyweight',
  'dumbbells',
  'kettlebell',
  'band',
  'pullup_bar',
  'chair',
];

export function ProfileModal({
  profile,
  state,
  onClose,
  onUpdateProfile,
  onImportState,
  onResetState,
  onClearAllData,
}: ProfileModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const toggleEquipment = (id: EquipmentId) => {
    if (id === 'bodyweight') return;
    const exists = profile.equipment.includes(id);
    onUpdateProfile({
      equipment: exists
        ? profile.equipment.filter((e) => e !== id)
        : [...profile.equipment, id],
    });
  };

  const toggleConcern = (id: JointConcern) => {
    const exists = profile.concerns.includes(id);
    onUpdateProfile({
      concerns: exists ? profile.concerns.filter((c) => c !== id) : [...profile.concerns, id],
    });
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `homefield-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFeedback(null);
    const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
    if (file.size > MAX_BACKUP_BYTES) {
      setImportFeedback({ kind: 'error', text: 'Backup file exceeds the 2 MB limit.' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        const clean = sanitizeAppState(parsed);
        if (!clean) {
          setImportFeedback({ kind: 'error', text: 'That file is not a valid Homefield backup.' });
          return;
        }
        onImportState(clean);
      } catch {
        setImportFeedback({ kind: 'error', text: 'Could not read JSON backup file.' });
      }
    };
    reader.onerror = () => {
      setImportFeedback({ kind: 'error', text: 'Failed to read the selected file.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Personalize Homefield"
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-surface text-ink shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">Personalize</h2>
            <p className="text-xs text-ink-muted">Adapts your daily session, swaps, and test benchmarks</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            aria-label="Close personalization panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          {/* Name & Appearance */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">First name</span>
              <input
                type="text"
                value={profile.name}
                maxLength={24}
                onChange={(e) => onUpdateProfile({ name: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm text-ink"
              />
            </label>
            <div>
              <span className="text-xs font-medium text-ink-muted">Appearance</span>
              <div className="mt-1.5 flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ theme: 'light' })}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
                    profile.theme === 'light' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Light
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ theme: 'dark' })}
                  className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors ${
                    profile.theme === 'dark' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dark
                </button>
              </div>
            </div>
          </div>

          {/* Primary Goal */}
          <div>
            <span className="text-xs font-medium text-ink-muted">Primary focus</span>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {GOALS.map((g) => {
                const active = profile.goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onUpdateProfile({ goal: g.id })}
                    className={`flex flex-col items-start rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft text-ink'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    <span className="text-sm font-semibold text-ink">{g.label}</span>
                    <span className="text-xs text-ink-muted">{g.detail}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Budget & Level */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <span className="text-xs font-medium text-ink-muted">Daily session length</span>
              <div className="mt-2 flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
                {([10, 20, 30, 45] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateProfile({ timeBudget: mins })}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors tabular-nums ${
                      profile.timeBudget === mins ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-ink-muted">Experience</span>
              <div className="mt-2 flex items-center gap-1 rounded-lg bg-surface-subtle p-1">
                {(['foundation', 'intermediate', 'advanced'] as ExperienceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateProfile({ level: lvl })}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-colors ${
                      profile.level === lvl ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                    }`}
                  >
                    {lvl === 'foundation' ? 'Start' : lvl === 'intermediate' ? 'Mid' : 'Adv'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Equipment */}
          <div>
            <span className="text-xs font-medium text-ink-muted">Available equipment</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ALL_EQUIPMENT.map((id) => {
                const active = profile.equipment.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => toggleEquipment(id)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-accent bg-accent-soft text-ink'
                        : 'border-line bg-canvas text-ink-muted hover:text-ink'
                    }`}
                  >
                    {EQUIPMENT_LABELS[id]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiet Mode & Joint Filters */}
          <div className="space-y-4 border-t border-line pt-5">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-ink">Apartment Quiet Mode</div>
                <div className="text-xs text-ink-muted">Exclude jumping and high-impact floor drills</div>
              </div>
              <input
                type="checkbox"
                checked={profile.quietMode}
                onChange={(e) => onUpdateProfile({ quietMode: e.target.checked })}
                className="h-5 w-5 accent-[var(--hf-accent)]"
              />
            </label>

            <div>
              <span className="text-xs font-medium text-ink-muted">Protect sensitive joints</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {CONCERNS.map((c) => {
                  const active = profile.concerns.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleConcern(c.id)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft text-ink'
                          : 'border-line bg-canvas text-ink-muted hover:text-ink'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Benchmark reference & Weekly Target */}
          <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Age</span>
              <input
                type="number"
                min={16}
                max={90}
                value={profile.age}
                onChange={(e) =>
                  onUpdateProfile({ age: Math.max(16, Math.min(90, Number(e.target.value) || 30)) })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm font-mono-num text-ink"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Norm band</span>
              <select
                value={profile.sexRef}
                onChange={(e) => onUpdateProfile({ sexRef: e.target.value as SexReference })}
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-2.5 text-sm text-ink"
              >
                <option value="neutral">General</option>
                <option value="female">Female ref</option>
                <option value="male">Male ref</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-ink-muted">Weekly goal (min)</span>
              <input
                type="number"
                min={30}
                max={600}
                step={15}
                value={profile.weeklyTargetMinutes}
                onChange={(e) =>
                  onUpdateProfile({
                    weeklyTargetMinutes: Math.max(30, Math.min(600, Number(e.target.value) || 120)),
                  })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-line bg-canvas px-3 text-sm font-mono-num text-ink"
              />
            </label>
          </div>

          {/* Local Backup & Reset */}
          <div className="border-t border-line pt-5">
            <div className="text-xs font-medium text-ink-muted">Local data backup</div>
            <p className="mt-1 text-xs text-ink-muted">
              All sessions, test scores, and preferences stay inside your browser storage.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={onResetState}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset sample data
              </button>
              <button
                type="button"
                onClick={onClearAllData}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear all data
              </button>
            </div>
            {importFeedback && (
              <p
                role="alert"
                className="mt-2.5 text-xs font-medium text-[#b5332a] dark:text-[#e56b62]"
              >
                {importFeedback.text}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-full rounded-lg bg-accent text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
