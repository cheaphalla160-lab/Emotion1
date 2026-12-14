import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Maximize2,
  Minimize2,
  Smile,
  Frown,
  AlertCircle,
  Flame,
  Moon,
  Volume2,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  EMOTIONS,
  EMOTION_MAP,
  formatClock,
  type EmotionId,
  type QuizQuestion,
} from '../data/emotions';
import { EmotionImage } from './EmotionImage';

export type PlayerStatus = 'idle' | 'playing' | 'paused' | 'finished';
export type QuestionPhase = 'question' | 'reveal';

interface VideoStageProps {
  questions: QuizQuestion[];
  currentQuestionIndex: number;
  phase: QuestionPhase;
  status: PlayerStatus;
  phaseElapsedMs: number;
  thinkingSeconds: number;
  revealSeconds: number;
  totalElapsedSeconds: number;
  totalDurationSeconds: number;
  showChineseHint: boolean;
  isFullscreen: boolean;
  onStartOrResume: () => void;
  onPause: () => void;
  onRestartSame: () => void;
  onReshuffleAndStart: () => void;
  onStepPrev: () => void;
  onStepNext: () => void;
  onJumpToQuestion: (index: number) => void;
  onToggleFullscreen: () => void;
  onSpeakCurrent: () => void;
}

function EmotionGlyph({ id, className }: { id: EmotionId; className?: string }) {
  switch (id) {
    case 'happy':
      return <Smile className={className} />;
    case 'sad':
      return <Frown className={className} />;
    case 'scared':
      return <AlertCircle className={className} />;
    case 'angry':
      return <Flame className={className} />;
    case 'sleepy':
      return <Moon className={className} />;
  }
}

export function VideoStage({
  questions,
  currentQuestionIndex,
  phase,
  status,
  phaseElapsedMs,
  thinkingSeconds,
  revealSeconds,
  totalElapsedSeconds,
  totalDurationSeconds,
  showChineseHint,
  isFullscreen,
  onStartOrResume,
  onPause,
  onRestartSame,
  onReshuffleAndStart,
  onStepPrev,
  onStepNext,
  onJumpToQuestion,
  onToggleFullscreen,
  onSpeakCurrent,
}: VideoStageProps) {
  const currentQuestion = questions[currentQuestionIndex] ?? questions[0];
  const emotion = EMOTION_MAP[currentQuestion.emotionId];

  const thinkingMs = thinkingSeconds * 1000;
  const revealMs = revealSeconds * 1000;

  const remainingThinkingSeconds = Math.max(
    0,
    Math.ceil((thinkingMs - phaseElapsedMs) / 1000)
  );
  const thinkingProgress = Math.min(1, Math.max(0, phaseElapsedMs / thinkingMs));
  const revealProgress = Math.min(1, Math.max(0, phaseElapsedMs / revealMs));

  const remainingRevealSeconds = Math.max(
    1,
    Math.ceil((revealMs - phaseElapsedMs) / 1000)
  );

  const isUrgentCountdown = phase === 'question' && remainingThinkingSeconds <= 3 && remainingThinkingSeconds > 0;

  // SVG Ring Math
  const ringRadius = 60;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * thinkingProgress;

  // Emotion occurrence tally for finished summary
  const counts = EMOTIONS.map((item) => ({
    emotion: item,
    count: questions.filter((q) => q.emotionId === item.id).length,
  }));

  const overallPercent =
    totalDurationSeconds > 0
      ? Math.min(100, Math.max(0, (totalElapsedSeconds / totalDurationSeconds) * 100))
      : 0;

  return (
    <div className={isFullscreen ? 'flex flex-col h-full w-full justify-between gap-4' : 'flex flex-col gap-4'}>
      {/* Main 16:9 Classroom Video Frame */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${
          isFullscreen ? 'flex-1 min-h-0 flex flex-col justify-between' : 'aspect-video flex flex-col justify-between'
        }`}
      >
        {/* Top Stage Header (Clean unboxed metadata, zero pills) */}
        <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-600 min-w-0 truncate">
            <span className="font-semibold text-slate-900 tabular-nums">
              {status === 'finished'
                ? `Completed ${questions.length} / ${questions.length}`
                : `Question ${String(currentQuestionIndex + 1).padStart(2, '0')} / ${String(
                    questions.length
                  ).padStart(2, '0')}`}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="truncate">
              {status === 'idle'
                ? 'Ready to Play'
                : status === 'finished'
                ? 'Lesson Complete'
                : phase === 'question'
                ? `Thinking Time (${thinkingSeconds}s)`
                : 'Answer Reveal'}
            </span>
            {status === 'paused' && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-amber-700 font-semibold">Paused</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
              {formatClock(totalElapsedSeconds)} / {formatClock(totalDurationSeconds)}
            </span>
            <button
              type="button"
              onClick={onToggleFullscreen}
              title={isFullscreen ? '退出全屏投影' : '全屏上课投影'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Center Video Content */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-white">
          {status === 'idle' && (
            <div className="w-full h-full flex flex-col items-center justify-center text-center gap-5 max-w-3xl mx-auto">
              {/* Preview Strip of the 5 Fixed Emotion Illustrations */}
              <div className="grid grid-cols-5 gap-2.5 sm:gap-3 w-full max-w-xl">
                {EMOTIONS.map((item) => (
                  <div key={item.id} className="flex flex-col items-center gap-1.5">
                    <div className="w-full aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                      <EmotionImage emotion={item} className="w-full h-full" />
                    </div>
                    <span className="text-xs font-semibold text-slate-700 capitalize">
                      {item.word}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                  How are you today?
                </h1>
                <p className="text-sm sm:text-base text-slate-600">
                  随机问答 {questions.length} 题 · 全长 {formatClock(totalDurationSeconds)} · 每题{' '}
                  {thinkingSeconds} 秒思考倒计时
                </p>
              </div>

              <button
                type="button"
                onClick={onStartOrResume}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 active:scale-[0.99] text-white font-semibold text-base sm:text-lg shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>开始播放课堂视频</span>
              </button>
            </div>
          )}

          {status === 'finished' && (
            <div className="w-full h-full flex flex-col items-center justify-center text-center gap-5 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Video Complete · {formatClock(totalDurationSeconds)}</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Great job, everyone!
              </h2>

              <p className="text-sm sm:text-base text-slate-600">
                本轮共完成 {questions.length} 次情绪单词问答练习，五个固定表情分布统计如下：
              </p>

              <div className="grid grid-cols-5 gap-2.5 w-full">
                {counts.map(({ emotion: item, count }) => (
                  <div
                    key={item.id}
                    className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="w-full aspect-[4/3] rounded-lg overflow-hidden border border-slate-200">
                      <EmotionImage emotion={item} className="w-full h-full" />
                    </div>
                    <span className="text-xs font-semibold text-slate-900 capitalize">
                      {item.word}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">{count} 次</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onReshuffleAndStart}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>重新随机出题并播放</span>
                </button>
                <button
                  type="button"
                  onClick={onRestartSame}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>重播本轮视频</span>
                </button>
              </div>
            </div>
          )}

          {(status === 'playing' || status === 'paused') && (
            <div className="w-full h-full grid grid-cols-1 md:grid-cols-12 items-center gap-5 sm:gap-8">
              {/* Left: Fixed Emotion Picture (Never changes for this emotion) */}
              <div className="md:col-span-6 h-full flex items-center justify-center min-h-0">
                <div
                  className={`relative w-full max-w-[460px] aspect-[4/3] rounded-2xl overflow-hidden border-2 transition-colors duration-300 shadow-sm ${
                    phase === 'reveal' ? emotion.accentBorderClass : 'border-slate-200'
                  }`}
                >
                  <EmotionImage
                    emotion={emotion}
                    hideWordFromAlt={phase === 'question'}
                    className="w-full h-full"
                  />
                </div>
              </div>

              {/* Right: Question + Prominent 10s Countdown OR Answer Reveal */}
              <div className="md:col-span-6 flex flex-col items-center md:items-start justify-center text-center md:text-left gap-4 sm:gap-5">
                {phase === 'question' ? (
                  <>
                    <div className="space-y-1.5 w-full">
                      <div className="flex items-center justify-center md:justify-start gap-2 text-xs sm:text-sm font-semibold text-sky-700">
                        <Clock className="w-4 h-4" />
                        <span>Listen &amp; Answer</span>
                        <button
                          type="button"
                          onClick={onSpeakCurrent}
                          title="再读一遍问题"
                          className="inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-md text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>重读</span>
                        </button>
                      </div>
                      <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] leading-tight font-extrabold tracking-tight text-slate-900 text-balance">
                        How are you today?
                      </h2>
                    </div>

                    {/* Prominent 10-Second Visual Countdown Ring + 10-Block Progress Bar */}
                    <div className="w-full flex flex-col sm:flex-row items-center gap-5 pt-1">
                      <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center">
                        <svg
                          className="w-full h-full -rotate-90"
                          viewBox="0 0 144 144"
                          aria-label={`${remainingThinkingSeconds} seconds remaining`}
                        >
                          <circle
                            cx="72"
                            cy="72"
                            r={ringRadius}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="12"
                          />
                          <circle
                            cx="72"
                            cy="72"
                            r={ringRadius}
                            fill="none"
                            stroke={isUrgentCountdown ? '#dc2626' : '#0284c7'}
                            strokeWidth="12"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringOffset}
                            style={{ transition: 'stroke-dashoffset 100ms linear, stroke 200ms ease' }}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span
                            className={`font-mono text-5xl sm:text-6xl font-bold leading-none tabular-nums ${
                              isUrgentCountdown ? 'text-rose-600' : 'text-slate-900'
                            }`}
                          >
                            {remainingThinkingSeconds}
                          </span>
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mt-1">
                            sec
                          </span>
                        </div>
                      </div>

                      {/* 10-Segment Visual Countdown Bar for Young Kids */}
                      <div className="flex-1 w-full space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className={isUrgentCountdown ? 'text-rose-600' : 'text-slate-600'}>
                            {isUrgentCountdown ? 'Time almost up!' : 'Thinking Time'}
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {remainingThinkingSeconds}s / {thinkingSeconds}s
                          </span>
                        </div>
                        <div
                          className="grid gap-1.5"
                          style={{
                            gridTemplateColumns: `repeat(${thinkingSeconds}, minmax(0, 1fr))`,
                          }}
                        >
                          {Array.from({ length: thinkingSeconds }).map((_, idx) => {
                            const active = idx < remainingThinkingSeconds;
                            return (
                              <div
                                key={idx}
                                className={`h-3.5 rounded-sm transition-colors duration-150 ${
                                  active
                                    ? isUrgentCountdown
                                      ? 'bg-rose-500'
                                      : 'bg-sky-600'
                                    : 'bg-slate-200'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <p className="text-xs text-slate-500">
                          Look at the picture and shout out your answer!
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  /* Phase 2: Clear Answer Reveal */
                  <div className="w-full space-y-4">
                    <div className="flex items-center justify-center md:justify-start gap-2 text-sm font-medium text-slate-500">
                      <span>How are you today?</span>
                      <button
                        type="button"
                        onClick={onSpeakCurrent}
                        title="再读一遍答案"
                        className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-md text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>重读</span>
                      </button>
                    </div>

                    <div
                      className={`w-full rounded-2xl border p-5 sm:p-6 transition-all duration-200 ${emotion.accentBgClass} ${emotion.accentBorderClass}`}
                    >
                      <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                        <EmotionGlyph
                          id={emotion.id}
                          className={`w-7 h-7 sm:w-8 sm:h-8 ${emotion.accentTextClass}`}
                        />
                        <span className={`text-sm font-semibold ${emotion.accentTextClass}`}>
                          Answer · {emotion.word}
                        </span>
                      </div>

                      <div className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-slate-900 leading-tight">
                        I&apos;m{' '}
                        <span className={emotion.accentTextClass}>{emotion.word}</span>.
                      </div>

                      {showChineseHint && (
                        <p className="mt-2 text-base font-medium text-slate-600">
                          中文提示：我感觉{emotion.chineseMeaning}
                        </p>
                      )}
                    </div>

                    {/* Next question progress bar */}
                    <div className="w-full space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                        <span>Say it together: &ldquo;{emotion.sentence}&rdquo;</span>
                        <span className="font-mono tabular-nums">
                          Next in {remainingRevealSeconds}s
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-slate-700 transition-all duration-100 ease-linear"
                          style={{ width: `${revealProgress * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Subtle Overall Progress Bar inside video frame */}
        <div className="w-full h-1.5 bg-slate-100 shrink-0">
          <div
            className="h-full bg-sky-600 transition-all duration-150 ease-linear"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
      </div>

      {/* Video Player Transport Controls & Question Timeline */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {status === 'playing' ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pause className="w-4 h-4 fill-current" />
                <span>暂停</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartOrResume}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{status === 'paused' ? '继续播放' : '播放视频'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onStepPrev}
              disabled={currentQuestionIndex === 0 && status === 'idle'}
              title="上一题"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onStepNext}
              disabled={currentQuestionIndex >= questions.length - 1 && status === 'finished'}
              title="下一题"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onRestartSame}
              title="从头重播"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重头播放</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>点击下方进度条可跳转任意题目</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-slate-700 tabular-nums">
              {formatClock(totalElapsedSeconds)} / {formatClock(totalDurationSeconds)}
            </span>
          </div>
        </div>

        {/* Interactive Segmented Question Timeline (Scrubber) */}
        <div
          className="grid gap-1"
          style={{
            gridTemplateColumns: `repeat(${questions.length}, minmax(0, 1fr))`,
          }}
        >
          {questions.map((q, idx) => {
            const isPast =
              status === 'finished' || idx < currentQuestionIndex;
            const isCurrent =
              status !== 'idle' && status !== 'finished' && idx === currentQuestionIndex;

            return (
              <button
                key={q.index}
                type="button"
                onClick={() => onJumpToQuestion(idx)}
                title={`跳转到第 ${idx + 1} 题`}
                className={`group relative h-2.5 rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isCurrent
                    ? 'bg-sky-600 ring-2 ring-sky-200'
                    : isPast
                    ? 'bg-sky-300 hover:bg-sky-400'
                    : 'bg-slate-200 hover:bg-slate-300'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
