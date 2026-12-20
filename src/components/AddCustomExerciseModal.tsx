import React, { useRef, useState } from 'react';
import { Dumbbell, Search, Upload, X } from 'lucide-react';
import { WEEKLY_SPLIT } from '../data/program';
import { searchExerciseMediaCatalog } from '../services/exerciseMedia';
import { saveCustomMediaFile } from '../services/storage';
import { DayKey, ExerciseDefinition, ExerciseMediaResult, Language } from '../types';

interface AddCustomExerciseModalProps {
  open: boolean;
  defaultDayKey: DayKey;
  language: Language;
  onClose: () => void;
  onAdd: (
    dayKey: DayKey,
    exercise: ExerciseDefinition,
    mediaOverride?: ExerciseMediaResult
  ) => void;
}

export const AddCustomExerciseModal: React.FC<AddCustomExerciseModalProps> = ({
  open,
  defaultDayKey,
  language,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('');
  const [dayKey, setDayKey] = useState<DayKey>(defaultDayKey);
  const [sets, setSets] = useState(3);
  const [repsLabel, setRepsLabel] = useState('15 min');
  const [weightKg, setWeightKg] = useState(0);
  const [safetyNote, setSafetyNote] = useState('');
  const [gifQuery, setGifQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ExerciseMediaResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<ExerciseMediaResult | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleSearch = async () => {
    const q = gifQuery.trim() || name.trim();
    if (!q) return;
    setSearching(true);
    const results = await searchExerciseMediaCatalog(q);
    setSearchResults(results);
    setSearching(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    setSelectedMedia(null);
    setUploadPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const id = `custom-${Date.now()}`;

    if (uploadedFile) {
      await saveCustomMediaFile(id, uploadedFile);
    }

    const parsedReps = parseInt(repsLabel, 10) || 12;
    const newExercise: ExerciseDefinition = {
      id,
      name: { en: cleanName, am: cleanName },
      muscleGroup: { en: 'Custom Sport', am: 'ብጁ ስፖርት' },
      sets: Math.max(1, sets),
      repsLabel: repsLabel.trim() || '10–15',
      minReps: parsedReps,
      maxReps: parsedReps,
      isBodyweight: weightKg === 0,
      scaleCategory: weightKg === 0 ? 'bodyweight' : 'legs',
      searchQuery: gifQuery.trim() || cleanName,
      fallbackQueries: [cleanName],
      safetyCue: {
        en: safetyNote.trim() || 'Warm up joints & stay hydrated',
        am: safetyNote.trim() || 'ሰውነትዎን ያሙቁ እና ውሃ ይጠጡ',
      },
      formTip: {
        en: 'Custom activity saved locally on your phone.',
        am: 'በስልክዎ ላይ የተቀመጠ የራስዎ ልምምድ።',
      },
      equipmentNote: {
        en: weightKg > 0 ? `Backpack · ${weightKg.toFixed(1)} kg` : 'Bodyweight / Custom',
        am: weightKg > 0 ? `ቦርሳ · ${weightKg.toFixed(1)} ኪ.ግ` : 'ብጁ መሳሪያ',
      },
      defaultWeightKg: weightKg,
      isCustom: true,
    };

    onAdd(dayKey, newExercise, selectedMedia || undefined);
    setName('');
    setSafetyNote('');
    setGifQuery('');
    setSearchResults([]);
    setSelectedMedia(null);
    setUploadedFile(null);
    setUploadPreviewUrl(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[430px] glass-card-strong rounded-t-[30px] rounded-b-none px-5 pt-4 pb-8 animate-sheet-up max-h-[90vh] overflow-y-auto flex flex-col gap-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full mx-auto opacity-25" style={{ backgroundColor: 'var(--app-text)' }} />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">
              {language === 'en' ? 'Add Custom Sport / Exercise' : 'ተጨማሪ ስፖርት ወይም ልምምድ'}
            </h2>
            <p className="text-xs" style={{ color: 'var(--app-muted)' }}>
              {language === 'en' ? 'Football, Boxing, Running, or any home move' : 'እግር ኳስ፣ ቦክስ፣ ሩጫ ወይም ሌላ ልምምድ'}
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

        {/* Name */}
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={language === 'en' ? 'e.g. Shadow Boxing, Football Drills' : 'ምሳሌ፡ ቦክስ፣ እግር ኳስ'}
          className="w-full min-h-[44px] px-3.5 rounded-2xl text-sm outline-none"
          style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
        />

        {/* Day + Sets + Reps */}
        <div className="grid grid-cols-3 gap-2">
          <select
            value={dayKey}
            onChange={(e) => setDayKey(e.target.value as DayKey)}
            className="min-h-[42px] px-2 rounded-xl text-xs font-semibold outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
          >
            {WEEKLY_SPLIT.map((d) => (
              <option key={d.key} value={d.key}>
                {d.shortLabel[language]}
              </option>
            ))}
          </select>

          <input
            type="number"
            min={1}
            max={12}
            value={sets}
            onChange={(e) => setSets(Number(e.target.value))}
            className="min-h-[42px] px-3 rounded-xl text-xs font-semibold tabular-nums outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
            aria-label="Sets"
          />

          <input
            type="text"
            value={repsLabel}
            onChange={(e) => setRepsLabel(e.target.value)}
            placeholder="12–15"
            className="min-h-[42px] px-3 rounded-xl text-xs font-semibold tabular-nums outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
            aria-label="Reps or duration"
          />
        </div>

        {/* Scale weight + Safety note */}
        <div className="grid grid-cols-[120px_1fr] gap-2">
          <input
            type="number"
            step="0.5"
            min="0"
            max="10"
            value={weightKg}
            onChange={(e) => setWeightKg(Math.min(10, Math.max(0, Number(e.target.value))))}
            className="min-h-[42px] px-3 rounded-xl text-xs font-semibold tabular-nums outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
            aria-label="Backpack weight kg"
          />
          <input
            type="text"
            value={safetyNote}
            onChange={(e) => setSafetyNote(e.target.value)}
            placeholder={language === 'en' ? 'Form / safety cue (optional)' : 'የጥንቃቄ ማስታወሻ'}
            className="min-h-[42px] px-3 rounded-xl text-xs outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
          />
        </div>

        {/* GIF Search OR Upload from Gallery */}
        <div className="flex gap-2">
          <input
            type="text"
            value={gifQuery}
            onChange={(e) => setGifQuery(e.target.value)}
            placeholder={language === 'en' ? 'Search GIF (e.g. jump rope, boxing)' : 'GIF ይፈልጉ'}
            className="flex-1 min-h-[42px] px-3 rounded-xl text-xs outline-none"
            style={{ backgroundColor: 'var(--app-surface-muted)', color: 'var(--app-text)' }}
          />
          <button
            type="button"
            onClick={handleSearch}
            className="min-h-[42px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1"
            style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
          >
            <Search className="w-3.5 h-3.5" />
            <span>{searching ? '...' : language === 'en' ? 'Find' : 'ፈልግ'}</span>
          </button>
        </div>

        {searchResults.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
            {searchResults.map((res, idx) => {
              const thumb = res.gifUrl || res.frames?.[0];
              const isSelected = selectedMedia === res;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedMedia(res);
                    setUploadedFile(null);
                    setUploadPreviewUrl(null);
                  }}
                  className="shrink-0 w-20 rounded-xl bg-white p-1 border-2 transition-all"
                  style={{ borderColor: isSelected ? 'var(--app-accent)' : 'transparent' }}
                >
                  {thumb ? (
                    <img src={thumb} alt={res.title || 'GIF'} referrerPolicy="no-referrer" className="w-full h-16 object-contain" />
                  ) : (
                    <div className="w-full h-16 flex items-center justify-center"><Dumbbell className="w-4 h-4 text-slate-300" /></div>
                  )}
                  <div className="text-[9px] text-slate-700 truncate mt-0.5">{res.title}</div>
                </button>
              );
            })}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/mp4,video/webm,.gif"
          className="hidden"
          onChange={handleFileSelect}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
          style={{ backgroundColor: 'var(--app-surface-muted)' }}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>
            {uploadedFile
              ? uploadedFile.name
              : language === 'en'
                ? 'Or Upload Gallery Video / GIF (Offline)'
                : 'ወይም ከጋለሪ ቪዲዮ / GIF ይስቀሉ'}
          </span>
        </button>

        {uploadPreviewUrl && (
          <div className="w-full h-24 rounded-xl bg-white overflow-hidden flex items-center justify-center border border-slate-100">
            {uploadedFile?.type.startsWith('video/') ? (
              <video src={uploadPreviewUrl} autoPlay loop muted playsInline className="h-full object-contain" />
            ) : (
              <img src={uploadPreviewUrl} alt="Upload preview" className="h-full object-contain" />
            )}
          </div>
        )}

        <button
          type="submit"
          className="accent-btn min-h-[48px] w-full rounded-full text-sm font-bold mt-1"
        >
          {language === 'en' ? 'Save to Split' : 'ወደ መርሃግብሩ አክል'}
        </button>
      </form>
    </div>
  );
};
