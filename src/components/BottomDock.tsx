import React from 'react';
import { CalendarDays, Flame, Home, Play, TrendingUp } from 'lucide-react';
import { Language, TabId } from '../types';

interface BottomDockProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  language: Language;
}

const ITEMS: Array<{
  id: TabId;
  label: { en: string; am: string };
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: { en: 'Home', am: 'መነሻ' }, Icon: Home },
  { id: 'split', label: { en: 'Split', am: 'መርሃግብር' }, Icon: CalendarDays },
  { id: 'train', label: { en: 'Train', am: 'ስልጠና' }, Icon: Play },
  { id: 'progress', label: { en: 'Progress', am: 'እድገት' }, Icon: TrendingUp },
  { id: 'fuel', label: { en: 'Fuel', am: 'ምግብ' }, Icon: Flame },
];

export const BottomDock: React.FC<BottomDockProps> = ({ activeTab, onSelect, language }) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[406px] glass-dock rounded-[30px] px-2 py-1.5"
    >
      <div className="grid grid-cols-5 items-center gap-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const isTrain = id === 'train';

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 transition-all duration-150 whitespace-nowrap ${
                isTrain && isActive
                  ? 'accent-btn'
                  : isActive
                    ? 'font-semibold'
                    : 'opacity-70 hover:opacity-100'
              }`}
              style={
                !isTrain && isActive
                  ? {
                      backgroundColor: 'var(--app-accent-soft)',
                      color: 'var(--app-accent)',
                    }
                  : !isActive
                    ? { color: 'var(--app-muted)' }
                    : undefined
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[10px] leading-tight tracking-tight truncate max-w-[66px]">
                {label[language]}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
