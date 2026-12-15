import { Software3DRenderer as R3 } from "./Software3DRenderer";

/**
 * Prime Aphelion's backplate: a near-black plate in the exact shape of the current form, with a ~40px
 * soft falloff, baked once per form into an offscreen canvas and stamped (one drawImage) behind the boss
 * every frame. It carves the silhouette out of ANY backdrop — slate stone, the red spike pit, a red bullet
 * ring, phase light — so the value structure reads in a greyscale thumbnail:
 *   arena (slate) > backplate (near-black) < bright red rim + white inner edge > mid-red body < white core.
 */

/** Falloff reach beyond the silhouette (reference px; scales with the form). */
export const BACKPLATE_FALLOFF = 40;
const LAYERS = 12;
const PLATE_INK = "rgb(3, 1, 6)";

/** Settled form scale per phase (kept in step with BossVisuals' `fs`). */
const FORM_SCALE = [1, 1.08, 1.14, 1.42];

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
  // Form spans x in +-0.62 W and y from the feet (0) up to the crown tip (-1.34 H).
  const w = Math.ceil(refW * 1.36 + pad * 2);
  const h = Math.ceil(refH * 1.4 + pad * 2);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  const plate: BossPlate = { canvas, ox: w / 2, oy: h - pad - 2, refW, refH };
  if (g) {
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
