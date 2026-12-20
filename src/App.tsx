/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Palette, WifiOff } from 'lucide-react';
import {
  formatIsoDate,
  getTodayDayKey,
  HAILE_PROFILE,
  THEMES,
} from './data/program';
import { useOnlineStatus } from './hooks/usePWA';
import { loadAppState, saveAppState } from './services/storage';
import {
  AppState,
  DailyRoutineState,
  DayKey,
  ExerciseDefinition,
  ExerciseMediaResult,
  TabId,
  ThemeId,
} from './types';
import { BottomDock } from './components/BottomDock';
import { HomeView } from './components/HomeView';
import { SplitView } from './components/SplitView';
import { TrainView } from './components/TrainView';
import { ProgressView } from './components/ProgressView';
import { FuelView } from './components/FuelView';
import { ThemePaletteModal } from './components/ThemePaletteModal';
import { AddCustomExerciseModal } from './components/AddCustomExerciseModal';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const todayKey = useMemo(() => getTodayDayKey(), []);
  const todayIso = useMemo(() => formatIsoDate(), []);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey>(todayKey);
  const [playerDayKey, setPlayerDayKey] = useState<DayKey>(todayKey);
  const [playerExerciseIndex, setPlayerExerciseIndex] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customModalDay, setCustomModalDay] = useState<DayKey>(todayKey);

  const isOnline = useOnlineStatus();

  // Persist every state mutation to localStorage (100% offline-first)
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply live theme attribute + Tailwind v4 .dark class for Midnight Obsidian
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.theme);
    const activeTheme = THEMES.find((t) => t.id === state.theme);
    if (activeTheme?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && activeTheme) {
      metaTheme.setAttribute('content', activeTheme.isDark ? '#0B0E14' : activeTheme.accent);
    }
  }, [state.theme]);

  // Register Service Worker for offline Galaxy A16 PWA install
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  const todayRoutine: DailyRoutineState = state.routines[todayIso] || {
    date: todayIso,
    postSchoolMeal: false,
    rest30m: false,
    workoutDone: false,
    dinnerDone: false,
    extraBites: false,
    sleep8h: false,
    waterGlasses: 0,
  };

  const currentWeightKg =
    state.weightLogs.length > 0
      ? state.weightLogs[state.weightLogs.length - 1].weightKg
      : HAILE_PROFILE.startWeightKg;

  const handleSelectTheme = (theme: ThemeId) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const handleToggleLanguage = () => {
    setState((prev) => ({ ...prev, language: prev.language === 'en' ? 'am' : 'en' }));
  };

  const handleToggleSound = () => {
    setState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleChangeWeek = (week: number) => {
    setState((prev) => ({ ...prev, currentWeek: week }));
  };

  const handleAdjustWeight = (exerciseId: string, delta: number, defaultWeight: number) => {
    setState((prev) => {
      const existing = prev.exerciseProgress[exerciseId] || {
        weightKg: defaultWeight,
        lastReps: 0,
      };
      const nextWeight = Math.min(
        10.0,
        Math.max(0.0, Math.round((existing.weightKg + delta) * 2) / 2)
      );
      return {
        ...prev,
        exerciseProgress: {
          ...prev.exerciseProgress,
          [exerciseId]: {
            ...existing,
            weightKg: nextWeight,
            hitTopEasily: delta > 0 ? false : existing.hitTopEasily,
          },
        },
      };
    });
  };

  const handleToggleEasyTopReps = (exerciseId: string) => {
    setState((prev) => {
      const existing = prev.exerciseProgress[exerciseId] || { weightKg: 0, lastReps: 0 };
      return {
        ...prev,
        exerciseProgress: {
          ...prev.exerciseProgress,
          [exerciseId]: { ...existing, hitTopEasily: !existing.hitTopEasily },
        },
      };
    });
  };

  const handleStartWorkout = (dayKey: DayKey, exerciseIndex = 0) => {
    setPlayerDayKey(dayKey);
    setPlayerExerciseIndex(exerciseIndex);
    setActiveTab('train');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteWorkout = (
    dayKey: DayKey,
    totalVolumeKg: number,
    setsCompleted: number,
    exercisesCompleted: number
  ) => {
    setState((prev) => ({
      ...prev,
      activeStreak: prev.activeStreak + 1,
      sessionLogs: [
        ...prev.sessionLogs,
        {
          id: `sess-${Date.now()}`,
          date: todayIso,
          dayKey,
          durationMin: 45,
          totalVolumeKg,
          exercisesCompleted,
          setsCompleted,
        },
      ],
      routines: {
        ...prev.routines,
        [todayIso]: {
          ...todayRoutine,
          workoutDone: true,
        },
      },
    }));
  };

  const handleToggleRoutine = (
    field: keyof Pick<
      DailyRoutineState,
      'postSchoolMeal' | 'rest30m' | 'workoutDone' | 'dinnerDone' | 'extraBites' | 'sleep8h'
    >
  ) => {
    setState((prev) => {
      const cur = prev.routines[todayIso] || todayRoutine;
      return {
        ...prev,
        routines: {
          ...prev.routines,
          [todayIso]: { ...cur, [field]: !cur[field] },
        },
      };
    });
  };

  const handleSetWater = (count: number) => {
    setState((prev) => {
      const cur = prev.routines[todayIso] || todayRoutine;
      return {
        ...prev,
        routines: {
          ...prev.routines,
          [todayIso]: { ...cur, waterGlasses: count },
        },
      };
    });
  };

  const handleLogWeight = (weightKg: number) => {
    setState((prev) => {
      const filtered = prev.weightLogs.filter((w) => w.date !== todayIso);
      return {
        ...prev,
        weightLogs: [...filtered, { date: todayIso, weightKg }],
      };
    });
  };

  const handleAddCustomExercise = (
    dayKey: DayKey,
    exercise: ExerciseDefinition,
    mediaOverride?: ExerciseMediaResult
  ) => {
    setState((prev) => ({
      ...prev,
      customExercises: {
        ...prev.customExercises,
        [dayKey]: [...(prev.customExercises[dayKey] || []), exercise],
      },
      customExerciseOverrides: mediaOverride
        ? { ...prev.customExerciseOverrides, [exercise.id]: mediaOverride }
        : prev.customExerciseOverrides,
    }));
    setSelectedDayKey(dayKey);
  };

  const handleDeleteCustomExercise = (dayKey: DayKey, exerciseId: string) => {
    setState((prev) => ({
      ...prev,
      customExercises: {
        ...prev.customExercises,
        [dayKey]: (prev.customExercises[dayKey] || []).filter((e) => e.id !== exerciseId),
      },
    }));
  };

  return (
    <div className="min-h-screen w-full flex justify-center" style={{ backgroundColor: 'var(--app-outer-bg)' }}>
      {/* Mobile-first Samsung Galaxy A16 Shell (max-w-[430px] mx-auto) */}
      <div className="w-full max-w-[430px] min-h-screen app-aurora-shell relative flex flex-col px-4 pt-safe pb-32 overflow-x-hidden shadow-2xl">
        {/* Compact Top Header */}
        <header className="flex items-center justify-between gap-3 py-3 sticky top-0 z-30 backdrop-blur-md -mx-4 px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={HAILE_PROFILE.avatarUrl}
              alt="Haile"
              className="w-10 h-10 rounded-full object-cover shadow-sm shrink-0 border-2 border-white/85"
            />
            <div className="min-w-0">
              <h1 className="font-display text-base font-extrabold tracking-tight leading-none truncate">
                {state.language === 'en' ? `Hi, ${HAILE_PROFILE.name}` : `ሰላም፣ ${HAILE_PROFILE.nameAm}`}
              </h1>
              <p className="text-[11px] truncate mt-1" style={{ color: 'var(--app-muted)' }}>
                {state.language === 'en'
                  ? `Week ${state.currentWeek} · 10 kg Scale OS`
                  : `ሳምንት ${state.currentWeek} · 10 ኪ.ግ ሚዛን`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Instant Language Toggle (አማርኛ / EN) */}
            <button
              type="button"
              onClick={handleToggleLanguage}
              className="min-h-[40px] px-3 rounded-full text-xs font-semibold transition-transform active:scale-95 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--app-surface-strong)',
                border: '1px solid var(--app-border)',
                color: 'var(--app-text)',
                boxShadow: 'var(--app-shadow)',
              }}
            >
              {state.language === 'en' ? 'አማርኛ' : 'EN'}
            </button>

            {/* Top-Right Palette Button (6 Live Themes) */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Choose theme palette"
              className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center transition-transform active:scale-95"
              style={{
                backgroundColor: 'var(--app-surface-strong)',
                border: '1px solid var(--app-border)',
                color: 'var(--app-accent)',
                boxShadow: 'var(--app-shadow)',
              }}
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Subtle Offline Toast when connectivity drops */}
        {!isOnline && (
          <div
            className="mb-3 px-3 py-2 rounded-2xl flex items-center gap-2 text-xs font-medium"
            style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>
              {state.language === 'en'
                ? 'Offline Mode — Using cached workouts & GIFs.'
                : 'ኦፍላይን — የተቀመጡ ስልጠናዎች እና GIF ጥቅም ላይ ናቸው።'}
            </span>
          </div>
        )}

        {/* Active View Content */}
        <main className="flex-1 flex flex-col">
          {activeTab === 'home' && (
            <HomeView
              state={state}
              todayKey={todayKey}
              todayRoutine={todayRoutine}
              currentWeightKg={currentWeightKg}
              language={state.language}
              onStartWorkout={handleStartWorkout}
              onNavigate={setActiveTab}
              onToggleRoutine={handleToggleRoutine}
            />
          )}

          {activeTab === 'split' && (
            <SplitView
              state={state}
              todayKey={todayKey}
              selectedDayKey={selectedDayKey}
              onSelectDay={setSelectedDayKey}
              language={state.language}
              onAdjustWeight={handleAdjustWeight}
              onToggleEasyTopReps={handleToggleEasyTopReps}
              onStartWorkout={handleStartWorkout}
              onOpenAddCustom={(day) => {
                setCustomModalDay(day);
                setCustomModalOpen(true);
              }}
              onDeleteCustomExercise={handleDeleteCustomExercise}
            />
          )}

          {activeTab === 'train' && (
            <TrainView
              state={state}
              dayKey={playerDayKey}
              initialExerciseIndex={playerExerciseIndex}
              language={state.language}
              onAdjustWeight={handleAdjustWeight}
              onToggleSound={handleToggleSound}
              onCompleteWorkout={handleCompleteWorkout}
              onExitToSplit={() => setActiveTab('split')}
            />
          )}

          {activeTab === 'progress' && (
            <ProgressView
              state={state}
              currentWeightKg={currentWeightKg}
              language={state.language}
              onLogWeight={handleLogWeight}
            />
          )}

          {activeTab === 'fuel' && (
            <FuelView
              todayKey={todayKey}
              routine={todayRoutine}
              language={state.language}
              onToggleRoutine={handleToggleRoutine}
              onSetWater={handleSetWater}
              onStartWorkout={handleStartWorkout}
            />
          )}
        </main>

        {/* Floating Capsule Bottom Navigation Dock */}
        <BottomDock
          activeTab={activeTab}
          onSelect={(tab) => {
            if (tab === 'train' && playerDayKey === todayKey) {
              setPlayerDayKey(todayKey);
            }
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          language={state.language}
        />

        {/* 6 Live Themes, Backup & PWA Install Modal */}
        <ThemePaletteModal
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          state={state}
          onSelectTheme={handleSelectTheme}
          onToggleSound={handleToggleSound}
          onChangeWeek={handleChangeWeek}
          onImportState={(next) => setState(next)}
          language={state.language}
        />

        {/* + Add Custom Sport / Exercise Modal */}
        <AddCustomExerciseModal
          open={customModalOpen}
          defaultDayKey={customModalDay}
          language={state.language}
          onClose={() => setCustomModalOpen(false)}
          onAdd={handleAddCustomExercise}
        />
      </div>
    </div>
  );
}
