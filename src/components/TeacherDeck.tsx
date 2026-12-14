import { useState } from 'react';
import { Shuffle, Volume2, VolumeX, Eye, EyeOff, Bell, BellOff, PlayCircle } from 'lucide-react';
import { EMOTION_MAP, formatClock, type QuizQuestion } from '../data/emotions';

interface TeacherDeckProps {
  targetMinutes: 3 | 4 | 5;
  onChangeTargetMinutes: (mins: 3 | 4 | 5) => void;
  thinkingSeconds: number;
  onChangeThinkingSeconds: (secs: number) => void;
  revealSeconds: number;
  onChangeRevealSeconds: (secs: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  soundEffectsEnabled: boolean;
  onToggleSoundEffects: () => void;
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  showChineseHint: boolean;
  onToggleChineseHint: () => void;
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  totalDurationSeconds: number;
  onReshuffle: () => void;
  onJumpToQuestion: (index: number) => void;
  onTestAudio: () => void;
}

export function TeacherDeck({
  targetMinutes,
  onChangeTargetMinutes,
  thinkingSeconds,
  onChangeThinkingSeconds,
  revealSeconds,
  onChangeRevealSeconds,
  voiceEnabled,
  onToggleVoice,
  soundEffectsEnabled,
  onToggleSoundEffects,
  speechRate,
  onChangeSpeechRate,
  showChineseHint,
  onToggleChineseHint,
  questions,
  currentQuestionIndex,
  totalDurationSeconds,
  onReshuffle,
  onJumpToQuestion,
  onTestAudio,
}: TeacherDeckProps) {
  const [maskAnswers, setMaskAnswers] = useState(true);

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 space-y-6 shadow-xs">
      {/* Section 1: 3-5 Minute Duration Control */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">课堂视频设置</h2>
          <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
            共 {questions.length} 题 · {formatClock(totalDurationSeconds)}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-600">
            视频总时长（随机题库 3–5 分钟）
          </label>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100">
            {([3, 4, 5] as const).map((mins) => {
              const active = targetMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onChangeTargetMinutes(mins)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mins} 分钟
                </button>
              );
            })}
          </div>
        </div>

        {/* Thinking Countdown Slider (Default 10s) */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="thinking-seconds-slider" className="font-medium text-slate-600">
              出图思考倒计时
            </label>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {thinkingSeconds} 秒 {thinkingSeconds === 10 ? '(推荐默认)' : ''}
            </span>
          </div>
          <input
            id="thinking-seconds-slider"
            type="range"
            min={5}
            max={15}
            step={1}
            value={thinkingSeconds}
            onChange={(e) => onChangeThinkingSeconds(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>

        {/* Answer Reveal Duration Slider (Default 5s) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="reveal-seconds-slider" className="font-medium text-slate-600">
              答案跟读展示时间
            </label>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {revealSeconds} 秒
            </span>
          </div>
          <input
            id="reveal-seconds-slider"
            type="range"
            min={3}
            max={8}
            step={1}
            value={revealSeconds}
            onChange={(e) => onChangeRevealSeconds(Number(e.target.value))}
            className="w-full accent-sky-600 cursor-pointer"
          />
        </div>
      </div>

      <hr className="border-slate-100" />

      {/* Section 2: Audio & Classroom Helper Toggles */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">语音与倒计时音效</h3>
          <button
            type="button"
            onClick={onTestAudio}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer whitespace-nowrap"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span>试听声音</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              voiceEnabled
                ? 'border-sky-200 bg-sky-50 text-sky-900'
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {voiceEnabled ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
              <span>英语领读</span>
            </span>
            <span>{voiceEnabled ? '开' : '关'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSoundEffects}
            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              soundEffectsEnabled
                ? 'border-sky-200 bg-sky-50 text-sky-900'
                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {soundEffectsEnabled ? <Bell className="w-4 h-4 shrink-0" /> : <BellOff className="w-4 h-4 shrink-0" />}
              <span>滴答音效</span>
            </span>
            <span>{soundEffectsEnabled ? '开' : '关'}</span>
          </button>
        </div>

        {voiceEnabled && (
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <span className="text-xs font-medium text-slate-600">朗读语速</span>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100">
              {[
                { label: '慢速 0.8x', value: 0.8 },
                { label: '标准 0.95x', value: 0.95 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeSpeechRate(opt.value)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    Math.abs(speechRate - opt.value) < 0.05
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer select-none">
          <span className="text-xs font-medium text-slate-600">揭晓答案时显示中文词义</span>
          <input
            type="checkbox"
            checked={showChineseHint}
            onChange={onToggleChineseHint}
            className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
          />
        </label>
      </div>

      <hr className="border-slate-100" />

      {/* Section 3: Randomized Question Queue */}
      <div id="sequence-list" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900">本轮随机题序</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMaskAnswers((prev) => !prev)}
              title={maskAnswers ? '显示答案列表' : '隐藏答案防剧透'}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {maskAnswers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{maskAnswers ? '查看' : '隐藏'}</span>
            </button>
            <button
              type="button"
              onClick={onReshuffle}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>重抽</span>
            </button>
          </div>
        </div>

        <div className="max-h-56 overflow-y-auto pr-1 space-y-1">
          {questions.map((q, idx) => {
            const item = EMOTION_MAP[q.emotionId];
            const isCurrent = idx === currentQuestionIndex;
            return (
              <button
                key={q.index}
                type="button"
                onClick={() => onJumpToQuestion(idx)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-sky-50 text-sky-900 font-semibold border border-sky-200'
                    : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                }`}
              >
                <span className="font-mono tabular-nums text-slate-500">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <span className="flex-1 truncate">
                  {maskAnswers ? 'How are you today?' : item.sentence}
                </span>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {formatClock(idx * (thinkingSeconds + revealSeconds))}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
