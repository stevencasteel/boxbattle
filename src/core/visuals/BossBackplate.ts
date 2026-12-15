import { Software3DRenderer as R3 } from "./Software3DRenderer";

/**
 * Prime Aphelion's backplate: a near-black plate in the exact shape of the current form, with a ~40px
 * soft falloff, baked once per form into an offscreen canvas and stamped (one drawImage) behind the boss
 * every frame. It carves the silhouette out of ANY backdrop — slate stone, the red spike pit, a red bullet
 * ring, phase light — so the value structure reads in a greyscale thumbnail:
 *   arena (slate) > backplate (near-black) < bright red rim + white inner edge > mid-red body < white core.
 *
 * Behind the plate stands the boss's AURA: a large dark, non-colliding "throne of thorns" — a fan of
 * near-black spires rising behind the crown inside a dark aureole ring, edged with a faint maroon
 * hairline. It roughly doubles the silhouette's apparent height (presence: the phase-1 monolith reads as
 * a sovereign, not a 15%-of-the-arena block) without growing the body past its 88px collision box.
 * Strongest in phase 1 (the grounded form has no orbit to give it mass), fainter once the form sheds.
 */

/** Falloff reach beyond the silhouette (reference px; scales with the form). */
export const BACKPLATE_FALLOFF = 40;
const LAYERS = 12;
const PLATE_INK = "rgb(3, 1, 6)";

/** Settled form scale per phase (kept in step with BossVisuals' `fs`). */
const FORM_SCALE = [1, 1.16, 1.2, 1.42];

// --- Aura (units of the form width W / height H; local space: feet at 0,0, y up is negative) --------
/** Aura opacity per form (P1 carries it; the shed forms have their orbit and lean on it less). */
const AURA_ALPHA = [0, 1, 0.75, 0.5];
/** Aura centre above the feet (form heights): just above the core, so the spires rise behind the crown. */
const AURA_CY = 0.74;
/** Spires: count, fan half-angle (rad from vertical), valley radius, flank and crown spire reach. */
const AURA_SPIRES = 11;
const AURA_FAN = 1.72;
const AURA_VALLEY = 0.7;
const AURA_FLANK = 0.98;
const AURA_CROWN = 1.85;
/** Dark aureole ring radius (form widths). */
const AURA_RING = 0.98;
/** Horizontal half-extent of the base, where the fan meets the floor line (form widths). */
const AURA_BASE = 0.82;
const AURA_SOFT = 18;
const AURA_EDGE = "hsla(352, 56%, 34%, 0.8)";
const AURA_EDGE_HOT = "hsla(354, 80%, 44%, 0.5)";

export interface BossPlate {
  canvas: HTMLCanvasElement;
  /** Feet origin inside the canvas (px). */
  ox: number;
  oy: number;
  /** Reference body size the plate was baked at. */
  refW: number;
  refH: number;
}

const plates: (BossPlate | null)[] = [null, null, null, null];

/** Baked plate for a form (1..3) at the boss's collision size `bodySize`. */
export function getBossBackplate(phase: number, bodySize: number): BossPlate | null {
  const p = phase >= 3 ? 3 : phase === 2 ? 2 : 1;
  const hit = plates[p];
  if (hit && hit.refW === bodySize * FORM_SCALE[p]) return hit;
  if (typeof document === "undefined") return null;

  const refW = bodySize * FORM_SCALE[p];
  const refH = refW;
  const pad = BACKPLATE_FALLOFF + 6;
  // Form spans x in +-0.62 W and y from the feet (0) up to the crown tip (-1.34 H); the aura's crown
  // spire rises to AURA_CY + AURA_CROWN above the feet and its fan spreads to ~AURA_FLANK either side.
  const auraTop = (AURA_CY * refH + AURA_CROWN * refW) * (AURA_ALPHA[p] > 0 ? 1 : 0);
  const auraHalf = (AURA_FLANK + 0.06) * refW * (AURA_ALPHA[p] > 0 ? 1 : 0);
  const w = Math.ceil(Math.max(refW * 1.36, auraHalf * 2) + pad * 2);
  const h = Math.ceil(Math.max(refH * 1.4, auraTop) + pad * 2);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  const plate: BossPlate = { canvas, ox: w / 2, oy: h - pad - 2, refW, refH };
  if (g) {
    drawAura(g, plate.ox, plate.oy, refW, refH, AURA_ALPHA[p]);
    const geometry = R3.getTransformedBossGeometry(p, 0);
    // Wide-to-narrow stacked silhouettes: coverage accumulates toward the body (a soft ~40px falloff
    // with a near-opaque core), no blur filter needed.
    for (let i = 0; i < LAYERS; i++) {
      const reach = BACKPLATE_FALLOFF * (1 - i / LAYERS);
      // Faint outer layers, denser inner ones: no visible contour where the plate ends.
      R3.drawSilhouette(g, geometry, plate.ox, plate.oy, refW, refH, 1, 1, 0, 0.08, 0, PLATE_INK, 0.05 + 0.15 * (i / LAYERS), "feet", reach * 2 + 2);
    }
    R3.drawSilhouette(g, geometry, plate.ox, plate.oy, refW, refH, 1, 1, 0, 0.08, 0, PLATE_INK, 0.85, "feet", 8);
  }
  plates[p] = plate;
  return plate;
}

/** Thorn-fan outline (spires + floor-line base) around the aura centre, as a closed path. */
function auraPath(g: CanvasRenderingContext2D, ox: number, oy: number, W: number, H: number, grow: number) {
  const cx = ox;
  const cy = oy - AURA_CY * H;
  const steps = AURA_SPIRES * 2 - 1;
  g.beginPath();
  g.moveTo(cx - AURA_BASE * W - grow, oy - 2);
  for (let i = 0; i <= steps; i++) {
    // Angle from vertical: -FAN (left) .. +FAN (right); even steps are spire tips, odd steps valleys.
    const u = i / steps;
    const a = -AURA_FAN + 2 * AURA_FAN * u;
    const tip = i % 2 === 0;
    const crown = Math.cos(a * 0.5 * Math.PI / AURA_FAN);
    const r = tip ? AURA_FLANK * W + (AURA_CROWN - AURA_FLANK) * W * crown * crown * crown : AURA_VALLEY * W;
    const x = cx + Math.sin(a) * (r + grow);
    // Spires below the centre line flatten toward the floor (the fan never digs into the stone).
    const y = Math.min(oy - 4, cy - Math.cos(a) * (r + grow));
    g.lineTo(x, y);
  }
  g.lineTo(cx + AURA_BASE * W + grow, oy - 2);
  g.closePath();
}

/**
 * The aura: near-black thorn fan + aureole ring, soft-edged by stacked widening layers (baked once per
 * form, so the per-frame cost is the single backdrop stamp it rides in).
 */
function drawAura(g: CanvasRenderingContext2D, ox: number, oy: number, W: number, H: number, alpha: number) {
  if (alpha <= 0) return;
  const cy = oy - AURA_CY * H;
  const ringR = AURA_RING * W;
  g.save();
  // Nothing of the aura ever reaches below the feet (it would paint over the floor slab).
  g.beginPath();
  g.rect(0, 0, g.canvas.width, oy - 2);
  g.clip();
  g.lineJoin = "round";
  g.lineCap = "round";
  g.fillStyle = PLATE_INK;
  g.strokeStyle = PLATE_INK;
  // Soft falloff: faint wide layers out, denser in.
  for (let i = 0; i < 5; i++) {
    const reach = AURA_SOFT * (1 - i / 5);
    g.globalAlpha = alpha * (0.07 + 0.05 * i);
    auraPath(g, ox, oy, W, H, reach);
    g.fill();
  }
  g.globalAlpha = alpha * 0.74;
  auraPath(g, ox, oy, W, H, 0);
  g.fill();
  // Aureole: a dark ring (and a denser inner disc) behind the crown, only above the floor line.
  g.globalAlpha = alpha * 0.55;
  g.lineWidth = 14;
  g.beginPath();
  g.arc(ox, cy, ringR, Math.PI * 0.92, Math.PI * 2.08);
  g.stroke();
  g.globalAlpha = alpha * 0.35;
  g.beginPath();
  g.arc(ox, cy, ringR * 0.8, 0, Math.PI * 2);
  g.fill();
  // Faint maroon hairlines: the spires' contour and the aureole's rim (dim boss red; never a bright edge).
  g.globalAlpha = alpha;
  g.strokeStyle = AURA_EDGE;
  g.lineWidth = 1.4;
  auraPath(g, ox, oy, W, H, 0);
  g.stroke();
  g.strokeStyle = AURA_EDGE_HOT;
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(ox, cy, ringR + 7, Math.PI * 1.06, Math.PI * 1.94);
  g.stroke();
  g.restore();
}

/**
 * Stamps the plate for the current form (local space: feet at 0,0, already rotated/lifted).
 * `Wv`/`Hv` is the drawn form size, `sx`/`sy` its squash.
 */
export function drawBossBackplate(
  ctx: CanvasRenderingContext2D, phase: number, bodySize: number, Wv: number, Hv: number, sx: number, sy: number, alpha: number
): void {
  const plate = getBossBackplate(phase, bodySize);
  if (!plate || alpha <= 0) return;
  const kx = (Wv / plate.refW) * sx;
  const ky = (Hv / plate.refH) * sy;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(plate.canvas, -plate.ox * kx, -plate.oy * ky, plate.canvas.width * kx, plate.canvas.height * ky);
  ctx.restore();
}

/** Bake all three forms up front (title screen), so phase shifts never pay for a bake. */
export function prewarmBossBackplates(bodySize: number): void {
  for (let p = 1; p <= 3; p++) getBossBackplate(p, bodySize);
}
