"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useFriendlySpeech } from "@/hooks/use-friendly-speech";
import { useGameAudio } from "@/hooks/use-game-audio";
import { useGameNarration } from "@/hooks/use-game-narration";
import { useLocalGame } from "@/hooks/use-local-game";
import { collect, DIVE_SAVE, diveWords, nextDive, parseDive, reefs } from "@/lib/ocean-adventure";
import { markDiscovery } from "@/lib/world-rewards";
import { Confetti } from "./confetti";
import { DiveTrail } from "./dive-trail";
import "./ocean-adventure.css";

interface Props {
  language: string;
  onHome: () => void;
}

export function OceanAdventure({ language, onHome }: Props) {
  const { state, update } = useLocalGame(DIVE_SAVE, parseDive);
  const { playPop, playPearl, playCelebrate, playNext } = useGameAudio();
  const { say, stop, muted, toggle } = useGameNarration(language);
  const { speak, prefetch, stop: stopCount } = useFriendlySpeech();
  const [loaded, setLoaded] = useState(-1);
  const words = diveWords(language);
  const level = state?.level ?? 0;
  const reef = reefs[level];
  const ready = level === loaded;
  const name = words.friends[reef.friend];
  const friendArt = "/learn/sea/" + reef.friend + ".webp";
  const found = state?.found ?? 0;
  const finished = state?.reunited;
  const reunion = finished && level === reefs.length - 1;
  const prompt = reunion ? words.reunion : finished ? words.welcome(name) :
    found === reef.size ? words.visit(name) : words.clue(found + 1);

  useEffect(() => {
    let active = true;
    const art = [reef.art, reef.tall, "/world/sub.webp", ...reefs.map(r => "/learn/sea/" + r.friend + ".webp")];
    if (language === "en") words.counts.slice(0,reef.size).forEach(phrase => prefetch(phrase));
    Promise.allSettled(art.map(src => {
      const image = new Image();
      image.src = src;
      return image.decode();
    })).then(() => { if (active) setLoaded(level); });
    return () => { active = false; };
  }, [level, reef, language, words, prefetch]);

  const clue = useCallback(() => {
    stopCount();
    say(prompt);
  }, [prompt, say, stopCount]);

  useEffect(() => {
    if (!ready) return;
    const delay = finished || !found ? 350 : found === reef.size ? 1350 : 4500;
    const timer = setTimeout(clue, delay);
    return () => clearTimeout(timer);
  }, [clue, ready, found, finished, reef.size]);

  const arrive = useCallback((index: number) => {
    if (!state || index !== state.found || state.reunited) return;
    update(current => collect(current, index));
    stop();
    stopCount();
    if (index === reef.size) {
      markDiscovery("dive");
      playCelebrate();
    } else {
      playPearl(360 + 110 * index);
      if (!muted) {
        if (language === "en") speak(words.counts[index]);
        else say(words.counts[index]);
      }
    }
  }, [state, update, stop, stopCount, playCelebrate, playPearl, reef.size, muted, language, speak, say, words]);

  return <main className="dive" lang={language} data-zone={level} style={{
    "--water": `url(${reef.art})`, "--deep": `url(${reef.tall})`, "--friend": `url(${friendArt})`,
  } as CSSProperties}>
    <div className="dive-light" aria-hidden="true"/>
    <div className="dive-bubbles" aria-hidden="true">
      {Array.from({ length: 18 }, (_,i) => <i key={i} style={{
        left: (i * 37 % 100) + "%", animationDelay: -i * 1.81 + "s", animationDuration: 7 + i % 6 + "s",
      }}/>)}
    </div>
    <header>
      <button className="dive-button" aria-label={words.home} onClick={onHome}>←</button>
      <button className="dive-clue" onClick={clue} aria-label={words.hint + " · " + prompt}>
        <span>{words.places[level]}</span>
        <strong aria-live="polite">{prompt}</strong>
      </button>
      <button className="dive-button" aria-label={words.voice} aria-pressed={!muted}
        onClick={() => { stopCount(); toggle(); playPop(); }}>{muted ? "🔇" : "🔊"}</button>
    </header>
    {state && ready && (!finished ?
      <DiveTrail key={level} level={level} found={found} name={name} onArrive={arrive} onHint={clue}/> :
      <section className="dive-party">
        <div className="dive-pod" data-reunion={reunion}>
          {(reunion ? reefs : [reef]).map(({ friend }) =>
            <button key={friend} className="dive-pal" aria-label={words.friends[friend]}
              onClick={() => { playPop(); say(words.welcome(words.friends[friend])); }}>
              <span style={{ backgroundImage: `url(/learn/sea/${friend}.webp)` }}/>
            </button>
          )}
        </div>
        <button className="dive-next" onClick={() => { stop(); playNext(); update(nextDive); }}>
          {level === reefs.length - 1 ? words.again : words.next} ➜
        </button>
        <Confetti/>
      </section>)}
    <footer aria-label={found + " / " + reef.size}>
      {Array.from({ length: reef.size }, (_,i) => <i key={i} data-full={i < found} aria-hidden="true">★</i>)}
    </footer>
  </main>;
}
