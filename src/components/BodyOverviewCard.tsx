import React from 'react';
import { AlertCircle } from 'lucide-react';
import { HAILE_PROFILE } from '../data/program';
import { DayPlan, Language } from '../types';

interface BodyOverviewCardProps {
  dayPlan: DayPlan;
  currentWeightKg: number;
  language: Language;
  safetyHighlight?: string;
}

export const BodyOverviewCard: React.FC<BodyOverviewCardProps> = ({
  dayPlan,
  currentWeightKg,
  language,
  safetyHighlight,
}) => {
  const imageSrc =
    dayPlan.focus === 'upper'
      ? HAILE_PROFILE.anatomyUpperUrl
      : dayPlan.focus === 'lower'
        ? HAILE_PROFILE.anatomyLowerUrl
        : HAILE_PROFILE.anatomyRecoveryUrl;

  const focusLabel =
    dayPlan.focus === 'upper'
      ? language === 'en'
        ? 'Upper Focus'
        : 'የላይኛው አካል'
      : dayPlan.focus === 'lower'
        ? language === 'en'
          ? 'Lower Focus'
          : 'የታችኛው አካል'
        : language === 'en'
          ? 'Recovery'
          : 'እረፍት እና ግንባታ';

  return (
    <section className="glass-card p-4 overflow-hidden relative">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
            {language === 'en' ? '3D Body Target' : 'የዛሬው የሰውነት ትኩረት'}
          </span>
          <h3 className="font-display text-base font-bold leading-tight">{focusLabel}</h3>
        </div>
        <span
          className="text-xs font-semibold"
          style={{ color: 'var(--app-accent)' }}
        >
          {dayPlan.label[language]}
        </span>
      </div>

      {/* 3D Anatomical Figure with floating frosted stat callouts */}
      <div className="relative w-full h-[250px] rounded-[22px] bg-white overflow-hidden">
        <img
          src={imageSrc}
          alt={focusLabel}
          className={`w-full h-full object-contain transition-transform duration-300 ${
            dayPlan.focus === 'upper' ? 'object-top scale-[1.06]' : 'object-center scale-[1.02]'
          }`}
        />
        {/* Clean soft alabaster bottom fade so the anatomical focal point is shoulders/legs/core */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/75 to-transparent" />

        {/* Floating Stat Callout — Height */}
        <div className="absolute top-4 left-3 px-2.5 py-1.5 rounded-xl bg-white/88 backdrop-blur-md shadow-sm border border-slate-100">
          <div className="text-[10px] text-slate-500 leading-none">
            {language === 'en' ? 'Height' : 'ቁመት'}
          </div>
          <div className="font-display text-xs font-bold text-slate-900 tabular-nums mt-0.5">
            {HAILE_PROFILE.heightCm} cm
          </div>
        </div>

        {/* Floating Stat Callout — Weight Goal */}
        <div className="absolute top-14 right-3 px-2.5 py-1.5 rounded-xl bg-white/88 backdrop-blur-md shadow-sm border border-slate-100">
          <div className="text-[10px] text-slate-500 leading-none">
            {language === 'en' ? 'Weight Goal' : 'የክብደት ግብ'}
          </div>
          <div className="font-display text-xs font-bold text-slate-900 tabular-nums mt-0.5">
            {currentWeightKg.toFixed(1)} → {HAILE_PROFILE.goalWeightKg} kg
          </div>
        </div>

        {/* Floating Stat Callout — Max Scale */}
        <div className="absolute bottom-3 left-3 px-2.5 py-1.5 rounded-xl bg-white/92 backdrop-blur-md shadow-sm border border-slate-100">
          <div className="text-[10px] text-slate-500 leading-none">
            {language === 'en' ? 'Equipment' : 'መሳሪያ'}
          </div>
          <div className="font-display text-xs font-bold tabular-nums mt-0.5" style={{ color: 'var(--app-accent)' }}>
            10 kg {language === 'en' ? 'Max Scale' : 'ሚዛን'}
          </div>
        </div>

        {/* Active muscle summary bottom-right */}
        <div className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-xl bg-white/92 backdrop-blur-md shadow-sm border border-slate-100 text-right max-w-[170px]">
          <div className="text-[10px] text-slate-500 leading-none">
            {language === 'en' ? 'Active' : 'ንቁ ጡንቻዎች'}
          </div>
          <div className="text-[11px] font-semibold text-slate-900 truncate mt-0.5">
            {dayPlan.activeMuscles.map((m) => m[language]).join(' · ')}
          </div>
        </div>
      </div>

      {/* Form Safety Warning Bar */}
      <div
        className="mt-3 px-3 py-2.5 rounded-2xl flex items-start gap-2 text-xs leading-snug"
        style={{ backgroundColor: 'var(--app-surface-muted)' }}
      >
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--app-accent)' }} />
        <span style={{ color: 'var(--app-text)' }}>
          {safetyHighlight ||
            (dayPlan.isRest
              ? dayPlan.recoveryNote?.[language]
              : dayPlan.exercises.map((e) => e.safetyCue[language]).slice(0, 2).join(' · '))}
        </span>
      </div>
    </section>
  );
};
