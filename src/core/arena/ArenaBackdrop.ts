/**
 * Layered, static backdrop for the crucible (no parallax: the camera never moves).
 *
 * Depth is built from atmospheric perspective: a far masonry wall, the aphelion orrery, a distant
 * colonnade, drifting fog, near gothic arches framing the arena, light shafts (P2+), floor mist,
 * motes and a vignette. One opaque 1000x1000 canvas is baked per phase mood and reused; combat
 * reactivity (orrery flare on boss hits, the P3 dark heartbeat) is layered on top by ArenaFxRenderer.
 * Each phase bakes its own palette (P1 blue-grey moonlight, P2 storm-steel slate under ice light, P3
 * near-black with stark white shafts and a cold silver rim), always low-saturation and darker per
 * phase, so the field escalates by value and never competes with a signal hue.
 */
import { UNITS } from "@/core/Units";
import { ArenaMood, ARENA_INNER } from "./ArenaMood";
import { glowSprite, verticalRamp, vignetteSprite } from "./ArenaSprites";

const S = UNITS.WORLD_SIZE;

/** Centre of the aphelion orrery (also the focal point of combat pulses). */
export const ORRERY = { x: 500, y: 410 } as const;

/** Orbit ellipses of the orrery: rx, ry, rotation. Shared with the reactive glow pass. */
export const ORBITS: ReadonlyArray<readonly [number, number, number]> = [
  [372, 118, -0.16],
  [292, 292, 0],
  [430, 176, 0.3],
  [196, 196, 0],
  [96, 96, 0],
];

/** Near gothic arches: pier width and the height at which each arch springs from its pier. */
const PIER_W = 64;
const ARCH_SPRING = 330;

/**
 * Inner curve (intrados) of the near arch on one side (-1 left, +1 right): sweeps from the vault
 * down to the spring point and runs down the pier. Appended to the current path (no beginPath).
 * Shared with the reactive pass, which flares this line art on combat beats.
 */
export function archRimPath(ctx: CanvasRenderingContext2D, side: -1 | 1, grow = 0): void {
  const edge = side < 0 ? ARENA_INNER.left : ARENA_INNER.right;
  const pierInner = edge - side * (PIER_W + grow);
  ctx.moveTo(edge - side * (300 + grow), 0);
  ctx.quadraticCurveTo(pierInner + side * -24, 50, pierInner, ARCH_SPRING);
  ctx.lineTo(pierInner, ARENA_INNER.bottom);
}

/**
 * Light shafts falling through the vault from the upper left: top x, top width, bottom width,
 * relative strength. They land between the platforms so they frame the fight instead of washing it.
 */
const SHAFTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [196, 64, 150, 1],
  [392, 30, 78, 0.55],
  [606, 84, 196, 0.9],
  [800, 34, 84, 0.5],
];
const SHAFT_SLANT = 150;

function drawShafts(ctx: CanvasRenderingContext2D, mood: ArenaMood) {
  const strength = mood.shafts;
  const [lr, lg, lb] = mood.lightRGB;
  const top = ARENA_INNER.top;
  const bottom = ARENA_INNER.bottom;
  // P3 shafts are stark: a hard bright core inside the soft body. Earlier phases stay diffuse.
  const stark = mood.phase >= 3;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, wTop, wBottom, k] of SHAFTS) {
    const xb = x + SHAFT_SLANT;
    const grad = ctx.createLinearGradient(0, top, 0, bottom);
    const a = strength * k;
    grad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${(a * 1.25).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(${lr}, ${lg}, ${lb}, ${(a * 0.72).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, ${(a * 0.24).toFixed(3)})`);
    ctx.fillStyle = grad;
    // soft outer body, then a tighter core: the shaft has a falloff, not a hard edge
    const passes = stark ? 3 : 2;
    for (let pass = 0; pass < passes; pass++) {
      const g = pass === 0 ? 1 : pass === 1 ? 0.45 : 0.16;
      ctx.globalAlpha = pass === 0 ? 0.55 : pass === 1 ? 1 : 0.9;
      ctx.beginPath();
      ctx.moveTo(x - (wTop * g) / 2, top);
      ctx.lineTo(x + (wTop * g) / 2, top);
      ctx.lineTo(xb + (wBottom * g) / 2, bottom);
      ctx.lineTo(xb - (wBottom * g) / 2, bottom);
      ctx.closePath();
      ctx.fill();
    }
    // where the shaft lands: a pale pool just above the floor line
    ctx.globalAlpha = Math.min(1, a * 4.5);
    ctx.drawImage(glowSprite(lr, lg, lb), xb - wBottom * 0.9, bottom - 26, wBottom * 1.8, 52);
    // where it enters: a bright slit in the vault
    if (stark) {
      ctx.globalAlpha = Math.min(1, a * 3.2);
      ctx.drawImage(glowSprite(lr, lg, lb), x - wTop, top - 20, wTop * 2, 44);
    }
  }
  ctx.restore();
}

export function buildBackdrop(mood: ArenaMood): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  // Opaque: lets the browser blit it as a straight copy (the sky gradient covers every pixel).
  const ctx = canvas.getContext("2d", { alpha: false })!;

  // 1. Sky / void gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, S);
  sky.addColorStop(0, mood.skyTop);
  sky.addColorStop(0.62, mood.skyMid);
  sky.addColorStop(1, mood.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, S, S);

  // 2. Far masonry wall: huge, barely-there courses give the space its scale.
  ctx.fillStyle = mood.farCourse;
  for (let y = 64; y < ARENA_INNER.bottom; y += 58) {
    ctx.fillRect(0, y, S, 2);
    const stagger = ((y / 58) | 0) % 2 === 0 ? 0 : 58;
    for (let x = stagger; x < S; x += 116) ctx.fillRect(x, y, 2, 58);
  }

  // 3. Aphelion orrery: a vast faint astrolabe the boss is named for (neutral cool halo).
  ctx.globalAlpha = mood.orreryHalo;
  ctx.globalCompositeOperation = "lighter";
  const [gr, gg, gb] = mood.depthGlowRGB;
  ctx.drawImage(glowSprite(gr, gg, gb), ORRERY.x - 380, ORRERY.y - 380, 760, 760);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.strokeStyle = mood.orbitLine;
  ctx.lineWidth = 1.5;
  for (const [rx, ry, rot] of ORBITS) {
    ctx.beginPath();
    ctx.ellipse(ORRERY.x, ORRERY.y, rx, ry, rot, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Graduation ticks on the great circle.
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 292;
    const r1 = i % 6 === 0 ? 310 : 300;
    ctx.moveTo(ORRERY.x + Math.cos(a) * r0, ORRERY.y + Math.sin(a) * r0);
    ctx.lineTo(ORRERY.x + Math.cos(a) * r1, ORRERY.y + Math.sin(a) * r1);
  }
  ctx.stroke();
  // Planet nodes riding the orbits.
  ctx.fillStyle = mood.orbitLine;
  for (let i = 0; i < ORBITS.length; i++) {
    const [rx, ry, rot] = ORBITS[i];
    const a = 0.7 + i * 1.9;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    const x = ORRERY.x + px * Math.cos(rot) - py * Math.sin(rot);
    const y = ORRERY.y + px * Math.sin(rot) + py * Math.cos(rot);
    ctx.beginPath();
    ctx.arc(x, y, 5 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Distant colonnade (lighter than the near arches: it sits in the haze).
  const pillars = [118, 246, 372, 628, 754, 882];
  for (let i = 0; i < pillars.length; i++) {
    const cx = pillars[i];
    const w = 44;
    const top = 150 + (i % 2) * 26;
    ctx.fillStyle = mood.farPillar;
    ctx.fillRect(cx - w / 2, top, w, ARENA_INNER.bottom - top);
    // capital + abacus
    ctx.fillRect(cx - w / 2 - 10, top - 14, w + 20, 14);
    ctx.fillRect(cx - w / 2 - 4, top, w + 8, 8);
    // lit edge + flutes
    ctx.fillStyle = mood.farPillarEdge;
    ctx.fillRect(cx - w / 2, top, 2, ARENA_INNER.bottom - top);
    ctx.fillRect(cx - w / 2 - 10, top - 14, w + 20, 1);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let f = 1; f < 4; f++) ctx.fillRect(cx - w / 2 + f * (w / 4), top + 10, 1, ARENA_INNER.bottom - top - 10);
    ctx.fillRect(cx + w / 2 - 3, top, 3, ARENA_INNER.bottom - top);
  }
  // broken architrave linking the colonnade
  ctx.fillStyle = mood.farPillar;
  ctx.fillRect(60, 118, 360, 18);
  ctx.fillRect(588, 118, 352, 18);
  ctx.fillStyle = mood.farPillarEdge;
  ctx.fillRect(60, 118, 360, 1);
  ctx.fillRect(588, 118, 352, 1);

  // 5. Fog: a low bank swallowing the pillar bases and a thin high band.
  ctx.drawImage(verticalRamp("rgba(0,0,0,0)", mood.fog), 0, 520, S, 400);
  ctx.globalAlpha = 0.6;
  ctx.drawImage(verticalRamp("rgba(0,0,0,0)", mood.fog, "rgba(0,0,0,0)"), 0, 250, S, 120);
  ctx.globalAlpha = 1;

  // 6. Near gothic arches framing the arena (darkest silhouettes, rim-lit on the inner curve).
  for (const side of [-1, 1] as const) {
    const edge = side < 0 ? ARENA_INNER.left : ARENA_INNER.right;
    const pierW = PIER_W;
    const pierInner = edge - side * pierW;
    const spring = ARCH_SPRING;
    ctx.fillStyle = mood.archFill;
    ctx.beginPath();
    ctx.moveTo(edge, 0);
    ctx.lineTo(edge - side * 300, 0);
    ctx.quadraticCurveTo(pierInner + side * -24, 50, pierInner, spring);
    ctx.lineTo(pierInner, ARENA_INNER.bottom);
    ctx.lineTo(edge, ARENA_INNER.bottom);
    ctx.closePath();
    ctx.fill();
    // rim light on the arch intrados
    ctx.strokeStyle = mood.archRim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    archRimPath(ctx, side);
    ctx.stroke();
    // pier courses
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    for (let y = spring + 40; y < ARENA_INNER.bottom; y += 52) {
      ctx.fillRect(Math.min(edge, pierInner), y, pierW, 2);
    }
  }

  // Hanging chains (mid-depth detail).
  ctx.fillStyle = mood.farPillar;
  for (const cx of [196, 804]) {
    for (let y = 40; y < 236; y += 11) {
      ctx.beginPath();
      ctx.ellipse(cx, y, (y / 11) % 2 < 1 ? 3 : 1.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, 250, 12, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = mood.farPillar;
    ctx.stroke();
  }

  // 7. Light shafts through the vault (P2 faint, P3 dramatic) and low mist pooling on the floor.
  if (mood.shafts > 0) drawShafts(ctx, mood);
  if (mood.floorHaze) {
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(verticalRamp("rgba(0,0,0,0)", mood.floorHaze), 0, 640, S, 280);
    ctx.globalCompositeOperation = "source-over";
  }

  // 8. Motes.
  let seed = 911 + mood.phase * 37;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 90; i++) {
    const x = 50 + rand() * 900;
    const y = 50 + rand() * 860;
    const a = 0.04 + rand() * 0.14;
    ctx.fillStyle = mood.mote + a.toFixed(3) + ")";
    const r = rand() > 0.9 ? 2 : 1;
    ctx.fillRect(x, y, r, r);
  }

  // 9. Vignette, then (P3) a cold silver light bleeding in at the very edges of the room.
  ctx.drawImage(vignetteSprite(mood.vignette, mood.vignetteInner), 0, 0, S, S);
  if (mood.edgeGlow) {
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(vignetteSprite(mood.edgeGlow, 0.86), 0, 0, S, S);
    // frosted rim hugging the walls and the vault
    const frost = verticalRamp(mood.edgeGlow, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.55;
    ctx.drawImage(frost, ARENA_INNER.left, ARENA_INNER.top, ARENA_INNER.right - ARENA_INNER.left, 70);
    ctx.save();
    ctx.translate(ARENA_INNER.left, ARENA_INNER.bottom);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(frost, 0, 0, ARENA_INNER.bottom - ARENA_INNER.top, 54);
    ctx.restore();
    ctx.save();
    ctx.translate(ARENA_INNER.right, ARENA_INNER.top);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(frost, 0, 0, ARENA_INNER.bottom - ARENA_INNER.top, 54);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  return canvas;
}
