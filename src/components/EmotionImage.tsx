import { useState } from 'react';
import { Smile, Frown, AlertCircle, Flame, Moon } from 'lucide-react';
import type { EmotionId, EmotionItem } from '../data/emotions';

interface EmotionImageProps {
  emotion: EmotionItem;
  className?: string;
  hideWordFromAlt?: boolean;
}

function EmotionFallbackIcon({ id }: { id: EmotionId }) {
  switch (id) {
    case 'happy':
      return <Smile className="w-16 h-16 text-amber-600" />;
    case 'sad':
      return <Frown className="w-16 h-16 text-sky-600" />;
    case 'scared':
      return <AlertCircle className="w-16 h-16 text-indigo-600" />;
    case 'angry':
      return <Flame className="w-16 h-16 text-rose-600" />;
    case 'sleepy':
      return <Moon className="w-16 h-16 text-teal-600" />;
  }
}

export function EmotionImage({
  emotion,
  className = '',
  hideWordFromAlt = false,
}: EmotionImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 ${emotion.accentBgClass} ${className}`}
      >
        <EmotionFallbackIcon id={emotion.id} />
        <span className={`text-lg font-semibold ${emotion.accentTextClass}`}>
          {hideWordFromAlt ? 'Guess the emotion' : emotion.word}
        </span>
      </div>
    );
  }

  return (
    <img
      src={emotion.imageUrl}
      alt={hideWordFromAlt ? 'Child showing an emotion expression' : `Child feeling ${emotion.word}`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`object-cover select-none ${className}`}
      draggable={false}
    />
  );
}
