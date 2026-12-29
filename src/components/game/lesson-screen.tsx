"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { alphabetData } from "@/lib/alphabet-data";
import type { AlphabetEntry } from "@/lib/alphabet-data";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useSpeech } from "@/hooks/use-speech";
import { useGeminiTTS } from "@/hooks/use-gemini-tts";
import "./lesson-screen.css";
import { Mascot } from "./mascot";
import { SpeakingBars } from "./speaking-bars";
import { Confetti } from "./confetti";
import { BubbleBackground } from "./ocean-stage";
import { AnimalPhoto, hasAnimalPhoto, hasAnimalVideo, getAnimalVideo } from "./animal-photo";
import { getAnimalInfo } from "@/lib/animal-info";
import { getLibraryMessages } from "@/lib/game-library";
import { guessChoices, isCorrectLessonGuess, lessonGuessFromKey } from "@/lib/lesson-guess";

// Lessons cover the 26 letters plus the 10 number lessons (1–9 and 10).
const LETTERS = alphabetData.filter((entry) =>
  /^[A-Z]$|^[1-9]$|^10$/.test(entry.letter)
);
const TOTAL = LETTERS.length;

function pickLessonEntry(entry: AlphabetEntry, previousWord?: string) {
  const options = [entry, ...(entry.variants ?? [])];
  const choices =
    options.length > 1 ? options.filter((option) => option.word !== previousWord) : options;
  return choices[Math.floor(Math.random() * choices.length)];
}

export type LetterCase = "upper" | "lower" | "both";

interface LessonScreenProps {
  language: string;
  index: number;
  onIndex: (i: number) => void;
  onHome: () => void;
  letterCase: LetterCase;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
}

export function LessonScreen({
  language,
  index,
  onIndex,
  onHome,
  letterCase,
  isMusicPlaying,
  onToggleMusic,
}: LessonScreenProps) {
  const baseItem = LETTERS[Math.max(0, Math.min(index, TOTAL - 1))];
  const [item, setItem] = useState<AlphabetEntry>(baseItem);
  const [isGuessing, setIsGuessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [guessOutcome, setGuessOutcome] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  // Pick the clip once per open — a word can have several variant clips
  // and the choice must not change while the overlay re-renders.
  const videoSrc = useMemo(
    () => (videoOpen ? getAnimalVideo(item.word) : undefined),
    [videoOpen, item.word]
  );
  const [flipped, setFlipped] = useState(false);
  const flipBackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guessTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animalSoundTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoVideoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealEndFallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const confettiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakOffTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revealLessonRef = useRef<(correctGuess?: string) => void>(() => {});
  // Bumped on every reveal and lesson change so a narration that finishes
  // late cannot auto-open the video for an animal we already moved past.
  const revealGeneration = useRef(0);
  const lastPickedWordByLetter = useRef<Record<string, string>>({});
  const { speak, speakBilingual, stop } = useSpeech();
  const {
    play: geminiPlay,
    playBilingual: geminiBilingual,
    prefetch: geminiPrefetch,
    stop: stopGemini,
  } = useGeminiTTS();

  const buildRevealPhrase = (entry: typeof item) => {
    const isNumber = /^[0-9]+$/.test(entry.letter);
    const spokenWord = entry.spokenWord ?? entry.word;
    return isNumber
      ? `${entry.letter} for ${spokenWord}!`
      : `${entry.letter}! ${entry.letter} for ${spokenWord}!`;
  };
  const playVideoAfterSpeech = (generation: number) => {
    if (!hasAnimalVideo(item.word)) return;
    autoVideoTimer.current = setTimeout(() => {
      if (generation !== revealGeneration.current) return;
      setVideoOpen(true);
    }, 180);
  };

  const speakReveal = (phrase: string, onEnd?: () => void) => {
    let didFinish = false;
    const finish = () => {
      if (didFinish) return;
      didFinish = true;
      if (revealEndFallbackTimer.current) {
        clearTimeout(revealEndFallbackTimer.current);
        revealEndFallbackTimer.current = null;
      }
      onEnd?.();
    };

    // Playback can end without reporting it (device voice, interrupted
    // audio), so a timer guarantees the video still opens.
    if (onEnd) revealEndFallbackTimer.current = setTimeout(finish, 3600);

    geminiPlay(phrase, { voice: "Leda", onEnd: finish }).catch(() =>
      speak(phrase, { onEnd: finish })
    );
  };
  const { playAnimalSound, playCelebrate, playTap } = useGameAudio();

  const chooseLessonEntry = (entry: AlphabetEntry) => {
    const picked = pickLessonEntry(entry, lastPickedWordByLetter.current[entry.letter]);
    lastPickedWordByLetter.current[entry.letter] = picked.word;
    return picked;
  };

  useEffect(() => {
    setItem(chooseLessonEntry(baseItem));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseItem]);

  const display =
    letterCase === "lower"
      ? item.letter.toLowerCase()
      : letterCase === "both"
        ? `${item.letter}${item.letter.toLowerCase()}`
        : item.letter;
  const isNumberLesson = /^[0-9]+$/.test(item.letter);
  const messages = getLibraryMessages(language);
  const guessPrompt = isNumberLesson ? messages.numberGuess : messages.letterGuess;
  const choices = useMemo(() => guessChoices(item.letter), [item]);
  const [guided, setGuided] = useState(false);
  const isFirst = index === 0;
  const isLast = index === TOTAL - 1;
  const progressPct = ((index + 1) / TOTAL) * 100;
  const overlay = `radial-gradient(circle at 50% 10%, ${item.color}55 0%, transparent 32%), linear-gradient(180deg, ${item.color}33 0%, #015b9440 48%, #00366e99 100%), var(--reef) center / 100% 100%`;

  const clearAllTimers = () => {
    [
      guessTimer,
      speechTimer,
      animalSoundTimer,
      autoVideoTimer,
      revealEndFallbackTimer,
      confettiTimer,
      speakOffTimer,
      flipBackTimer,
    ].forEach((ref) => {
      if (ref.current) {
        clearTimeout(ref.current);
        ref.current = null;
      }
    });
  };

  revealLessonRef.current = (correctGuess?: string) => {
    clearAllTimers();
    setIsGuessing(false);
    setIsSpeaking(true);
    setGuessOutcome(correctGuess ?? null);

    if (correctGuess) playCelebrate();

    const generation = ++revealGeneration.current;
    const afterSpeech = () => playVideoAfterSpeech(generation);
    const phrase = buildRevealPhrase(item);
    const hasPhoto = hasAnimalPhoto(item.word) && item.word !== "Ice Cream";
    if (hasPhoto) {
      playAnimalSound(item.word.toLowerCase());
      speechTimer.current = setTimeout(() => speakReveal(phrase, afterSpeech), 900);
    } else {
      speakReveal(phrase, afterSpeech);
    }

    setShowConfetti(true);
    confettiTimer.current = setTimeout(() => setShowConfetti(false), 1600);
    speakOffTimer.current = setTimeout(() => setIsSpeaking(false), 3200);
  };

  // During suspense, letter/number keys are guesses. After reveal they keep
  // their original shortcut behavior and jump directly to a lesson.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const guess = lessonGuessFromKey(e.key);

      if (isGuessing && guess) {
        e.preventDefault();
        if (isCorrectLessonGuess(e.key, item.letter)) revealLessonRef.current(guess);
        else { playTap(); setGuided(true); }
        return;
      }

      if (k.length === 1 && k >= "a" && k <= "z") {
        const target = LETTERS.findIndex((it) => it.letter.toLowerCase() === k);
        if (target >= 0) {
          e.preventDefault();
          if (target === index) {
            setItem(chooseLessonEntry(LETTERS[target]));
          } else {
            onIndex(target);
          }
        }
        return;
      }
      if (k.length === 1 && k >= "1" && k <= "9") {
        const target = LETTERS.findIndex((it) => it.letter === k);
        if (target >= 0) {
          e.preventDefault();
          if (target === index) {
            setItem(chooseLessonEntry(LETTERS[target]));
          } else {
            onIndex(target);
          }
        }
        return;
      }
      if (k === "0") {
        const target = LETTERS.findIndex((it) => it.letter === "10");
        if (target >= 0) {
          e.preventDefault();
          if (target === index) {
            setItem(chooseLessonEntry(LETTERS[target]));
          } else {
            onIndex(target);
          }
        }
        return;
      }
      if (e.key === "ArrowRight" && index < TOTAL - 1) {
        e.preventDefault();
        onIndex(index + 1);
      } else if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        onIndex(index - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, isGuessing, item.letter, onIndex, playTap]);

  // Guess → reveal → speak → confetti, kicked off whenever the lesson changes.
  useEffect(() => {
    clearAllTimers();
    // Invalidate any narration still finishing for the previous lesson.
    revealGeneration.current += 1;
    setIsGuessing(true);
    setIsSpeaking(false);
    setShowConfetti(false);
    setGuessOutcome(null);
    setGuided(false);
    setVideoOpen(false);
    setFlipped(false);

    // Prefetch Gemini audio for the reveal so the WAV is ready by the
    // time the guess phase ends.
    const phrase = buildRevealPhrase(item);
    geminiPrefetch(phrase, "Leda");

    guessTimer.current = setTimeout(() => revealLessonRef.current(), isNumberLesson ? 5500 : 4200);

    return () => {
      clearAllTimers();
      stop();
      stopGemini();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  const handleReplay = () => {
    if (isGuessing) {
      revealLessonRef.current();
      return;
    }
    clearAllTimers();
    setIsSpeaking(true);
    const generation = ++revealGeneration.current;
    const afterSpeech = () => playVideoAfterSpeech(generation);
    const hasPhoto = hasAnimalPhoto(item.word) && item.word !== "Ice Cream";
    const phrase = buildRevealPhrase(item);
    if (hasPhoto) {
      playAnimalSound(item.word.toLowerCase());
      speechTimer.current = setTimeout(() => speakReveal(phrase, afterSpeech), 900);
    } else {
      speakReveal(phrase, afterSpeech);
    }
    speakOffTimer.current = setTimeout(() => setIsSpeaking(false), 3200);
  };

  const handlePrev = () => {
    if (isFirst) return;
    onIndex(index - 1);
  };
  const handleNext = () => {
    if (isLast) {
      onHome();
      return;
    }
    onIndex(index + 1);
  };

  return (
    <div
      className="lesson adventure"
      style={{ backgroundColor: `${item.color}22` }}
      data-letter={item.letter}
    >
      <div className="lesson-bg-overlay" style={{ background: overlay }} />
      <BubbleBackground />

      {showConfetti ? <Confetti /> : null}

      <header className="lesson-header lesson-header--with-picker">
        <button className="sea-button text-3xl" onClick={onHome} aria-label="Back home">←</button>
        <div className="progress-pill">
          <div className="progress-pill-row">
            <span className="progress-letter">{isGuessing ? "?" : item.letter}</span>
            <span className="progress-count">{index + 1}/{TOTAL}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <button
          className="sea-button text-3xl"
          onClick={() => setPickerOpen((v) => !v)}
          aria-label={pickerOpen ? "Close letter picker" : "Open letter picker"}
        >
          ⌨
        </button>
        <button
          className="sea-button text-3xl"
          onClick={onToggleMusic}
          aria-label={isMusicPlaying ? "Pause music" : "Play music"}
        >
          {isMusicPlaying ? "♫" : "♪"}
        </button>
        <button className="sea-button text-3xl" onClick={handleReplay} aria-label="Replay">🔊</button>
      </header>

      {pickerOpen ? (
        <div className="letter-picker-overlay" onClick={() => setPickerOpen(false)}>
          <div
            className="letter-picker"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Pick a letter"
          >
            <div className="letter-picker-header">
              <span>Pick a letter</span>
              <button
                className="letter-picker-close"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <div className="letter-picker-grid">
              {LETTERS.map((it, i) => (
                <button
                  key={it.letter}
                  className={`letter-picker-tile ${i === index ? "active" : ""}`}
                  style={{
                    color: it.color,
                    boxShadow: i === index ? `0 0 0 4px ${it.color}` : undefined,
                  }}
                  onClick={() => {
                    setPickerOpen(false);
                    if (i === index) {
                      setItem(chooseLessonEntry(it));
                    } else {
                      onIndex(i);
                    }
                  }}
                  aria-label={`${it.letter} for ${it.word}`}
                >
                  {it.letter}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      <div className="lesson-body">
        <div className="lesson-mascot-col">
          <Mascot size={170} animation={isSpeaking ? "talking" : "idle"} onClick={handleReplay} />
          <div
            className={`speech-bubble ${isSpeaking ? "active" : ""}`}
            style={{ color: item.color }}
            key={`sb-${index}-${isGuessing ? "g" : "r"}`}
          >
            <SpeakingBars active={isSpeaking} color={item.color} />
            <span>
              {isGuessing
                ? guessPrompt
                : guessOutcome
                  ? `${guessOutcome}! Great guess!`
                  : `${item.letter} for ${item.word}!`}
            </span>
          </div>
        </div>

        <div className="lesson-card-col">
          <div
            className={`lesson-card-flip ${flipped ? "is-flipped" : ""}`}
            onClick={() => {
              if (flipped) {
                stop();
                stopGemini();
                if (flipBackTimer.current) clearTimeout(flipBackTimer.current);
                setFlipped(false);
              } else {
                handleReplay();
              }
            }}
          >
            <div className="lesson-card lesson-card-front">
              {guessOutcome ? (
                <div className="guess-success" role="status" aria-live="polite">
                  <span>✓</span> {guessOutcome}
                </div>
              ) : null}
              <div className="lesson-card-grid">
                <div
                  className="big-letter"
                  key={`l-${index}-${isGuessing ? "g" : "r"}`}
                  style={{
                    color: item.color,
                    textShadow: `5px 7px 0 ${item.color}33, 0 2px 0 #ffffff66`,
                  }}
                >
                  {isGuessing ? (
                    <span className="guess-choices" role="group" aria-label={guessPrompt}>
                      {choices.map(choice => (
                        <button
                          type="button"
                          key={choice}
                          className={guided && choice === item.letter ? "guided" : ""}
                          onClick={event => {
                            event.stopPropagation();
                            if (choice === item.letter) revealLessonRef.current(choice);
                            else { playTap(); setGuided(true); }
                          }}
                        >{choice}</button>
                      ))}
                    </span>
                  ) : display}
                </div>
                <div
                  className={`big-emoji ${isGuessing ? "guessing" : ""}`}
                  key={`e-${index}-${isGuessing ? "g" : "r"}`}
                >
                  {isNumberLesson ? (
                    <span className="fish-school" data-count={item.letter} aria-hidden="true">
                      {Array.from({ length: Number(item.letter) }, (_, i) => (
                        <i key={i} style={{ animationDelay: `${i * 90}ms` }} />
                      ))}
                    </span>
                  ) : hasAnimalPhoto(item.word) ? (
                    <AnimalPhoto word={item.word} color={item.color} size={440} />
                  ) : (
                    <span>{item.emoji}</span>
                  )}
                </div>
              </div>
              {!isGuessing ? (
                <button
                  className="info-pip"
                  style={{ color: item.color }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const info = getAnimalInfo(item.word);
                    if (!info) {
                      speak(item.spokenWord ?? item.word);
                      return;
                    }
                    stop();
                    stopGemini();
                    setFlipped(true);
                    if (flipBackTimer.current) clearTimeout(flipBackTimer.current);
                    const onDone = () => {
                      flipBackTimer.current = setTimeout(() => setFlipped(false), 1400);
                    };
                    // Prefer Gemini studio voice; fall back to browser TTS
                    // if the API or network fails (e.g. offline).
                    const spokenEn = info.spokenEn ?? info.en;
                    geminiBilingual(spokenEn, info.zh, onDone).catch(() => {
                      speakBilingual(spokenEn, info.zh, onDone);
                    });
                  }}
                  aria-label="Show info"
                >
                  i
                </button>
              ) : null}
              {!isGuessing && hasAnimalVideo(item.word) ? (
                <button
                  className="video-pip"
                  style={{ color: item.color }}
                  onClick={(e) => {
                    e.stopPropagation();
                    stop();
                    stopGemini();
                    setVideoOpen(true);
                  }}
                  aria-label="Play video"
                >
                  ▶
                </button>
              ) : null}
            </div>

            <div
              className="lesson-card lesson-card-back"
              style={{
                background: `linear-gradient(180deg, ${item.color}cc 0%, ${item.color}88 100%)`,
              }}
            >
              {(() => {
                const info = getAnimalInfo(item.word);
                if (!info) return null;
                return (
                  <div className="card-back-content">
                    <div className="card-back-word">
                      {item.letter} · {item.word}
                    </div>
                    <div className="card-back-en">{info.en}</div>
                    <div className="card-back-zh">{info.zh}</div>
                    {info.pinyin ? (
                      <div className="card-back-pinyin">{info.pinyin}</div>
                    ) : null}
                  </div>
                );
              })()}
              <button
                className="info-pip card-back-close"
                onClick={(e) => {
                  e.stopPropagation();
                  stop();
                  stopGemini();
                  if (flipBackTimer.current) clearTimeout(flipBackTimer.current);
                  setFlipped(false);
                }}
                aria-label="Back to picture"
              >
                ↩
              </button>
            </div>
          </div>
        </div>
      </div>

      {videoOpen && hasAnimalVideo(item.word) ? (
        <div
          className="video-overlay"
          onClick={() => setVideoOpen(false)}
          role="dialog"
          aria-label={`${item.word} video`}
        >
          <div className="video-frame" onClick={(e) => e.stopPropagation()}>
            <button
              className="video-close"
              onClick={() => setVideoOpen(false)}
              aria-label="Close video"
            >
              ✕
            </button>
            <video
              className="video-player"
              src={videoSrc}
              autoPlay
              controls
              playsInline
            />
          </div>
        </div>
      ) : null}

      <footer className="lesson-footer">
        <div className="word-banner" key={`w-${index}-${isGuessing ? "g" : "r"}`}>
          {isGuessing
            ? guessPrompt
            : guessOutcome
              ? `Great guess! ${item.letter} for ${item.word}`
              : `${item.letter} for ${item.word}`}
        </div>
        <div className="nav-row">
          <button
            className="nav-btn"
            onClick={handlePrev}
            disabled={isFirst}
            aria-label="Previous"
          >
            ◀
          </button>
          <div
            className="dot-strip"
            style={{ ["--dot-count" as string]: TOTAL } as React.CSSProperties}
          >
            {LETTERS.map((it, i) => (
              <span
                key={it.letter}
                className={`dot ${i === index ? "active" : ""}`}
                style={{ backgroundColor: i <= index ? it.color : "rgba(255,255,255,0.38)" }}
              />
            ))}
          </div>
          <button
            className="nav-btn coral"
            onClick={handleNext}
            aria-label={isLast ? "Finish" : "Next"}
          >
            {isLast ? "★" : "▶"}
          </button>
        </div>
      </footer>
    </div>
  );
}
