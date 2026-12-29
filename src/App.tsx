import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Home,
  Lightbulb,
  Moon,
  Sun,
} from 'lucide-react';
import { IdeasView } from './components/IdeasView';
import { LiveSessionRunner } from './components/LiveSessionRunner';
import { ProfileModal } from './components/ProfileModal';
import { StudioView } from './components/StudioView';
import { TestsView } from './components/TestsView';
import { TipsView } from './components/TipsView';
import { TodayView } from './components/TodayView';
import {
  createEmptyState,
  createInitialState,
  generatePersonalizedWorkout,
  loadAppState,
  saveAppState,
  STORAGE_KEY,
} from './lib/engine';
import type {
  AppState,
  DeckRecord,
  NavTab,
  SessionLog,
  StudioTool,
  UserProfile,
  WorkoutPlan,
} from './types';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'studio', label: 'Studio', icon: Compass },
  { id: 'tests', label: 'Tests', icon: Activity },
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'tips', label: 'Tips', icon: BookOpen },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [studioTool, setStudioTool] = useState<StudioTool>('deck');
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeSessionPlan, setActiveSessionPlan] = useState<WorkoutPlan | null>(null);
  const [planVariation, setPlanVariation] = useState(0);

  // Persist all local data automatically
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Keep <html class="dark"> in sync with profile.theme
  useEffect(() => {
    if (state.profile.theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.profile.theme]);

  const todayPlan = useMemo(
    () => generatePersonalizedWorkout(state.profile, planVariation),
    [state.profile, planVariation],
  );

  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const logSession = (entry: Omit<SessionLog, 'id' | 'dateIso'>) => {
    const newLog: SessionLog = {
      ...entry,
      id: `sess-${Date.now()}`,
      dateIso: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      sessions: [newLog, ...prev.sessions],
    }));
  };

  const saveTestRecord = (testId: string, value: number, note?: string) => {
    setState((prev) => ({
      ...prev,
      testRecords: [
        ...prev.testRecords,
        {
          id: `test-${Date.now()}`,
          testId,
          dateIso: new Date().toISOString(),
          value,
          note,
        },
      ],
    }));
  };

  const deleteTestRecord = (recordId: string) => {
    setState((prev) => ({
      ...prev,
      testRecords: prev.testRecords.filter((r) => r.id !== recordId),
    }));
  };

  const saveDeckRecord = (rec: Omit<DeckRecord, 'id' | 'dateIso'>) => {
    setState((prev) => ({
      ...prev,
      deckRecords: [
        {
          ...rec,
          id: `deck-${Date.now()}`,
          dateIso: new Date().toISOString(),
        },
        ...prev.deckRecords,
      ],
    }));
  };

  const toggleSaveIdea = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedIdeaIds: prev.savedIdeaIds.includes(id)
        ? prev.savedIdeaIds.filter((i) => i !== id)
        : [...prev.savedIdeaIds, id],
    }));
  };

  const toggleSaveTip = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedTipIds: prev.savedTipIds.includes(id)
        ? prev.savedTipIds.filter((i) => i !== id)
        : [...prev.savedTipIds, id],
    }));
  };

  const toggleCheckItem = (guideId: string, item: string) => {
    setState((prev) => {
      const current = prev.checkedTips[guideId] || [];
      const next = current.includes(item)
        ? current.filter((x) => x !== item)
        : [...current, item];
      return {
        ...prev,
        checkedTips: { ...prev.checkedTips, [guideId]: next },
      };
    });
  };

  const handleOpenStudioTool = (tool: StudioTool) => {
    setStudioTool(tool);
    setActiveTab('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('today')}
            className="font-display text-2xl font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            Homefield
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-accent lg:-bottom-[21px]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveSessionPlan(todayPlan)}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
            >
              Start Session
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-7 sm:px-6 md:pb-14 lg:px-8 lg:pt-10">
        {activeTab === 'today' && (
          <TodayView
            profile={state.profile}
            todayPlan={todayPlan}
            sessions={state.sessions}
            testRecords={state.testRecords}
            onStartPlan={setActiveSessionPlan}
            onShufflePlan={() => setPlanVariation((v) => v + 1)}
            onOpenProfile={() => setProfileOpen(true)}
            onNavigate={handleNavigate}
            onOpenStudioTool={handleOpenStudioTool}
          />
        )}

        {activeTab === 'studio' && (
          <StudioView
            profile={state.profile}
            deckRecords={state.deckRecords}
            initialTool={studioTool}
            onToggleSound={() => updateProfile({ soundEnabled: !state.profile.soundEnabled })}
            onStartPlan={setActiveSessionPlan}
            onSaveDeckRecord={saveDeckRecord}
            onLogSession={logSession}
          />
        )}

        {activeTab === 'tests' && (
          <TestsView
            profile={state.profile}
            records={state.testRecords}
            onSaveRecord={saveTestRecord}
            onDeleteRecord={deleteTestRecord}
          />
        )}

        {activeTab === 'ideas' && (
          <IdeasView
            profile={state.profile}
            savedIdeaIds={state.savedIdeaIds}
            onToggleSaveIdea={toggleSaveIdea}
            onStartPlan={setActiveSessionPlan}
          />
        )}

        {activeTab === 'tips' && (
          <TipsView
            savedTipIds={state.savedTipIds}
            checkedTips={state.checkedTips}
            onToggleSaveTip={toggleSaveTip}
            onToggleCheckItem={toggleCheckItem}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden border-t border-line py-7 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 text-xs text-ink-muted lg:px-8">
          <div>Homefield · Local-first home athletic studio. Data stays in your browser.</div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="hover:text-ink transition-colors whitespace-nowrap"
            >
              Personalize
            </button>
            <button
              type="button"
              onClick={() =>
                updateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
              }
              className="inline-flex items-center gap-1.5 hover:text-ink transition-colors whitespace-nowrap"
            >
              {state.profile.theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" /> Light mode
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" /> Dark mode
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (56px + 56px header = 112px < 15% viewport height) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 backdrop-blur-md md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid h-14 grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Personalization Slide-Over */}
      {profileOpen && (
        <ProfileModal
          profile={state.profile}
          state={state}
          onClose={() => setProfileOpen(false)}
          onUpdateProfile={updateProfile}
          onImportState={(imported) => {
            setState(imported);
            setProfileOpen(false);
          }}
          onResetState={() => {
            setState(createInitialState());
            setProfileOpen(false);
          }}
          onClearAllData={() => {
            try {
              window.localStorage.removeItem(STORAGE_KEY);
            } catch {
              // Ignore storage removal errors in restricted modes
            }
            setState(createEmptyState());
            setProfileOpen(false);
          }}
        />
      )}

      {/* Full-Focus Live Workout Runner */}
      {activeSessionPlan && (
        <LiveSessionRunner
          plan={activeSessionPlan}
          profile={state.profile}
          onToggleSound={() => updateProfile({ soundEnabled: !state.profile.soundEnabled })}
          onClose={() => setActiveSessionPlan(null)}
          onComplete={logSession}
        />
      )}
    </div>
  );
}
