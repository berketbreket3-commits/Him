import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Scale,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAllExercisesForDay, WEEKLY_SPLIT } from '../data/program';
import { playRestCompleteChime, playTempoBeat } from '../services/audio';
import { AppState, DayKey, Language, TempoMode } from '../types';
import { ExerciseMediaView } from './ExerciseMediaView';

interface TrainViewProps {
  state: AppState;
  dayKey: DayKey;
  initialExerciseIndex: number;
  language: Language;
  onAdjustWeight: (exerciseId: string, delta: number, defaultWeight: number) => void;
  onToggleSound: () => void;
  onCompleteWorkout: (dayKey: DayKey, totalVolumeKg: number, setsCompleted: number, exercisesCompleted: number) => void;
  onExitToSplit: () => void;
}

const REST_SECONDS = 120;

export const TrainView: React.FC<TrainViewProps> = ({
  state,
  dayKey,
  initialExerciseIndex,
  language,
  onAdjustWeight,
  onToggleSound,
  onCompleteWorkout,
  onExitToSplit,
}) => {
  const plan = WEEKLY_SPLIT.find((d) => d.key === dayKey) || WEEKLY_SPLIT[0];
  const exercises = useMemo(() => getAllExercisesForDay(state, dayKey), [state, dayKey]);

  const [exIndex, setExIndex] = useState(
    Math.min(Math.max(0, initialExerciseIndex), Math.max(0, exercises.length - 1))
  );
  const [completedSetsById, setCompletedSetsById] = useState<Record<string, number>>({});
  const [sessionDone, setSessionDone] = useState(false);

  // Tempo Audio Coach State
  const currentEx = exercises[exIndex];
  const currentWeight = currentEx
    ? (state.exerciseProgress[currentEx.id]?.weightKg ?? currentEx.defaultWeightKg)
    : 0;
  const maxCapUnlocked = Boolean(currentEx && !currentEx.isBodyweight && currentWeight >= 10.0);

  const [manualTempo, setManualTempo] = useState<TempoMode | null>(null);
  const activeTempo: TempoMode = manualTempo || (maxCapUnlocked ? '4-2-1' : '3-0-1');

  const [tempoRunning, setTempoRunning] = useState(false);
  const [tempoStep, setTempoStep] = useState(0); // Index in sequence
  const [repCount, setRepCount] = useState(0);

  // 2:00 (120s) Rest Timer State
  const [restRemaining, setRestRemaining] = useState(0);
  const [restActive, setRestActive] = useState(false);
  const restTimerRef = useRef<number | null>(null);

  // Build exact tempo phase sequence
  const tempoSequence = useMemo(() => {
    if (activeTempo === '4-2-1') {
      return [
        { phase: 'down' as const, label: '4', sub: language === 'en' ? 'Slow Down' : 'ዝግ ብለው' },
        { phase: 'down' as const, label: '3', sub: language === 'en' ? 'Slow Down' : 'ዝግ ብለው' },
        { phase: 'down' as const, label: '2', sub: language === 'en' ? 'Slow Down' : 'ዝግ ብለው' },
        { phase: 'down' as const, label: '1', sub: language === 'en' ? 'Bottom' : 'ታች' },
        { phase: 'hold' as const, label: 'HOLD 2', sub: language === 'en' ? 'Pause' : 'ይቆዩ' },
        { phase: 'hold' as const, label: 'HOLD 1', sub: language === 'en' ? 'Pause' : 'ይቆዩ' },
        { phase: 'up' as const, label: 'UP!', sub: language === 'en' ? 'Explode' : 'ወደ ላይ!' },
      ];
    }
    return [
      { phase: 'down' as const, label: '3', sub: language === 'en' ? 'Lower' : 'ወደ ታች' },
      { phase: 'down' as const, label: '2', sub: language === 'en' ? 'Lower' : 'ወደ ታች' },
      { phase: 'down' as const, label: '1', sub: language === 'en' ? 'Bottom' : 'ታች' },
      { phase: 'up' as const, label: 'UP!', sub: language === 'en' ? 'Drive Up' : 'ወደ ላይ!' },
    ];
  }, [activeTempo, language]);

  // Reset tempo when switching exercises
  useEffect(() => {
    setTempoRunning(false);
    setTempoStep(0);
    setRepCount(0);
    setManualTempo(null);
  }, [exIndex]);

  // Tempo ticker
  useEffect(() => {
    if (!tempoRunning) return;
    const currentPhase = tempoSequence[tempoStep];
    if (state.soundEnabled && currentPhase) {
      playTempoBeat(currentPhase.phase, tempoStep);
    }

    const id = window.setTimeout(() => {
      setTempoStep((prev) => {
        const next = (prev + 1) % tempoSequence.length;
        if (next === 0) {
          setRepCount((r) => r + 1);
        }
        return next;
      });
    }, 1000);

    return () => window.clearTimeout(id);
  }, [tempoRunning, tempoStep, tempoSequence, state.soundEnabled]);

  // 2:00 Rest Timer ticker
  useEffect(() => {
    if (!restActive || restRemaining <= 0) {
      if (restTimerRef.current) window.clearInterval(restTimerRef.current);
      return;
    }
    restTimerRef.current = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestActive(false);
          if (state.soundEnabled) playRestCompleteChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (restTimerRef.current) window.clearInterval(restTimerRef.current);
    };
  }, [restActive, restRemaining, state.soundEnabled]);

  if (!exercises.length) {
    return (
      <section className="glass-card p-6 text-center animate-fade-in">
        <h2 className="font-display text-lg font-bold">
          {language === 'en' ? 'Rest Day — Zero Workout' : 'የእረፍት ቀን — ስፖርት የለም'}
        </h2>
        <p className="text-xs mt-2" style={{ color: 'var(--app-muted)' }}>
          {language === 'en'
            ? 'Pick Monday, Tuesday, Thursday, or Friday to launch the guided player.'
            : 'ስልጠና ለመጀመር ሰኞ፣ ማክሰኞ፣ ሐሙስ ወይም አርብን ይምረጡ።'}
        </p>
        <button
          type="button"
          onClick={onExitToSplit}
          className="mt-4 accent-btn min-h-[44px] px-6 rounded-full text-xs font-semibold"
        >
          {language === 'en' ? 'Open Split Schedule' : 'መርሃግብሩን ክፈት'}
        </button>
      </section>
    );
  }

  if (sessionDone) {
    const totalSets = Object.values(completedSetsById).reduce((a, b) => a + b, 0);
    return (
      <section className="glass-card p-6 text-center flex flex-col items-center animate-fade-in">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center mb-3 accent-glow-ring"
          style={{ backgroundColor: 'var(--app-accent)', color: '#FFF' }}
        >
          <Check className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl font-extrabold">
          {language === 'en' ? 'Session Logged!' : 'ስልጠናው ተመዝግቧል!'}
        </h2>
        <p className="text-xs mt-1.5 max-w-[260px]" style={{ color: 'var(--app-muted)' }}>
          {language === 'en'
            ? `${totalSets} sets completed. Time for dinner at 11:00 LT + 3–4 extra bites!`
            : `${totalSets} ሴቶች ተጠናቀዋል። አሁን እራት እና +3–4 ተጨማሪ ጉርሻ ሰዓት ነው!`}
        </p>
        <button
          type="button"
          onClick={() => {
            setSessionDone(false);
            onExitToSplit();
          }}
          className="mt-5 accent-btn min-h-[46px] px-6 rounded-full text-xs font-semibold"
        >
          {language === 'en' ? 'Back to Split' : 'ወደ መርሃግብር ተመለስ'}
        </button>
      </section>
    );
  }

  const doneSets = completedSetsById[currentEx.id] || 0;
  const activeStepData = tempoSequence[tempoStep] || tempoSequence[0];
  const restMins = Math.floor(restRemaining / 60);
  const restSecs = String(restRemaining % 60).padStart(2, '0');
  const restProgressPct = ((REST_SECONDS - restRemaining) / REST_SECONDS) * 100;

  const handleLogSet = () => {
    const nextDone = Math.min(currentEx.sets, doneSets + 1);
    const updated = { ...completedSetsById, [currentEx.id]: nextDone };
    setCompletedSetsById(updated);
    setTempoRunning(false);
    setTempoStep(0);

    // Check if entire session is completed
    const allSetsDone = exercises.every((e) => (updated[e.id] || 0) >= e.sets);
    if (allSetsDone) {
      let vol = 0;
      let sets = 0;
      exercises.forEach((e) => {
        const s = updated[e.id] || 0;
        const w = state.exerciseProgress[e.id]?.weightKg ?? e.defaultWeightKg;
        const reps = e.minReps || 10;
        vol += Math.max(w, 1) * reps * s;
        sets += s;
      });
      onCompleteWorkout(dayKey, Math.round(vol), sets, exercises.length);
      setSessionDone(true);
      return;
    }

    // Trigger automatic 2:00 (120s) Rest Timer between sets
    setRestRemaining(REST_SECONDS);
    setRestActive(true);
  };

  const handleFinishEarly = () => {
    let vol = 0;
    let sets = 0;
    exercises.forEach((e) => {
      const s = completedSetsById[e.id] || 0;
      const w = state.exerciseProgress[e.id]?.weightKg ?? e.defaultWeightKg;
      vol += Math.max(w, 1) * (e.minReps || 10) * s;
      sets += s;
    });
    if (sets > 0) {
      onCompleteWorkout(dayKey, Math.round(vol), sets, exercises.filter((e) => (completedSetsById[e.id] || 0) > 0).length);
    }
    setSessionDone(true);
  };

  return (
    <div className="flex flex-col gap-3.5 animate-fade-in">
      {/* Player Top Info */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="min-w-0">
          <div className="text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
            {plan.title[language]} ·{' '}
            <span className="tabular-nums font-semibold" style={{ color: 'var(--app-accent)' }}>
              {exIndex + 1}/{exercises.length}
            </span>
          </div>
          <h2 className="font-display text-lg font-extrabold truncate leading-tight">
            {currentEx.name[language]}
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label="Toggle tempo audio chimes"
          className="min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--app-surface-strong)', border: '1px solid var(--app-border)' }}
        >
          {state.soundEnabled ? (
            <Volume2 className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
          ) : (
            <VolumeX className="w-4 h-4" style={{ color: 'var(--app-muted)' }} />
          )}
        </button>
      </div>

      {/* Large Real Exercise GIF / Photo Theater */}
      <ExerciseMediaView
        exercise={currentEx}
        language={language}
        variant="theater"
        showUpload
        customOverride={state.customExerciseOverrides[currentEx.id]}
      />

      {/* Active Safety Cue */}
      <div
        className="px-3.5 py-2.5 rounded-2xl flex items-center gap-2 text-xs font-medium"
        style={{ backgroundColor: 'var(--app-surface-strong)', border: '1px solid var(--app-border)' }}
      >
        <AlertCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--app-accent)' }} />
        <span className="truncate">{currentEx.safetyCue[language]}</span>
      </div>

      {/* 10 kg Max-Scale Upgrade Banner */}
      {maxCapUnlocked && (
        <div
          className="px-3.5 py-2.5 rounded-2xl flex items-center gap-2 text-xs font-semibold accent-glow-ring"
          style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {language === 'en'
              ? '10 kg Max Scale Unlocked · Hyper-Slow 4-2-1 Active'
              : '10 ኪ.ግ ጣሪያ ተከፍቷል · 4-2-1 ዝግታ ሪትም ነቅቷል'}
          </span>
        </div>
      )}

      {/* 2:00 Rest Timer Overlay Card when resting */}
      {restActive || restRemaining > 0 ? (
        <section className="glass-card p-5 text-center">
          <div className="text-xs font-semibold mb-1" style={{ color: 'var(--app-accent)' }}>
            {language === 'en' ? 'Rest Timer · Recover for next set' : 'የእረፍት ሰዓት · ለቀጣዩ ሴት'}
          </div>
          <div className="font-display text-5xl font-extrabold tabular-nums tracking-tight my-1">
            {restMins}:{restSecs}
          </div>
          <div
            className="w-full h-2 rounded-full overflow-hidden my-3"
            style={{ backgroundColor: 'var(--app-surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${restProgressPct}%`, backgroundColor: 'var(--app-accent)' }}
            />
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRestRemaining((r) => r + 30)}
              className="min-h-[42px] px-4 rounded-full text-xs font-semibold"
              style={{ backgroundColor: 'var(--app-surface-muted)' }}
            >
              +30s
            </button>
            <button
              type="button"
              onClick={() => setRestActive((a) => !a)}
              className="min-h-[42px] px-5 rounded-full text-xs font-semibold flex items-center gap-1.5"
              style={{ backgroundColor: 'var(--app-surface-muted)' }}
            >
              {restActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{restActive ? (language === 'en' ? 'Pause' : 'አቁም') : language === 'en' ? 'Resume' : 'ቀጥል'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRestActive(false);
                setRestRemaining(0);
              }}
              className="accent-btn min-h-[42px] px-5 rounded-full text-xs font-semibold flex items-center gap-1"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'Skip' : 'ዝለል'}</span>
            </button>
          </div>
        </section>
      ) : (
        /* Live Tempo Audio Coach Card */
        <section className="glass-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1 p-1 rounded-xl" style={{ backgroundColor: 'var(--app-surface-muted)' }}>
              {(['3-0-1', '4-2-1'] as TempoMode[]).map((mode) => {
                const active = activeTempo === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setManualTempo(mode);
                      setTempoStep(0);
                    }}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-semibold tabular-nums transition-colors"
                    style={
                      active
                        ? { backgroundColor: 'var(--app-surface-solid)', color: 'var(--app-accent)' }
                        : { color: 'var(--app-muted)' }
                    }
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
            <div className="text-xs font-semibold tabular-nums" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'Reps' : 'ድግግሞሽ'}: {repCount}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <div
                className="font-display text-3xl font-extrabold tabular-nums leading-none"
                style={{
                  color:
                    tempoRunning && activeStepData.phase === 'up'
                      ? 'var(--app-accent)'
                      : 'var(--app-text)',
                }}
              >
                {tempoRunning ? activeStepData.label : activeTempo}
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--app-muted)' }}>
                {tempoRunning
                  ? activeStepData.sub
                  : activeTempo === '4-2-1'
                    ? language === 'en'
                      ? '4s down · 2s hold · explode up'
                      : '4 ሰከንድ ታች · 2 ሰከንድ ቆይ · ቶሎ ላይ'
                    : language === 'en'
                      ? '3s down · 0s hold · lift up'
                      : '3 ሰከንድ ታች · ወደ ላይ'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTempoRunning(false);
                  setTempoStep(0);
                  setRepCount(0);
                }}
                aria-label="Reset tempo counter"
                className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'var(--app-surface-muted)' }}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTempoRunning((r) => !r)}
                className="min-h-[48px] px-5 rounded-full accent-btn text-xs font-semibold flex items-center gap-1.5"
              >
                {tempoRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{tempoRunning ? (language === 'en' ? 'Pause' : 'አቁም') : language === 'en' ? 'Start Tempo' : 'ሪትም ጀምር'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Sets / Weight / Reps Metrics Row — mirrors Ref 1 */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="glass-card p-3 text-center">
          <div className="text-[10px] font-medium" style={{ color: 'var(--app-muted)' }}>
            {language === 'en' ? 'Sets' : 'ሴቶች'}
          </div>
          <div className="font-display text-xl font-extrabold tabular-nums mt-0.5">
            {doneSets}/{currentEx.sets}
          </div>
        </div>

        <div className="glass-card p-3 text-center">
          <div className="text-[10px] font-medium" style={{ color: 'var(--app-muted)' }}>
            {language === 'en' ? 'Target' : 'ኢላማ'}
          </div>
          <div className="font-display text-sm font-extrabold tabular-nums mt-1.5">
            {currentEx.repsLabel}
          </div>
        </div>

        <div className="glass-card p-2 text-center flex flex-col items-center justify-center">
          <div className="text-[10px] font-medium flex items-center gap-0.5" style={{ color: 'var(--app-muted)' }}>
            <Scale className="w-2.5 h-2.5" />
            <span>{language === 'en' ? 'Pack' : 'ቦርሳ'}</span>
          </div>
          {currentEx.isBodyweight ? (
            <div className="font-display text-sm font-extrabold tabular-nums mt-1">0 kg</div>
          ) : (
            <div className="flex items-center gap-1 mt-0.5">
              <button
                type="button"
                onClick={() => onAdjustWeight(currentEx.id, -0.5, currentEx.defaultWeightKg)}
                className="w-6 h-6 rounded-lg text-xs font-bold"
                style={{ backgroundColor: 'var(--app-surface-muted)' }}
              >
                −
              </button>
              <span className="font-display text-xs font-extrabold tabular-nums">
                {currentWeight.toFixed(1)}
              </span>
              <button
                type="button"
                onClick={() => onAdjustWeight(currentEx.id, 0.5, currentEx.defaultWeightKg)}
                className="w-6 h-6 rounded-lg text-xs font-bold"
                style={{ backgroundColor: 'var(--app-surface-muted)' }}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Primary Player Controls Bar */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setExIndex((i) => Math.max(0, i - 1))}
          disabled={exIndex === 0}
          aria-label="Previous exercise"
          className="min-h-[52px] min-w-[52px] rounded-full glass-card flex items-center justify-center disabled:opacity-40"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleLogSet}
          className="flex-1 min-h-[52px] rounded-full accent-btn text-sm font-bold flex items-center justify-center gap-2"
        >
          <Check className="w-4 h-4" />
          <span>
            {doneSets >= currentEx.sets
              ? language === 'en'
                ? 'Log Extra Set'
                : 'ተጨማሪ ሴት መዝግብ'
              : language === 'en'
                ? `Complete Set ${doneSets + 1}`
                : `ሴት ${doneSets + 1} አጠናቅቅ`}
          </span>
        </button>

        <button
          type="button"
          onClick={() =>
            exIndex < exercises.length - 1
              ? setExIndex((i) => i + 1)
              : handleFinishEarly()
          }
          aria-label="Next exercise"
          className="min-h-[52px] min-w-[52px] rounded-full glass-card flex items-center justify-center"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
