import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { RotateCcw, Home } from "lucide-react";
import { eventBroker } from "@/core/eventBroker";
import { soundSynth } from "@/core/SoundSynth";
import { UNITS } from "@/core/Units";
import { BOSS_NAME, ROMAN, phaseArenaName } from "@/hooks/useBattleStatus";
import {
  epitaphFor,
  formatClock,
  runStats,
  type PhaseSplit,
  type RunRecord,
  type RunSnapshot,
} from "@/hooks/useRunStats";
import "./ResultsCard.css";

interface ResultsCardProps {
  victory: boolean;
  /** The live arena canvas; its last frame is frozen (once) behind the card so the result sits over the fight. */
  arenaSource?: () => HTMLCanvasElement | null;
  menuIndex: number;
  playHoverTick: () => void;
  setMenuIndex: (index: number) => void;
  onRetry: () => void;
  onMenu: () => void;
}

/**
 * Reveal beats (ms after the result fires). Everything has landed by ~2.3s. The heavy layers never overlap: the
 * burst canvas retires at ~2.95s, the card settles into one raster at 3.0s, and only then does the facet rain begin.
 */
const BEATS = { overlay: 100, title: 380, stats: 900, grade: 1500, record: 1900, settle: 3000 };
const STAT_STAGGER_MS = 85;

interface Shard {
  dx: number;
  dy: number;
  rot: number;
  len: number;
  delay: number;
  dur: number;
  color: string;
}

const BURST_W = 720;
const BURST_H = 560;
/** Fallback burst origin inside the canvas; normally measured off the live title (see BurstCanvas). */
const BURST_OX = BURST_W / 2;
const BURST_OY = 200;
/** Fallback rank-badge centre in burst-canvas px; normally measured off the live badge when it stamps. */
const STAMP_OX = BURST_OX + 170;
const STAMP_OY = BURST_OY + 110;
/**
 * The burst redraws at full rate only through its fast beats (the title slam, the stamp kick); the slower tails run
 * at 30fps. A canvas that does not change produces no damage, so the compositor skips those frames entirely.
 */
const BURST_FAST_S = 0.55;
const BURST_TAIL_FRAME_MS = 30;
/** Seconds after the title slam at which the rank stamp lands (BEATS.grade - BEATS.title). */
const STAMP_T = (BEATS.grade - BEATS.title) / 1000;

function seeded(seed: number) {
  let st = seed;
  return () => {
    st = (st * 16807) % 2147483647;
    return st / 2147483647;
  };
}

/**
 * Deterministic, bounded celebration: thin shards (never squares) flung once from the title, then gone. Victory light
 * is white/silver (green is the player's signal, not confetti); defeat sheds the boss's red.
 */
function makeShards(count: number, victory: boolean): Shard[] {
  const rand = seeded(victory ? 1337 : 7331);
  const palette = victory ? ["#e2e8f0", "#ffffff", "#94a3b8"] : ["#ef4444", "#fca5a5", "#ef4444"];
  const out: Shard[] = [];
  for (let i = 0; i < count; i++) {
    const color = palette[i % 5 === 0 ? 2 : i % 2];
    if (victory) {
      const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = 150 + rand() * 190;
      out.push({
        dx: Math.cos(a) * dist,
        dy: Math.sin(a) * dist * 0.72 + 40,
        rot: (rand() - 0.5) * 12,
        len: 9 + rand() * 12,
        delay: rand() * 0.09,
        dur: 0.85 + rand() * 0.35,
        color,
      });
    } else {
      out.push({
        dx: (rand() - 0.5) * 520,
        dy: 300 + rand() * 180,
        rot: (rand() - 0.5) * 2.8,
        len: 10 + rand() * 16,
        delay: rand() * 0.45,
        dur: 1.1 + rand() * 0.4,
        color,
      });
    }
  }
  return out;
}

interface Spark {
  vx: number;
  vy: number;
  spin: number;
  len: number;
  delay: number;
  life: number;
  color: string;
}

/** The rank stamp's fountain: silver facets kicked up out of the badge on impact, falling back under gravity. */
function makeStampSparks(count: number): Spark[] {
  const rand = seeded(4242);
  const palette = ["#cbd5e1", "#f1f5f9", "#ffffff"];
  const out: Spark[] = [];
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (i / (count - 1) - 0.5) * 2.3 + (rand() - 0.5) * 0.2;
    const v = 230 + rand() * 170;
    out.push({
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      spin: (rand() - 0.5) * 16,
      len: 7 + rand() * 8,
      delay: rand() * 0.06,
      life: 0.95 + rand() * 0.4,
      color: palette[i % 4 === 0 ? 2 : i % 2],
    });
  }
  return out;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const GRAVITY = 620;

/** Centre of `el` in the burst canvas's own pixel space (exact under the cabinet's CSS scale). */
function anchorIn(canvas: HTMLCanvasElement, el: HTMLElement | null): { x: number; y: number } | null {
  if (!el) return null;
  const cr = canvas.getBoundingClientRect();
  const er = el.getBoundingClientRect();
  if (cr.width <= 0 || cr.height <= 0 || er.width <= 0) return null;
  return {
    x: ((er.left + er.width / 2 - cr.left) * BURST_W) / cr.width,
    y: ((er.top + er.height / 2 - cr.top) * BURST_H) / cr.height,
  };
}

/**
 * One canvas layer for the burst (rings + shards) and, on victory, the rank stamp's fountain. A single raster
 * layer composites far cheaper than dozens of animated DOM layers; when the last shard lands it reports `onDone`
 * so the card can unmount it (no idle layer left in the overlay). Both origins are measured off the live card (the
 * title when it slams, the badge when it stamps), so the light always leaves the element it belongs to.
 */
function BurstCanvas({
  victory,
  onDone,
  titleRef,
  gradeRef,
}: {
  victory: boolean;
  onDone: () => void;
  titleRef: RefObject<HTMLElement | null>;
  gradeRef: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(onDone);
  useLayoutEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const shards = makeShards(victory ? 22 : 14, victory);
    const sparks = victory ? makeStampSparks(14) : [];
    // The title's shock rings are white light; only the rank stamp's ring keeps a thin green edge (it is the player's).
    const ringColor = victory ? "241, 245, 249" : "239, 68, 68";
    const stampRing = "74, 222, 128";
    const total = victory ? STAMP_T + 1.45 : 2.0;
    const start = performance.now();
    let frame = 0;
    let lastDraw = 0;
    let wasEmpty = true;
    const origin = anchorIn(canvas, titleRef.current) ?? { x: BURST_OX, y: BURST_OY };
    let stamp: { x: number; y: number } | null = null;

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const fast = t < BURST_FAST_S || (t >= STAMP_T && t < STAMP_T + 0.3);
      if (!fast && t < total && now - lastDraw < BURST_TAIL_FRAME_MS) {
        frame = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // An empty canvas stays untouched (no damage, no upload) until something is drawn on it again.
      if (!wasEmpty) ctx.clearRect(0, 0, BURST_W, BURST_H);
      if (t >= total) {
        doneRef.current();
        return;
      }
      let drawn = 0;
      const OX = origin.x;
      const OY = origin.y;
      if (victory && !stamp && t >= STAMP_T - 0.02) {
        stamp = anchorIn(canvas, gradeRef.current) ?? { x: STAMP_OX, y: STAMP_OY };
      }
      const SX = stamp?.x ?? STAMP_OX;
      const SY = stamp?.y ?? STAMP_OY;

      if (victory) {
        for (let r = 0; r < 2; r++) {
          const rt = (t - r * 0.16) / 0.85;
          if (rt <= 0 || rt >= 1) continue;
          const radius = 14 + easeOut(rt) * 250;
          ctx.strokeStyle = `rgba(${ringColor}, ${(0.9 * (1 - rt)).toFixed(3)})`;
          ctx.lineWidth = r === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.arc(OX, OY, radius, 0, Math.PI * 2);
          ctx.stroke();
          drawn++;
        }
        // Stamp impact: one tight ring off the badge.
        const st = (t - STAMP_T) / 0.5;
        if (st > 0 && st < 1) {
          ctx.strokeStyle = `rgba(${stampRing}, ${(0.9 * (1 - st)).toFixed(3)})`;
          ctx.lineWidth = 2 * (1 - st) + 0.5;
          ctx.beginPath();
          ctx.arc(SX, SY, 40 + easeOut(st) * 70, 0, Math.PI * 2);
          ctx.stroke();
          drawn++;
        }
      }

      for (const sh of shards) {
        const st = (t - sh.delay) / sh.dur;
        if (st <= 0 || st >= 1) continue;
        const k = victory ? easeOut(st) : st * st;
        const x = OX + sh.dx * k;
        const y = (victory ? OY : OY - 230) + sh.dy * k;
        const rot = sh.rot * st;
        ctx.globalAlpha = st < 0.7 ? 1 : 1 - (st - 0.7) / 0.3;
        ctx.fillStyle = sh.color;
        const c = Math.cos(rot),
          sn = Math.sin(rot);
        ctx.setTransform(c, sn, -sn, c, x, y);
        ctx.fillRect(-1.5, -sh.len / 2, 3, sh.len * (victory ? 0.4 + 0.6 * st : 1));
        drawn++;
      }

      for (const sp of sparks) {
        const lt = t - STAMP_T - sp.delay;
        if (lt <= 0 || lt >= sp.life) continue;
        const x = SX + sp.vx * lt;
        const y = SY + sp.vy * lt + 0.5 * GRAVITY * lt * lt;
        const k = lt / sp.life;
        const rot = sp.spin * lt;
        // Facets tumble: the visible width breathes as they turn, flashing when face-on.
        const face = Math.abs(Math.cos(rot * 1.7));
        ctx.globalAlpha = (k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25) * (0.55 + 0.45 * face);
        ctx.fillStyle = sp.color;
        const c = Math.cos(rot),
          sn = Math.sin(rot);
        ctx.setTransform(c, sn, -sn, c, x, y);
        const hw = 1 + 2.2 * face;
        ctx.beginPath();
        ctx.moveTo(0, -sp.len / 2);
        ctx.lineTo(hw, 0);
        ctx.lineTo(0, sp.len / 2);
        ctx.lineTo(-hw, 0);
        ctx.closePath();
        ctx.fill();
        drawn++;
      }
      ctx.globalAlpha = 1;
      wasEmpty = drawn === 0;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [victory, titleRef, gradeRef]);

  return <canvas ref={ref} className="results-burst" width={BURST_W} height={BURST_H} aria-hidden />;
}

/** Stage resolution: matches the ~705px screen, so the bake is one blit + one filter pass. */
const STAGE_RES = 720;
/** The screen's corner radius (16 CSS px of a ~706px screen) in stage px: the stage rounds its own corners. */
const STAGE_RADIUS = 16.4;
/** The facet rain redraws at 30fps (it moves a few px a step; the card on top never repaints). */
const RAIN_FRAME_MS = 30;
/** After the burst has retired and the card has settled (two canvases redrawing at once is what drops frames). */
const RAIN_START = 3.1;
const RAIN_COUNT = 30;
/** Cool white halo: the facets read as falling light, not confetti, and never borrow the player's green. */
const RAIN_HALO = "#cbd5e1";
const RAIN_STREAK = "#e2e8f0";

interface Facet {
  x: number;
  drift: number;
  sway: number;
  phase: number;
  spin: number;
  len: number;
  delay: number;
  dur: number;
  color: string;
}

/** Light facets of the broken sovereign, falling once across the screen: white and silver glass, never red or green. */
function makeRain(): Facet[] {
  const rand = seeded(2718);
  const palette = ["#f8fafc", "#cbd5e1", "#ffffff", "#94a3b8"];
  const out: Facet[] = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    // Even spread across the width (jittered), staggered over ~1.5s, each falling for ~1.7-2.2s.
    const lane = (i + 0.5) / RAIN_COUNT;
    out.push({
      x: (0.04 + 0.92 * ((lane * 7.31) % 1)) * STAGE_RES + (rand() - 0.5) * 30,
      drift: (rand() - 0.5) * 60,
      sway: 6 + rand() * 10,
      phase: rand() * Math.PI * 2,
      spin: 2.5 + rand() * 4,
      len: 13 + rand() * 13,
      delay: (i / RAIN_COUNT) * 1.4 + rand() * 0.15,
      dur: 1.7 + rand() * 0.5,
      color: palette[i % 4],
    });
  }
  return out;
}

function roundRectPath(w: number, h: number, r: number): Path2D {
  const p = new Path2D();
  p.moveTo(r, 0);
  p.arcTo(w, 0, w, h, r);
  p.arcTo(w, h, 0, h, r);
  p.arcTo(0, h, 0, 0, r);
  p.arcTo(0, 0, w, 0, r);
  p.closePath();
  return p;
}

/** The scrim the card sits on, baked into the stage (scanlines, vignette, accent glow; victory adds light rays). */
function paintScrim(g: CanvasRenderingContext2D, victory: boolean) {
  const W = STAGE_RES;
  // Victory light is neutral silver (the card's frame carries the player's green); defeat bleeds the boss's red.
  const acc = victory ? "203, 213, 225" : "239, 68, 68";
  // Vignette: dark at the centre (card legibility) and at the rim, lighter in between (the arena shows through).
  const vig = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W * 0.7071);
  vig.addColorStop(0, `rgba(6, 7, 10, ${victory ? 0.45 : 0.55})`);
  vig.addColorStop(0.46, `rgba(6, 7, 10, ${victory ? 0.06 : 0.15})`);
  vig.addColorStop(1, `rgba(6, 7, 10, ${victory ? 0.42 : 0.65})`);
  g.fillStyle = vig;
  g.fillRect(0, 0, W, W);
  // Accent bloom behind the title (an ellipse: wider than tall).
  g.save();
  g.translate(W / 2, W * 0.34);
  g.scale(1.47, 1);
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.74);
  glow.addColorStop(0, `rgba(${acc}, ${victory ? 0.13 : 0.14})`);
  glow.addColorStop(victory ? 0.4 : 0.42, `rgba(${acc}, ${victory ? 0.04 : 0.03})`);
  glow.addColorStop(victory ? 0.66 : 0.7, `rgba(${acc}, 0)`);
  g.fillStyle = glow;
  g.fillRect(-W, -W, W * 2, W * 2);
  g.restore();
  if (victory) {
    // Faint light rays fanning from the title: 24 three-degree wedges.
    g.fillStyle = `rgba(${acc}, 0.045)`;
    const cx = W / 2;
    const cy = W * 0.34;
    g.beginPath();
    for (let k = 0; k < 24; k++) {
      const a0 = ((k * 15 - 90) * Math.PI) / 180;
      const a1 = ((k * 15 + 3 - 90) * Math.PI) / 180;
      g.moveTo(cx, cy);
      g.arc(cx, cy, W * 1.2, a0, a1);
      g.closePath();
    }
    g.fill();
  } else {
    // Defeat: the light drains downward.
    const drain = g.createLinearGradient(0, 0, 0, W);
    drain.addColorStop(0.55, `rgba(${acc}, 0)`);
    drain.addColorStop(1, `rgba(${acc}, 0.1)`);
    g.fillStyle = drain;
    g.fillRect(0, 0, W, W);
  }
  // CRT scanlines: 2px dark every 4px of screen.
  const k = W / 706;
  g.fillStyle = "rgba(0, 0, 0, 0.22)";
  for (let y = 2; y < 706; y += 4) g.fillRect(0, y * k, W, 2 * k);
}

/**
 * The stage behind the card: the fight's final frame, captured once at the moment the result fires —
 * desaturated, dimmed and softly blurred — with the scrim baked on top, as ONE canvas that rounds its own corners
 * (no clipping container, so nothing forces an offscreen render pass). On victory the facet rain falls across it
 * at 30fps from ~3.1s, then the loop stops and the stage is a still image for good.
 */
function StageCanvas({ source, victory, jolt }: { source?: () => HTMLCanvasElement | null; victory: boolean; jolt: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const bakedRef = useRef<HTMLCanvasElement | null>(null);

  // Captured exactly once per result (the card remounts per run), even if the parent re-renders.
  // Layout effect: the capture lands before the first paint of the overlay (no flash of an empty backdrop).
  useLayoutEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (bakedRef.current || !canvas || !ctx) return;
    const baked = document.createElement("canvas");
    baked.width = STAGE_RES;
    baked.height = STAGE_RES;
    const g = baked.getContext("2d");
    if (!g) return;
    bakedRef.current = baked;
    g.save();
    g.clip(roundRectPath(STAGE_RES, STAGE_RES, STAGE_RADIUS));
    g.fillStyle = "#07080b";
    g.fillRect(0, 0, STAGE_RES, STAGE_RES);
    const src = source?.();
    if (src && src.width > 0 && src.height > 0) {
      // Victory keeps a little colour but mutes the arena's signal hues, so the card's green is the only green that speaks.
      g.filter = victory ? "blur(1px) saturate(0.45) brightness(0.76)" : "blur(1px) saturate(0.35) brightness(0.62)";
      g.drawImage(src, 0, 0, src.width, src.height, 0, 0, STAGE_RES, STAGE_RES);
      g.filter = "none";
    }
    paintScrim(g, victory);
    g.restore();
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(baked, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }, [source, victory]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const baked = bakedRef.current;
    if (!victory || !canvas || !ctx || !baked) return;
    const rain = makeRain();
    const clip = roundRectPath(STAGE_RES, STAGE_RES, STAGE_RADIUS);
    const end = RAIN_START + Math.max(...rain.map((f) => f.delay + f.dur));
    const start = performance.now();
    let last = 0;
    let frame = 0;

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "copy";
      ctx.drawImage(baked, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      if (t >= end) return; // settled: the bare stage, and no further frames
      ctx.save();
      ctx.clip(clip);
      for (const f of rain) {
        const lt = t - RAIN_START - f.delay;
        if (lt <= 0 || lt >= f.dur) continue;
        const k = lt / f.dur;
        // Ease-in fall (gravity-like) from just above the screen to just below it.
        const y = -30 + (STAGE_RES + 60) * (k * (0.55 + 0.45 * k));
        const x = f.x + f.drift * k + Math.sin(f.phase + lt * 2.6) * f.sway;
        const rot = f.phase + f.spin * lt;
        const face = Math.abs(Math.cos(rot * 1.3));
        const fade = k < 0.12 ? k / 0.12 : k > 0.85 ? (1 - k) / 0.15 : 1;
        const vy = (STAGE_RES + 60) * (0.55 + 0.9 * k) / f.dur;
        const c = Math.cos(rot * 0.35),
          sn = Math.sin(rot * 0.35);
        const hw = 1 + 3.6 * face;
        // A thin light streak up the fall path (a cheap motion blur: it moves several px per 30fps step), then a soft
        // white additive halo and the crisp facet on top: it reads as falling light, not confetti paper.
        const trail = vy * 0.075;
        const tx = x - (f.drift / f.dur) * 0.075;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = fade * 0.22;
        ctx.strokeStyle = RAIN_STREAK;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, y - trail);
        ctx.lineTo(x, y - f.len * 0.3);
        ctx.stroke();
        ctx.setTransform(c, sn, -sn, c, x, y);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = fade * 0.22 * (0.4 + 0.6 * face);
        ctx.fillStyle = RAIN_HALO;
        ctx.beginPath();
        ctx.moveTo(0, -f.len * 0.85);
        ctx.lineTo(hw * 2.4, -f.len * 0.1);
        ctx.lineTo(0, f.len * 0.85);
        ctx.lineTo(-hw * 2.4, -f.len * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = f.color;
        ctx.globalAlpha = fade * (0.65 + 0.35 * face);
        ctx.beginPath();
        ctx.moveTo(0, -f.len / 2);
        ctx.lineTo(hw, -f.len * 0.1);
        ctx.lineTo(0, f.len / 2);
        ctx.lineTo(-hw, -f.len * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.restore();
      frame = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      if (now - last < RAIN_FRAME_MS) {
        frame = requestAnimationFrame(tick);
        return;
      }
      last = now;
      draw(now);
    };
    // Nothing to draw before the rain starts: sleep until then instead of spinning a loop.
    const wake = setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, RAIN_START * 1000 - 40);
    return () => {
      clearTimeout(wake);
      cancelAnimationFrame(frame);
    };
  }, [victory]);

  return (
    <canvas
      ref={ref}
      className={`results-stage ${jolt ? "is-jolt" : ""}`}
      width={STAGE_RES}
      height={STAGE_RES}
      aria-hidden
    />
  );
}

function StatCell({
  label,
  value,
  index,
  accent,
}: {
  label: string;
  value: string;
  index: number;
  accent?: "green" | "red";
}) {
  return (
    <div className="results-stat" style={{ animationDelay: `${index * STAT_STAGGER_MS}ms` }}>
      <span className="results-stat-label">{label}</span>
      <span className={`results-stat-value ${accent ? `is-${accent}` : ""}`}>{value}</span>
    </div>
  );
}

/** Short arena name for a split label ("THE SHIFTING REDOUBT" -> "REDOUBT"). */
function shortArenaName(phase: PhaseSplit["phase"]): string {
  const words = phaseArenaName(0, phase).replace(/^THE\s+/, "").split(/\s+/);
  return words[words.length - 1] ?? "";
}

/** Segment widths: a legible floor per phase plus a share proportional to the time actually spent in it. */
function splitWeights(splits: PhaseSplit[]): number[] {
  const total = splits.reduce((sum, sp) => sum + sp.seconds, 0);
  return splits.map((sp) => 0.22 + (total > 0 ? (0.34 * sp.seconds) / total : 0.11));
}

/**
 * The fight report: the run clock cut at each observed form break (BOSS_PHASE_SHIFT), so a clear reads as three
 * fought phases rather than one bare number. Unreached phases stay on the track as dashed, empty slots.
 */
function PhaseSplits({ splits, victory }: { splits: PhaseSplit[]; victory: boolean }) {
  const weights = splitWeights(splits);
  const reached = splits.filter((sp) => sp.reached);
  const breaks = Math.max(0, reached.length - 1);
  return (
    <div className="results-splits">
      <div className="results-splits-head">
        <span>FIGHT REPORT · PHASE SPLITS</span>
        <span className="results-splits-meta">
          {breaks} FORM {breaks === 1 ? "BREAK" : "BREAKS"} · RUN CLOCK
        </span>
      </div>
      <div className="results-splits-track">
        {splits.map((sp, i) => {
          const cls = [
            "results-split",
            sp.reached ? "" : "is-unreached",
            sp.final ? (victory ? "is-final" : "is-fell") : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <div key={sp.phase} className={cls} style={{ flex: `${weights[i]} 1 0` }}>
              <span className="results-split-label">
                <b>{ROMAN[sp.phase]}</b>
                {shortArenaName(sp.phase)}
              </span>
              <span className="results-split-bar">
                <i style={{ animationDelay: `${180 + i * 140}ms` }} />
              </span>
              <span className="results-split-time">
                {sp.reached ? formatClock(sp.seconds) : "—"}
                {sp.final && <em className="results-split-end">{victory ? "KO" : "FELL"}</em>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ResultsCard({
  victory,
  arenaSource,
  menuIndex,
  playHoverTick,
  setMenuIndex,
  onRetry,
  onMenu,
}: ResultsCardProps) {
  const [stage, setStage] = useState(0);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const gradeRef = useRef<HTMLDivElement | null>(null);
  const [burstDone, setBurstDone] = useState(false);
  // The run is frozen the moment the result fires; the record is read when its row is revealed.
  const [snap] = useState<RunSnapshot>(() => runStats.snapshot());
  const [record, setRecord] = useState<RunRecord>(() => runStats.record());

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    at(BEATS.overlay, () => {
      setStage(1);
      soundSynth.playMenuConfirm();
    });
    at(BEATS.title, () => {
      setStage(2);
      eventBroker.publish("CAMERA_SHAKE", { amplitude: 10, duration: 0.2 });
      if (victory) {
        soundSynth.playHealComplete();
        soundSynth.playCrowdVictory();
      } else {
        soundSynth.playHealCancel();
        soundSynth.playCrowdDefeat();
      }
    });
    at(BEATS.stats, () => setStage(3));
    for (let i = 0; i < 4; i++) at(BEATS.stats + 60 + i * STAT_STAGGER_MS, () => soundSynth.playSelectTick());
    at(BEATS.grade, () => {
      setStage(4);
      soundSynth.playDashRecharge();
      eventBroker.publish("CAMERA_SHAKE", { amplitude: 6, duration: 0.15 });
    });
    at(BEATS.record, () => {
      setRecord(runStats.record());
      setStage(5);
    });
    // Every entrance has finished: retire the reveal animations so their layers fold back into the card's own
    // raster (a settled card is one layer, not ten), and drop the spent shutter layer.
    at(BEATS.settle, () => setStage(6));

    return () => timers.forEach(clearTimeout);
  }, [victory]);

  const tone = victory ? "is-victory" : "is-defeat";
  const bossDamage = 100 - snap.bossPct;
  const epitaph = epitaphFor(victory, snap);

  const button = (index: number, label: string, icon: ReactNode, onClick: () => void) => {
    const focused = menuIndex === index;
    return (
      <button
        onClick={onClick}
        onMouseEnter={() => {
          playHoverTick();
          setMenuIndex(index);
        }}
        className={`neo-btn results-btn ${focused ? "neo-btn-focused is-focused" : ""}`}
      >
        <span className="results-btn-arrow" style={{ visibility: focused ? "visible" : "hidden" }}>
          ▶
        </span>
        {icon}
        {label}
        <span className="results-btn-arrow" style={{ visibility: focused ? "visible" : "hidden" }}>
          ◀
        </span>
      </button>
    );
  };

  return (
    <div className={`results-overlay ${tone}`}>
      <StageCanvas source={arenaSource} victory={victory} jolt={stage >= 2 && stage < 6} />
      {stage < 6 && <div className="results-scrim" aria-hidden />}
      {stage >= 2 && !burstDone && (
        <BurstCanvas
          victory={victory}
          onDone={() => setBurstDone(true)}
          titleRef={titleRef}
          gradeRef={gradeRef}
        />
      )}
      {stage >= 1 && (
        <div className={`results-card ${stage >= 6 ? "is-settled" : ""}`}>
          {/* The slot is named once, on the record line below; the clock once, in its stat cell. */}
          <div className="results-kicker">
            <span>
              {victory ? "RUN COMPLETE" : "RUN FAILED"} · PHASE {ROMAN[snap.phaseReached]} / III
            </span>
            {/* The backdrop is the fight's last frame, held: labelled on the card, not floating on the arena wall. */}
            <span className="results-freeze-tag" aria-hidden>
              <span className="results-freeze-led" />
              FINAL FRAME
            </span>
          </div>

          <div className={`results-title-block ${stage >= 2 ? "is-in" : ""}`}>
            {/* Two registered layers (outline + glow beneath, gradient face on top): crisp, no offset ghost. */}
            <h1 className="results-title" ref={titleRef}>
              <span className="results-title-under" aria-hidden>
                {victory ? "VICTORY" : "DEFEAT"}
              </span>
              <span className="results-title-face">{victory ? "VICTORY" : "DEFEAT"}</span>
            </h1>
            <p className="results-sub">{victory ? `${BOSS_NAME} HAS FALLEN` : "YOUR SHAPE COLLAPSED"}</p>
          </div>

          <div className={`results-body ${stage >= 3 ? "is-in" : ""}`}>
            <div className="results-stats">
              <StatCell
                index={0}
                label={victory ? "CLEAR TIME" : "TIME SURVIVED"}
                value={formatClock(snap.clearSeconds)}
              />
              <StatCell
                index={1}
                label="HITS TAKEN"
                value={String(snap.hitsTaken)}
                accent={snap.hitsTaken === 0 ? "green" : undefined}
              />
              <StatCell index={2} label="MAX COMBO" value={`×${snap.maxCombo}`} />
              {victory ? (
                <StatCell
                  index={3}
                  label="INTEGRITY"
                  value={`${snap.playerHP}/${UNITS.PLAYER_MAX_HP}`}
                  accent="green"
                />
              ) : (
                <StatCell index={3} label="BOSS DAMAGE" value={`${bossDamage}%`} accent="red" />
              )}
            </div>

            <div className={`results-grade ${stage >= 4 ? "is-stamped" : ""}`} ref={gradeRef}>
              <span className="results-grade-ring" />
              {victory && stage >= 4 && <span className="results-grade-orbit" aria-hidden />}
              <span className={`results-grade-letter ${victory ? "" : "is-roman"}`}>
                {victory ? snap.grade : ROMAN[snap.phaseReached]}
              </span>
              <span className="results-grade-label">{victory ? "RANK" : "PHASE"}</span>
            </div>
          </div>

          <div className={`results-report ${stage >= 3 ? "is-in" : ""}`}>
            <PhaseSplits splits={snap.splits} victory={victory} />
          </div>

          <div className={`results-footer ${stage >= 5 ? "is-in" : ""}`}>
            <div className="results-epitaph">
              <span className="results-epitaph-label">EPITAPH</span>
              <p>{epitaph}</p>
            </div>

            <div className="results-record">
              <span>{record.label} RECORD</span>
              <span className="results-record-nums">
                <b className="is-green">WINS {record.wins}</b>
                <b className="is-red">LOSSES {record.losses}</b>
              </span>
            </div>

            <div className="results-buttons">
              {button(0, "RETRY", <RotateCcw size={15} style={{ flexShrink: 0 }} />, onRetry)}
              {button(1, "MENU", <Home size={15} style={{ flexShrink: 0 }} />, onMenu)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
