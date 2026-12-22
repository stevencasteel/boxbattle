import { useEffect, useRef } from "react";

export function Credits({ onClose }: { onClose: () => void }) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus(), []);
  return (
    <section className="panel credits">
      <h2>Box Battle</h2>
      <p>
        A game by Steven Casteel.
        <br />
        <a href="https://www.stevencasteel.com" target="_blank" rel="noopener noreferrer">
          stevencasteel.com
        </a>
      </p>
      <p>AI co-pilots: Gemini 2.5 Pro, Gemini 3.5 Flash, Claude.</p>
      <p>Every shape is drawn and every sound is synthesised as you play. The type is Jost, by Owen Earl.</p>
      <button ref={done} className="line lead" onClick={onClose}>
        <span>Done</span>
      </button>
    </section>
  );
}
