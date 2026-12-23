import { useEffect, useRef } from "react";

/** Who, with what, and how. */
export function Credits({ onClose }: { onClose: () => void }) {
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus({ preventScroll: true }), []);
  return (
    <section className="panel credits">
      <div className="sheet">
        <h2>Box Battle</h2>
        <div className="who">
          <p>A game by Steven Casteel.</p>
          <a className="line" href="https://www.stevencasteel.com" target="_blank" rel="noopener noreferrer">
            <span>stevencasteel.com</span>
          </a>
        </div>
        <p className="with">AI co-pilots: Gemini&nbsp;2.5&nbsp;Pro, Gemini&nbsp;3.5&nbsp;Flash, Claude.</p>
        <p className="how">Every shape is drawn and every sound is synthesised as you play. The type is Jost, by Owen&nbsp;Earl.</p>
        <button ref={done} className="ticket" onClick={onClose}>
          Done
        </button>
      </div>
    </section>
  );
}
