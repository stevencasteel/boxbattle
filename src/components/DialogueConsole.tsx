import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useGameDialogue, type DialogueState } from "@/hooks/useGameDialogue";
import { useGameplayStore, useSessionStore } from "@/store/useGameStore";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";
import { UNITS } from "@/core/Units";
import {
  BOSS_NAME,
  phaseForBossHP,
  useBattleState,
  type BattleState,
  type BossPhase,
} from "@/hooks/useBattleStatus";

interface DialogueConsoleProps {
  isTouchDevice: boolean;
}

const PORTRAIT_RES = 96;
/**
 * Live lines are set in the cabinet's tracked caps. The font steps down until the whole sentence fits the
 * text well; at ~10px and below a third line opens up, so even the longest line lands without clipping.
 * Lines are balanced (CSS text-wrap: balance), so a sentence never strands one word on its own row.
 */
const FIT_SIZES = [11.5, 11, 10.5, 10, 9.5, 9, 8.5, 8];
const LINE_HEIGHT = 1.12;
/** Text well height inside the 60px console box (46px inner − 10px label − 2px gap). Mirrors .dialogue-live-line. */
const LINE_BOX_PX = 34;

interface PortraitLive {
  typing: boolean;
  phase: BossPhase;
  hpRatio: number;
  down: boolean;
}

// ---------------------------------------------------------------------------
// Portrait renderers (96px offscreen-sized canvases; gradients cached per context)
// ---------------------------------------------------------------------------

/**
 * Static portrait layers, painted once per size/variant and blitted each frame (one drawImage instead of the
 * ~30-row scanline and grid loops): the animated parts (body, seam, eyes, halo) are all that is drawn live.
 */
const layerCache = new Map<string, HTMLCanvasElement>();

function cachedLayer(key: string, w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
  let c = layerCache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) return null;
    paint(g);
    layerCache.set(key, c);
  }
  return c;
}

/** CRT scanlines: a 1px dark row every 3px. */
function scanlines(w: number, h: number, alpha: number): HTMLCanvasElement | null {
  return cachedLayer(`scan:${w}x${h}:${alpha}`, w, h, (g) => {
    g.fillStyle = `rgba(0, 0, 0, ${alpha})`;
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  });
}

/** The player's signal: backdrop fill plus the faint calibration grid. */
function playerBackdrop(w: number, h: number, down: boolean): HTMLCanvasElement | null {
  return cachedLayer(`pbg:${w}x${h}:${down ? 1 : 0}`, w, h, (g) => {
    g.fillStyle = down ? "hsl(150, 10%, 6%)" : "hsl(148, 40%, 8%)";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "hsla(142, 70%, 50%, 0.07)";
    for (let x = 8; x < w; x += 16) g.fillRect(x, 0, 1, h);
    for (let y = 8; y < h; y += 16) g.fillRect(0, y, w, 1);
  });
}

interface BossPaint {
  bg: CanvasGradient;
  body: CanvasGradient;
  bodyDead: CanvasGradient;
}
const bossPaintCache = new WeakMap<CanvasRenderingContext2D, BossPaint>();

function getBossPaint(ctx: CanvasRenderingContext2D, h: number): BossPaint {
  let paint = bossPaintCache.get(ctx);
  if (!paint) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "hsl(348, 40%, 10%)");
    bg.addColorStop(1, "hsl(230, 14%, 5%)");
    // Unit-space gradients: the body is drawn under ctx.scale(scale), so one gradient serves every frame.
    const body = ctx.createLinearGradient(-0.5, -0.5, 0.5, 0.5);
    body.addColorStop(0, "hsl(350, 82%, 64%)");
    body.addColorStop(1, "hsl(348, 70%, 34%)");
    const bodyDead = ctx.createLinearGradient(-0.5, -0.5, 0.5, 0.5);
    bodyDead.addColorStop(0, "hsl(350, 18%, 30%)");
    bodyDead.addColorStop(1, "hsl(348, 14%, 12%)");
    paint = { bg, body, bodyDead };
    bossPaintCache.set(ctx, paint);
  }
  return paint;
}

/** Prime Aphelion's monolith: fracture widens with the boss phase, seam and eyes pulse with speech, signal dies with it. */
function drawBossPortrait(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, live: PortraitLive) {
  const paint = getBossPaint(ctx, h);
  ctx.fillStyle = paint.bg;
  ctx.fillRect(0, 0, w, h);

  const { typing, phase, down } = live;
  const speech = typing
    ? 0.55 + 0.45 * Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 3.1))
    : 0.25 + 0.1 * Math.sin(t * 1.6);
  const breathe = down ? 1 : 1 + Math.sin(t * 1.8) * 0.015 + (typing ? Math.sin(t * 17) * 0.012 : 0);

  const scale = w * 0.62 * breathe;
  const cx = w / 2;
  const cy = h * 0.54;
  const outline = Software3DRenderer.BOSS_OUTLINE;
  const f = Software3DRenderer.BOSS_FRACTURE;
  // Exaggerated vs. the in-arena model so the split reads at portrait size.
  const gap = down ? 0.2 : phase >= 3 ? 0.12 : phase === 2 ? 0.06 : 0;

  const fdx = f.x2 - f.x1;
  const fdy = f.y2 - f.y1;
  const flen = Math.hypot(fdx, fdy);
  const nx = -fdy / flen;
  const ny = fdx / flen;

  // sign 0 = whole body; +1 / -1 = the half on that side of the fracture, pushed apart by `gap`.
  const drawHalf = (sign: number) => {
    ctx.save();
    ctx.translate(cx + nx * gap * scale * sign, cy + ny * gap * scale * sign + (down ? sign * 3 : 0));
    ctx.scale(scale, scale);
    if (sign !== 0) {
      const far = 3;
      const ax = f.x1 - (fdx / flen) * far,
        ay = f.y1 - (fdy / flen) * far;
      const bx = f.x2 + (fdx / flen) * far,
        by = f.y2 + (fdy / flen) * far;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + nx * sign * far, by + ny * sign * far);
      ctx.lineTo(ax + nx * sign * far, ay + ny * sign * far);
      ctx.closePath();
      ctx.clip();
    }
    ctx.beginPath();
    ctx.moveTo(outline[0].x, outline[0].y);
    for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i].x, outline[i].y);
    ctx.closePath();
    ctx.fillStyle = down ? paint.bodyDead : paint.body;
    ctx.fill();
    ctx.strokeStyle = down ? "hsla(0, 30%, 70%, 0.25)" : "hsla(0, 100%, 80%, 0.35)";
    ctx.lineWidth = 1.5 / scale;
    ctx.stroke();
    ctx.restore();
  };

  if (gap > 0) {
    drawHalf(1);
    drawHalf(-1);
  } else {
    drawHalf(0);
  }

  if (!down) {
    // Molten seam: always faintly visible, blazing while speaking, wider with each phase.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.strokeStyle = `hsla(18, 100%, 62%, ${0.12 + speech * 0.25})`;
    ctx.lineWidth = 5 + phase + speech * 3;
    ctx.beginPath();
    ctx.moveTo(f.x1 * scale, f.y1 * scale);
    ctx.lineTo(f.x2 * scale, f.y2 * scale);
    ctx.stroke();
    ctx.strokeStyle = `hsla(28, 100%, 70%, ${(phase >= 2 ? 0.45 : 0.18) + speech * 0.5})`;
    ctx.lineWidth = 1 + phase * 0.4 + speech * 1.2;
    ctx.beginPath();
    ctx.moveTo(f.x1 * scale, f.y1 * scale);
    ctx.lineTo((f.x1 + fdx * 0.35) * scale + 3, (f.y1 + fdy * 0.35) * scale);
    ctx.lineTo((f.x1 + fdx * 0.62) * scale - 3, (f.y1 + fdy * 0.62) * scale);
    ctx.lineTo(f.x2 * scale, f.y2 * scale);
    ctx.stroke();

    // Eyes flare on each syllable (additive halo instead of shadowBlur).
    const eyeGlow = 0.35 + speech * 0.65;
    ctx.fillStyle = `hsla(30, 100%, 60%, ${eyeGlow * 0.35})`;
    ctx.fillRect(-scale * 0.29, -scale * 0.23, scale * 0.2, scale * 0.12);
    ctx.fillRect(scale * 0.17, -scale * 0.19, scale * 0.18, scale * 0.11);
    ctx.fillStyle = `hsla(40, 100%, 84%, ${eyeGlow})`;
    ctx.fillRect(-scale * 0.26, -scale * 0.2, scale * 0.14, scale * 0.06);
    ctx.fillRect(scale * 0.2, -scale * 0.16, scale * 0.12, scale * 0.05);
    ctx.restore();
  } else {
    // Signal lost: horizontal tear bands over a dead monolith.
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    for (let i = 0; i < 5; i++) {
      const y = ((t * 37 + i * 23) % (h + 10)) - 5;
      ctx.fillRect(0, y, w, 1 + (i % 2));
    }
  }

  const bossScan = scanlines(w, h, 0.22);
  if (bossScan) ctx.drawImage(bossScan, 0, 0);
  const roll = ((t * 40) % (h + 20)) - 10;
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  ctx.fillRect(0, roll, w, 8);
}

/** The player: the only perfect square, centred in its own signal. Pulses with speech, flickers when integrity is low. */
function drawPlayerPortrait(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, live: PortraitLive) {
  const { typing, hpRatio, down } = live;
  // Backdrop + the faint calibration matrix the square lives in (cached).
  const backdrop = playerBackdrop(w, h, down);
  if (backdrop) ctx.drawImage(backdrop, 0, 0);
  else {
    ctx.fillStyle = "hsl(148, 40%, 8%)";
    ctx.fillRect(0, 0, w, h);
  }

  const voice = typing ? Math.abs(Math.sin(t * 22)) : 0;
  const breathe = Math.sin(t * 2.1);
  const critical = !down && hpRatio <= 0.2;
  const flicker = critical && Math.sin(t * 31) > 0.6;
  const size = w * (0.46 + voice * 0.05 + breathe * 0.008);
  const x0 = (w - size) / 2;
  const y0 = (h - size) / 2;

  if (!down) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const haloAlpha = 0.12 + voice * 0.18;
    ctx.fillStyle = `hsla(142, 90%, 55%, ${haloAlpha})`;
    ctx.fillRect(x0 - 8, y0 - 8, size + 16, size + 16);
    ctx.fillStyle = `hsla(142, 90%, 55%, ${haloAlpha * 0.6})`;
    ctx.fillRect(x0 - 16, y0 - 16, size + 32, size + 32);
    if (typing) {
      // Speech rings: square wavefronts expanding from the body.
      const ring = (t * 1.6) % 1;
      const r = size / 2 + ring * w * 0.3;
      ctx.strokeStyle = `hsla(142, 100%, 70%, ${0.45 * (1 - ring)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(w / 2 - r, h / 2 - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  ctx.fillStyle = down ? "hsl(148, 12%, 22%)" : flicker ? "hsl(142, 50%, 40%)" : "hsl(142, 72%, 52%)";
  ctx.fillRect(x0, y0, size, size);
  if (!down) {
    ctx.fillStyle = "hsla(142, 100%, 82%, 0.55)";
    ctx.fillRect(x0, y0, size, 3);
    ctx.fillRect(x0, y0, 3, size);
    ctx.fillStyle = "hsla(148, 65%, 18%, 0.6)";
    ctx.fillRect(x0, y0 + size - 3, size, 3);
    ctx.fillRect(x0 + size - 3, y0, 3, size);
  } else {
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + size * 0.2, y0);
    ctx.lineTo(x0 + size * 0.55, y0 + size * 0.5);
    ctx.lineTo(x0 + size * 0.35, y0 + size);
    ctx.stroke();
  }

  const playerScan = scanlines(w, h, 0.16);
  if (playerScan) ctx.drawImage(playerScan, 0, 0);
}

function PortraitCanvas({ speaker, typing, animate }: { speaker: "player" | "boss"; typing: boolean; animate: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const liveRef = useRef<PortraitLive>({ typing, phase: 1, hpRatio: 1, down: false });
  const playerHP = useGameplayStore((s) => s.playerHP);
  const bossHP = useGameplayStore((s) => s.bossHP);
  const isPlaying = useSessionStore((s) => s.currentScreen === "PLAYING");
  /** Idle breathing only while a fight is on screen or the speaker talks; menus and results get one still frame. */
  const running = animate || typing;

  const draw = (now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const t = now / 1000;
    if (speaker === "player") drawPlayerPortrait(ctx, canvas.width, canvas.height, t, liveRef.current);
    else drawBossPortrait(ctx, canvas.width, canvas.height, t, liveRef.current);
  };
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  useEffect(() => {
    const live = liveRef.current;
    live.typing = typing;
    live.phase = isPlaying ? phaseForBossHP(bossHP) : 1;
    live.hpRatio = isPlaying ? playerHP / UNITS.PLAYER_MAX_HP : 1;
    live.down = isPlaying && (speaker === "boss" ? bossHP <= 0 : playerHP <= 0);
    // A still portrait repaints once whenever what it depicts changes (phase, damage, defeat).
    if (!running) drawRef.current(performance.now());
  }, [typing, bossHP, playerHP, isPlaying, speaker, running]);

  useEffect(() => {
    if (!running) return;
    let frameId = 0;
    let last = 0;
    const render = (now: number) => {
      frameId = requestAnimationFrame(render);
      // Speaking portraits run at ~30fps (mouth, rings, seam flare); idle breathing only needs ~15fps.
      if (now - last < (liveRef.current.typing ? 30 : 62)) return;
      last = now;
      drawRef.current(now);
    };
    frameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frameId);
  }, [running]);

  return (
    <canvas
      ref={canvasRef}
      width={PORTRAIT_RES}
      height={PORTRAIT_RES}
      style={{ width: "100%", height: "100%", display: "block", borderRadius: "5px" }}
    />
  );
}

// ---------------------------------------------------------------------------
// Live line: reserves the full sentence so typing never reflows, balances its rows and shrinks until it fits.
// ---------------------------------------------------------------------------

function DialogueLine({ dialogue, align }: { dialogue: DialogueState; align: "left" | "right" }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [fontSize, setFontSize] = useState(FIT_SIZES[0]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // The well is a plain block capped at LINE_BOX_PX, so scrollHeight reports the real (balanced) wrapped height
    // of the full sentence: the hidden remainder is laid out too. Width is checked as well, for any unbreakable run.
    let chosen = FIT_SIZES[FIT_SIZES.length - 1];
    for (const size of FIT_SIZES) {
      el.style.fontSize = `${size}px`;
      if (el.scrollHeight <= LINE_BOX_PX && el.scrollWidth <= el.clientWidth) {
        chosen = size;
        break;
      }
    }
    el.style.fontSize = `${chosen}px`;
    setFontSize(chosen);
  }, [dialogue.text]);

  const shown = dialogue.displayed;
  const rest = dialogue.text.slice(shown.length);
  return (
    <div
      ref={ref}
      className={`dialogue-body-text dialogue-live-line ${dialogue.isTyping ? "is-typing" : "is-landed"}`}
      style={{ fontSize: `${fontSize}px`, lineHeight: LINE_HEIGHT, textAlign: align }}
    >
      {shown}
      {dialogue.isTyping && <span className="dialogue-caret" />}
      <span className="dialogue-reserved">{rest}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Idle status readouts (bound live to the HUD stores)
// ---------------------------------------------------------------------------

/**
 * Nameplates are flavour, not instruments: every number (integrity, boss %, phase) lives in the top bar only.
 * Each side reads one short state line in the fiction's own words.
 */
const BOSS_FORM: Record<BossPhase, string> = {
  1: "ENTHRONED · UNBROKEN",
  2: "FRACTURED · UNSTABLE",
  3: "SHATTERED · CORE EXPOSED",
};

function playerStatus(state: BattleState, hp: number): string {
  if (state === "attract") return "SQUARE · STANDBY · AWAITING INPUT";
  if (state === "playerDown" || state === "defeat" || hp <= 0) return "SQUARE · SHAPE LOST";
  if (state === "victory") return "SQUARE · THE CONSTANT";
  if (hp === 1) return "SQUARE · EDGES FRAYING";
  if (hp < UNITS.PLAYER_MAX_HP) return "SQUARE · EDGES CHIPPED";
  return "SQUARE · EDGES TRUE";
}

function bossStatus(state: BattleState, hp: number): string {
  if (state === "attract") return "DORMANT · AWAITING CHALLENGER";
  if (hp <= 0 || state === "bossDown" || state === "victory") return "FORM UNMADE · SIGNAL LOST";
  return BOSS_FORM[phaseForBossHP(hp)];
}

function StatusLine({ text, tone, align }: { text: string; tone: "green" | "red"; align: "left" | "right" }) {
  return (
    <div
      className={`dialogue-status-line tone-${tone}`}
      style={{ justifyContent: align === "right" ? "flex-end" : "flex-start" }}
    >
      {align === "left" && <span className="dialogue-status-led" />}
      <span className="dialogue-status-text">{text}</span>
      {align === "right" && <span className="dialogue-status-led" />}
    </div>
  );
}

function VoiceMeter({ on }: { on: boolean }) {
  return (
    <span className={`dialogue-voice-meter ${on ? "is-on" : ""}`} aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

export function DialogueConsole({ isTouchDevice }: DialogueConsoleProps) {
  const { playerDialogue, bossDialogue, resetDialogues } = useGameDialogue();
  const isPlaying = useSessionStore((s) => s.currentScreen === "PLAYING");
  const playerHP = useGameplayStore((s) => s.playerHP);
  const bossHP = useGameplayStore((s) => s.bossHP);
  const battle = useBattleState();
  // The console breathes with the fight; on menus and over the results card it holds still (a static screen
  // should not repaint the whole cabinet every frame just to animate two 44px portraits).
  const portraitsLive = battle === "live" || battle === "bossDown" || battle === "playerDown";

  useEffect(() => {
    if (!isPlaying) resetDialogues();
  }, [isPlaying, resetDialogues]);

  const mobileClass = isTouchDevice ? "is-mobile" : "";
  const leftState = playerDialogue.active ? "active" : bossDialogue.active ? "inactive" : "idle";
  const rightState = bossDialogue.active ? "active" : playerDialogue.active ? "inactive" : "idle";

  // Speaking never changes a box's geometry (no scale): the panel stays locked to its column and the turn is
  // carried by border, inner glow and opacity alone.
  const getVariants = (speaker: "player" | "boss") => {
    const rgb = speaker === "player" ? "34, 197, 94" : "239, 68, 68";
    const base = "inset -2px -2px 6px rgba(255, 255, 255, 0.01), inset 3px 3px 10px rgba(0, 0, 0, 0.9)";
    return {
      active: {
        opacity: 1,
        borderColor: `rgba(${rgb}, 0.5)`,
        boxShadow: `${base}, inset 0 0 14px rgba(${rgb}, 0.16)`,
      },
      inactive: {
        opacity: 0.5,
        borderColor: "rgba(0, 0, 0, 0.3)",
        boxShadow: `${base}, inset 0 0 14px rgba(${rgb}, 0)`,
      },
      idle: {
        opacity: 0.86,
        borderColor: `rgba(${rgb}, 0.12)`,
        boxShadow: `${base}, inset 0 0 14px rgba(${rgb}, 0)`,
      },
    };
  };

  return (
    <div className={`dialogue-console ${mobileClass}`}>
      <motion.div
        animate={leftState}
        variants={getVariants("player")}
        transition={{ type: "spring", stiffness: 220, damping: 25 }}
        className={`dialogue-box-left neo-pressed ${mobileClass}`}
      >
        <div
          className={`portrait-square led-green ${playerDialogue.isTyping ? "portrait-rumble" : ""} ${mobileClass}`}
          style={{ overflow: "hidden", display: "flex", padding: 0 }}
        >
          <PortraitCanvas speaker="player" typing={playerDialogue.isSpeaking} animate={portraitsLive} />
        </div>
        <div className="dialogue-text-container">
          <div className={`dialogue-speaker-label ${mobileClass}`}>
            <span>PLAYER</span>
            <VoiceMeter on={playerDialogue.isSpeaking} />
          </div>
          {playerDialogue.active ? (
            <DialogueLine dialogue={playerDialogue} align="left" />
          ) : (
            <StatusLine text={playerStatus(battle, playerHP)} tone="green" align="left" />
          )}
        </div>
      </motion.div>
      <motion.div
        animate={rightState}
        variants={getVariants("boss")}
        transition={{ type: "spring", stiffness: 220, damping: 25 }}
        className={`dialogue-box-right neo-pressed ${mobileClass}`}
      >
        <div className="dialogue-text-container" style={{ textAlign: "right" }}>
          <div className={`dialogue-speaker-label is-boss ${mobileClass}`}>
            <VoiceMeter on={bossDialogue.isSpeaking} />
            <span>{BOSS_NAME}</span>
          </div>
          {bossDialogue.active ? (
            <DialogueLine dialogue={bossDialogue} align="right" />
          ) : (
            <StatusLine text={bossStatus(battle, bossHP)} tone="red" align="right" />
          )}
        </div>
        <div
          className={`portrait-square led-red ${bossDialogue.isTyping ? "portrait-rumble" : ""} ${mobileClass}`}
          style={{ overflow: "hidden", display: "flex", padding: 0 }}
        >
          <PortraitCanvas speaker="boss" typing={bossDialogue.isSpeaking} animate={portraitsLive} />
        </div>
      </motion.div>
    </div>
  );
}
