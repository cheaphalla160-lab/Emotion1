import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import {
  EMOTION_MAP,
  generateBalancedQuizSequence,
  type EmotionItem,
  type QuizQuestion,
} from './data/emotions';
import {
  playCountdownTick,
  playFinishFanfare,
  playRevealChime,
  speakEnglish,
  stopSpeech,
  unlockAudioContext,
} from './utils/audio';
import { VideoStage, type PlayerStatus, type QuestionPhase } from './components/VideoStage';
import { TeacherDeck } from './components/TeacherDeck';
import { FlashcardGallery } from './components/FlashcardGallery';

const STORAGE_KEY = 'emotion_class_studio_prefs_v1';

interface SavedPrefs {
  targetMinutes: 3 | 4 | 5;
  thinkingSeconds: number;
  revealSeconds: number;
  voiceEnabled: boolean;
  soundEffectsEnabled: boolean;
  speechRate: number;
  showChineseHint: boolean;
}

const DEFAULT_PREFS: SavedPrefs = {
  targetMinutes: 4,
  thinkingSeconds: 10,
  revealSeconds: 5,
  voiceEnabled: true,
  soundEffectsEnabled: true,
  speechRate: 0.95,
  showChineseHint: false,
};

function loadPrefs(): SavedPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<SavedPrefs>;
    const validMinutes =
      parsed.targetMinutes === 3 || parsed.targetMinutes === 4 || parsed.targetMinutes === 5
        ? parsed.targetMinutes
        : DEFAULT_PREFS.targetMinutes;
    return {
      targetMinutes: validMinutes,
      thinkingSeconds:
        typeof parsed.thinkingSeconds === 'number' &&
        parsed.thinkingSeconds >= 5 &&
        parsed.thinkingSeconds <= 15
          ? parsed.thinkingSeconds
          : DEFAULT_PREFS.thinkingSeconds,
      revealSeconds:
        typeof parsed.revealSeconds === 'number' &&
        parsed.revealSeconds >= 3 &&
        parsed.revealSeconds <= 8
          ? parsed.revealSeconds
          : DEFAULT_PREFS.revealSeconds,
      voiceEnabled:
        typeof parsed.voiceEnabled === 'boolean'
          ? parsed.voiceEnabled
          : DEFAULT_PREFS.voiceEnabled,
      soundEffectsEnabled:
        typeof parsed.soundEffectsEnabled === 'boolean'
          ? parsed.soundEffectsEnabled
          : DEFAULT_PREFS.soundEffectsEnabled,
      speechRate:
        typeof parsed.speechRate === 'number' &&
        parsed.speechRate >= 0.7 &&
        parsed.speechRate <= 1.2
          ? parsed.speechRate
          : DEFAULT_PREFS.speechRate,
      showChineseHint:
        typeof parsed.showChineseHint === 'boolean'
          ? parsed.showChineseHint
          : DEFAULT_PREFS.showChineseHint,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function computeQuestionCount(
  targetMinutes: 3 | 4 | 5,
  thinkingSeconds: number,
  revealSeconds: number
): number {
  const roundSeconds = thinkingSeconds + revealSeconds;
  const raw = Math.round((targetMinutes * 60) / roundSeconds);
  return Math.max(8, Math.min(30, raw));
}

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);

  const [targetMinutes, setTargetMinutes] = useState<3 | 4 | 5>(initialPrefs.targetMinutes);
  const [thinkingSeconds, setThinkingSeconds] = useState<number>(initialPrefs.thinkingSeconds);
  const [revealSeconds, setRevealSeconds] = useState<number>(initialPrefs.revealSeconds);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(initialPrefs.voiceEnabled);
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState<boolean>(
    initialPrefs.soundEffectsEnabled
  );
  const [speechRate, setSpeechRate] = useState<number>(initialPrefs.speechRate);
  const [showChineseHint, setShowChineseHint] = useState<boolean>(initialPrefs.showChineseHint);

  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    generateBalancedQuizSequence(
      computeQuestionCount(
        initialPrefs.targetMinutes,
        initialPrefs.thinkingSeconds,
        initialPrefs.revealSeconds
      )
    )
  );

  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [phase, setPhase] = useState<QuestionPhase>('question');
  const [phaseElapsedMs, setPhaseElapsedMs] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const lastTickedSecondRef = useRef<number | null>(null);

  // Persist preferences
  useEffect(() => {
    try {
      const prefs: SavedPrefs = {
        targetMinutes,
        thinkingSeconds,
        revealSeconds,
        voiceEnabled,
        soundEffectsEnabled,
        speechRate,
        showChineseHint,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    targetMinutes,
    thinkingSeconds,
    revealSeconds,
    voiceEnabled,
    soundEffectsEnabled,
    speechRate,
    showChineseHint,
  ]);

  const roundSeconds = thinkingSeconds + revealSeconds;
  const totalDurationSeconds = questions.length * roundSeconds;

  const totalElapsedSeconds = useMemo(() => {
    if (status === 'idle') return 0;
    if (status === 'finished') return totalDurationSeconds;
    const completedRoundsSeconds = currentQuestionIndex * roundSeconds;
    const currentPhaseBase = phase === 'reveal' ? thinkingSeconds : 0;
    return Math.min(
      totalDurationSeconds,
      completedRoundsSeconds + currentPhaseBase + phaseElapsedMs / 1000
    );
  }, [
    status,
    totalDurationSeconds,
    currentQuestionIndex,
    roundSeconds,
    phase,
    thinkingSeconds,
    phaseElapsedMs,
  ]);

  const announceQuestion = useCallback(() => {
    if (voiceEnabled) {
      speakEnglish('How are you today?', speechRate);
    }
  }, [voiceEnabled, speechRate]);

  const announceAnswer = useCallback(
    (qIndex: number, list: QuizQuestion[]) => {
      const q = list[qIndex];
      if (!q) return;
      const emotion = EMOTION_MAP[q.emotionId];
      if (soundEffectsEnabled) {
        playRevealChime();
      }
      if (voiceEnabled) {
        speakEnglish(emotion.sentence, speechRate);
      }
    },
    [soundEffectsEnabled, voiceEnabled, speechRate]
  );

  // Core playback timer loop
  useEffect(() => {
    if (status !== 'playing') return;

    let lastTime = performance.now();
    const thinkingMs = thinkingSeconds * 1000;
    const revealMs = revealSeconds * 1000;

    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(250, now - lastTime);
      lastTime = now;

      setPhaseElapsedMs((prevElapsed) => {
        const nextElapsed = prevElapsed + delta;

        if (phase === 'question') {
          const remainingSec = Math.ceil((thinkingMs - nextElapsed) / 1000);
          if (
            remainingSec > 0 &&
            remainingSec <= thinkingSeconds &&
            lastTickedSecondRef.current !== remainingSec
          ) {
            lastTickedSecondRef.current = remainingSec;
            if (soundEffectsEnabled) {
              playCountdownTick(remainingSec <= 3);
            }
          }

          if (nextElapsed >= thinkingMs) {
            lastTickedSecondRef.current = null;
            setPhase('reveal');
            announceAnswer(currentQuestionIndex, questions);
            return 0;
          }
          return nextElapsed;
        } else {
          if (nextElapsed >= revealMs) {
            lastTickedSecondRef.current = null;
            if (currentQuestionIndex + 1 < questions.length) {
              const nextIdx = currentQuestionIndex + 1;
              setCurrentQuestionIndex(nextIdx);
              setPhase('question');
              announceQuestion();
              return 0;
            } else {
              setStatus('finished');
              if (soundEffectsEnabled) {
                playFinishFanfare();
              }
              return revealMs;
            }
          }
          return nextElapsed;
        }
      });
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [
    status,
    phase,
    thinkingSeconds,
    revealSeconds,
    currentQuestionIndex,
    questions,
    soundEffectsEnabled,
    announceQuestion,
    announceAnswer,
  ]);

  const handleStartOrResume = useCallback(() => {
    unlockAudioContext();
    if (status === 'idle' || status === 'finished') {
      lastTickedSecondRef.current = thinkingSeconds;
      setCurrentQuestionIndex(0);
      setPhase('question');
      setPhaseElapsedMs(0);
      setStatus('playing');
      if (soundEffectsEnabled) {
        playCountdownTick(false);
      }
      announceQuestion();
    } else if (status === 'paused') {
      setStatus('playing');
    }
  }, [status, thinkingSeconds, soundEffectsEnabled, announceQuestion]);

  const handlePause = useCallback(() => {
    stopSpeech();
    setStatus('paused');
  }, []);

  const handleRestartSame = useCallback(() => {
    unlockAudioContext();
    stopSpeech();
    lastTickedSecondRef.current = thinkingSeconds;
    setCurrentQuestionIndex(0);
    setPhase('question');
    setPhaseElapsedMs(0);
    setStatus('playing');
    if (soundEffectsEnabled) {
      playCountdownTick(false);
    }
    announceQuestion();
  }, [thinkingSeconds, soundEffectsEnabled, announceQuestion]);

  const handleReshuffle = useCallback(
    (autoStart = false) => {
      unlockAudioContext();
      stopSpeech();
      const count = computeQuestionCount(targetMinutes, thinkingSeconds, revealSeconds);
      const nextList = generateBalancedQuizSequence(count);
      setQuestions(nextList);
      setCurrentQuestionIndex(0);
      setPhase('question');
      setPhaseElapsedMs(0);
      lastTickedSecondRef.current = autoStart ? thinkingSeconds : null;
      setStatus(autoStart ? 'playing' : 'idle');
      if (autoStart) {
        if (soundEffectsEnabled) {
          playCountdownTick(false);
        }
        announceQuestion();
      }
    },
    [targetMinutes, thinkingSeconds, revealSeconds, soundEffectsEnabled, announceQuestion]
  );

  const handleChangeDuration = useCallback(
    (mins: 3 | 4 | 5) => {
      stopSpeech();
      setTargetMinutes(mins);
      const count = computeQuestionCount(mins, thinkingSeconds, revealSeconds);
      setQuestions(generateBalancedQuizSequence(count));
      setCurrentQuestionIndex(0);
      setPhase('question');
      setPhaseElapsedMs(0);
      lastTickedSecondRef.current = null;
      setStatus('idle');
    },
    [thinkingSeconds, revealSeconds]
  );

  const handleChangeThinkingSeconds = useCallback(
    (secs: number) => {
      stopSpeech();
      setThinkingSeconds(secs);
      const count = computeQuestionCount(targetMinutes, secs, revealSeconds);
      setQuestions(generateBalancedQuizSequence(count));
      setCurrentQuestionIndex(0);
      setPhase('question');
      setPhaseElapsedMs(0);
      lastTickedSecondRef.current = null;
      if (status !== 'idle') {
        setStatus('idle');
      }
    },
    [targetMinutes, revealSeconds, status]
  );

  const handleChangeRevealSeconds = useCallback(
    (secs: number) => {
      stopSpeech();
      setRevealSeconds(secs);
      const count = computeQuestionCount(targetMinutes, thinkingSeconds, secs);
      setQuestions(generateBalancedQuizSequence(count));
      setCurrentQuestionIndex(0);
      setPhase('question');
      setPhaseElapsedMs(0);
      lastTickedSecondRef.current = null;
      if (status !== 'idle') {
        setStatus('idle');
      }
    },
    [targetMinutes, thinkingSeconds, status]
  );

  const handleJumpToQuestion = useCallback(
    (index: number) => {
      unlockAudioContext();
      stopSpeech();
      const clamped = Math.max(0, Math.min(questions.length - 1, index));
      lastTickedSecondRef.current = thinkingSeconds;
      setCurrentQuestionIndex(clamped);
      setPhase('question');
      setPhaseElapsedMs(0);
      setStatus('playing');
      if (soundEffectsEnabled) {
        playCountdownTick(false);
      }
      announceQuestion();
    },
    [questions.length, thinkingSeconds, soundEffectsEnabled, announceQuestion]
  );

  const handleStepPrev = useCallback(() => {
    if (status === 'idle') return;
    if (phase === 'reveal') {
      handleJumpToQuestion(currentQuestionIndex);
    } else {
      handleJumpToQuestion(Math.max(0, currentQuestionIndex - 1));
    }
  }, [status, phase, currentQuestionIndex, handleJumpToQuestion]);

  const handleStepNext = useCallback(() => {
    if (status === 'idle') {
      handleStartOrResume();
      return;
    }
    if (currentQuestionIndex + 1 < questions.length) {
      handleJumpToQuestion(currentQuestionIndex + 1);
    } else {
      stopSpeech();
      setStatus('finished');
    }
  }, [status, currentQuestionIndex, questions.length, handleStartOrResume, handleJumpToQuestion]);

  const handleSpeakCurrent = useCallback(() => {
    unlockAudioContext();
    const q = questions[currentQuestionIndex];
    if (!q) return;
    if (phase === 'question') {
      speakEnglish('How are you today?', speechRate);
    } else {
      speakEnglish(EMOTION_MAP[q.emotionId].sentence, speechRate);
    }
  }, [questions, currentQuestionIndex, phase, speechRate]);

  const handleSpeakFlashcard = useCallback(
    (emotion: EmotionItem) => {
      unlockAudioContext();
      speakEnglish(`How are you today? ${emotion.sentence}`, speechRate);
    },
    [speechRate]
  );

  const handleTestAudio = useCallback(() => {
    unlockAudioContext();
    if (soundEffectsEnabled) {
      playRevealChime();
    }
    if (voiceEnabled) {
      speakEnglish("How are you today? I'm happy!", speechRate);
    }
  }, [soundEffectsEnabled, voiceEnabled, speechRate]);

  const hadNativeFsRef = useRef(false);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        stageWrapperRef.current
          ?.requestFullscreen?.()
          .then(() => {
            hadNativeFsRef.current = true;
          })
          .catch(() => {
            hadNativeFsRef.current = false;
          });
      } else if (document.fullscreenElement) {
        hadNativeFsRef.current = false;
        document.exitFullscreen?.().catch(() => {});
      }
      return next;
    });
  }, []);

  // Sync browser fullscreen exit (Escape key)
  useEffect(() => {
    const onFsChange = () => {
      if (document.fullscreenElement) {
        hadNativeFsRef.current = true;
      } else if (hadNativeFsRef.current) {
        hadNativeFsRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts for classroom presenter
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (status === 'playing') {
          handlePause();
        } else {
          handleStartOrResume();
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepNext();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepPrev();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        handleToggleFullscreen();
      } else if (e.code === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    status,
    isFullscreen,
    handlePause,
    handleStartOrResume,
    handleStepNext,
    handleStepPrev,
    handleToggleFullscreen,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Emotion Class Studio
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a
              href="#video-player"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              问答视频台
            </a>
            <a
              href="#flashcards"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              固定单词图卡
            </a>
            <a
              href="#sequence-list"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              随机题序清单
            </a>
            <a
              href="#lesson-guide"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              备课指南
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-4 h-4" />
              <span>全屏上课投影</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
        {/* Intro Heading */}
        <div id="video-player" className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              情绪单词课堂互动问答视频
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              涵盖 happy, sad, scared, angry, sleepy 五个固定图卡，随机提问 3–5 分钟，每题提供清晰 10 秒倒计时后自动揭晓句子。
            </p>
          </div>
          <div className="text-xs text-slate-500 whitespace-nowrap">
            快捷键：空格 播放/暂停 · 左右方向键 切题 · F 全屏
          </div>
        </div>

        {/* Two-Zone Sandbox Layout: Video Stage (~68%) + Teacher Control Deck (~32%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            ref={stageWrapperRef}
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 bg-slate-950 p-4 sm:p-6 flex flex-col'
                : 'lg:col-span-8'
            }
          >
            <VideoStage
              questions={questions}
              currentQuestionIndex={currentQuestionIndex}
              phase={phase}
              status={status}
              phaseElapsedMs={phaseElapsedMs}
              thinkingSeconds={thinkingSeconds}
              revealSeconds={revealSeconds}
              totalElapsedSeconds={totalElapsedSeconds}
              totalDurationSeconds={totalDurationSeconds}
              showChineseHint={showChineseHint}
              isFullscreen={isFullscreen}
              onStartOrResume={handleStartOrResume}
              onPause={handlePause}
              onRestartSame={handleRestartSame}
              onReshuffleAndStart={() => handleReshuffle(true)}
              onStepPrev={handleStepPrev}
              onStepNext={handleStepNext}
              onJumpToQuestion={handleJumpToQuestion}
              onToggleFullscreen={handleToggleFullscreen}
              onSpeakCurrent={handleSpeakCurrent}
            />
          </div>

          <div className="lg:col-span-4">
            <TeacherDeck
              targetMinutes={targetMinutes}
              onChangeTargetMinutes={handleChangeDuration}
              thinkingSeconds={thinkingSeconds}
              onChangeThinkingSeconds={handleChangeThinkingSeconds}
              revealSeconds={revealSeconds}
              onChangeRevealSeconds={handleChangeRevealSeconds}
              voiceEnabled={voiceEnabled}
              onToggleVoice={() => setVoiceEnabled((v) => !v)}
              soundEffectsEnabled={soundEffectsEnabled}
              onToggleSoundEffects={() => setSoundEffectsEnabled((s) => !s)}
              speechRate={speechRate}
              onChangeSpeechRate={setSpeechRate}
              showChineseHint={showChineseHint}
              onToggleChineseHint={() => setShowChineseHint((h) => !h)}
              questions={questions}
              currentQuestionIndex={currentQuestionIndex}
              totalDurationSeconds={totalDurationSeconds}
              onReshuffle={() => handleReshuffle(false)}
              onJumpToQuestion={handleJumpToQuestion}
              onTestAudio={handleTestAudio}
            />
          </div>
        </div>

        {/* Fixed 5-Emotion Flashcards Warm-Up Section */}
        <FlashcardGallery onSpeakCard={handleSpeakFlashcard} />

        {/* Simple 3-Step Teaching Flow */}
        <section
          id="lesson-guide"
          className="rounded-2xl border border-slate-200 bg-white p-6 grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <div className="space-y-1.5">
            <span className="font-mono text-xs font-semibold text-sky-700">01. 热身认图</span>
            <h3 className="text-base font-bold text-slate-900">建立固定图像与单词联结</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              先点击上方五张固定图卡领读一遍：happy, sad, scared, angry, sleepy。视频里每次出现同一个词都会使用同一张图。
            </p>
          </div>
          <div className="space-y-1.5">
            <span className="font-mono text-xs font-semibold text-sky-700">02. 十秒思考</span>
            <h3 className="text-base font-bold text-slate-900">播放 3–5 分钟随机视频</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              点击“全屏上课投影”并开始播放。每题语音问出 &ldquo;How are you today?&rdquo;，大圆环与十格进度条清晰倒数 10 秒，鼓励孩子大声抢答。
            </p>
          </div>
          <div className="space-y-1.5">
            <span className="font-mono text-xs font-semibold text-sky-700">03. 齐声跟读</span>
            <h3 className="text-base font-bold text-slate-900">揭晓完整句型巩固输出</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              10 秒结束响起清脆提示音，大字揭晓 &ldquo;I&apos;m happy / sad / scared / angry / sleepy.&rdquo; 并自动领读，全班齐声跟读后无缝切入下一题。
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        Emotion Class Studio · 专为低年级英语课堂设计的互动情绪问答播放器
      </footer>
    </div>
  );
}
