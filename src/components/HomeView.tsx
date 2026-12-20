import React from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Moon,
  Play,
  Scale,
  TrendingUp,
} from 'lucide-react';
import {
  AFTER_SCHOOL_SLOTS,
  getAllExercisesForDay,
  HAILE_PROFILE,
  WEEKLY_SPLIT,
} from '../data/program';
import {
  AppState,
  DailyRoutineState,
  DayKey,
  Language,
  TabId,
} from '../types';
import { ExerciseMediaView } from './ExerciseMediaView';
import { BodyOverviewCard } from './BodyOverviewCard';

interface HomeViewProps {
  state: AppState;
  todayKey: DayKey;
  todayRoutine: DailyRoutineState;
  currentWeightKg: number;
  language: Language;
  onStartWorkout: (dayKey: DayKey, exerciseIndex?: number) => void;
  onNavigate: (tab: TabId) => void;
  onToggleRoutine: (field: keyof Pick<DailyRoutineState, 'postSchoolMeal' | 'rest30m' | 'workoutDone' | 'dinnerDone' | 'extraBites' | 'sleep8h'>) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  todayKey,
  todayRoutine,
  currentWeightKg,
  language,
  onStartWorkout,
  onNavigate,
  onToggleRoutine,
}) => {
  const todayPlan = WEEKLY_SPLIT.find((d) => d.key === todayKey) || WEEKLY_SPLIT[0];
  const exercises = getAllExercisesForDay(state, todayKey);
  const weekLogs = state.sessionLogs.slice(-7);
  const totalWeekSets = weekLogs.reduce((acc, s) => acc + s.setsCompleted, 0);
  const weightDelta = currentWeightKg - HAILE_PROFILE.startWeightKg;

  // Build Mon-Sun equalizer activity bars from recent logs
  const eqDays = WEEKLY_SPLIT.filter((d) => d.key !== 'sun').concat(WEEKLY_SPLIT[6]);
  const activeDayKeys = new Set(weekLogs.map((l) => l.dayKey));

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Today's Goal Hero Card — mirrors Ref 1 */}
      <section className="glass-card relative overflow-hidden p-5 min-h-[170px] flex flex-col justify-between">
        {/* Monochrome athlete background positioned right */}
        <img
          src={HAILE_PROFILE.heroAthleteUrl}
          alt={language === 'en' ? 'Athletic training goal' : 'የዛሬው የስልጠና ግብ'}
          className={`pointer-events-none select-none absolute -right-4 bottom-0 h-[112%] w-[62%] object-cover object-top ${
            state.theme === 'obsidian' ? 'opacity-35 invert-0 grayscale contrast-125' : 'opacity-90 mix-blend-multiply grayscale contrast-110'
          }`}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              state.theme === 'obsidian'
                ? 'linear-gradient(90deg, rgba(22,27,38,0.96) 36%, rgba(22,27,38,0.55) 75%, rgba(22,27,38,0.18) 100%)'
                : 'linear-gradient(90deg, rgba(255,255,255,0.96) 36%, rgba(255,255,255,0.68) 66%, rgba(255,255,255,0.08) 100%)',
          }}
        />

        <div className="relative z-10 max-w-[66%]">
          <div className="text-xs font-medium" style={{ color: 'var(--app-muted)' }}>
            {todayPlan.isRest
              ? language === 'en'
                ? "Today's Focus"
                : 'የዛሬው ትኩረት'
              : language === 'en'
                ? "Today's Goal"
                : 'የዛሬው ግብ'}
          </div>
          <h2 className="font-display text-2xl font-extrabold tracking-tight leading-tight mt-0.5 text-balance">
            {todayPlan.isRest
              ? language === 'en'
                ? 'Rest & Grow'
                : 'እረፍት እና እድገት'
              : language === 'en'
                ? '45 Min Workout'
                : '45 ደቂቃ ስልጠና'}
          </h2>
          <p className="text-xs mt-1 leading-snug" style={{ color: 'var(--app-muted)' }}>
            {todayPlan.title[language]} · {todayPlan.subtitle[language]}
          </p>
        </div>

        {/* Mini equalizer weekly bars */}
        <div className="relative z-10 mt-4 flex items-end gap-2">
          {eqDays.map((d) => {
            const done = activeDayKeys.has(d.key);
            const isToday = d.key === todayKey;
            const heightPct = d.isRest ? 22 : done ? 92 : isToday ? 60 : 38;
            return (
              <div key={d.key} className="flex flex-col items-center gap-1">
                <div
                  className="w-2.5 h-10 rounded-full flex items-end overflow-hidden"
                  style={{ backgroundColor: 'var(--app-surface-muted)' }}
                >
                  <div
                    className="w-full rounded-full transition-all duration-300"
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: done || isToday ? 'var(--app-accent)' : 'rgba(148,163,184,0.45)',
                    }}
                  />
                </div>
                <span
                  className="text-[9px] font-semibold"
                  style={{ color: isToday ? 'var(--app-accent)' : 'var(--app-muted)' }}
                >
                  {d.shortLabel[language].slice(0, language === 'en' ? 1 : 2)}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Clean 2-Column Bento Metric Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="glass-card p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'Body Weight' : 'የሰውነት ክብደት'}
            </span>
            <Scale className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums leading-none">
            {currentWeightKg.toFixed(1)}
            <span className="text-xs font-medium ml-1" style={{ color: 'var(--app-muted)' }}>
              kg
            </span>
          </div>
          <div className="text-[11px] font-medium mt-1.5 tabular-nums flex items-center gap-1" style={{ color: 'var(--app-accent)' }}>
            <TrendingUp className="w-3 h-3" />
            <span>
              {weightDelta >= 0 ? `+${weightDelta.toFixed(1)}` : weightDelta.toFixed(1)} kg · {language === 'en' ? 'Goal' : 'ግብ'} 56
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="glass-card p-4 text-left transition-transform active:scale-[0.98]"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'Weekly Sets' : 'የሳምንቱ ሴቶች'}
            </span>
            <Flame className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
          </div>
          <div className="font-display text-2xl font-bold tabular-nums leading-none">
            {totalWeekSets}
            <span className="text-xs font-medium ml-1" style={{ color: 'var(--app-muted)' }}>
              sets
            </span>
          </div>
          <div className="text-[11px] mt-1.5 tabular-nums" style={{ color: 'var(--app-muted)' }}>
            {language === 'en'
              ? `Week ${state.currentWeek}/12 · ${state.activeStreak}d streak`
              : `ሳምንት ${state.currentWeek}/12 · ${state.activeStreak} ቀን`}
          </div>
        </button>
      </div>

      {/* Ongoing Workout Strip OR Recovery Day Banner */}
      {!todayPlan.isRest ? (
        <section className="glass-card p-4">
          <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-none pb-2 -mx-1 px-1">
            {exercises.map((ex, idx) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onStartWorkout(todayKey, idx)}
                className="shrink-0 flex flex-col items-center gap-1 transition-transform active:scale-95"
              >
                <ExerciseMediaView exercise={ex} language={language} variant="thumb" customOverride={state.customExerciseOverrides[ex.id]} />
                <span className="text-[10px] font-medium max-w-[66px] truncate" style={{ color: 'var(--app-muted)' }}>
                  {ex.name[language].replace('Backpack ', '')}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-2 pt-3 flex items-center justify-between gap-3 border-t" style={{ borderColor: 'var(--app-hairline)' }}>
            <div className="min-w-0">
              <div className="text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
                {language === 'en' ? 'Ongoing Workout' : 'የዛሬው ስልጠና'}
              </div>
              <div className="font-display text-sm font-bold truncate">
                {todayPlan.title[language]} · {exercises.length} {language === 'en' ? 'moves' : 'ልምምዶች'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onStartWorkout(todayKey, 0)}
              className="accent-btn min-h-[44px] px-5 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{language === 'en' ? 'Start Workout' : 'ስልጠና ጀምር'}</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="glass-card p-5 flex items-start gap-3.5">
          <div
            className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center"
            style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
          >
            <Moon className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-base font-bold">
              {language === 'en' ? 'Rest & Grow Day' : 'የእረፍት እና የእድገት ቀን'}
            </h3>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--app-muted)' }}>
              {todayPlan.recoveryNote?.[language]}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('split')}
              className="mt-3 min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
            >
              <span>{language === 'en' ? 'Preview Split Schedule' : 'መርሃግብሩን ይመልከቱ'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 3D Body Target Overview Card */}
      <BodyOverviewCard
        dayPlan={todayPlan}
        currentWeightKg={currentWeightKg}
        language={language}
      />

      {/* After-School Routine Preview (9:00 LT) */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
            <h3 className="font-display text-sm font-bold">
              {language === 'en' ? 'After-School Routine (9:00 LT)' : 'ከትምህርት በኋላ መርሃግብር (9:00)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fuel')}
            className="text-xs font-semibold whitespace-nowrap"
            style={{ color: 'var(--app-accent)' }}
          >
            {language === 'en' ? 'All Fuel' : 'ሁሉም'}
          </button>
        </div>

        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--app-hairline)' }}>
          {AFTER_SCHOOL_SLOTS.slice(0, 3).map((slot) => {
            const checked = Boolean(todayRoutine[slot.id as keyof DailyRoutineState]);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() =>
                  slot.id === 'workoutDone' && !todayPlan.isRest
                    ? onStartWorkout(todayKey, 0)
                    : onToggleRoutine(
                        slot.id as 'postSchoolMeal' | 'workoutDone' | 'dinnerDone'
                      )
                }
                className="py-3 flex items-center justify-between gap-3 text-left min-h-[48px]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors"
                    style={
                      checked
                        ? { backgroundColor: 'var(--app-accent)', color: '#FFF' }
                        : { backgroundColor: 'var(--app-surface-muted)', color: 'transparent' }
                    }
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs font-semibold truncate ${checked ? 'line-through opacity-60' : ''}`}>
                      {slot.title[language]}
                    </div>
                    <div className="text-[11px] tabular-nums" style={{ color: 'var(--app-muted)' }}>
                      {slot.timeLt} · {slot.time24}
                    </div>
                  </div>
                </div>
                {slot.id === 'workoutDone' && !todayPlan.isRest && (
                  <span
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
                  >
                    {language === 'en' ? 'Start' : 'ጀምር'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
