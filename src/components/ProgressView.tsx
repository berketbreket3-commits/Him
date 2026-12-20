import React, { useMemo, useState } from 'react';
import { Award, Plus, Scale, TrendingUp } from 'lucide-react';
import {
  HAILE_PROFILE,
  SCALE_PROGRESSION_MATRIX,
  WEEKLY_SPLIT,
} from '../data/program';
import { AppState, Language } from '../types';

interface ProgressViewProps {
  state: AppState;
  currentWeightKg: number;
  language: Language;
  onLogWeight: (weightKg: number) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  state,
  currentWeightKg,
  language,
  onLogWeight,
}) => {
  const [draftWeight, setDraftWeight] = useState<number>(currentWeightKg);
  const [savedFlag, setSavedFlag] = useState(false);

  const activeMonth = Math.ceil(state.currentWeek / 4);
  const weekLogs = state.sessionLogs.slice(-7);
  const totalVolume = weekLogs.reduce((acc, s) => acc + s.totalVolumeKg, 0);
  const totalSessions = state.sessionLogs.length;
  const weightGain = currentWeightKg - HAILE_PROFILE.startWeightKg;
  const goalPct = Math.min(
    100,
    Math.max(
      0,
      ((currentWeightKg - HAILE_PROFILE.startWeightKg) /
        (HAILE_PROFILE.goalWeightKg - HAILE_PROFILE.startWeightKg)) *
        100
    )
  );

  const hasMaxScale = Object.values(state.exerciseProgress).some((e) => e.weightKg >= 10.0);

  // Weekly Review smooth bezier curve data (Mon -> Sun)
  const curvePoints = useMemo(() => {
    const orderedKeys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const volumesByDay = orderedKeys.map((key) => {
      const match = state.sessionLogs.filter((s) => s.dayKey === key);
      const vol = match.reduce((a, b) => a + b.totalVolumeKg, 0);
      return vol;
    });
    const maxVol = Math.max(400, ...volumesByDay);
    const width = 300;
    const height = 104;
    const padX = 14;
    const padY = 14;
    return volumesByDay.map((v, i) => {
      const x = padX + (i / 6) * (width - padX * 2);
      const y = height - padY - (v / maxVol) * (height - padY * 2);
      return { x, y, v, label: WEEKLY_SPLIT.find((d) => d.key === orderedKeys[i])?.shortLabel[language] || '' };
    });
  }, [state.sessionLogs, language]);

  const smoothPath = useMemo(() => {
    if (curvePoints.length < 2) return '';
    let d = `M ${curvePoints[0].x} ${curvePoints[0].y}`;
    for (let i = 0; i < curvePoints.length - 1; i++) {
      const p0 = curvePoints[i];
      const p1 = curvePoints[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  }, [curvePoints]);

  const peakPoint = useMemo(() => {
    return curvePoints.reduce((best, p) => (p.v > best.v ? p : best), curvePoints[0]);
  }, [curvePoints]);

  const handleSaveWeight = () => {
    onLogWeight(Math.round(draftWeight * 10) / 10);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const trophies = [
    {
      id: 'first-session',
      title: { en: 'First Week', am: 'የመጀመሪያ ሳምንት' },
      desc: { en: '4+ logged sessions', am: '4+ ስልጠናዎች' },
      unlocked: totalSessions >= 4,
    },
    {
      id: 'first-gain',
      title: { en: '+0.5 kg Gain', am: '+0.5 ኪ.ግ እድገት' },
      desc: { en: 'Pass 50.5 kg', am: 'ከ50.5 ኪ.ግ በላይ' },
      unlocked: currentWeightKg >= 50.5,
    },
    {
      id: 'streak-5',
      title: { en: 'Consistency', am: 'ቀጣይነት' },
      desc: { en: '4-day streak active', am: 'የ4 ቀን ተከታታይነት' },
      unlocked: state.activeStreak >= 4,
    },
    {
      id: 'max-10kg',
      title: { en: '10 kg Unlocked', am: '10 ኪ.ግ ጣሪያ' },
      desc: { en: '4-2-1 Tempo unlocked', am: '4-2-1 ዝግታ ሪትም' },
      unlocked: hasMaxScale,
    },
  ];

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Dribbble Weekly Review Curve Chart — mirrors Ref 2 */}
      <section className="glass-card p-5">
        <div className="flex items-start justify-between mb-3">
          <div>
            <div className="text-[11px] font-medium" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'Weekly Review' : 'ሳምንታዊ ግምገማ'}
            </div>
            <h2 className="font-display text-xl font-extrabold tabular-nums">
              {totalVolume.toLocaleString()}{' '}
              <span className="text-xs font-medium" style={{ color: 'var(--app-muted)' }}>
                kg volume
              </span>
            </h2>
          </div>
          <span
            className="text-xs font-semibold tabular-nums"
            style={{ color: 'var(--app-accent)' }}
          >
            {language === 'en' ? `Week ${state.currentWeek}/12` : `ሳምንት ${state.currentWeek}/12`}
          </span>
        </div>

        <svg viewBox="0 0 300 118" className="w-full h-32 overflow-visible" role="img" aria-label="Weekly training volume curve">
          <defs>
            <linearGradient id="curveAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--app-accent)" stopOpacity="0.24" />
              <stop offset="100%" stopColor="var(--app-accent)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Highlight band behind peak day */}
          {peakPoint && (
            <rect
              x={peakPoint.x - 14}
              y={8}
              width={28}
              height={94}
              rx={10}
              fill="var(--app-accent-soft)"
            />
          )}

          {/* Area fill */}
          {smoothPath && (
            <path
              d={`${smoothPath} L ${curvePoints[curvePoints.length - 1].x} 102 L ${curvePoints[0].x} 102 Z`}
              fill="url(#curveAreaGrad)"
            />
          )}

          {/* Main smooth bezier line */}
          <path
            d={smoothPath}
            fill="none"
            stroke="var(--app-accent)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Peak dot */}
          {peakPoint && (
            <>
              <circle cx={peakPoint.x} cy={peakPoint.y} r="7.5" fill="var(--app-accent)" opacity="0.22" />
              <circle cx={peakPoint.x} cy={peakPoint.y} r="4.5" fill="var(--app-accent)" stroke="#FFFFFF" strokeWidth="2" />
            </>
          )}

          {/* Weekday labels */}
          {curvePoints.map((p, idx) => (
            <text
              key={idx}
              x={p.x}
              y={114}
              textAnchor="middle"
              fontSize="10"
              fontWeight={p === peakPoint ? '700' : '500'}
              fill={p === peakPoint ? 'var(--app-accent)' : 'var(--app-muted)'}
            >
              {p.label.slice(0, language === 'en' ? 1 : 2)}
            </text>
          ))}
        </svg>
      </section>

      {/* Body Weight Tracker (50.0 kg -> 56.0 kg) */}
      <section className="glass-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
            <h3 className="font-display text-sm font-bold">
              {language === 'en' ? 'Body Weight Tracker' : 'የሰውነት ክብደት መከታተያ'}
            </h3>
          </div>
          <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--app-accent)' }}>
            {weightGain >= 0 ? `+${weightGain.toFixed(1)}` : weightGain.toFixed(1)} kg
          </span>
        </div>

        <div className="flex items-baseline justify-between mb-2">
          <div className="font-display text-3xl font-extrabold tabular-nums">
            {currentWeightKg.toFixed(1)}
            <span className="text-xs font-medium ml-1" style={{ color: 'var(--app-muted)' }}>
              kg
            </span>
          </div>
          <div className="text-xs tabular-nums" style={{ color: 'var(--app-muted)' }}>
            50.0 → 56.0 kg ({Math.round(goalPct)}%)
          </div>
        </div>

        <div
          className="w-full h-2.5 rounded-full overflow-hidden mb-4"
          style={{ backgroundColor: 'var(--app-surface-muted)' }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, goalPct)}%`, backgroundColor: 'var(--app-accent)' }}
          />
        </div>

        {/* Inline Weight Stepper Logger */}
        <div className="flex items-center gap-2">
          <div
            className="flex-1 min-h-[44px] px-2 rounded-2xl flex items-center justify-between"
            style={{ backgroundColor: 'var(--app-surface-muted)' }}
          >
            <button
              type="button"
              onClick={() => setDraftWeight((w) => Math.max(40, Math.round((w - 0.1) * 10) / 10))}
              className="w-9 h-9 rounded-xl font-bold text-base"
              style={{ backgroundColor: 'var(--app-surface-solid)' }}
            >
              −
            </button>
            <span className="font-display text-sm font-bold tabular-nums">
              {draftWeight.toFixed(1)} kg
            </span>
            <button
              type="button"
              onClick={() => setDraftWeight((w) => Math.min(90, Math.round((w + 0.1) * 10) / 10))}
              className="w-9 h-9 rounded-xl font-bold text-base"
              style={{ backgroundColor: 'var(--app-surface-solid)' }}
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={handleSaveWeight}
            className="accent-btn min-h-[44px] px-4 rounded-2xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savedFlag ? (language === 'en' ? 'Saved' : 'ተቀምጧል') : language === 'en' ? 'Log' : 'መዝግብ'}</span>
          </button>
        </div>

        {/* Mini recent weight history */}
        <div className="mt-3 pt-3 border-t flex items-center justify-between gap-2 overflow-x-auto scrollbar-none" style={{ borderColor: 'var(--app-hairline)' }}>
          {state.weightLogs.slice(-5).map((entry, idx) => (
            <div key={`${entry.date}-${idx}`} className="text-center shrink-0 min-w-[54px]">
              <div className="font-display text-xs font-bold tabular-nums">
                {entry.weightKg.toFixed(1)}
              </div>
              <div className="text-[10px] tabular-nums" style={{ color: 'var(--app-muted)' }}>
                {entry.date.slice(5)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12-Week Scale Progression Matrix (Month 1 -> Month 2 -> Month 3) */}
      <section className="glass-card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
            <h3 className="font-display text-sm font-bold">
              {language === 'en' ? '12-Week 10 kg Scale Roadmap' : 'የ12 ሳምንት 10 ኪ.ግ ሚዛን ዕቅድ'}
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-[1.35fr_1fr_1fr_1fr] gap-1.5 text-[10px] font-semibold pb-2 border-b" style={{ borderColor: 'var(--app-hairline)', color: 'var(--app-muted)' }}>
          <span>{language === 'en' ? 'Pattern' : 'ልምምድ'}</span>
          <span className="text-center" style={{ color: activeMonth === 1 ? 'var(--app-accent)' : undefined }}>
            {language === 'en' ? 'Mo 1' : 'ወር 1'}
          </span>
          <span className="text-center" style={{ color: activeMonth === 2 ? 'var(--app-accent)' : undefined }}>
            {language === 'en' ? 'Mo 2' : 'ወር 2'}
          </span>
          <span className="text-center" style={{ color: activeMonth === 3 ? 'var(--app-accent)' : undefined }}>
            {language === 'en' ? 'Mo 3' : 'ወር 3'}
          </span>
        </div>

        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--app-hairline)' }}>
          {SCALE_PROGRESSION_MATRIX.map((row) => (
            <div
              key={row.id}
              className="grid grid-cols-[1.35fr_1fr_1fr_1fr] gap-1.5 py-2.5 items-center text-[11px]"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{row.label[language]}</div>
              </div>
              <span
                className={`text-center tabular-nums rounded-lg py-1 ${activeMonth === 1 ? 'font-bold' : ''}`}
                style={
                  activeMonth === 1
                    ? { backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }
                    : { color: 'var(--app-muted)' }
                }
              >
                {row.month1}
              </span>
              <span
                className={`text-center tabular-nums rounded-lg py-1 ${activeMonth === 2 ? 'font-bold' : ''}`}
                style={
                  activeMonth === 2
                    ? { backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }
                    : { color: 'var(--app-muted)' }
                }
              >
                {row.month2}
              </span>
              <span
                className={`text-center tabular-nums rounded-lg py-1 ${activeMonth === 3 ? 'font-bold' : ''}`}
                style={
                  activeMonth === 3
                    ? { backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }
                    : { color: 'var(--app-muted)' }
                }
              >
                {row.month3}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 3D Trophy Badges */}
      <section className="glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
          <h3 className="font-display text-sm font-bold">
            {language === 'en' ? 'Milestones & Trophies' : 'ስኬቶች እና ዋንጫዎች'}
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {trophies.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-2xl flex items-center gap-2.5"
              style={{
                backgroundColor: t.unlocked ? 'var(--app-accent-soft)' : 'var(--app-surface-muted)',
                opacity: t.unlocked ? 1 : 0.62,
              }}
            >
              <div
                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center shadow-sm"
                style={{
                  background: t.unlocked
                    ? 'linear-gradient(135deg, var(--app-accent) 0%, #FFB020 120%)'
                    : 'var(--app-surface-solid)',
                  color: t.unlocked ? '#FFFFFF' : 'var(--app-muted)',
                }}
              >
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{t.title[language]}</div>
                <div className="text-[10px] truncate" style={{ color: 'var(--app-muted)' }}>
                  {t.desc[language]}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
