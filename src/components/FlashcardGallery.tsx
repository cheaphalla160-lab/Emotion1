import { Volume2 } from 'lucide-react';
import { EMOTIONS, type EmotionItem } from '../data/emotions';
import { EmotionImage } from './EmotionImage';

interface FlashcardGalleryProps {
  onSpeakCard: (emotion: EmotionItem) => void;
}

export function FlashcardGallery({ onSpeakCard }: FlashcardGalleryProps) {
  return (
    <section id="flashcards" className="space-y-4 pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            五个固定情绪图卡（热身带读）
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            每个情绪单词始终绑定同一张专属插画不变，帮助低年级孩子建立稳定的视觉记忆。点击卡片可领读例句。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {EMOTIONS.map((emotion) => (
          <button
            key={emotion.id}
            type="button"
            onClick={() => onSpeakCard(emotion)}
            className="group flex flex-col text-left rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <div className="w-full aspect-[4/3] overflow-hidden bg-slate-50 border-b border-slate-100">
              <EmotionImage
                emotion={emotion}
                className="w-full h-full group-hover:scale-[1.02] transition-transform duration-200"
              />
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 w-full">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-lg font-bold capitalize ${emotion.accentTextClass}`}>
                    {emotion.word}
                  </span>
                  <Volume2 className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors shrink-0" />
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-0.5">
                  {emotion.sentence}
                </p>
              </div>
              <span className="text-xs text-slate-500">{emotion.chineseMeaning}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
