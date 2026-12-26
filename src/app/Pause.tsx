import { useEffect, useRef, useState, type KeyboardEvent as ReactKey } from "react";
import { audio } from "@/audio/audio";
import { ACTIONS, DEFAULT_BINDINGS, keyName, persist, playable, save, type Action } from "@/game/save";

const LABEL: Record<Action, string> = { left: "Left", right: "Right", up: "Up", down: "Down", jump: "Jump", slash: "Strike", dash: "Dash" };

/** Pause and options are the same screen: everything there is to change, in one place. */
interface Props {
  inRun: boolean;
  onClose: () => void;
  onQuit: () => void;
  /** Inside the box there may be a fight to begin again, and somewhere to go back to. Not given, if there isn't. */
  onRestart?: () => void;
  onLeave?: () => void;
}

export function Pause({ inRun, onClose, onQuit, onRestart, onLeave }: Props) {
  const panel = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [, redraw] = useState(0);
  const [asking, setAsking] = useState<Action | null>(null);
  /** Starting over has been pressed once, and when. */
  const [armed, setArmed] = useState(false);
  const armedAt = useRef(0);
  const change = (fn: () => void) => {
    fn();
    persist();
    audio.setVolumes(save.sound, save.music);
    redraw((n) => n + 1);
  };

  // The way back is the last thing on the sheet and the first under your finger. Down from it is the first setting.
  useEffect(() => back.current?.focus(), []);

  useEffect(() => {
    if (!asking) return;
    const listen = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      // A key the game would never hear changes nothing, the same as Escape.
      if (playable(e.code)) {
        change(() => {
          // A key does one thing, so whoever had it gives it up. If it was their last, they swap.
          let mine = save.bindings[asking].filter((k) => k !== e.code);
          for (const a of ACTIONS) {
            if (a === asking || !save.bindings[a].includes(e.code)) continue;
            const rest = save.bindings[a].filter((k) => k !== e.code);
            save.bindings[a] = rest.length ? rest : mine.slice(0, 1);
            if (!rest.length) mine = mine.slice(1);
          }
          save.bindings[asking] = [e.code, ...mine].slice(0, 3);
        });
      }
      setAsking(null);
    };
    window.addEventListener("keydown", listen, true);
    return () => window.removeEventListener("keydown", listen, true);
  }, [asking]);

  const walk = (e: ReactKey) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!step || asking) return;
    e.preventDefault();
    const all = [...panel.current!.querySelectorAll<HTMLElement>("button, input")];
    const next = all.indexOf(document.activeElement as HTMLElement) + step;
    // Off the bottom is back to the first setting, never round to Quit: leaving the run mustn't be one press from going on.
    (next < all.length ? all[next] : panel.current!.querySelector<HTMLElement>(".settings input"))?.focus();
  };

  const slider = (label: string, key: "sound" | "music") => (
    <label className="line">
      <span>{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.1}
        value={save[key]}
        style={{ "--v": save[key] } as React.CSSProperties}
        onChange={(e) => change(() => (save[key] = Number(e.target.value)))}
        // How loud that is, once it is let go of.
        onPointerUp={() => audio.sample(save[key])}
        onKeyUp={(e) => /^Arrow(Left|Right)$/.test(e.key) && audio.sample(save[key])}
      />
    </label>
  );
  const toggle = (label: string, key: "shake" | "unbreakable", note?: string) => (
    <button className="line" role="switch" aria-checked={save[key]} onClick={() => change(() => (save[key] = !save[key]))}>
      <span>{label}</span>
      <b>{save[key] ? "On" : "Off"}</b>
      <i />
      {note && <small>{note}</small>}
    </button>
  );

  return (
    <section className={`panel ${inRun ? "paused" : "options"}`} ref={panel} onKeyDown={walk}>
      <div className="sheet">
        <h2>{inRun ? "Paused" : "Options"}</h2>
        {/* Up here by itself, as far as it can be from what you press without looking. */}
        {inRun && (
          <div className="ways">
            {onRestart && (
              <button className="line quit" onClick={onRestart}>
                <span>Begin again</span>
              </button>
            )}
            {onLeave && (
              <button className="line quit" onClick={onLeave}>
                <span>Back to the bottom</span>
              </button>
            )}
            <button className="line quit" onClick={onQuit}>
              <span>Quit to title</span>
            </button>
          </div>
        )}
        {/* The only way to be rid of a run that is being kept. In the same place, for the same reason. */}
        {!inRun && save.kept && (
          <button
            className="line quit"
            onClick={() => {
              // It can't be undone, so it takes two, and two by accident come closer together than that.
              if (!armed) {
                armedAt.current = performance.now();
                return setArmed(true);
              }
              if (performance.now() - armedAt.current < 500) return;
              change(() => (save.kept = null));
              back.current?.focus();
            }}
            onBlur={() => setArmed(false)}
            onKeyDown={(e) => e.repeat && e.preventDefault()}
          >
            <span>{armed ? "Start over?" : "Start over"}</span>
          </button>
        )}
        <div className="settings">
          {slider("Sound", "sound")}
          {slider("Music", "music")}
          {toggle("Screen shake", "shake")}
          {toggle("Unbreakable", "unbreakable", "Edges never break. Best times aren’t kept.")}
        </div>
        {/* Where you go down one side, what you do down the other. */}
        <div className="binds">
          {ACTIONS.map((a) => (
            <button key={a} className={`line ${asking === a ? "asking" : ""}`} onClick={() => setAsking(a)}>
              <span>{LABEL[a]}</span>
              <kbd>{asking === a ? "…" : keyName(save.bindings[a][0])}</kbd>
            </button>
          ))}
          <button className="line reset" onClick={() => change(() => (save.bindings = structuredClone(DEFAULT_BINDINGS)))}>
            <span>Reset keys</span>
          </button>
        </div>
        <button ref={back} className="ticket" onClick={onClose}>
          {inRun ? "Keep going" : "Done"}
        </button>
      </div>
    </section>
  );
}
