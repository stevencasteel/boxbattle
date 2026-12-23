import { useEffect, useRef } from "react";
import type { Result } from "@/game/run";

export const clock = (s: number): string => {
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, "0")}`;
};

export function Results({ result: r, onAgain, onTitle }: { result: Result; onAgain: () => void; onTitle: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  const falls = r.deaths === 0 ? "You never fell" : r.deaths === 1 ? "You fell once" : `You fell ${r.deaths} times`;
  return (
    <section className="results">
      <header>
        <h1>{clock(r.time)}</h1>
        <p>
          {r.notes} notes. {falls}.
          {!r.first && (
            <>
              <br />
              {r.record ? "Your best yet." : `Your best is ${clock(r.best)}.`}
            </>
          )}
        </p>
      </header>
      <div className="row">
        <button ref={first} onClick={onAgain}>
          Again
        </button>
        <button onClick={onTitle}>Title</button>
      </div>
    </section>
  );
}
