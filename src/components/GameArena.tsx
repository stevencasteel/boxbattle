import "./GameArena.css";
import { useCallback, useEffect, useRef } from "react";
import { Engine } from "@/core/Engine";
import { World } from "@/core/World";
import { WorldRenderer } from "@/core/WorldRenderer";
import { defaultLevelConfig } from "@/core/levelData";
import { inputProvider } from "@/core/InputProvider";
import { useSessionStore, useGameplayStore } from "@/store/useGameStore";
import { eventBroker } from "@/core/eventBroker";
import { soundSynth } from "@/core/SoundSynth";
import { saveManager } from "@/core/SaveManager";
import { settingsManager } from "@/core/SettingsManager";
import type { IInputProvider } from "@/core/Interfaces";
import { runStats } from "@/hooks/useRunStats";
import { ResultsCard } from "@/components/ResultsCard";

interface GameArenaProps {
  triggerDialogue?: (speaker: "player" | "boss", text: string) => void;
  playHoverTick: () => void;
}

export function GameArena({ playHoverTick }: GameArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);

  const currentScreen = useSessionStore((state) => state.currentScreen);
  const gameResult = useSessionStore((state) => state.gameResult);
  const menuIndex = useSessionStore((state) => state.menuIndex);
  const navTo = useSessionStore((state) => state.navTo);
  const setMenuIndex = useSessionStore((state) => state.setMenuIndex);
  const retryCount = useSessionStore((state) => state.retryCount);
  const resetGameSession = useGameplayStore((state) => state.resetGameSession);
  /** Stable accessor so the results card can freeze the arena's final frame behind itself. */
  const getArenaCanvas = useCallback(() => canvasRef.current, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not construct 2D context.");

    // Run clock: the engine calls input.update() exactly once per fixed 60Hz step (and once per frame while
    // paused), so counting un-paused updates measures true simulation time for the results card.
    const detachRunStats = runStats.attach();
    const trackedInput: IInputProvider = {
      update: () => {
        if (engineRef.current && !engineRef.current.isPaused) runStats.tick();
        inputProvider.update();
      },
      postUpdate: () => inputProvider.postUpdate(),
      isPauseJustPressed: () => inputProvider.isPauseJustPressed(),
      triggerHapticFeedback: (strength) => inputProvider.triggerHapticFeedback(strength),
      isPressed: (action) => inputProvider.isPressed(action),
      isJustPressed: (action) => inputProvider.isJustPressed(action),
      cleanup: () => inputProvider.cleanup(),
    };

    const world = new World(defaultLevelConfig.solids, defaultLevelConfig.hazards, defaultLevelConfig.onewayPlatforms, eventBroker, soundSynth, trackedInput);
    const renderer = new WorldRenderer(ctx);
    const engine = new Engine(world, renderer);
    engineRef.current = engine;
    inputProvider.setKeyMap(settingsManager.getKeyMap());
    engine.start();

    useSessionStore.getState().setGameResult("PLAYING");

    const vignette = canvas.parentElement?.querySelector(".vignette-overlay") as HTMLDivElement | null;

    const updateVignette = (hp: number) => {
      const isGameOver = useSessionStore.getState().gameResult !== "PLAYING";
      if (vignette) {
        if (hp === 1 && !isGameOver) {
          vignette.classList.add("vignette-pulse");
        } else {
          vignette.classList.remove("vignette-pulse");
        }
      }
    };

    const unsubHurt = eventBroker.subscribe("PLAYER_HURT", ({ currentHealth }) => {
      updateVignette(currentHealth);
    });
    const unsubHealed = eventBroker.subscribe("PLAYER_HEALED", ({ currentHealth }) => {
      updateVignette(currentHealth);
    });

    const unsubSession = useSessionStore.subscribe((state) => {
      if (state.gameResult !== "PLAYING") {
        updateVignette(0);
      } else {
        updateVignette(useGameplayStore.getState().playerHP);
      }
    });

    const initialHP = useGameplayStore.getState().playerHP;
    updateVignette(initialHP);

    const unsubStateProjected = eventBroker.subscribe("STATE_PROJECTED", (payload) => {
      const store = useGameplayStore.getState();
      store.setPlayerHP(payload.playerHP);
      store.setBossHP(payload.bossHP);
      store.setHealingCharges(payload.healingCharges);
      store.setDetermination(payload.determination);
    });

    const unsubGameOver = eventBroker.subscribe("GAME_OVER", () => {
      useSessionStore.getState().setGameResult("GAMEOVER");
    });

    const unsubVictory = eventBroker.subscribe("VICTORY", () => {
      useSessionStore.getState().setGameResult("VICTORY");
    });

    const unsubRecordLoss = eventBroker.subscribe("RECORD_LOSS", () => {
      saveManager.recordLoss();
    });

    const unsubRecordWin = eventBroker.subscribe("RECORD_WIN", () => {
      saveManager.recordWin();
    });

    const unsubSessionReset = eventBroker.subscribe("SESSION_RESET", () => {
      useSessionStore.getState().setGameResult("PLAYING");
    });

    return () => {
      unsubHurt();
      unsubHealed();
      unsubSession();
      unsubStateProjected();
      unsubGameOver();
      unsubVictory();
      unsubRecordLoss();
      unsubRecordWin();
      unsubSessionReset();
      detachRunStats();
      engine.cleanup();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const unsub = useSessionStore.subscribe((state) => {
      if (!engineRef.current) return;
      const isPlaying = state.currentScreen === "PLAYING";
      engineRef.current.isPaused = !isPlaying;
      inputProvider.setActive(isPlaying);
    });

    const isPlaying = useSessionStore.getState().currentScreen === "PLAYING";
    engine.isPaused = !isPlaying;
    inputProvider.setActive(isPlaying);

    return () => unsub();
  }, []);

  const initialRetryCountRef = useRef(retryCount);

  useEffect(() => {
    if (currentScreen === "PLAYING" && retryCount > initialRetryCountRef.current) {
      engineRef.current?.reset();
    }
  }, [retryCount, currentScreen]);

  return (
    <div className="w-full" style={{ display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0 }}>
      <div
        style={{ flexGrow: 1, position: "relative", display: "flex", width: "100%", overflow: "hidden", minHeight: 0 }}
      >
        <div
          style={{
            position: "relative",
            margin: "0 auto",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            maxWidth: "100%",
            maxHeight: "100%",
            aspectRatio: "1/1",
            width: "100%",
            height: "100%",
          }}
        >
          <canvas
            ref={canvasRef}
            width={1000}
            height={1000}
            className="crt-scanlines"
            style={{
              // Under the results card the arena is shown as a frozen snapshot (ResultsCard captures this canvas once),
              // so the live canvas is hidden and every reveal frame stays cheap to composite. On menus the engine does
              // not paint at all and the opaque menu covers it: hidden too, so the compositor never draws it there.
              visibility: gameResult === "PLAYING" && currentScreen === "PLAYING" ? "visible" : "hidden",
              background: "#07080b",
              display: "block",
              width: "100%",
              height: "100%",
              objectFit: "contain",
              borderRadius: "16px",
              overflow: "hidden"
            }}
          />

          <div className="vignette-overlay" style={{ borderRadius: "16px" }} />

          {gameResult !== "PLAYING" && (
            <ResultsCard
              key={`${gameResult}-${retryCount}`}
              victory={gameResult === "VICTORY"}
              arenaSource={getArenaCanvas}
              menuIndex={menuIndex}
              playHoverTick={playHoverTick}
              setMenuIndex={setMenuIndex}
              onRetry={() => {
                resetGameSession();
                navTo("PLAYING");
              }}
              onMenu={() => navTo("TITLE")}
            />
          )}
        </div>
      </div>
    </div>
  );
}
