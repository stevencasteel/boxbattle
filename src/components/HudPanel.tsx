import { useEffect, useRef, useState, type ReactNode } from "react";
import { eventBroker } from "@/core/eventBroker";
import { Heart, Skull } from "lucide-react";
import { useTutorialStore } from "@/store/useTutorialStore";
import { settingsManager } from "@/core/SettingsManager";
import { useGameplayStore, useSessionStore } from "@/store/useGameStore";
import { Action } from "@/core/InputProvider";
import { soundSynth } from "@/core/SoundSynth";
import { inputProvider } from "@/core/InputProvider";
import { UNITS } from "@/core/Units";
import {
  BOSS_NAME,
  ROMAN,
  bossPercent,
  phaseArenaName,
  phaseForBossHP,
  useBattleState,
  type BattleState,
  type BossPhase,
} from "@/hooks/useBattleStatus";
import { runStats } from "@/hooks/useRunStats";

interface HudPanelProps {
  isTouchDevice: boolean;
  isPlayingScreen: boolean;
}

/** The phase-break alarm holds this long in SIMULATION time, so it can never outlive the arena's own title card by much. */
const PHASE_BREAK_S = 2.8;
/** The calibration ritual belongs to the first seconds of a run; past this (sim time) the centre slot is the fight's. */
const TUTORIAL_RETIRE_S = 3;
/** How often the HUD samples the run clock while a timed state (break alarm / tutorial) is up. */
const CLOCK_POLL_MS = 120;
const HEAL_SLOTS = 3;

// ---------------------------------------------------------------------------
// Player integrity (LED pips) — always bound to the store's playerHP while a run exists.
// ---------------------------------------------------------------------------

function PlayerHpDisplay({ isTouchDevice, attract }: { isTouchDevice: boolean; attract: boolean }) {
  const playerHP = useGameplayStore((state) => state.playerHP);
  const gameResult = useSessionStore((state) => state.gameResult);
  const activeHP = attract ? UNITS.PLAYER_MAX_HP : Math.max(0, playerHP);
  // Low-HP stress (heartbeat audio + shiver) only while the fight is live; pips themselves always show the truth.
  const lowHpStress = !attract && gameResult === "PLAYING" && activeHP === 1;

  useEffect(() => {
    if (soundSynth.initialized) soundSynth.setLowHPStatus(lowHpStress);
  }, [lowHpStress]);

  const prevHpRef = useRef(activeHP);
  const [animationClasses, setAnimationClasses] = useState<string[]>(Array(UNITS.PLAYER_MAX_HP).fill(""));

  useEffect(() => {
    const prevHP = prevHpRef.current;
    if (activeHP === prevHP || attract) {
      prevHpRef.current = activeHP;
      return;
    }
    const tookDamage = activeHP < prevHP;
    const healed = activeHP > prevHP;

    const nextCls = Array<string>(UNITS.PLAYER_MAX_HP).fill("");
    for (let i = 0; i < UNITS.PLAYER_MAX_HP; i++) {
      if (tookDamage && i === activeHP) {
        nextCls[i] = "led-shaking-die";
      } else if (healed && i === activeHP - 1) {
        nextCls[i] = "led-elastic-spring";
      } else if (tookDamage && i < activeHP) {
        nextCls[i] = "led-spring-impact";
      }
    }
    setAnimationClasses(nextCls);
    prevHpRef.current = activeHP;

    const timer = setTimeout(() => {
      setAnimationClasses(Array(UNITS.PLAYER_MAX_HP).fill(""));
    }, 500);
    return () => clearTimeout(timer);
  }, [activeHP, attract]);

  // Attract mode shows the integrity a fresh run starts with (store playerHP = max): every pip lit, one shared
  // breathing glow. No per-pip chase, so no frame can ever read as a partial (wrong) HP count.
  const pips = [...Array(UNITS.PLAYER_MAX_HP)].map((_, i) => {
    const isLit = i < activeHP;
    return (
      <div
        key={i}
        id={`hud-${isTouchDevice ? "m" : "d"}-php-${i}`}
        className={`led-dot ${isLit ? "led-green" : "led-off"} ${attract ? "led-standby" : ""} ${animationClasses[i]}`}
        style={{
          width: isTouchDevice ? "8px" : "100%",
          height: isTouchDevice ? "8px" : "10px",
        }}
      />
    );
  });

  if (isTouchDevice) {
    return (
      <div
        id="hud-m-hp-group"
        className={lowHpStress ? "hud-stress-shiver" : ""}
        style={{ display: "flex", alignItems: "center", gap: "4px" }}
      >
        <span
          style={{
            fontSize: "9px",
            color: "var(--signal-green)",
            fontWeight: "bold",
            display: "flex",
            alignItems: "center",
            gap: "4px",
          }}
        >
          <Heart size={10} fill="var(--signal-green)" style={{ flexShrink: 0 }} /> HP
        </span>
        <div className="flex-row" style={{ gap: "3px" }}>
          {pips}
        </div>
      </div>
    );
  }

  return (
    <div
      id="hud-d-hp-group"
      className={`hud-panel-block ${lowHpStress ? "hud-stress-shiver" : ""}`}
      style={{ gap: "5px", position: "relative" }}
    >
      <span className="hud-panel-title hud-title-row">
        <Heart size={12} fill="var(--signal-green)" style={{ color: "var(--signal-green)", flexShrink: 0 }} />
        {attract ? "PLAYER 1" : "PLAYER"}
        <span className={`hud-num ${attract ? "is-dim" : activeHP <= 1 ? "is-red" : "is-green"}`}>
          {attract ? "READY" : `${activeHP}/${UNITS.PLAYER_MAX_HP}`}
        </span>
      </span>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${UNITS.PLAYER_MAX_HP}, 12px)`,
          gap: "6px",
          alignItems: "center",
        }}
      >
        {pips}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Healing charges (violet = resolve) & determination bar
// ---------------------------------------------------------------------------

interface HealingAndDeterminationProps {
  isTouchDevice: boolean;
  attract: boolean;
  showTip: boolean;
}

function HealingAndDetermination({ isTouchDevice, attract, showTip }: HealingAndDeterminationProps) {
  const healingCharges = useGameplayStore((state) => state.healingCharges);
  const determination = useGameplayStore((state) => state.determination);

  const activeHealCharges = attract ? 0 : healingCharges;
  const activeDet = attract ? 0 : determination;

  const prevChargesRef = useRef(activeHealCharges);
  const [chargeAnims, setChargeAnims] = useState<string[]>(Array(HEAL_SLOTS).fill(""));

  useEffect(() => {
    const prev = prevChargesRef.current;
    if (activeHealCharges === prev) return;
    const gained = activeHealCharges > prev;
    const nextCls = Array<string>(HEAL_SLOTS).fill("");
    for (let i = 0; i < HEAL_SLOTS; i++) {
      if (gained && i === activeHealCharges - 1) nextCls[i] = "led-elastic-spring";
    }
    setChargeAnims(nextCls);
    prevChargesRef.current = activeHealCharges;
    const timer = setTimeout(() => setChargeAnims(Array(HEAL_SLOTS).fill("")), 500);
    return () => clearTimeout(timer);
  }, [activeHealCharges]);

  const isOverflow = activeHealCharges === HEAL_SLOTS;
  const detWidth = `${Math.max(0, Math.min(1, activeDet / 5)) * 100}%`;

  const charges = [...Array(HEAL_SLOTS)].map((_, i) => {
    const isLit = i < activeHealCharges;
    return (
      <div
        key={i}
        id={`hud-${isTouchDevice ? "m" : "d"}-heal-${i}`}
        className={`hud-heal-gem ${isLit ? "is-lit" : ""} ${isOverflow ? "led-overflow-wobble" : ""} ${chargeAnims[i]}`}
        style={isTouchDevice ? { width: "5px", height: "5px" } : undefined}
      />
    );
  });

  if (isTouchDevice) {
    return (
      <>
        <div style={{ display: "flex", gap: "3px", marginLeft: "3px", alignItems: "center" }}>{charges}</div>
        <div
          id="hud-m-det-container"
          className="neo-pressed hud-det-track"
          style={{ width: "36px", height: "6px", marginLeft: "4px" }}
        >
          <div id="hud-m-det-bar" className="hud-det-fill" style={{ width: detWidth }} />
        </div>
      </>
    );
  }

  return (
    <div style={{ display: "flex", gap: "8px", alignItems: "center", position: "relative", height: "10px" }}>
      <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>{charges}</div>
      <div
        id="hud-d-det-container"
        className={`neo-pressed hud-det-track ${showTip ? "det-pulse-highlight" : ""}`}
        style={{ width: "58px", height: "8px" }}
      >
        <div id="hud-d-det-bar" className="hud-det-fill" style={{ width: detWidth }} />
      </div>
      {attract && <span className="hud-micro-label">STANDBY</span>}
      {showTip && (
        <div className="hud-det-tip">
          <span>◄ STRIKE ENEMIES TO CHARGE</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Boss bar — bound to bossHP, with phase-break notches at the real thresholds.
// ---------------------------------------------------------------------------

function BossHpBar({ isTouchDevice, attract }: { isTouchDevice: boolean; attract: boolean }) {
  const bossHP = useGameplayStore((state) => state.bossHP);
  const activeBHP = Math.max(0, bossHP);
  const pct = bossPercent(activeBHP);
  // Dormant boss = full health, drawn dim: an empty bar on the title screen would read as "boss already down".
  const bossWidth = `${attract ? 100 : (activeBHP / UNITS.BOSS_MAX_HP) * 100}%`;
  const phase = phaseForBossHP(activeBHP);

  const notches = [UNITS.BOSS_PHASE_2_HP_PCT, UNITS.BOSS_PHASE_3_HP_PCT].map((p) => (
    <span key={p} className="hud-boss-notch" style={{ left: `${p * 100}%` }} />
  ));

  if (isTouchDevice) {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <span style={{ fontSize: "10px", color: "var(--signal-red)", fontWeight: "bold" }}>
          {attract ? "BOSS" : `${pct}%`}
        </span>
        <div
          id="hud-m-boss-container"
          className={`neo-pressed hud-boss-track ${attract ? "is-attract" : ""}`}
          style={{ width: "80px", height: "8px" }}
        >
          <div
            id="hud-m-boss-bar"
            className={`hud-boss-fill ${activeBHP > 0 || attract ? "led-red" : ""} ${attract ? "is-dormant" : ""}`}
            style={{ width: bossWidth }}
          />
          {notches}
        </div>
      </div>
    );
  }

  return (
    <div className="hud-panel-block" style={{ alignItems: "flex-end", gap: "6px" }}>
      <span className="hud-panel-title hud-panel-title-red hud-title-row">
        {BOSS_NAME}
        <Skull size={12} style={{ color: "var(--signal-red)", flexShrink: 0 }} />
      </span>
      <div className="hud-title-row">
        <span className={`hud-num ${attract ? "is-dim" : "is-red"}`}>
          {attract ? "IDLE" : activeBHP > 0 ? `${pct}%` : "DOWN"}
        </span>
        <div
          id="hud-d-boss-container"
          className={`neo-pressed hud-boss-track ${attract ? "is-attract" : ""}`}
          style={{ width: "116px", height: "10px" }}
        >
          <div
            id="hud-d-boss-bar"
            className={`hud-boss-fill ${activeBHP > 0 || attract ? "led-red" : ""} ${attract ? "is-dormant" : ""} ${!attract && phase === 3 && activeBHP > 0 ? "is-critical" : ""}`}
            style={{ width: bossWidth }}
          />
          {notches}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Centre slot
// ---------------------------------------------------------------------------

/** Each state is keyed, so a state change remounts the card and replays its short CSS entrance (no exit wait: the HUD never lags the game). */
function CentreCard({
  tone,
  top,
  main,
  pulse,
}: {
  tone: "neutral" | "red" | "green" | "break";
  top: ReactNode;
  main: ReactNode;
  pulse?: boolean;
}) {
  return (
    <div className={`hud-centre-card tone-${tone} ${pulse ? "is-pulse" : ""}`}>
      <span className="hud-centre-top">{top}</span>
      <span className="hud-centre-main">{main}</span>
    </div>
  );
}

function PhaseSegments({ phase }: { phase: BossPhase }) {
  return (
    <span className="hud-phase-segs" aria-hidden>
      {([1, 2, 3] as BossPhase[]).map((p) => (
        <i key={p} className={`${p <= phase ? "is-on" : ""} ${p === phase ? "is-current" : ""}`} />
      ))}
    </span>
  );
}

function getActionKeyDisplay(action: Action): string {
  const keys = settingsManager.getKeyMap()[action] || [];
  const rawKey = keys[0] || "";
  const named: Record<string, string> = {
    Space: "X",
    ArrowLeft: "◄",
    ArrowRight: "►",
    ArrowUp: "▲",
    ArrowDown: "▼",
    Period: ".",
    Comma: ",",
    Slash: "/",
  };
  return named[rawKey] ?? rawKey.replace(/^Key/, "").toUpperCase();
}

/** One labelled control: the bound key (lit once pressed) and the plain verb it performs. */
function ControlKey({
  actions,
  label,
  calibratedKeys,
}: {
  actions: Action[];
  label: string;
  calibratedKeys: Record<Action, boolean>;
}) {
  return (
    <span className="hud-ctl">
      {actions.map((act) => (
        <span key={act} className={`keycap-box hud-ctl-key ${calibratedKeys[act] ? "keycap-used" : ""}`}>
          {getActionKeyDisplay(act)}
        </span>
      ))}
      <span className="hud-ctl-label">{label}</span>
    </span>
  );
}

function TutorialCard({
  step,
  calibratedKeys,
  phase,
}: {
  step: number;
  calibratedKeys: Record<Action, boolean>;
  phase: BossPhase;
}) {
  const header = (title: string) => (
    <span className="hud-centre-top hud-tutorial-top">
      <span className="hud-phase-chip">PHASE {ROMAN[phase]}</span>
      {title}
    </span>
  );
  const row = (children: ReactNode, extra = "") => <div className={`hud-tutorial-row ${extra}`}>{children}</div>;

  return (
    <div className="hud-centre-card tone-neutral hud-tutorial-card">
      {step === 0 && (
        <>
          {header("CONTROLS · TRY EACH KEY")}
          {row(
            <>
              <ControlKey actions={["DASH"]} label="DASH" calibratedKeys={calibratedKeys} />
              <ControlKey actions={["JUMP"]} label="JUMP" calibratedKeys={calibratedKeys} />
              <ControlKey actions={["ATTACK"]} label="SLASH" calibratedKeys={calibratedKeys} />
              <span className="hud-ctl-divider" aria-hidden />
              <ControlKey
                actions={["MOVE_LEFT", "MOVE_UP", "MOVE_DOWN", "MOVE_RIGHT"]}
                label="MOVE"
                calibratedKeys={calibratedKeys}
              />
            </>,
            "is-controls"
          )}
        </>
      )}
      {step === 1 && (
        <>
          {header("COMBO 1/4 · UP DASH")}
          {row(
            <>
              <span>HOLD</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("MOVE_UP")}</div>
              <span>+ PRESS</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("DASH")}</div>
            </>
          )}
        </>
      )}
      {step === 2 && (
        <>
          {header("COMBO 2/4 · CHARGE SHOT")}
          {row(
            <>
              <span>HOLD</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("ATTACK")}</div>
              <span>TO CHARGE, THEN RELEASE</span>
            </>
          )}
        </>
      )}
      {step === 3 && (
        <>
          {header("COMBO 3/4 · PLATFORM DROP")}
          {row(
            <>
              <span>ON ONE-WAY, HOLD</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("MOVE_DOWN")}</div>
              <span>+ PRESS</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("JUMP")}</div>
            </>
          )}
        </>
      )}
      {step === 4 && (
        <>
          {header("COMBO 4/4 · RESOLVE HEAL")}
          {row(
            <>
              <span>ON SOLID GROUND, HOLD</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("MOVE_DOWN")}</div>
              <span>+ PRESS</span>
              <div className="keycap-box keycap-used">{getActionKeyDisplay("JUMP")}</div>
            </>
          )}
        </>
      )}
    </div>
  );
}

interface CentreSlotProps {
  battle: BattleState;
  phaseBreak: boolean;
  showTutorial: boolean;
  tutorialStep: number;
  calibratedKeys: Record<Action, boolean>;
  compact: boolean;
}

function CentreSlot({ battle, phaseBreak, showTutorial, tutorialStep, calibratedKeys, compact }: CentreSlotProps) {
  const bossHP = useGameplayStore((s) => s.bossHP);
  const stageIndex = useSessionStore((s) => s.currentStageIndex);
  const phase = phaseForBossHP(Math.max(0, bossHP));
  const arena = phaseArenaName(stageIndex, phase);

  let card: ReactNode;
  let key: string;
  if (battle === "attract") {
    // Attract marquee: what the cabinet wants from you, not a gauge. Only the PRESS cue blinks (stepped, so the
    // compositor repaints it twice a second instead of every frame).
    key = "attract";
    card = (
      <CentreCard
        tone="neutral"
        top="FREE PLAY · CABINET 01"
        main={
          <>
            <span className="hud-press">PRESS ENTER</span>
            <span className="hud-marquee-sep" aria-hidden>
              ◆
            </span>
            <span className="hud-red-text">{compact ? "BOSS AWAITS" : "APHELION AWAITS"}</span>
          </>
        }
      />
    );
  } else if (battle === "victory" || battle === "defeat") {
    // The results card owns every number (time, rank, integrity); the marquee only says what the cabinet is doing.
    // Static: the result overlay is a still frame, so nothing up here repaints while it is on screen.
    key = battle;
    card =
      battle === "victory" ? (
        <CentreCard tone="green" top="FREE PLAY · CABINET 01" main="CRUCIBLE CLEARED" />
      ) : (
        <CentreCard tone="red" top="FREE PLAY · CABINET 01" main="CONTINUE?" />
      );
  } else if (battle === "bossDown") {
    key = "boss-down";
    card = (
      <CentreCard tone="green" pulse top={<span className="hud-red-text">CORE BREACHED</span>} main="SOVEREIGN BROKEN" />
    );
  } else if (battle === "playerDown") {
    key = "player-down";
    card = <CentreCard tone="red" pulse top="EDGES BROKEN" main="SHAPE COLLAPSED" />;
  } else if (phaseBreak) {
    // The arena's own title card names the new layout; the marquee carries the alarm, then the name once it clears.
    key = `break-${phase}`;
    card = (
      <CentreCard
        tone="break"
        pulse
        top={
          <>
            <PhaseSegments phase={phase} />
            PHASE {ROMAN[phase]} / III
          </>
        }
        main={compact ? `PHASE ${ROMAN[phase]}` : "BOSS FORM SHIFT"}
      />
    );
  } else if (showTutorial && !compact) {
    key = `tutorial-${tutorialStep}`;
    card = <TutorialCard step={tutorialStep} calibratedKeys={calibratedKeys} phase={phase} />;
  } else {
    key = `phase-${phase}`;
    card = (
      <CentreCard
        tone="neutral"
        top={
          <>
            <PhaseSegments phase={phase} />
            <span className="hud-red-text">PHASE {ROMAN[phase]}</span>
            <span className="hud-dim-text">/ III</span>
          </>
        }
        main={compact ? arena.replace(/^THE /, "") : arena}
      />
    );
  }

  return (
    <div key={key} className="hud-centre-enter">
      {card}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export function HudPanel({ isTouchDevice, isPlayingScreen }: HudPanelProps) {
  /** Run-clock second (sim time) the current phase-break alarm started at; null = no alarm. */
  const [breakStartedAt, setBreakStartedAt] = useState<number | null>(null);
  const [isHurtShaking, setIsHurtShaking] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const hurtTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { tutorialStep, calibratedKeys, setTutorialStep, calibrateKey, resetTutorial } = useTutorialStore();

  const retryCount = useSessionStore((state) => state.retryCount);
  const currentScreen = useSessionStore((state) => state.currentScreen);
  const bossHP = useGameplayStore((state) => state.bossHP);
  const playerHP = useGameplayStore((state) => state.playerHP);
  const battle = useBattleState();
  const attract = !isPlayingScreen;
  const phaseBreak = breakStartedAt !== null;

  useEffect(() => {
    const unsubs = [
      eventBroker.subscribe("BOSS_PHASE_SHIFT", () => {
        setEngaged(true);
        setBreakStartedAt(runStats.elapsedSeconds());
      }),
      eventBroker.subscribe("PLAYER_HURT", () => {
        setEngaged(true);
        setIsHurtShaking(true);
        if (hurtTimerRef.current !== null) clearTimeout(hurtTimerRef.current);
        hurtTimerRef.current = setTimeout(() => setIsHurtShaking(false), 180);
      }),
      // The calibration tutorial is a pre-fight ritual: once blows are traded or the boss commits to its
      // first attack, the centre slot belongs to the fight and the tutorial never returns this run.
      eventBroker.subscribe("BOSS_HURT", () => setEngaged(true)),
      eventBroker.subscribe("MINION_HURT", () => setEngaged(true)),
      eventBroker.subscribe("BOSS_TELEGRAPH", () => setEngaged(true)),
      // A stage reload (retry, warp, QA restore) restarts the run.
      eventBroker.subscribe("SESSION_RESET", () => {
        setBreakStartedAt(null);
        setEngaged(false);
      }),
    ];
    return () => {
      unsubs.forEach((u) => u());
      if (hurtTimerRef.current !== null) clearTimeout(hurtTimerRef.current);
    };
  }, []);

  // State, not just events, retires the calibration ritual: a run that is already under way (any boss or player
  // damage — which every boss phase past I implies — or a few seconds of simulated play) never shows it, even
  // when the HUD mounts mid-fight or an event was missed.
  const fightUnderway = bossHP < UNITS.BOSS_MAX_HP || phaseForBossHP(bossHP) > 1 || playerHP < UNITS.PLAYER_MAX_HP;
  const tutorialCandidate = isPlayingScreen && !isTouchDevice && tutorialStep < 5 && !engaged && !fightUnderway;

  // Timed HUD states run on the run clock (simulation time): pause, hit-stop and the QA stepper all hold them
  // exactly as they hold the arena, so the marquee never disagrees with the frame.
  useEffect(() => {
    if (!tutorialCandidate && breakStartedAt === null) return;
    const sample = () => {
      const t = runStats.elapsedSeconds();
      if (tutorialCandidate && t >= TUTORIAL_RETIRE_S) setEngaged(true);
      if (breakStartedAt !== null && (t - breakStartedAt >= PHASE_BREAK_S || t < breakStartedAt)) setBreakStartedAt(null);
    };
    sample();
    const id = setInterval(sample, CLOCK_POLL_MS);
    return () => clearInterval(id);
  }, [tutorialCandidate, breakStartedAt]);

  useEffect(() => {
    if (currentScreen === "PLAYING" && !isTouchDevice) {
      resetTutorial();
    }
  }, [currentScreen, retryCount, isTouchDevice, resetTutorial]);

  useEffect(() => {
    if (isTouchDevice && tutorialStep < 5) {
      setTutorialStep(5);
    }
  }, [isTouchDevice, tutorialStep, setTutorialStep]);

  useEffect(() => {
    if (!isPlayingScreen || isTouchDevice || tutorialStep !== 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const keyMap = settingsManager.getKeyMap();
      for (const act of Object.keys(keyMap) as Action[]) {
        if (keyMap[act]?.includes(e.code) || keyMap[act]?.includes(e.key)) {
          if (!calibratedKeys[act]) {
            calibrateKey(act);
            soundSynth.playSelectTick();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPlayingScreen, isTouchDevice, tutorialStep, calibratedKeys, calibrateKey]);

  useEffect(() => {
    if (!isPlayingScreen || isTouchDevice || tutorialStep !== 0) return;

    const allCalibrated = Object.values(calibratedKeys).every((v) => v);
    if (allCalibrated) {
      soundSynth.playHealComplete();
      setTutorialStep(1);
    }
  }, [isPlayingScreen, isTouchDevice, tutorialStep, calibratedKeys, setTutorialStep]);

  useEffect(() => {
    if (!isPlayingScreen || isTouchDevice) return;

    const unsubs: (() => void)[] = [];

    unsubs.push(
      eventBroker.subscribe("PLAYER_DASHED", () => {
        if (tutorialStep === 1 && inputProvider.isPressed("MOVE_UP")) {
          soundSynth.playHealComplete();
          setTutorialStep(2);
        }
      })
    );

    unsubs.push(
      eventBroker.subscribe("PLAYER_PROJECTILE_FIRED", ({ level }) => {
        if (tutorialStep === 2 && level === 2) {
          soundSynth.playHealComplete();
          setTutorialStep(3);
        }
      })
    );

    unsubs.push(
      eventBroker.subscribe("PLAYER_DROPPED", () => {
        if (tutorialStep === 3) {
          soundSynth.playHealComplete();
          setTutorialStep(4);
        }
      })
    );

    unsubs.push(
      eventBroker.subscribe("PLAYER_HEALED", () => {
        if (tutorialStep === 4) {
          soundSynth.playHealComplete();
          setTutorialStep(5);
        }
      })
    );

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [isPlayingScreen, isTouchDevice, tutorialStep, setTutorialStep]);

  const showTutorial = tutorialCandidate && battle === "live";
  const centre = (
    <CentreSlot
      battle={battle}
      phaseBreak={phaseBreak && battle === "live"}
      showTutorial={showTutorial}
      tutorialStep={tutorialStep}
      calibratedKeys={calibratedKeys}
      compact={isTouchDevice}
    />
  );

  if (isTouchDevice) {
    return (
      <div
        className={`cabinet-status-panel neo-pressed ${attract ? "hud-attract" : ""} ${isHurtShaking ? "hud-shaking" : ""}`}
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "6px 12px",
          height: "36px",
          marginBottom: "4px",
          boxSizing: "border-box",
          flexShrink: 0,
          borderRadius: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <PlayerHpDisplay isTouchDevice attract={attract} />
          <HealingAndDetermination isTouchDevice attract={attract} showTip={false} />
        </div>
        <div className="hud-centre-slot is-compact">{centre}</div>
        <BossHpBar isTouchDevice attract={attract} />
      </div>
    );
  }

  if (attract) {
    // Menus: the top bar is an attract marquee. No combat gauges until a run exists, and every statement is true of
    // the fight a challenger is about to start (full integrity, a dormant three-form boss).
    return (
      <div className="cabinet-status-panel neo-pressed hud-attract">
        <div className="hud-panel-block hud-side-block hud-attract-side">
          <span className="hud-panel-title hud-title-row">
            <Heart size={12} fill="var(--signal-green)" style={{ color: "var(--signal-green)", flexShrink: 0 }} />
            PLAYER 1<span className="hud-num is-green">READY</span>
          </span>
          <span className="hud-attract-line">
            <i className="hud-attract-square" aria-hidden />
            {UNITS.PLAYER_MAX_HP} EDGES · FULL INTEGRITY
          </span>
        </div>

        <div className="hud-centre-slot">{centre}</div>

        <div className="hud-panel-block hud-side-block hud-attract-side is-right">
          <span className="hud-panel-title hud-panel-title-red hud-title-row">
            {BOSS_NAME}
            <Skull size={12} style={{ color: "var(--signal-red)", flexShrink: 0 }} />
          </span>
          <span className="hud-attract-line">
            III FORMS
            <span className="hud-num is-dim">DORMANT</span>
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`cabinet-status-panel neo-pressed ${isHurtShaking ? "hud-shaking" : ""}`}>
      <div className="hud-panel-block hud-side-block" style={{ gap: "6px" }}>
        <PlayerHpDisplay isTouchDevice={false} attract={false} />
        <HealingAndDetermination isTouchDevice={false} attract={false} showTip={showTutorial && tutorialStep === 4} />
      </div>

      <div className="hud-centre-slot">{centre}</div>

      <div className="hud-side-block hud-side-right">
        <BossHpBar isTouchDevice={false} attract={false} />
      </div>
    </div>
  );
}
