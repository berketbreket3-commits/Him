import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Smartphone,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THEMES } from '../data/program';
import { AppState, Language, ThemeId } from '../types';
import { exportBackupJson, importBackupJson } from '../services/storage';
import { usePWAInstall } from '../hooks/usePWA';

interface ThemePaletteModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onSelectTheme: (theme: ThemeId) => void;
  onToggleSound: () => void;
  onChangeWeek: (week: number) => void;
  onImportState: (next: AppState) => void;
  language: Language;
}

export const ThemePaletteModal: React.FC<ThemePaletteModalProps> = ({
  open,
  onClose,
  state,
  onSelectTheme,
  onToggleSound,
  onChangeWeek,
  onImportState,
  language,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (!open) return null;

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const restored = await importBackupJson(file);
    if (restored) {
      onImportState(restored);
      setNotice(language === 'en' ? 'Backup restored.' : 'መረጃው ተመልሷል።');
    } else {
      setNotice(language === 'en' ? 'Invalid backup file.' : 'ትክክለኛ ያልሆነ ፋይል።');
    }
    if (fileRef.current) fileRef.current.value = '';
    setTimeout(() => setNotice(null), 2600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] glass-card-strong rounded-t-[30px] rounded-b-none px-5 pt-4 pb-8 animate-sheet-up max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto mb-4 opacity-25" style={{ backgroundColor: 'var(--app-text)' }} />

        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-lg font-bold">
              {language === 'en' ? 'Appearance & Settings' : 'ገጽታ እና ቅንብሮች'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? '6 live liquid glass themes · 100% offline' : '6 ቀጥታ ገጽታዎች · ሙሉ በሙሉ ኦፍላይን'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center"
            style={{ backgroundColor: 'var(--app-surface-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6 Live Themes */}
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          {THEMES.map((t) => {
            const active = state.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTheme(t.id)}
                className="min-h-[54px] p-3 rounded-2xl flex items-center justify-between text-left transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: active ? 'var(--app-accent-soft)' : 'var(--app-surface-muted)',
                  border: active ? `1.5px solid ${t.accent}` : '1.5px solid transparent',
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${t.accent} 0%, ${t.swatchBg} 165%)`,
                      border: '2px solid rgba(255,255,255,0.8)',
                    }}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                  </span>
                  <span className="text-xs font-semibold truncate">{t.name[language]}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* 90-Day Current Week Selector */}
        <div
          className="p-3.5 rounded-2xl mb-3 flex items-center justify-between"
          style={{ backgroundColor: 'var(--app-surface-muted)' }}
        >
          <div>
            <div className="text-xs font-semibold">
              {language === 'en' ? 'Current Training Week' : 'የአሁኑ የስልጠና ሳምንት'}
            </div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--app-muted)' }}>
              {language === 'en'
                ? `Month ${Math.ceil(state.currentWeek / 4)} · Week ${state.currentWeek} of 12`
                : `ወር ${Math.ceil(state.currentWeek / 4)} · ሳምንት ${state.currentWeek} ከ12`}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeWeek(Math.max(1, state.currentWeek - 1))}
              className="w-9 h-9 rounded-xl font-bold text-sm"
              style={{ backgroundColor: 'var(--app-surface-solid)' }}
            >
              −
            </button>
            <span className="w-8 text-center text-sm font-bold tabular-nums">{state.currentWeek}</span>
            <button
              type="button"
              onClick={() => onChangeWeek(Math.min(12, state.currentWeek + 1))}
              className="w-9 h-9 rounded-xl font-bold text-sm"
              style={{ backgroundColor: 'var(--app-surface-solid)' }}
            >
              +
            </button>
          </div>
        </div>

        {/* Sound Coach Toggle */}
        <button
          type="button"
          onClick={onToggleSound}
          className="w-full min-h-[50px] p-3.5 rounded-2xl mb-3 flex items-center justify-between"
          style={{ backgroundColor: 'var(--app-surface-muted)' }}
        >
          <div className="flex items-center gap-2.5">
            {state.soundEnabled ? (
              <Volume2 className="w-4 h-4" style={{ color: 'var(--app-accent)' }} />
            ) : (
              <VolumeX className="w-4 h-4" style={{ color: 'var(--app-muted)' }} />
            )}
            <span className="text-xs font-semibold">
              {language === 'en' ? 'Tempo Audio Chimes' : 'የሪትም ድምጽ አሰልጣኝ'}
            </span>
          </div>
          <span
            className="text-xs font-semibold"
            style={{ color: state.soundEnabled ? 'var(--app-accent)' : 'var(--app-muted)' }}
          >
            {state.soundEnabled ? (language === 'en' ? 'On' : 'በርቷል') : language === 'en' ? 'Off' : 'ጠፍቷል'}
          </span>
        </button>

        {/* JSON Backup Export / Import */}
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() => {
              exportBackupJson(state);
              setNotice(language === 'en' ? 'JSON backup saved.' : 'የመረጃ ቅጂ ተቀምጧል።');
              setTimeout(() => setNotice(null), 2400);
            }}
            className="min-h-[44px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--app-surface-muted)' }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'Export Backup' : 'መረጃ አስቀምጥ'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--app-surface-muted)' }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{language === 'en' ? 'Restore JSON' : 'መረጃ መልስ'}</span>
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImport} />
        </div>

        {/* PWA Home Screen Install */}
        {!isInstalled && (
          <div className="pt-1">
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="w-full min-h-[48px] rounded-2xl accent-btn text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {language === 'en'
                    ? 'Install Haile 90 to Home Screen'
                    : 'Haile 90 ወደ ስክሪንዎ ይጫኑ'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowIosTip((v) => !v)}
                className="w-full min-h-[46px] rounded-2xl text-xs font-semibold flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'var(--app-accent-soft)',
                  color: 'var(--app-accent)',
                }}
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {isIOS
                    ? language === 'en'
                      ? 'Add to iPhone Home Screen'
                      : 'ወደ iPhone ስክሪን ያክሉ'
                    : language === 'en'
                      ? 'Galaxy A16 Chrome Install Guide'
                      : 'በChrome ወደ ስልክዎ መጫኛ መመሪያ'}
                </span>
              </button>
            )}

            {showIosTip && (
              <p
                className="text-[11px] leading-relaxed mt-2 p-3 rounded-xl"
                style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-muted)' }}
              >
                {isIOS
                  ? 'Tap Share in Safari, then choose "Add to Home Screen".'
                  : language === 'en'
                    ? 'In Samsung Galaxy A16 Chrome: tap the ⋮ menu in the top-right corner, then tap "Install app" or "Add to Home screen".'
                    : 'በሳምሰንግ ጋላክሲ A16 Chrome ላይ፡ ከላይ በቀኝ ⋮ ይጫኑ ከዚያም "Install app" ወይም "Add to Home screen" ይምረጡ።'}
              </p>
            )}
          </div>
        )}

        {notice && (
          <div
            className="mt-3 text-center text-xs font-semibold py-2 rounded-xl"
            style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
          >
            {notice}
          </div>
        )}
      </div>
    </div>
  );
};
