import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { audio } from "@/audio/audio";
import { Game } from "@/game/game";
import { run } from "./loop";
import { exposeForTests } from "./qa";
import { keyName, save, type Action } from "@/game/save";
import { Credits } from "./Credits";
import { Pause } from "./Pause";
import { Results } from "./Results";
import { PauseButton, Touch } from "./Touch";

const Source = lazy(() => import("./Source"));

const game = new Game();
exposeForTests(game);

type Panel = "none" | "pause" | "credits" | "source";
const coarse = window.matchMedia("(pointer: coarse)").matches;

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useSyncExternalStore(game.subscribe, () => game.scene);
  const [panel, setPanel] = useState<Panel>("none");

  useEffect(() => run(game, canvas.current!), []);

  const open = useCallback((p: Panel) => {
    game.setPaused(p !== "none");
    if (p === "none") audio.resume();
    else audio.suspend();
    setPanel(p);
  }, []);

  useEffect(() => audio.setVolumes(save.sound, save.music), []);

  useEffect(() => {
    const toggle = () =>
      setPanel((p) => {
        const next: Panel = p === "none" ? "pause" : "none";
        game.setPaused(next !== "none");
        if (next === "none") audio.resume();
        else audio.suspend();
        return next;
      });
    const key = (e: KeyboardEvent) => {
      audio.unlock();
      if (e.code === "Escape" || (e.code === "KeyP" && !game.paused)) {
        e.preventDefault();
        if (game.scene !== "done") toggle();
      } else if (e.code === "Enter" && !game.paused && !(e.target as Element).closest?.("button, a")) {
        if (game.scene === "title" || game.scene === "done") game.begin();
      }
    };
    const away = () => {
      if ((game.scene === "fight" || game.scene === "road") && !game.paused) open("pause");
      else audio.suspend();
    };
    const back = () => !game.paused && audio.resume();
    // A phone may throw the page away once it is out of sight, without another word.
    const leaving = () => game.tally();
    window.addEventListener("pagehide", leaving);
    document.addEventListener("visibilitychange", leaving);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", audio.unlock);
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    game.input.onStart = () => {
      audio.unlock();
      if (game.scene === "title" || game.scene === "done") game.begin();
      else toggle();
    };
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", audio.unlock);
      window.removeEventListener("blur", away);
      window.removeEventListener("focus", back);
      window.removeEventListener("pagehide", leaving);
      document.removeEventListener("visibilitychange", leaving);
    };
  }, [open]);

  return (
    <main className={`${coarse ? "touch" : ""} scene-${scene}`}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="Box Battle. Press Enter to begin." />
        {scene === "title" && panel === "none" && <Title />}
        {scene === "done" && game.result && <Results result={game.result} onAgain={() => game.begin()} onTitle={() => game.toTitle()} />}
        {panel === "pause" && (
          <Pause
            inRun={scene !== "title"}
            onClose={() => open("none")}
            onQuit={() => {
              open("none");
              game.toTitle();
            }}
          />
        )}
        {panel === "credits" && <Credits onClose={() => open("none")} />}
      </div>
      {coarse && panel === "none" && scene !== "done" && <Touch input={game.input} />}
      {(scene === "title" || scene === "done") && panel === "none" && (
        <nav className="links">
          <button onClick={() => open("pause")}>Options</button>
          <button onClick={() => open("credits")}>Credits</button>
          <button onClick={() => open("source")}>Source</button>
        </nav>
      )}
      {scene !== "title" && scene !== "done" && coarse && panel === "none" && <PauseButton onClick={() => open("pause")} />}
      {panel === "source" && (
        <Suspense fallback={null}>
          <Source onClose={() => open("none")} />
        </Suspense>
      )}
    </main>
  );
}

const KEYS: readonly { name: string; actions: readonly Action[]; pad: string }[] = [
  { name: "Move", actions: ["left", "right"], pad: "Stick" },
  { name: "Jump, twice", actions: ["jump"], pad: "A" },
  { name: "Strike", actions: ["slash"], pad: "X" },
  { name: "Dash", actions: ["dash"], pad: "B" },
];

/** Which key is which, and nothing about what they are for. Each goes once you have used it. */
function Title() {
  const [device, setDevice] = useState(game.input.device);
  const [used, setUsed] = useState("");
  useEffect(() => {
    const t = window.setInterval(() => {
      setUsed([...game.input.used].join());
      setDevice(game.input.device);
    }, 120);
    return () => window.clearInterval(t);
  }, []);
  const pad = device === "pad";
  if (coarse && !pad) return null;
  return (
    <p className="keys">
      {KEYS.map(({ name, actions, pad: button }) => {
        const caps = pad ? [button] : actions.map((a) => keyName(save.bindings[a][0]));
        return (
          <span
            key={name}
            role="img"
            aria-label={`${name}: ${caps.join(", ")}`}
            className={actions.some((a) => used.split(",").includes(a)) ? "used" : ""}
          >
            {caps.map((c) => (
              <kbd key={c}>{c}</kbd>
            ))}
          </span>
        );
      })}
    </p>
  );
}
