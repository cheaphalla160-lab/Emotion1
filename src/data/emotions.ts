export type EmotionId = 'happy' | 'sad' | 'scared' | 'angry' | 'sleepy';

export interface EmotionItem {
  id: EmotionId;
  word: string;
  sentence: string;
  chineseMeaning: string;
  imageUrl: string;
  accentTextClass: string;
  accentBgClass: string;
  accentBorderClass: string;
  ringStrokeColor: string;
  stageTintClass: string;
}

export const EMOTIONS: EmotionItem[] = [
  {
    id: 'happy',
    word: 'happy',
    sentence: "I'm happy.",
    chineseMeaning: '开心的',
    imageUrl: '/src/assets/images/emotion_happy_1797244688704.jpg',
    accentTextClass: 'text-amber-700',
    accentBgClass: 'bg-amber-50',
    accentBorderClass: 'border-amber-200',
    ringStrokeColor: '#d97706',
    stageTintClass: 'bg-amber-50/40',
  },
  {
    id: 'sad',
    word: 'sad',
    sentence: "I'm sad.",
    chineseMeaning: '难过的',
    imageUrl: '/src/assets/images/emotion_sad_1797244688703.jpg',
    accentTextClass: 'text-sky-700',
    accentBgClass: 'bg-sky-50',
    accentBorderClass: 'border-sky-200',
    ringStrokeColor: '#0284c7',
    stageTintClass: 'bg-sky-50/40',
  },
  {
    id: 'scared',
    word: 'scared',
    sentence: "I'm scared.",
    chineseMeaning: '害怕的',
    imageUrl: '/src/assets/images/emotion_scared_1797244688881.jpg',
    accentTextClass: 'text-indigo-700',
    accentBgClass: 'bg-indigo-50',
    accentBorderClass: 'border-indigo-200',
    ringStrokeColor: '#4f46e5',
    stageTintClass: 'bg-indigo-50/40',
  },
  {
    id: 'angry',
    word: 'angry',
    sentence: "I'm angry.",
    chineseMeaning: '生气的',
    imageUrl: '/src/assets/images/emotion_angry_1797244688259.jpg',
    accentTextClass: 'text-rose-700',
    accentBgClass: 'bg-rose-50',
    accentBorderClass: 'border-rose-200',
    ringStrokeColor: '#e11d48',
    stageTintClass: 'bg-rose-50/40',
  },
  {
    id: 'sleepy',
    word: 'sleepy',
    sentence: "I'm sleepy.",
    chineseMeaning: '困倦的',
    imageUrl: '/src/assets/images/emotion_sleepy_1797244689245.jpg',
    accentTextClass: 'text-teal-700',
    accentBgClass: 'bg-teal-50',
    accentBorderClass: 'border-teal-200',
    ringStrokeColor: '#0d9488',
    stageTintClass: 'bg-teal-50/40',
  },
];

export const EMOTION_MAP: Record<EmotionId, EmotionItem> = EMOTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EmotionId, EmotionItem>
);

export interface QuizQuestion {
  index: number;
  emotionId: EmotionId;
}

/**
 * Generates a balanced, randomized sequence of emotions using a shuffled-bag
 * algorithm so all 5 emotions appear evenly across the 3-5 minute video
 * without immediate back-to-back repeats.
 */
export function generateBalancedQuizSequence(totalQuestions: number): QuizQuestion[] {
  const result: QuizQuestion[] = [];
  let lastId: EmotionId | null = null;

  while (result.length < totalQuestions) {
    const bag: EmotionId[] = EMOTIONS.map((e) => e.id);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }

    if (lastId !== null && bag[0] === lastId && bag.length > 1) {
      const swapIdx = 1 + Math.floor(Math.random() * (bag.length - 1));
      [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
    }

    for (const emotionId of bag) {
      if (result.length >= totalQuestions) break;
      result.push({
        index: result.length,
        emotionId,
      });
      lastId = emotionId;
    }
  }

  return result;
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
