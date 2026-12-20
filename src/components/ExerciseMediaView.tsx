import React, { useEffect, useRef, useState } from 'react';
import { Dumbbell, Pause, Play, RotateCcw, Upload } from 'lucide-react';
import { ExerciseDefinition, ExerciseMediaResult, Language } from '../types';
import { clearExerciseMemoryCache, resolveExerciseMedia } from '../services/exerciseMedia';
import { deleteCustomMediaRecord, saveCustomMediaFile } from '../services/storage';

interface ExerciseMediaViewProps {
  exercise: ExerciseDefinition;
  language: Language;
  customOverride?: ExerciseMediaResult;
  variant?: 'thumb' | 'card' | 'theater';
  showUpload?: boolean;
  onMediaUpdated?: () => void;
}

export const ExerciseMediaView: React.FC<ExerciseMediaViewProps> = ({
  exercise,
  language,
  customOverride,
  variant = 'card',
  showUpload = false,
  onMediaUpdated,
}) => {
  const [media, setMedia] = useState<ExerciseMediaResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setImgError(false);
    setFrameIndex(0);

    resolveExerciseMedia(exercise, customOverride).then((res) => {
      if (!active) return;
      setMedia(res);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [exercise, customOverride, refreshTick]);

  // Animate between GitHub start & peak posture photos (0.jpg <-> 1.jpg)
  useEffect(() => {
    if (!media || media.source !== 'github' || !media.frames || media.frames.length < 2 || !isPlaying) {
      return;
    }
    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % media.frames!.length);
    }, 950);
    return () => clearInterval(interval);
  }, [media, isPlaying]);

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await saveCustomMediaFile(exercise.id, file);
    clearExerciseMemoryCache(exercise.id);
    setRefreshTick((t) => t + 1);
    onMediaUpdated?.();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleResetCustom = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteCustomMediaRecord(exercise.id);
    clearExerciseMemoryCache(exercise.id);
    setRefreshTick((t) => t + 1);
    onMediaUpdated?.();
  };

  const currentImgUrl =
    media?.source === 'github' && media.frames?.length
      ? media.frames[frameIndex % media.frames.length]
      : media?.gifUrl;

  const containerClasses =
    variant === 'thumb'
      ? 'w-16 h-16 rounded-2xl bg-white shadow-sm overflow-hidden shrink-0 relative border border-slate-100'
      : variant === 'theater'
        ? 'w-full h-72 rounded-[26px] bg-white shadow-sm overflow-hidden relative border border-slate-100/90'
        : 'w-20 h-20 rounded-2xl bg-white shadow-sm overflow-hidden shrink-0 relative border border-slate-100';

  const hasValidVisual = !loading && media && media.source !== 'none' && currentImgUrl && !imgError;

  return (
    <div className="flex flex-col gap-2">
      <div className={containerClasses}>
        {loading && (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 animate-pulse">
            <Dumbbell className="w-5 h-5 text-slate-300" />
          </div>
        )}

        {!loading && hasValidVisual && media.isVideo && (
          <video
            src={currentImgUrl}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-contain bg-white"
            onError={() => setImgError(true)}
          />
        )}

        {!loading && hasValidVisual && !media.isVideo && (
          <img
            src={currentImgUrl}
            alt={exercise.name[language]}
            referrerPolicy="no-referrer"
            loading={variant === 'theater' ? 'eager' : 'lazy'}
            className={`w-full h-full object-contain bg-white transition-opacity duration-200 ${
              variant === 'theater' ? 'p-2' : 'p-1'
            }`}
            onError={() => setImgError(true)}
          />
        )}

        {!loading && !hasValidVisual && (
          <div className="w-full h-full flex flex-col items-center justify-center p-2 text-center bg-gradient-to-br from-slate-50 via-white to-slate-100">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center mb-1"
              style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent)' }}
            >
              <Dumbbell className="w-4 h-4" />
            </div>
            {variant === 'theater' && (
              <>
                <span className="text-sm font-semibold text-slate-800 leading-tight">
                  {exercise.name[language]}
                </span>
                <span className="text-xs text-slate-500 mt-1 max-w-[220px]">
                  {language === 'en'
                    ? 'Offline preview — upload a GIF or video from Gallery to store permanently.'
                    : 'ኦፍላይን — ከጋለሪ GIF ወይም ቪዲዮ በማስገባት በቋሚነት ያስቀምጡ።'}
                </span>
              </>
            )}
          </div>
        )}

        {/* GitHub 0.jpg <-> 1.jpg Play/Pause toggle */}
        {hasValidVisual &&
          media.source === 'github' &&
          media.frames &&
          media.frames.length > 1 &&
          variant === 'theater' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsPlaying((p) => !p);
              }}
              aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
              className="absolute bottom-3 left-3 min-h-[40px] px-3 rounded-full bg-slate-900/80 text-white backdrop-blur-md text-xs font-medium flex items-center gap-1.5 shadow-sm"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="tabular-nums">
                {frameIndex + 1}/{media.frames.length}
              </span>
            </button>
          )}

        {/* Subtle source label inside theater frame */}
        {variant === 'theater' && hasValidVisual && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-slate-600 text-[11px] font-medium shadow-sm backdrop-blur-sm">
            {media.source === 'custom'
              ? language === 'en'
                ? 'Custom Media'
                : 'የራስዎ ሚዲያ'
              : media.source === 'exercisedb'
                ? 'Animated GIF'
                : language === 'en'
                  ? 'Form Photos'
                  : 'የአቋም ፎቶዎች'}
          </div>
        )}
      </div>

      {showUpload && (
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm,.gif"
            className="hidden"
            onChange={handleUploadChange}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="flex-1 min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            style={{
              backgroundColor: 'var(--app-surface-muted)',
              color: 'var(--app-text)',
            }}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>
              {language === 'en' ? 'Upload Custom GIF / Video' : 'የራስዎን GIF / ቪዲዮ ይስቀሉ'}
            </span>
          </button>

          {media?.source === 'custom' && (
            <button
              type="button"
              onClick={handleResetCustom}
              aria-label="Reset custom media"
              className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors"
              style={{
                backgroundColor: 'var(--app-surface-muted)',
                color: 'var(--app-muted)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
