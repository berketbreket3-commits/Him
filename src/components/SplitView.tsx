import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Moon,
  Play,
  Plus,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  getAllExercisesForDay,
  getMonthTargetRange,
  WEEKLY_SPLIT,
} from '../data/program';
import { AppState, DayKey, ExerciseDefinition, Language } from '../types';
import { ExerciseMediaView } from './ExerciseMediaView';

interface SplitViewProps {
  state: AppState;
  todayKey: DayKey;
  selectedDayKey: DayKey;
  onSelectDay: (day: DayKey) => void;
  language: Language;
  onAdjustWeight: (exerciseId: string, delta: number, defaultWeight: number) => void;
  onToggleEasyTopReps: (exerciseId: string) => void;
  onStartWorkout: (dayKey: DayKey, exerciseIndex?: number) => void;
  onOpenAddCustom: (dayKey: DayKey) => void;
  onDeleteCustomExercise: (dayKey: DayKey, exerciseId: string) => void;
}

export const SplitView: React.FC<SplitViewProps> = ({
  state,
  todayKey,
  selectedDayKey,
  onSelectDay,
  language,
  onAdjustWeight,
  onToggleEasyTopReps,
  onStartWorkout,
  onOpenAddCustom,
  onDeleteCustomExercise,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const plan = WEEKLY_SPLIT.find((d) => d.key === selectedDayKey) || WEEKLY_SPLIT[0];
  const exercises = getAllExercisesForDay(state, selectedDayKey);

  const getWeight = (ex: ExerciseDefinition): number => {
    const entry = state.exerciseProgress[ex.id];
    if (entry && typeof entry.weightKg === 'number') return entry.weightKg;
    return ex.defaultWeightKg;
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Weekday Selector Strip */}
      <div className="glass-card p-2">
        <div className="grid grid-cols-7 gap-1">
          {WEEKLY_SPLIT.map((day) => {
            const active = day.key === selectedDayKey;
            const isToday = day.key === todayKey;
            return (
              <button
                key={day.key}
                type="button"
                onClick={() => onSelectDay(day.key)}
                className={`min-h-[52px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all whitespace-nowrap ${
                  active ? 'accent-btn' : ''
                }`}
                style={
                  !active
                    ? {
                        backgroundColor: isToday ? 'var(--app-accent-soft)' : 'transparent',
                        color: isToday ? 'var(--app-accent)' : 'var(--app-muted)',
                      }
                    : undefined
                }
              >
                <span className="text-[11px] font-semibold leading-none">
                  {day.shortLabel[language]}
                </span>
                <span className="text-[9px] opacity-80 leading-none mt-1">
                  {day.isRest ? (language === 'en' ? 'Rest' : 'እረ') : day.focus === 'upper' ? 'UP' : 'LW'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Header Card */}
      <section className="glass-card p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium" style={{ color: 'var(--app-accent)' }}>
            {plan.label[language]}
            {selectedDayKey === todayKey
              ? language === 'en'
                ? ' · Today'
                : ' · ዛሬ'
              : ''}
          </div>
          <h2 className="font-display text-xl font-extrabold tracking-tight truncate">
            {plan.title[language]}
          </h2>
          <p className="text-xs truncate" style={{ color: 'var(--app-muted)' }}>
            {plan.subtitle[language]}
            {!plan.isRest ? ` · Week ${state.currentWeek} (${Math.ceil(state.currentWeek / 4)}/3 mo)` : ''}
          </p>
        </div>

        {!plan.isRest && (
          <button
            type="button"
            onClick={() => onStartWorkout(selectedDayKey, 0)}
            className="accent-btn min-h-[44px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{language === 'en' ? 'Train' : 'ጀምር'}</span>
          </button>
        )}
      </section>

      {/* Rest Day Card */}
      {plan.isRest && exercises.length === 0 ? (
        <section className="glass-card p-6 text-center flex flex-col items-center">
          <div
            className="w-14 h-14 rounded-3xl flex items-center justify-center mb-3"
            style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
          >
            <Moon className="w-7 h-7" />
          </div>
          <h3 className="font-display text-lg font-bold">
            {language === 'en' ? 'Zero Workout — Recovery Day' : 'ስፖርት የለም — የእረፍት ቀን'}
          </h3>
          <p className="text-xs leading-relaxed mt-2 max-w-[300px]" style={{ color: 'var(--app-muted)' }}>
            {plan.recoveryNote?.[language]}
          </p>
          <button
            type="button"
            onClick={() => onOpenAddCustom(selectedDayKey)}
            className="mt-5 min-h-[44px] px-5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
          >
            <Plus className="w-4 h-4" />
            <span>{language === 'en' ? 'Add Optional Custom Sport' : 'አማራጭ ስፖርት ያክሉ'}</span>
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-3">
          {exercises.map((ex, idx) => {
            const weight = getWeight(ex);
            const prog = state.exerciseProgress[ex.id];
            const isMaxCap = !ex.isBodyweight && weight >= 10.0;
            const isExpanded = expandedId === ex.id;
            const scaleRuleActive = Boolean(prog?.hitTopEasily) && !ex.isBodyweight && !isMaxCap;
            const targetRange = ex.isBodyweight
              ? '0 kg'
              : getMonthTargetRange(ex.scaleCategory, state.currentWeek);

            return (
              <article key={ex.id} className="glass-card p-3.5 transition-all">
                <div
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
                      <span className="tabular-nums font-bold" style={{ color: 'var(--app-accent)' }}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>·</span>
                      <span className="truncate">{ex.muscleGroup[language]}</span>
                    </div>

                    <h3 className="font-display text-sm font-bold leading-snug mt-0.5">
                      {ex.name[language]}
                    </h3>

                    <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--app-muted)' }}>
                      {ex.sets} × {ex.repsLabel} · {targetRange}
                    </div>

                    {/* Safety warning inline */}
                    <div className="mt-1.5 text-[11px] font-medium flex items-center gap-1" style={{ color: 'var(--app-accent)' }}>
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span className="truncate">{ex.safetyCue[language]}</span>
                    </div>
                  </div>

                  {/* Clean white real GIF frame right-aligned (mirrors Ref 2) */}
                  <ExerciseMediaView
                    exercise={ex}
                    language={language}
                    variant="card"
                    customOverride={state.customExerciseOverrides[ex.id]}
                  />
                </div>

                {/* Golden 0.5 kg Stepper & Expand Trigger */}
                <div
                  className="mt-3 pt-2.5 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--app-hairline)' }}
                >
                  {ex.isBodyweight ? (
                    <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--app-muted)' }}>
                      {ex.equipmentNote[language]}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--app-accent)' }} />
                      <button
                        type="button"
                        onClick={() => onAdjustWeight(ex.id, -0.5, ex.defaultWeightKg)}
                        aria-label="Decrease weight by 0.5 kg"
                        className="w-8 h-8 rounded-xl text-sm font-bold flex items-center justify-center active:scale-95"
                        style={{ backgroundColor: 'var(--app-surface-muted)' }}
                      >
                        −
                      </button>
                      <span className="min-w-[56px] text-center font-display text-xs font-bold tabular-nums">
                        {weight.toFixed(1)} kg
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdjustWeight(ex.id, 0.5, ex.defaultWeightKg)}
                        aria-label="Increase weight by 0.5 kg"
                        className="w-8 h-8 rounded-xl text-sm font-bold flex items-center justify-center active:scale-95"
                        style={{ backgroundColor: 'var(--app-surface-muted)' }}
                      >
                        +
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    {!ex.isBodyweight && !isMaxCap && (
                      <button
                        type="button"
                        onClick={() => onToggleEasyTopReps(ex.id)}
                        className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold transition-colors whitespace-nowrap"
                        style={
                          scaleRuleActive
                            ? { backgroundColor: 'var(--app-accent)', color: '#FFF' }
                            : { backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-muted)' }
                        }
                      >
                        {language === 'en' ? 'Easy Top?' : 'ቀላል ነው?'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : ex.id)}
                      aria-label="Expand exercise details"
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: 'var(--app-surface-muted)' }}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Golden Scale Rule Alert */}
                {scaleRuleActive && (
                  <div
                    className="mt-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-2 accent-glow-ring"
                    style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {language === 'en'
                        ? 'Scale Rule: Add +0.5 kg or +1.0 kg on your 10 kg scale!'
                        : 'የሚዛን ህግ፡ በ10 ኪ.ግ ሚዛንዎ ላይ +0.5 ወይም +1.0 ኪ.ግ ይጨምሩ!'}
                    </span>
                  </div>
                )}

                {/* 10 kg Max-Scale Cap Unlock */}
                {isMaxCap && (
                  <div
                    className="mt-2.5 px-3 py-2 rounded-xl text-[11px] font-semibold flex items-start gap-2"
                    style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      {ex.singleLegUpgrade
                        ? ex.singleLegUpgrade[language]
                        : language === 'en'
                          ? '10 kg Max Cap Unlocked! Player upgraded to Hyper-Slow 4-2-1 Tempo.'
                          : '10 ኪ.ግ ጣሪያ ተከፍቷል! የስልጠና ሪትም ወደ 4-2-1 ዝግታ ተሸጋግሯል።'}
                    </span>
                  </div>
                )}

                {/* Expanded Form Details & Custom GIF/Video Upload */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t flex flex-col gap-3" style={{ borderColor: 'var(--app-hairline)' }}>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--app-muted)' }}>
                      {ex.formTip[language]}
                    </p>

                    <ExerciseMediaView
                      exercise={ex}
                      language={language}
                      variant="theater"
                      showUpload
                      customOverride={state.customExerciseOverrides[ex.id]}
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartWorkout(selectedDayKey, idx)}
                        className="flex-1 min-h-[42px] accent-btn rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{language === 'en' ? 'Launch in Player' : 'በስልጠና ማጫወቻ ክፈት'}</span>
                      </button>

                      {ex.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomExercise(selectedDayKey, ex.id)}
                          aria-label="Delete custom exercise"
                          className="min-h-[42px] min-w-[42px] rounded-xl flex items-center justify-center text-rose-500"
                          style={{ backgroundColor: 'var(--app-surface-muted)' }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {/* + Add Custom Sport / Exercise Button */}
          <button
            type="button"
            onClick={() => onOpenAddCustom(selectedDayKey)}
            className="glass-card min-h-[54px] px-4 py-3 flex items-center justify-center gap-2 text-xs font-semibold transition-transform active:scale-[0.98]"
            style={{ color: 'var(--app-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>
              {language === 'en'
                ? 'Add Custom Sport / Exercise'
                : 'ተጨማሪ ስፖርት ወይም ልምምድ ያክሉ'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
