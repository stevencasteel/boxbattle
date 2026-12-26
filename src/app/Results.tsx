import { useEffect, useRef, type KeyboardEvent as ReactKey } from "react";
import { clock as whole } from "@/engine/time";
import type { Result } from "@/game/run";
import { save } from "@/game/save";

export const clock = (s: number): string => {
  // To the tenth first, or there would be a 0:60.0.
  const tenths = Math.round(s * 10);
  // Nobody who has been in there for hours wants to know about the tenths.
  if (tenths >= 36000) return whole(tenths / 10);
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`;
};

interface Props {
  result: Result;
  /** A panel is over it, and nothing here can be reached. */
  under: boolean;
  onAgain: () => void;
  onTitle: () => void;
  /** Down again, for somebody who has only just come out. */
  onBackIn: () => void;
}

export function Results({ result: r, under, onAgain, onTitle, onBackIn }: Props) {
  const first = useRef<HTMLButtonElement>(null);
  const quiet = useRef(Infinity);
  useEffect(() => {
    first.current?.focus();
    quiet.current = performance.now() + 1000;
  }, []);
  // Whoever is still jumping as these arrive presses nothing: a jump key counts once it has been left alone a moment.
  const mashing = (e: ReactKey) => {
    if (e.code !== "Space" && !save.bindings.jump.includes(e.code)) return;
    const now = performance.now();
    if (e.repeat || now < quiet.current) e.preventDefault();
    quiet.current = Math.max(quiet.current, now + 600);
  };
  const falls = r.deaths === 0 ? "You never fell" : r.deaths === 1 ? "You fell once" : `You fell ${r.deaths} times`;
  return (
    <section className="results" inert={under} onKeyDown={mashing}>
      <header>
        <h1>{clock(r.time)}</h1>
        <p>
          {r.inside ? "Six faces" : `${r.notes} notes`}. {falls}.
          {!r.first && r.best !== null && (
            <>
              <br />
              {r.record ? "Your best yet." : `Your best is ${clock(r.best)}.`}
            </>
          )}
        </p>
      </header>
      <div className="row">
        <button ref={first} onClick={r.inside ? onBackIn : onAgain}>
          {r.inside ? "Back in" : "Again"}
        </button>
        <button onClick={onTitle}>Title</button>
      </div>
    </section>
  );
}
