import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { audio } from "@/game/audio";
import { Game } from "@/game/game";
import { run } from "@/game/loop";
import { exposeForTests } from "@/game/qa";
import { keyName, save } from "@/game/save";
import { Credits } from "./Credits";
import { Pause } from "./Pause";
import { Results } from "./Results";
import { Touch } from "./Touch";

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

  useEffect(() => {
    const toggle = () => setPanel((p) => {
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
        if (game.scene === "title") game.begin();
        else if (game.scene === "done") game.again();
      }
    };
    const away = () => {
      if (game.scene === "fight" && !game.paused) open("pause");
      else audio.suspend();
    };
    const back = () => !game.paused && audio.resume();
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", audio.unlock);
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    game.input.onStart = () => {
      audio.unlock();
      if (game.scene === "title") game.begin();
      else if (game.scene === "done") game.again();
      else toggle();
    };
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", audio.unlock);
      window.removeEventListener("blur", away);
      window.removeEventListener("focus", back);
    };
  }, [open]);

  return (
    <main className={`${coarse ? "touch" : ""} scene-${scene}`}>
      <div className="stage">
        <canvas ref={canvas} />
        {scene === "title" && panel === "none" && <Title />}
        {scene === "done" && game.result && <Results result={game.result} onAgain={() => game.again()} onTitle={() => game.toTitle()} />}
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
      {scene !== "title" && scene !== "done" && coarse && panel === "none" && (
        <button className="pause-button" aria-label="Pause" onClick={() => open("pause")}>
          <i />
          <i />
        </button>
      )}
      {panel === "source" && (
        <Suspense fallback={null}>
          <Source onClose={() => open("none")} />
        </Suspense>
      )}
    </main>
  );
}

function Title() {
  const [ready, setReady] = useState(false);
  const [device, setDevice] = useState(game.input.device);
  useEffect(() => {
    const t = window.setInterval(() => {
      setReady(game.eye > 0.5 || game.time > 14);
      setDevice(game.input.device);
    }, 120);
    return () => window.clearInterval(t);
  }, []);
  const pad = device === "pad";
  const k = (a: "jump" | "slash" | "dash") => <kbd>{pad ? { jump: "A", slash: "X", dash: "B" }[a] : keyName(save.bindings[a][0])}</kbd>;
  return (
    <>
      <p className="premise">
        Strike in the air, and every hit is the next note.
        <br />
        Touch the floor, and the music stops.
      </p>
      <p className={`begin ${ready ? "on" : ""}`}>Strike the eye to begin</p>
      {(!coarse || pad) && (
        <p className="keys">
          <span>
            {pad ? (
              <kbd>Stick</kbd>
            ) : (
              <>
                <kbd>{keyName(save.bindings.left[0])}</kbd>
                <kbd>{keyName(save.bindings.right[0])}</kbd>
              </>
            )}{" "}
            move
          </span>
          <span>{k("jump")} jump, twice</span>
          <span>{k("slash")} strike</span>
          <span>{k("dash")} dash</span>
        </p>
      )}
    </>
  );
}
