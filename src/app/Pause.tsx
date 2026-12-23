import { useEffect, useRef, useState, type KeyboardEvent as ReactKey } from "react";
import { audio } from "@/audio/audio";
import { ACTIONS, DEFAULT_BINDINGS, keyName, persist, save, type Action } from "@/game/save";

const LABEL: Record<Action, string> = { left: "Left", right: "Right", up: "Up", down: "Down", jump: "Jump", slash: "Strike", dash: "Dash" };

/** Pause and options are the same screen: everything there is to change, in one place. */
export function Pause({ inRun, onClose, onQuit }: { inRun: boolean; onClose: () => void; onQuit: () => void }) {
  const panel = useRef<HTMLElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const [, redraw] = useState(0);
  const [asking, setAsking] = useState<Action | null>(null);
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
      if (e.code !== "Escape") {
        change(() => {
          // A key does one thing. Whoever had it gives it up, unless it was their last.
          for (const a of ACTIONS) {
            const rest = save.bindings[a].filter((k) => k !== e.code);
            if (a !== asking && rest.length) save.bindings[a] = rest;
          }
          save.bindings[asking] = [e.code, ...save.bindings[asking].filter((k) => k !== e.code)].slice(0, 3);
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
    // It stops at both ends. If it went round, leaving the run would be one press from going on with it.
    all[all.indexOf(document.activeElement as HTMLElement) + step]?.focus();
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
          <button className="line quit" onClick={onQuit}>
            <span>Quit to title</span>
          </button>
        )}
        {/* The only way to be rid of a run that is being kept. In the same place, for the same reason. */}
        {!inRun && save.kept && (
          <button
            className="line quit"
            onClick={() => {
              change(() => (save.kept = null));
              back.current?.focus();
            }}
          >
            <span>Start over</span>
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
