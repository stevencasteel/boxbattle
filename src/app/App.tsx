import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { audio } from "@/audio/audio";
import { Game } from "@/game/game";
import { run } from "./loop";
import { padMenu } from "./padMenu";
import { exposeForTests } from "./qa";
import { keyName, save, type Action } from "@/game/save";
import { Credits } from "./Credits";
import { Pause } from "./Pause";
import { Results } from "./Results";
import { PauseButton, Touch } from "./Touch";

/** If it can't be fetched, the sheet is put away again and the game stays where it was. */
function Gone({ onClose }: { onClose: () => void }) {
  useEffect(onClose, [onClose]);
  return <></>;
}
const Source = lazy(() => import("./Source").catch(() => ({ default: Gone })));

const game = new Game();
exposeForTests(game);

type Panel = "none" | "pause" | "credits" | "source";
const coarse = window.matchMedia("(pointer: coarse)").matches;

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useSyncExternalStore(game.subscribe, () => game.scene);
  const [panel, setPanel] = useState<Panel>("none");

  useEffect(() => run(game, canvas.current!), []);
  useEffect(() => padMenu(game), []);

  const opener = useRef("");
  const open = useCallback((p: Panel) => {
    const at = document.activeElement;
    if (p !== "none" && at?.matches(".links button:focus-visible")) opener.current = at.textContent!;
    game.setPaused(p !== "none");
    // Always from a click, which is as good a time as any to unlock, if nothing has yet.
    if (p === "none") audio.unlock();
    else audio.suspend();
    setPanel(p);
  }, []);

  // A panel put away gives the keys back to the link that opened it. Not after a click: Space there is a jump.
  useEffect(() => {
    if (panel !== "none") return;
    [...document.querySelectorAll<HTMLElement>(".links button")].find((b) => b.textContent === opener.current)?.focus();
    opener.current = "";
  }, [panel]);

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
    // While paused it stays silent: whatever is pressed in the menu, the sound comes back when play does.
    const unlock = () => {
      if (!game.paused) audio.unlock();
    };
    const key = (e: KeyboardEvent) => {
      unlock();
      // Walking off lets go of a link, or the next jump would press it.
      const link = (e.target as Element).closest?.(".links button");
      if (link && [...save.bindings.left, ...save.bindings.right].includes(e.code)) (link as HTMLElement).blur();
      if (e.code === "Escape" || (e.code === "KeyP" && !game.paused)) {
        e.preventDefault();
        if (game.scene !== "done" || game.paused) toggle();
      } else if (e.code === "Enter" && !game.paused && !(e.target as Element).closest?.("button, a")) {
        if (game.scene === "title" || game.scene === "done") game.begin();
      }
    };
    // Nothing goes on without you: only the title and the results wait by themselves.
    const away = () => {
      if (game.scene !== "title" && game.scene !== "done" && !game.paused) open("pause");
      else audio.suspend();
    };
    const back = () => !game.paused && audio.resume();
    // Phones may hide the page and never say it has lost focus, and may throw it away without another word.
    const seen = () => {
      game.tally();
      if (document.hidden) away();
      else back();
    };
    const leaving = () => game.tally();
    window.addEventListener("pagehide", leaving);
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("blur", away);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", seen);
    game.input.onStart = () => {
      unlock();
      // With a sheet open it puts that away, wherever we are.
      if (!game.paused && (game.scene === "title" || game.scene === "done")) game.begin();
      else toggle();
    };
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("blur", away);
      window.removeEventListener("focus", back);
      window.removeEventListener("pagehide", leaving);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [open]);

  const { inside } = game;
  /** Put this away, and then do that. */
  const then = (what: () => void) => () => {
    open("none");
    what();
  };

  return (
    <main className={`${coarse ? "touch" : ""} scene-${scene}`}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label="Box Battle. Press Enter to begin." />
        {scene === "title" && panel === "none" && <Title />}
        {scene === "done" && game.result && (
          <Results
            result={game.result}
            under={panel !== "none"}
            onAgain={() => game.begin()}
            onTitle={() => game.toTitle()}
            onBackIn={() => inside.door.go()}
          />
        )}
        {panel === "pause" && (
          <Pause
            inRun={scene !== "title" && scene !== "done"}
            onClose={() => open("none")}
            onQuit={() => {
              open("none");
              game.toTitle();
            }}
            onRestart={inside.canRestart ? then(() => inside.restart()) : undefined}
            onLeave={inside.canLeave ? then(() => inside.goBack()) : undefined}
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
