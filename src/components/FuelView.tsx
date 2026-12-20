import React from 'react';
import {
  Check,
  Clock,
  Droplets,
  Moon,
  Play,
  Utensils,
} from 'lucide-react';
import { AFTER_SCHOOL_SLOTS, WEEKLY_SPLIT } from '../data/program';
import { DailyRoutineState, DayKey, Language } from '../types';

interface FuelViewProps {
  todayKey: DayKey;
  routine: DailyRoutineState;
  language: Language;
  onToggleRoutine: (field: keyof Pick<DailyRoutineState, 'postSchoolMeal' | 'rest30m' | 'workoutDone' | 'dinnerDone' | 'extraBites' | 'sleep8h'>) => void;
  onSetWater: (count: number) => void;
  onStartWorkout: (dayKey: DayKey, idx?: number) => void;
}

export const FuelView: React.FC<FuelViewProps> = ({
  todayKey,
  routine,
  language,
  onToggleRoutine,
  onSetWater,
  onStartWorkout,
}) => {
  const todayPlan = WEEKLY_SPLIT.find((d) => d.key === todayKey) || WEEKLY_SPLIT[0];
  const completedCount = AFTER_SCHOOL_SLOTS.filter((s) =>
    Boolean(routine[s.id as keyof DailyRoutineState])
  ).length;
  const pct = Math.round((completedCount / AFTER_SCHOOL_SLOTS.length) * 100);

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Daily Fuel Summary Card */}
      <section className="glass-card p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--app-accent)' }}>
              {language === 'en' ? 'After-School Routine' : 'ከትምህርት በኋላ መርሃግብር'} · 9:00 LT
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight mt-0.5">
              {language === 'en' ? 'Grow & Recover' : 'እድገት እና እረፍት'}
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--app-muted)' }}>
              {language === 'en'
                ? 'Target 50.0 → 56.0 kg with daily surplus & deep sleep'
                : 'ከ50.0 ወደ 56.0 ኪ.ግ ለመድረስ በየቀኑ በደንብ ይመገቡ'}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="font-display text-2xl font-extrabold tabular-nums" style={{ color: 'var(--app-accent)' }}>
              {pct}%
            </div>
            <div className="text-[10px] tabular-nums" style={{ color: 'var(--app-muted)' }}>
              {completedCount}/{AFTER_SCHOOL_SLOTS.length}
            </div>
          </div>
        </div>

        <div
          className="w-full h-2.5 rounded-full overflow-hidden mt-4"
          style={{ backgroundColor: 'var(--app-surface-muted)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: 'var(--app-accent)' }}
          />
        </div>
      </section>

      {/* Interactive Schedule Timeline */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
          <h3 className="font-display text-sm font-bold">
            {language === 'en' ? 'Daily Checklist' : 'የዕለት ተዕለት ዝርዝር'}
          </h3>
        </div>

        <div className="flex flex-col gap-2.5">
          {AFTER_SCHOOL_SLOTS.map((slot) => {
            const done = Boolean(routine[slot.id as keyof DailyRoutineState]);
            const isWorkout = slot.id === 'workoutDone';
            return (
              <div
                key={slot.id}
                className="p-3 rounded-2xl flex items-start justify-between gap-3 transition-colors"
                style={{
                  backgroundColor: done ? 'var(--app-accent-soft)' : 'var(--app-surface-muted)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onToggleRoutine(
                      slot.id as
                        | 'postSchoolMeal'
                        | 'workoutDone'
                        | 'dinnerDone'
                        | 'extraBites'
                        | 'sleep8h'
                    )
                  }
                  className="flex-1 flex items-start gap-3 text-left min-h-[44px]"
                >
                  <span
                    className="w-6 h-6 mt-0.5 rounded-full flex items-center justify-center shrink-0 transition-colors"
                    style={
                      done
                        ? { backgroundColor: 'var(--app-accent)', color: '#FFF' }
                        : { backgroundColor: 'var(--app-surface-solid)', color: 'transparent' }
                    }
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold tabular-nums" style={{ color: 'var(--app-accent)' }}>
                      {slot.timeLt} · {slot.time24}
                    </div>
                    <div className={`text-xs font-bold mt-0.5 ${done ? 'opacity-75' : ''}`}>
                      {slot.title[language]}
                    </div>
                    <div className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--app-muted)' }}>
                      {slot.subtitle[language]}
                    </div>
                  </div>
                </button>

                {isWorkout && !todayPlan.isRest && (
                  <button
                    type="button"
                    onClick={() => onStartWorkout(todayKey, 0)}
                    className="accent-btn min-h-[38px] px-3 rounded-full text-[11px] font-semibold flex items-center gap-1 shrink-0 whitespace-nowrap mt-1"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{language === 'en' ? 'Start' : 'ጀምር'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Water Glasses Counter */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
            <h3 className="font-display text-sm font-bold">
              {language === 'en' ? 'Water Intake' : 'የውሃ መጠጥ'}
            </h3>
          </div>
          <span className="font-display text-sm font-extrabold tabular-nums">
            {routine.waterGlasses}/8{' '}
            <span className="text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'glasses' : 'ብርጭቆ'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {Array.from({ length: 8 }).map((_, idx) => {
            const filled = idx < routine.waterGlasses;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSetWater(filled && idx === routine.waterGlasses - 1 ? idx : idx + 1)}
                aria-label={`Set water intake to ${idx + 1} glasses`}
                className="h-11 rounded-xl flex items-center justify-center transition-all active:scale-95"
                style={{
                  backgroundColor: filled ? 'var(--app-accent)' : 'var(--app-surface-muted)',
                  color: filled ? '#FFFFFF' : 'var(--app-muted)',
                }}
              >
                <Droplets className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Extra Bites & Rest Rule Card */}
      <section className="glass-card p-4 flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center"
          style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
        >
          <Utensils className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-display text-sm font-bold">
            {language === 'en' ? 'Weekend & Recovery Rule' : 'የሳምንት መጨረሻ እና የእረፍት ህግ'}
          </h4>
          <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--app-muted)' }}>
            {language === 'en'
              ? 'No excess running or long football — save energy & sleep 8+ hours! Eat +3–4 extra bites of Injera, bread, or stew after every dinner.'
              : 'ከመጠን ያለፈ ሩጫ ወይም ረጅም እግር ኳስ አይጫወቱ — ጉልበትዎን ይቆጥቡ እና 8+ ሰዓት ይተኙ! በእያንዳንዱ እራት +3–4 ተጨማሪ ጉርሻ ይጨምሩ።'}
          </p>
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--app-accent)' }}>
            <Moon className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'Growth happens during sleep' : 'እድገት የሚፈጠረው በእንቅልፍ ወቅት ነው'}</span>
          </div>
        </div>
      </section>
    </div>
  );
};
