"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { alphabetData, type AlphabetEntry } from "@/lib/alphabet-data";
import { getAnimalInfo } from "@/lib/animal-info";
import { guessChoices, lessonGuessFromKey } from "@/lib/lesson-guess";
import { countOnce, lessonAssets, lessonTrack, readLessonStars, revealPhrase, LETTER_COUNT } from "@/lib/lesson-adventure";
import { lessonWords } from "@/lib/lesson-words";
import { getCountFeedCountPhrase } from "@/lib/count-feed-data";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useSpeech } from "@/hooks/use-speech";
import { useGeminiTTS } from "@/hooks/use-gemini-tts";
import { AnimalPhoto, getAnimalVideo } from "./animal-photo";
import { BubbleBackground } from "./ocean-stage";
import { Confetti } from "./confetti";
import { LessonVideo } from "./lesson-video";
import { LessonFilm } from "./lesson-film";
import { LessonTrace } from "./lesson-trace";
import type { LessonScreenProps } from "./lesson-screen";

type Panel = "picker" | "movie" | "fact" | "trace";
const SAVE = "ocean-buddy-lesson-stars-v1";
function loadStars() {
  try { return readLessonStars(localStorage.getItem(SAVE)); }
  catch { return []; }
}

export function LessonRound({ item, language, index, onIndex, onHome, letterCase, isMusicPlaying,
  onToggleMusic, onMovie }: LessonScreenProps & { item: AlphabetEntry }) {
  const m = lessonWords(language);
  const { letter, word } = item;
  const { numbers, length, start, position, first, last } = lessonTrack(index);
  const media = lessonAssets(item);
  const info = getAnimalInfo(word);
  const original = useMemo(() => getAnimalVideo(word), [word]);
  const choices = useMemo(() => guessChoices(letter), [letter]);
  const [guessed, setGuessed] = useState(false);
  const [shown, setShown] = useState(false);
  const [hint, setHint] = useState(false);
  const [order, setOrder] = useState<readonly number[]>([]);
  const [stars, setStars] = useState(loadStars);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [preview, setPreview] = useState(false);
  const [pictureFailed, setPictureFailed] = useState(false);
  const [pickerNumbers, setPickerNumbers] = useState(numbers);
  const [celebrating, setCelebrating] = useState(false);
  const count = Number(letter);
  const allCounted = numbers && order.length === count;
  const { speak, speakBilingual, stop } = useSpeech();
  const { play, playBilingual, prefetch, stop: stopVoice } = useGeminiTTS();
  const { playTap, playCelebrate, playAnimalSound, stopAnimalSound, playPop } = useGameAudio();
  const sequence = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const lesson = revealPhrase(item);

  const cancel = useCallback(() => {
    sequence.current++;
    clearTimeout(timer.current);
    stopAnimalSound();
    stopVoice();
    stop();
  }, [stop, stopVoice, stopAnimalSound]);
  useEffect(() => cancel, [cancel]);
  useEffect(() => {
    prefetch(lesson);
    if (!numbers) return;
    for (let i = 1; i <= count; i++) prefetch(getCountFeedCountPhrase(i));
  }, [count, lesson, numbers, prefetch]);

  const narrate = useCallback(() => {
    cancel();
    setPreview(false);
    const session = sequence.current;
    const finish = () => {
      if (session !== sequence.current) return;
      clearTimeout(timer.current);
      if (media.preview && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setPreview(true);
      }
    };
    const voice = () => {
      if (session !== sequence.current) return;
      // Device speech can fail without firing onEnd. Never strand the postcard.
      if (media.preview) timer.current = setTimeout(() => {
        if (session !== sequence.current) return;
        finish();
        cancel();
      }, 6000);
      play(lesson, { onEnd: finish }).catch(() => {
        if (session === sequence.current) speak(lesson, { onEnd: finish });
      });
    };
    if (media.preview) {
      playAnimalSound(word.toLowerCase());
      timer.current = setTimeout(voice, 800);
    } else voice();
  }, [cancel, media.preview, play, lesson, speak, word, playAnimalSound]);

  const earn = useCallback(() => {
    if (stars.includes(letter)) return;
    const earned = [...new Set([...stars,letter])];
    setStars(earned);
    try { localStorage.setItem(SAVE,earned.join(",")); } catch { /* session only */ }
  }, [letter, stars]);

  const reveal = useCallback((correct: boolean) => {
    if (shown) return;
    setShown(true);
    setGuessed(correct);
    narrate();
    if (correct) {
      playCelebrate();
      setCelebrating(true);
      earn();
    }
  }, [earn, narrate, playCelebrate, shown]);

  useEffect(() => {
    if (!celebrating) return;
    const id = setTimeout(() => setCelebrating(false), 1900);
    return () => clearTimeout(id);
  }, [celebrating]);

  // Give a child who is actively counting as long as they need.
  useEffect(() => {
    if (shown || panel || order.length) return;
    const id = setTimeout(() => reveal(false), numbers ? 9500 : 6000);
    return () => clearTimeout(id);
  }, [numbers, order.length, panel, reveal, shown]);

  function guess(key: string) {
    if (key === letter) reveal(true);
    else {
      playTap();
      setHint(true);
    }
  }

  function touchFriend(id: number) {
    const next = countOnce(order, id, count);
    if (next === order) { playTap(); return; }
    cancel();
    const ticket = sequence.current;
    setOrder(next);
    playPop();
    const phrase = getCountFeedCountPhrase(next.length);
    play(phrase).catch(() => { if (ticket === sequence.current) speak(phrase); });
    if (next.length === count) {
      setHint(true);
      if (shown) earn();
    }
  }

  function open(which: Panel) {
    cancel();
    setPreview(false);
    setPanel(which);
    if (which === "movie") onMovie(true);
    if (which === "picker") setPickerNumbers(numbers);
    if (which === "fact" && info) {
      const ticket = sequence.current;
      const en = info.spokenEn ?? info.en;
      playBilingual(en, info.zh).catch(() => {
        if (ticket === sequence.current) speakBilingual(en, info.zh);
      });
    }
  }

  function close() {
    cancel();
    if (panel === "movie") onMovie(false);
    setPanel(null);
  }

  useEffect(() => {
    if (panel) dialog.current?.showModal();
  }, [panel]);

  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (panel || e.metaKey || e.altKey || e.ctrlKey || e.repeat) return;
      const key = lessonGuessFromKey(e.key);
      if (key) {
        e.preventDefault();
        if (!shown && choices.includes(key)) guess(key);
        else onIndex(alphabetData.findIndex(it => it.letter === key));
      } else if (e.key === "ArrowRight" && !last) onIndex(index+1);
      else if (e.key === "ArrowLeft" && !first) onIndex(index-1);
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  const prompt = numbers ? m.quantity : m.letter;
  const track = alphabetData.slice(start, start + length);
  const earned = track.filter(it => stars.includes(it.letter)).length;
  const display = letterCase === "lower" ? letter.toLowerCase() : letter;
  const title = numbers ? m.numbers : m.title;
  const replay = () => shown ? narrate() : reveal(false);

  return <main className="voyage" data-mode={numbers ? "sea" : "grove"} data-letter={letter} lang={language}>
    <BubbleBackground/>
    <header className="voyage-top">
      <button className="voyage-btn" aria-label={m.home} onClick={onHome}>←</button>
      <button className="voyage-btn voyage-map" aria-label={m.pick} onClick={() => open("picker")}>
        <svg viewBox="0 0 32 32" aria-hidden="true">{[3,17].flatMap(x => [3,17].map(y =>
          <rect key={x+"-"+y} x={x} y={y} width="12" height="12" rx="3" fill="currentColor"/>))}</svg>
      </button>
      <h1>{title}</h1>
      <button className="voyage-btn" aria-pressed={isMusicPlaying} aria-label={m.music} onClick={onToggleMusic}>{isMusicPlaying ? "♫" : "♪"}</button>
      <button className="voyage-btn" aria-label={m.hear} onClick={replay}>🔊</button>
    </header>
    <div className="voyage-main">
      <div className="voyage-question">
        {!shown ? <>
          <h2>{prompt}</h2>
          <div className="guess-choices" aria-label={prompt} role="group">
            {choices.map(key => <button key={key} className={hint && letter === key ? "clue" : ""} onClick={() => guess(key)}>{key}</button>)}
          </div>
        </> : <>
          <button className="voyage-answer" onClick={narrate} aria-label={lesson}>
            <strong>{display}</strong>{!numbers && letterCase !== "lower" && <span>{letter.toLowerCase()}</span>}
          </button>
          <h2 className="voyage-word" lang="en">{numbers ? info?.en.replace("!", "") : word}</h2>
        </>}
      </div>
      {numbers ? <section className="count-pool" aria-label={m.count} data-total={count}>
        <div className="sea-group">
          {Array.from({length: count}, (_,id) => {
            const at = order.indexOf(id);
            return <button key={id} className="sea-prize" aria-pressed={at !== -1}
              aria-label={`${m.sea[position]} ${id+1}`} onClick={() => touchFriend(id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={media.picture} draggable={false} alt="" style={{animationDelay: `${-.29*id}s`}}/>
              {at !== -1 && <b>{at+1}</b>}
            </button>;
          })}
        </div>
        {allCounted ?
          <button className="count-tip" onClick={() => { cancel(); setOrder([]); setHint(false); }}>↻ {m.again}</button>
          : <div className="count-tip" aria-live="polite">{order.length || "☝ "+m.count}</div>}
      </section> : <div className="voyage-postcard">
        <button className="postcard-art" onClick={replay} aria-label={m.hear}>
          {media.picture && !pictureFailed ?
            // eslint-disable-next-line @next/next/no-img-element
            <img src={media.picture} fetchPriority="high" alt={shown ? word : ""} draggable={false} onError={() => setPictureFailed(true)}/>
            : <AnimalPhoto word={word} color={item.color} size={340}/>}
        </button>
        {preview && media.preview && <LessonVideo src={media.preview} label={word}
          language={language} onPreviewEnd={() => setPreview(false)}/>}
        {alphabetData[index].variants && <button className="voyage-btn new-example" aria-label={m.another} onClick={() => onIndex(index)}>↻</button>}
        {guessed && <div className="answer-star" aria-hidden="true">★</div>}
      </div>}
    </div>
    <footer className="voyage-nav">
      <button className="voyage-btn" aria-label={m.previous} disabled={first} onClick={() => onIndex(index-1)}>◀</button>
      <div className="lesson-tools">
        <button className="voyage-btn watch" onClick={() => open("movie")} aria-label={m.movie}>▶</button>
        {shown && <>
          <button className="voyage-btn" onClick={() => open("trace")} aria-label={m.trace}>✎</button>
          <button className="voyage-btn" onClick={() => open("fact")} aria-label={m.about}>i</button>
        </>}
        <button className="lesson-position" aria-label={m.earned+" "+earned} onClick={() => open("picker")}>
          <b>★</b> {earned}/{length}
        </button>
      </div>
      <button className="voyage-btn forward" aria-label={last ? m.finish : m.next} onClick={() => last ? onHome() : onIndex(index+1)}>{last ? "★" : "▶"}</button>
    </footer>
    {celebrating && <Confetti/>}
    {panel && <dialog className={`voyage-panel panel-${panel}`} ref={dialog} aria-label={panel === "picker" ? m.pick : word}
      onCancel={e => {e.preventDefault(); close();}} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <button className="voyage-btn panel-close" aria-label={m.close} onClick={close}>✕</button>
      {panel === "picker" && <section className="voyage-picker">
        <nav>{[false,true].map(n => <button key={String(n)} aria-pressed={pickerNumbers === n}
          onClick={() => setPickerNumbers(n)}>{n ? "123" : "ABC"}</button>)}</nav>
        <div>{alphabetData.map((entry,i) => (i >= LETTER_COUNT) === pickerNumbers &&
          <button key={entry.letter} aria-current={i===index} onClick={() => { close(); onIndex(i); }}>
            {entry.letter}{stars.includes(entry.letter) && <span>★</span>}
          </button>)}</div>
      </section>}
      {panel === "movie" && <LessonFilm movie={media.film} original={original} language={language} label={word}/>}
      {panel === "trace" && <LessonTrace value={letter} language={language} onComplete={earn}/>}
      {panel === "fact" && info && <section className="voyage-fact">
        {!numbers && <AnimalPhoto word={word} color={item.color} size={220}/>}
        <h2>{numbers ? letter : word}</h2><p lang="en">{info.en}</p>
        <p lang="zh">{info.zh}</p>{info.pinyin && <p>{info.pinyin}</p>}
      </section>}
    </dialog>}
  </main>;
}
