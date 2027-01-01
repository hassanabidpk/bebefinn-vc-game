"use client";
import { ReefStudio } from "./reef-studio";

import { useEffect, useState } from "react";
import { getReadableRescueColor } from "@/lib/letter-rescue-data";
import { getLibraryMessages, type Game } from "@/lib/game-library";
import { DASH_RIDERS } from "@/lib/dash-data";
import { dashWords } from "@/lib/dash-words";
import { spellingWords } from "@/lib/spelling-data";
import { getStandaloneLetterSpeech } from "@/lib/tts-phrases";
import { getDanceMovePhrase, getStickerPhrase } from "@/lib/game-speech";
import { DANCE_MOVES } from "@/lib/dance-cues";
import { countStickers, emptyProgress, loadProgress, type StickerProgress } from "@/lib/progress-store";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameNarration } from "@/hooks/use-game-narration";
import { useGameAudio } from "@/hooks/use-game-audio";
import { AnimalPhoto } from "./animal-photo";
import { BubbleBackground } from "./ocean-stage";

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
import { STICKER_ANIMALS } from "@/lib/sticker-animals";

interface StickerBookScreenProps {
  language: string;
  onMode: (game: Game) => void;
  onHome: () => void;
}

export function StickerBookScreen({ onHome, language, onMode }: StickerBookScreenProps) {
  const m = getLibraryMessages(language);
  const [studio, setStudio] = useState(false);
  const dino = dashWords(language);
  // Load on the client only, after mount, so SSR and hydration agree.
  const [progress, setProgress] = useState<StickerProgress>(emptyProgress);
  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const { say } = useGameNarration(language);
  const { speak } = useFriendlySpeech();
  const { playAnimalSound, playTap } = useGameAudio();

  const total = countStickers(progress);
  const chef = progress.awards.includes("chef");
  const possible = 1 + DASH_RIDERS.length + STICKER_ANIMALS.length + ALPHABET.length + spellingWords.length + DANCE_MOVES.length;

  const tapAnimal = (word: string, soundKey?: string) => {
    playTap();
    if (soundKey) playAnimalSound(soundKey);
    speak(getStickerPhrase(word));
  };

  return (
    <div className="sticker-book">
      <BubbleBackground />
      {studio && <ReefStudio language={language} onClose={() => setStudio(false)}/>}
      <header className="sticker-book-header">
        <button className="icon-btn" onClick={onHome} aria-label="Back home">←</button>
        <div className="progress-pill">
          <span className="progress-letter">⭐ {m.stickers}</span>
        </div>
        <button className="studio-open" aria-label={language === "ko" ? "나의 바다" : "Decorate my world"}
          onClick={() => setStudio(true)}>🏝️</button>
        <div className="score-pill">
          <span className="star">⭐</span>
          {total} / {possible}
        </div>
      </header>

      <div className="sticker-book-shelves">
        <section className="sticker-shelf">
          <h2 className="sticker-shelf-title">{dino.collection}<button onClick={() => onMode("dash")}>{m.games.dash} ▶</button></h2>
          <div className="sticker-grid">
            {DASH_RIDERS.map(id => {
              const earned = progress.awards.includes(`dash-${id}`);
              return <button key={id} className={`sticker-card ${earned ? "earned" : "locked"}`}
                aria-label={earned ? dino.racers[id] : m.games.dash}
                onClick={() => {
                  if (!earned) return onMode("dash");
                  playTap();
                  say(dino.racers[id]);
                }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" src={`/dash/${earned ? "baby-" + id : "egg"}.webp`} alt="" draggable={false}/>
                <span className="sticker-card-label">{earned ? "🔊" : "?"}</span>
              </button>;
            })}
          </div>
        </section>

        <section className="sticker-shelf">
          <h2 className="sticker-shelf-title">🐾 {m.friends}<button onClick={() => onMode("dance")}>{m.games.dance} ▶</button></h2>
          <div className="sticker-grid sticker-grid-animals">
            <button className={`sticker-card ${chef ? "earned" : "locked"}`}
              onClick={() => onMode("count")} aria-label={m.games.count}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/images/feed-prize.webp" alt="" draggable={false} />
              <span className="sticker-card-label">{chef ? m.cafe.award : "⭐ ▶"}</span>
            </button>
            {STICKER_ANIMALS.map((animal) => {
              const earned = progress.rideAnimals.includes(animal.word);
              return (
                <button
                  key={animal.word}
                  className={`sticker-card ${earned ? "earned" : "locked"}`}
                  style={{ borderColor: earned ? animal.color : undefined }}
                  onClick={() => earned && tapAnimal(animal.word, animal.soundKey)}
                  aria-label={earned ? animal.word : "Locked sticker"}
                  disabled={!earned}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img loading="lazy" src={animal.photo} alt="" draggable={false} />
                  <span className="sticker-card-label" style={{ color: earned ? getReadableRescueColor(animal.color) : undefined }}>
                    {earned ? animal.word : "?"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="sticker-shelf">
          <h2 className="sticker-shelf-title">🫧 {m.rescued}<button onClick={() => onMode("rescue")}>{m.games.rescue} ▶</button></h2>
          <div className="sticker-grid sticker-grid-letters">
            {ALPHABET.map((letter) => {
              const earned = progress.rescueLetters.includes(letter);
              return (
                <button
                  key={letter}
                  className={`sticker-letter ${earned ? "earned" : "locked"}`}
                  onClick={() => {
                    if (!earned) return;
                    playTap();
                    speak(getStandaloneLetterSpeech(letter));
                  }}
                  aria-label={earned ? `Letter ${letter}` : "Locked letter"}
                  disabled={!earned}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </section>

        <section className="sticker-shelf">
          <h2 className="sticker-shelf-title">🔤 {m.words}<button onClick={() => onMode("spelling")}>{m.games.spelling} ▶</button></h2>
          <div className="sticker-grid sticker-grid-words">
            {spellingWords.map((entry) => {
              const earned = progress.spellWords.includes(entry.word);
              return (
                <button
                  key={entry.word}
                  className={`sticker-card sticker-card-word ${earned ? "earned" : "locked"}`}
                  style={{ borderColor: earned ? entry.color : undefined }}
                  onClick={() => {
                    if (!earned) return;
                    playTap();
                    speak(getStickerPhrase(entry.word));
                  }}
                  aria-label={earned ? entry.word : "Locked sticker"}
                  disabled={!earned}
                >
                  <AnimalPhoto lazy word={entry.word} color={entry.color} size={84} />
                  <span className="sticker-card-label" style={{ color: earned ? getReadableRescueColor(entry.color) : undefined }}>
                    {earned ? entry.word : "?"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="sticker-shelf">
          <h2 className="sticker-shelf-title">🕺 {m.moves}<button onClick={() => onMode("dance")}>{m.games.dance} ▶</button></h2>
          <div className="sticker-grid sticker-grid-moves">
            {DANCE_MOVES.map((move) => {
              const earned = progress.danceMoves.includes(move.id);
              return (
                <button
                  key={move.id}
                  className={`sticker-card sticker-card-move ${earned ? "earned" : "locked"}`}
                  onClick={() => {
                    if (!earned) return;
                    playTap();
                    speak(getDanceMovePhrase(move.label));
                  }}
                  aria-label={earned ? move.label : "Locked sticker"}
                  disabled={!earned}
                >
                  <span className="sticker-card-emoji">{move.emoji}</span>
                  <span className="sticker-card-label">{earned ? move.label : "?"}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
