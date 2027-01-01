"use client";

import { useEffect, useRef } from "react";
import { MEMORY_MATCH_ANIMALS } from "@/lib/memory-match-data";
import { memoryArt } from "@/lib/memory-treasures";
import { memoryWords } from "@/lib/memory-words";

interface MemoryShelfProps {
  language: string;
  toys: string[];
  onToy: (word: string) => void;
  onClose: () => void;
}

export function MemoryShelf({ language, toys, onToy, onClose }: MemoryShelfProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const words = memoryWords(language);
  const missing = MEMORY_MATCH_ANIMALS.map(animal => animal.word).filter(word => !toys.includes(word));
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog className="memory-shelf" ref={dialog} onCancel={onClose} aria-labelledby="shelf-title">
      <header>
        <h2 id="shelf-title">{words.toys} · {toys.length}/{MEMORY_MATCH_ANIMALS.length}</h2>
        <button className="match-button" onClick={onClose} aria-label={words.close}>×</button>
      </header>
      <div className="toy-collection">
        {[...toys, ...missing].map(word => (
          <button key={word} onClick={() => onToy(word)} data-owned={toys.includes(word)}
            aria-label={toys.includes(word) ? words.name(word) : words.mystery}>
            <span style={{ backgroundImage: `url(${memoryArt(word)})` }}/>
          </button>
        ))}
      </div>
    </dialog>
  );
}
