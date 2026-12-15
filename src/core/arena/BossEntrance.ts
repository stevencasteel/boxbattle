/**
 * Boss entrance: the first ~3 seconds of a stage, on the simulation clock.
 *
 * World space (behind the entities, so the boss stands as a silhouette in front of it):
 *   a pillar of cold light slams down from the vault onto the boss, a seal of concentric rings,
 *   rotating graduation ticks and an inscribed star draws itself on the floor around its feet,
 *   a landing ripple runs out along the floor and motes rise through the beam. Everything fades
 *   out as the card leaves. Neutral cool light; only the seal's inner ring is boss-red (attribution).
 * Screen space (on top of everything): a Hollow-Knight-style title card in the upper third,
 *   clear of the player, the boss and the first wave's perches:
 *       ───◆─── SOVEREIGN OF THE CRUCIBLE ───◆───
 *                 PRIME APHELION
 *       ─────────────────◆─────────────────
 *   epithet and name fade/settle in, rule lines draw outward from the centre, a single glint
 *   sweeps the name, then the card lifts away. A boss attack or a phase break cuts it short.
 *
 * Text, the backing band and the beam are rasterised once into offscreen canvases and blitted 1:1
 * (no per-frame gradients, no shadowBlur at draw time, zero allocation per frame).
 */
import { ArenaFX, ENTRANCE_DURATION } from "./ArenaFX";
import { ArenaMood, ARENA_INNER, ARENA_MOODS } from "./ArenaMood";
import { glowSprite } from "./ArenaSprites";

const TAU = Math.PI * 2;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;

// ---------------------------------------------------------------------------
// Envelope
// ---------------------------------------------------------------------------

/** Pillar intensity: slams on, holds while the card lands, then ebbs out with the card. */
function pillarIntensity(a: number): number {
  if (a < 0) return 0;
  if (a < 0.1) return a / 0.1;
  if (a < 0.95) return 1;
  return Math.pow(Math.max(0, 1 - (a - 0.95) / (ENTRANCE_DURATION - 1.1)), 0.75);
}

// ---------------------------------------------------------------------------
// World-space flourish
// ---------------------------------------------------------------------------

const BEAM_W = 240;
const BEAM_H = ARENA_INNER.bottom - ARENA_INNER.top;
const beamCache = new Map<number, HTMLCanvasElement>();

/** Cold light beam, baked at final size: a soft body and a hot core, brightening toward the floor. */
function beamSprite(r: number, g: number, b: number): HTMLCanvasElement {
  const key = (r << 16) | (g << 8) | b;
  let c = beamCache.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = BEAM_W;
  c.height = BEAM_H;
  const ctx = c.getContext("2d")!;
  const rowCanvas = document.createElement("canvas");
  rowCanvas.width = BEAM_W;
  rowCanvas.height = 1;
  const rctx = rowCanvas.getContext("2d")!;
  const row = rctx.createImageData(BEAM_W, 1);
  const half = BEAM_W / 2;
  for (let x = 0; x < BEAM_W; x++) {
    const d = (x + 0.5 - half) / half;
    const haze = Math.exp(-Math.pow(d / 0.7, 2)) * 0.14;
    const body = Math.exp(-Math.pow(d / 0.32, 2)) * 0.5;
    const core = Math.exp(-Math.pow(d / 0.075, 2)) * 0.8;
    const a = Math.min(1, haze + body + core);
    // the core burns toward white
    const w = Math.min(1, core * 1.2);
    row.data[x * 4] = Math.round(r + (255 - r) * w);
    row.data[x * 4 + 1] = Math.round(g + (255 - g) * w);
    row.data[x * 4 + 2] = Math.round(b + (255 - b) * w);
    row.data[x * 4 + 3] = Math.round(a * 255);
  }
  rctx.putImageData(row, 0, 0);
  ctx.drawImage(rowCanvas, 0, 0, BEAM_W, BEAM_H);
  // dimmer near the vault, strongest where it strikes the floor
  ctx.globalCompositeOperation = "destination-in";
  const v = ctx.createLinearGradient(0, 0, 0, BEAM_H);
  v.addColorStop(0, "rgba(0,0,0,0.55)");
  v.addColorStop(0.7, "rgba(0,0,0,0.85)");
  v.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, BEAM_W, BEAM_H);
  beamCache.set(key, c);
  return c;
}

const MOTES = 16;
const moteSeed = new Float32Array(MOTES * 3);
for (let i = 0; i < MOTES; i++) {
  moteSeed[i * 3] = ((i * 7919) % 101) / 101;
  moteSeed[i * 3 + 1] = ((i * 4271) % 97) / 97;
  moteSeed[i * 3 + 2] = ((i * 2659) % 89) / 89;
}

const SEAL_RX = 156;
const SEAL_RY = 31;
const SEAL_TICKS = 36;

/** Pre-baked colour strings for the seal and beam (built once per mood). */
const strokeCache = new Map<ArenaMood, string>();
function lightStroke(mood: ArenaMood): string {
  let s = strokeCache.get(mood);
  if (!s) {
    const [r, g, b] = mood.lightRGB;
    s = `rgb(${r}, ${g}, ${b})`;
    strokeCache.set(mood, s);
  }
  return s;
}

/**
 * The boss's arrival in the arena: pillar of light + floor seal + landing ripple + rising motes.
 * `bx` is the boss's x and `floorY` the floor line under it. Drawn in world space before entities.
 */
export function drawEntranceFlourish(ctx: CanvasRenderingContext2D, fx: ArenaFX, bx: number, floorY: number, mood: ArenaMood): void {
  const a = fx.entranceAge;
  if (a < 0) return;
  const fade = fx.entranceFade();
  const I = pillarIntensity(a) * fade;
  if (I <= 0.01) return;
  const [lr, lg, lb] = mood.lightRGB;
  const top = ARENA_INNER.top;
  // the beam strikes down from the vault in its first 0.16s
  const reach = easeInCubic(clamp01(a / 0.16));
  const len = Math.max(1, Math.round((floorY - top) * reach));

  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA_INNER.left, ARENA_INNER.top, ARENA_INNER.right - ARENA_INNER.left, floorY + 40 - ARENA_INNER.top);
  ctx.clip();

  // ---- pillar (source-over: on the dark field it reads the same as additive at ~half the cost) --
  const beam = beamSprite(lr, lg, lb);
  const srcY = BEAM_H - len;
  ctx.globalAlpha = Math.min(1, I * 0.95);
  ctx.drawImage(beam, 0, Math.max(0, srcY), BEAM_W, Math.min(BEAM_H, len), Math.round(bx - BEAM_W / 2), top, BEAM_W, Math.min(BEAM_H, len));
  // everything else is additive light
  ctx.globalCompositeOperation = "lighter";
  // vault aperture where the beam enters
  ctx.globalAlpha = I * 0.8;
  ctx.drawImage(glowSprite(lr, lg, lb), bx - 110, top - 34, 220, 72);

  // ---- motes rising through the beam ------------------------------------------------
  if (reach >= 1) {
    ctx.fillStyle = "rgb(240, 247, 255)";
    const span = floorY - top - 30;
    for (let i = 0; i < MOTES; i++) {
      const sx = moteSeed[i * 3];
      const sp = moteSeed[i * 3 + 1];
      const ss = moteSeed[i * 3 + 2];
      const prog = (sp + a * (0.18 + ss * 0.22)) % 1;
      const y = floorY - 10 - prog * span;
      const x = bx + (sx - 0.5) * 70 + Math.sin(a * (1.5 + ss) + i) * 6;
      ctx.globalAlpha = I * 0.85 * Math.sin(Math.PI * prog);
      ctx.fillRect(x, y, 2, 3 + ss * 3);
    }
  }

  // ---- floor strike: glow pool + landing ripple ----------------------------------------
  if (reach >= 1) {
    ctx.globalAlpha = I;
    ctx.drawImage(glowSprite(lr, lg, lb), bx - 170, floorY - 46, 340, 92);
    ctx.globalAlpha = I * 0.9;
    ctx.drawImage(glowSprite(255, 255, 255), bx - 70, floorY - 22, 140, 44);
    const rip = (a - 0.16) / 0.6;
    if (rip > 0 && rip < 1) {
      const k = easeOutCubic(rip);
      const rx = 30 + 300 * k;
      ctx.globalAlpha = (1 - rip) * fade;
      ctx.strokeStyle = "rgb(245, 250, 255)";
      ctx.lineWidth = 4 * (1 - rip) + 1;
      ctx.beginPath();
      ctx.ellipse(bx, floorY, rx, rx * 0.16, 0, 0, TAU);
      ctx.stroke();
    }
  }

  // ---- seal drawing itself on the floor ------------------------------------------------
  const draw = easeOutCubic(clamp01((a - 0.14) / 0.5));
  const sealA = Math.min(1, pillarIntensity(a) * 1.25) * fade;
  if (draw > 0 && sealA > 0.01) {
    const cx = bx;
    const cy = floorY + 1;
    const sweep = TAU * draw;
    const rot = a * 0.5;
    const light = lightStroke(mood);
    // outer double ring
    ctx.strokeStyle = light;
    ctx.globalAlpha = sealA * 0.9;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, SEAL_RX, SEAL_RY, 0, -Math.PI / 2, -Math.PI / 2 + sweep);
    ctx.stroke();
    ctx.globalAlpha = sealA * 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, SEAL_RX - 14, SEAL_RY - 3, 0, Math.PI / 2, Math.PI / 2 + sweep);
    ctx.stroke();
    // graduation ticks between the rings (rotating)
    ctx.globalAlpha = sealA * 0.75;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const ticks = Math.round(SEAL_TICKS * draw);
    for (let i = 0; i < ticks; i++) {
      const ang = rot + (i / SEAL_TICKS) * TAU;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const long = i % 6 === 0;
      const r0 = long ? 0.84 : 0.9;
      ctx.moveTo(cx + c * SEAL_RX * r0, cy + s * SEAL_RY * r0);
      ctx.lineTo(cx + c * SEAL_RX * 0.99, cy + s * SEAL_RY * 0.99);
    }
    ctx.stroke();
    // inscribed six-point star (counter-rotating), foreshortened onto the floor
    if (draw > 0.5) {
      const sk = (draw - 0.5) / 0.5;
      ctx.globalAlpha = sealA * 0.6 * sk;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let tri = 0; tri < 2; tri++) {
        for (let v = 0; v <= 3; v++) {
          const ang = -rot * 0.8 + tri * (Math.PI / 3) + (v * TAU) / 3;
          const px = cx + Math.cos(ang) * (SEAL_RX - 18);
          const py = cy + Math.sin(ang) * (SEAL_RY - 4);
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }
    // boss-red inner ring (attribution: this is the boss's seal)
    ctx.strokeStyle = "rgb(255, 58, 84)";
    ctx.globalAlpha = sealA * 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, SEAL_RX * 0.5, SEAL_RY * 0.5, 0, -Math.PI / 2, -Math.PI / 2 + sweep);
    ctx.stroke();
    // rune nodes on the outer ring
    ctx.fillStyle = "rgb(246, 250, 255)";
    ctx.globalAlpha = sealA;
    for (let i = 0; i < 6; i++) {
      if (i / 6 > draw) break;
      const ang = rot + (i / 6) * TAU + Math.PI / 6;
      const px = cx + Math.cos(ang) * SEAL_RX;
      const py = cy + Math.sin(ang) * SEAL_RY;
      ctx.beginPath();
      ctx.moveTo(px, py - 5);
      ctx.lineTo(px + 3.5, py);
      ctx.lineTo(px, py + 5);
      ctx.lineTo(px - 3.5, py);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Screen-space title card
// ---------------------------------------------------------------------------

const SERIF = '"Cinzel", "Trajan Pro", "Times New Roman", "Liberation Serif", Georgia, "DejaVu Serif", serif';
const FONT_NAME = "700 60px " + SERIF;
const FONT_EPITHET = "700 17px " + SERIF;

const CX = 500;
/** Card layout (canvas y): upper third, above the first wave's perches and the dash gate. */
const EPITHET_Y = 104;
const NAME_Y = 156;
const RULE_Y = 204;
const BAND_TOP = 52;
const BAND_HEIGHT = 196;

const NAME_W = 900;
const NAME_H = 112;
const EPI_W = 760;
const EPI_H = 34;
const BAND_W = 1000;

interface BakedTitle {
  key: string;
  name: HTMLCanvasElement;
  epithet: HTMLCanvasElement;
  epiHalf: number;
  nameHalf: number;
}
let bakedTitle: BakedTitle | null = null;
let bandCanvas: HTMLCanvasElement | null = null;
let glintCanvas: HTMLCanvasElement | null = null;
let glintCtx: CanvasRenderingContext2D | null = null;
let glintBand: HTMLCanvasElement | null = null;

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function bakeTitle(name: string, epithet: string): BakedTitle {
  const key = name + "|" + epithet;
  if (bakedTitle && bakedTitle.key === key) return bakedTitle;

  const [nc, nctx] = canvas(NAME_W, NAME_H);
  nctx.textAlign = "center";
  nctx.textBaseline = "middle";
  nctx.font = FONT_NAME;
  nctx.letterSpacing = "9px";
  const maxW = NAME_W - 60;
  // a low boss-red aura behind the letters (baked once: shadowBlur never runs per frame)
  nctx.shadowColor = "rgba(255, 36, 66, 0.75)";
  nctx.shadowBlur = 26;
  nctx.fillStyle = "rgba(120, 14, 30, 0.9)";
  nctx.fillText(name, NAME_W / 2, NAME_H / 2 + 2, maxW);
  nctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  nctx.shadowBlur = 10;
  nctx.shadowOffsetY = 3;
  nctx.fillStyle = "rgb(244, 246, 251)";
  nctx.fillText(name, NAME_W / 2, NAME_H / 2, maxW);
  nctx.shadowColor = "rgba(0,0,0,0)";
  nctx.shadowBlur = 0;
  nctx.shadowOffsetY = 0;
  // cold top light on the glyphs
  nctx.globalCompositeOperation = "source-atop";
  const g = nctx.createLinearGradient(0, NAME_H / 2 - 26, 0, NAME_H / 2 + 26);
  g.addColorStop(0, "rgba(255, 255, 255, 0.0)");
  g.addColorStop(0.55, "rgba(190, 205, 230, 0.0)");
  g.addColorStop(1, "rgba(150, 168, 200, 0.55)");
  nctx.fillStyle = g;
  nctx.fillRect(0, 0, NAME_W, NAME_H);
  nctx.globalCompositeOperation = "source-over";
  const nameHalf = Math.min(maxW, nctx.measureText(name).width) / 2;

  const [ec, ectx] = canvas(EPI_W, EPI_H);
  ectx.textAlign = "center";
  ectx.textBaseline = "middle";
  ectx.font = FONT_EPITHET;
  ectx.letterSpacing = "7px";
  ectx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ectx.shadowBlur = 6;
  ectx.fillStyle = "rgb(196, 208, 226)";
  ectx.fillText(epithet, EPI_W / 2, EPI_H / 2, EPI_W - 20);
  const epiHalf = Math.min(EPI_W - 20, ectx.measureText(epithet).width) / 2;

  bakedTitle = { key, name: nc, epithet: ec, epiHalf, nameHalf };
  return bakedTitle;
}

/** Soft dark band behind the card so it reads over any backdrop (elliptical falloff, baked once). */
function band(): HTMLCanvasElement {
  if (bandCanvas) return bandCanvas;
  const [c, ctx] = canvas(BAND_W, BAND_HEIGHT);
  ctx.save();
  ctx.translate(BAND_W / 2, BAND_HEIGHT / 2);
  ctx.scale(BAND_W / BAND_HEIGHT, 1);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, BAND_HEIGHT / 2);
  g.addColorStop(0, "rgba(2, 4, 8, 0.7)");
  g.addColorStop(0.55, "rgba(2, 4, 8, 0.5)");
  g.addColorStop(1, "rgba(2, 4, 8, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(-BAND_HEIGHT / 2, -BAND_HEIGHT / 2, BAND_HEIGHT, BAND_HEIGHT);
  ctx.restore();
  bandCanvas = c;
  return c;
}

/** Narrow white highlight band used by the one-off glint across the name. */
function glintSprite(): HTMLCanvasElement {
  if (glintBand) return glintBand;
  const [c, ctx] = canvas(140, NAME_H);
  const g = ctx.createLinearGradient(0, 0, 140, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.5, "rgba(255,255,255,0.95)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 140, NAME_H);
  glintBand = c;
  return c;
}

/** Rule line: tapered hairline from the centre ornament outward, with end diamonds. */
function drawRule(ctx: CanvasRenderingContext2D, y: number, inner: number, outer: number, grow: number, alpha: number) {
  const len = (outer - inner) * grow;
  if (len <= 1) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgb(206, 216, 232)";
  // three-step taper: thick near the ornament, hairline at the tips
  const steps = 3;
  for (let s = 0; s < steps; s++) {
    const a0 = (len * s) / steps;
    const a1 = (len * (s + 1)) / steps;
    const h = s === 0 ? 2 : s === 1 ? 1.5 : 1;
    ctx.globalAlpha = alpha * (1 - s * 0.22);
    ctx.fillRect(CX - inner - a1, y - h / 2, a1 - a0, h);
    ctx.fillRect(CX + inner + a0, y - h / 2, a1 - a0, h);
  }
  if (grow >= 0.98) {
    ctx.globalAlpha = alpha * 0.9;
    diamond(ctx, CX - outer - 8, y, 3.2);
    diamond(ctx, CX + outer + 8, y, 3.2);
  }
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  ctx.fill();
}

let entranceWarm = 0;

/**
 * Bake the entrance's offscreen assets ahead of time (beam, backing band, glint, the title text) so
 * the first frames of a stage never pay for them. One asset per call; returns true while work remains.
 */
export function prewarmEntranceStep(name: string, epithet: string): boolean {
  if (entranceWarm >= 3) return false;
  const step = entranceWarm++;
  if (step === 0) {
    const [r, g, b] = ARENA_MOODS[1].lightRGB;
    beamSprite(r, g, b);
  } else if (step === 1) {
    band();
    glintSprite();
  } else if (name) {
    bakeTitle(name, epithet);
  }
  return entranceWarm < 3;
}

/** Hollow-Knight-style boss title card (screen space, top layer). */
export function drawBossTitleCard(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const a = fx.entranceAge;
  if (a < 0 || !fx.entranceName) return;
  const fade = fx.entranceFade();
  if (fade <= 0.01) return;
  const OUT_AT = ENTRANCE_DURATION - 0.55;
  const out = clamp01((a - OUT_AT) / 0.55);
  const global = fade * (1 - easeInCubic(out));
  if (global <= 0.01) return;
  const lift = easeInCubic(out) * -10;
  const card = bakeTitle(fx.entranceName, fx.entranceEpithet);

  ctx.save();
  // ---- backing band ----------------------------------------------------------------
  const bandIn = easeOutCubic(clamp01((a - 0.08) / 0.4));
  ctx.globalAlpha = global * bandIn;
  ctx.drawImage(band(), 0, BAND_TOP + lift);

  // ---- epithet (settles down into place) ------------------------------------------------
  const epiT = easeOutCubic(clamp01((a - 0.2) / 0.5));
  if (epiT > 0) {
    const y = EPITHET_Y + lift - (1 - epiT) * 8;
    ctx.globalAlpha = global * epiT;
    ctx.drawImage(card.epithet, CX - EPI_W / 2, Math.round(y - EPI_H / 2));
    // flanking hairlines with diamonds
    const gap = card.epiHalf + 18;
    const len = 54 * epiT;
    ctx.fillStyle = "rgb(170, 184, 206)";
    ctx.fillRect(CX - gap - len, y - 0.5, len, 1);
    ctx.fillRect(CX + gap, y - 0.5, len, 1);
    ctx.fillStyle = "rgb(255, 70, 96)";
    diamond(ctx, CX - gap - len - 7, y, 3);
    diamond(ctx, CX + gap + len + 7, y, 3);
  }

  // ---- name (fades in while its tracking tightens) --------------------------------------
  const nameT = clamp01((a - 0.34) / 0.66);
  if (nameT > 0) {
    const e = easeOutCubic(nameT);
    const sx = 1 + 0.12 * (1 - e);
    const w = NAME_W * sx;
    const y = NAME_Y + lift;
    ctx.globalAlpha = global * Math.min(1, nameT * 1.6);
    if (sx === 1) ctx.drawImage(card.name, CX - NAME_W / 2, Math.round(y - NAME_H / 2));
    else ctx.drawImage(card.name, CX - w / 2, y - NAME_H / 2, w, NAME_H);
  }

  // ---- one glint sweeping the name ------------------------------------------------------
  const glT = (a - 0.95) / 0.5;
  if (glT > 0 && glT < 1 && fade > 0.5) {
    if (!glintCanvas) {
      const [gc, gctx] = canvas(NAME_W, NAME_H);
      glintCanvas = gc;
      glintCtx = gctx;
    }
    const gctx = glintCtx!;
    const gx = NAME_W / 2 - card.nameHalf - 140 + (card.nameHalf * 2 + 140) * easeOutCubic(glT);
    gctx.globalCompositeOperation = "copy";
    gctx.drawImage(card.name, 0, 0);
    gctx.globalCompositeOperation = "source-atop";
    gctx.drawImage(glintSprite(), gx, 0);
    gctx.globalCompositeOperation = "source-over";
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = global * 0.7 * Math.sin(Math.PI * glT);
    ctx.drawImage(glintCanvas!, CX - NAME_W / 2, Math.round(NAME_Y + lift - NAME_H / 2));
    ctx.globalCompositeOperation = "source-over";
  }

  // ---- rule lines drawing outward from a boss-red centre ornament --------------------------
  const ruleT = easeOutCubic(clamp01((a - 0.48) / 0.62));
  if (ruleT > 0) {
    const y = RULE_Y + lift;
    const outer = Math.max(220, card.nameHalf + 10);
    drawRule(ctx, y, 18, outer, ruleT, global * 0.9);
    ctx.globalAlpha = global * Math.min(1, ruleT * 2);
    ctx.fillStyle = "rgb(255, 52, 82)";
    diamond(ctx, CX, y, 6.5);
    ctx.fillStyle = "rgb(255, 220, 228)";
    diamond(ctx, CX, y, 2.2);
  }
  ctx.restore();
}
