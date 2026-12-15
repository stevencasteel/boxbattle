/**
 * Layered, static backdrop for the crucible (no parallax: the camera never moves).
 *
 * Depth is built from atmospheric perspective: a far masonry wall, the aphelion orrery, a distant
 * colonnade, drifting fog, near gothic arches framing the arena, light shafts (P2+), floor mist,
 * motes and a vignette. One opaque 1000x1000 canvas is baked per phase mood and reused; combat
 * reactivity (orrery flare on boss hits, the P3 edge pulse and heartbeat) is layered on top by
 * ArenaFxRenderer.
 * The orrery is quiet: thin grey line art sunk under the fog and colonnade, its "planets" reduced to
 * hollow tick marks across the orbits, so nothing in the background can read as an orb, a bullet
 * or a minion. Each phase bakes its own palette (P1 blue-grey moonlight, P2 storm-steel slate under
 * ice light, P3 near-black with narrow white accents and walls that close in), always
 * low-saturation and darker per phase, so the field escalates by value and never competes with a
 * signal hue.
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
/** Half-length of the hollow tick that marks each orbit's "planet" (replaces a filled disc). */
export const NODE_TICK = 7;

/** Position and unit normal of the node marker on orbit `i` (shared with the reactive pass). */
export function orbitNode(i: number, grow: number, out: Float32Array): void {
  const [rx, ry, rot] = ORBITS[i];
  const a = 0.7 + i * 1.9;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const px = ca * (rx + grow);
  const py = sa * (ry + grow);
  out[0] = ORRERY.x + px * cr - py * sr;
  out[1] = ORRERY.y + px * sr + py * cr;
  // ellipse normal (ry cos a, rx sin a), rotated
  const nx = (ry + grow) * ca;
  const ny = (rx + grow) * sa;
  const len = Math.hypot(nx, ny) || 1;
  out[2] = (nx * cr - ny * sr) / len;
  out[3] = (nx * sr + ny * cr) / len;
}

/**
 * Hollow node marker: a short tick across the orbit with two small notches beside it (a surveyor's
 * mark, never a filled dot). Appended to the current path.
 */
export function nodeTickPath(ctx: CanvasRenderingContext2D, x: number, y: number, nx: number, ny: number, half: number): void {
  ctx.moveTo(x - nx * half, y - ny * half);
  ctx.lineTo(x + nx * half, y + ny * half);
  // tangent notches, offset either side of the tick
  const tx = -ny;
  const ty = nx;
  const o = half * 0.85;
  const n = half * 0.4;
  ctx.moveTo(x + tx * o - nx * n, y + ty * o - ny * n);
  ctx.lineTo(x + tx * o + nx * n, y + ty * o + ny * n);
  ctx.moveTo(x - tx * o - nx * n, y - ty * o - ny * n);
  ctx.lineTo(x - tx * o + nx * n, y - ty * o + ny * n);
}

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
  // P3 shafts are narrow accents: a thin hard core inside a slim body (they mark the vault, they
  // never light the field). Earlier phases stay diffuse.
  const stark = mood.phase >= 3;
  const ws = mood.shaftWidth;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, wTop0, wBottom0, k] of SHAFTS) {
    const wTop = wTop0 * ws;
    const wBottom = wBottom0 * ws;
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
    ctx.globalAlpha = Math.min(1, a * (stark ? 2.4 : 4.5));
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

  // 3. Aphelion orrery: a vast, quiet astrolabe the boss is named for. Thin neutral-grey line art
  //    (never the minion cyan) at a whisper of opacity, hollow tick marks for its "planets" (never a
  //    filled orb); it sits deep behind the fight until the fight wakes it.
  if (mood.orreryHalo > 0) {
    ctx.globalAlpha = mood.orreryHalo;
    ctx.globalCompositeOperation = "lighter";
    const [gr, gg, gb] = mood.depthGlowRGB;
    ctx.drawImage(glowSprite(gr, gg, gb), ORRERY.x - 380, ORRERY.y - 380, 760, 760);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = mood.orbitLine;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const [rx, ry, rot] of ORBITS) {
    ctx.moveTo(ORRERY.x + rx * Math.cos(rot), ORRERY.y + rx * Math.sin(rot));
    ctx.ellipse(ORRERY.x, ORRERY.y, rx, ry, rot, 0, Math.PI * 2);
  }
  ctx.stroke();
  // Graduation ticks on the great circle.
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r0 = 292;
    const r1 = i % 6 === 0 ? 306 : 298;
    ctx.moveTo(ORRERY.x + Math.cos(a) * r0, ORRERY.y + Math.sin(a) * r0);
    ctx.lineTo(ORRERY.x + Math.cos(a) * r1, ORRERY.y + Math.sin(a) * r1);
  }
  // Planet nodes: hollow survey ticks across each orbit.
  const node = new Float32Array(4);
  for (let i = 0; i < ORBITS.length; i++) {
    orbitNode(i, 0, node);
    nodeTickPath(ctx, node[0], node[1], node[2], node[3], NODE_TICK);
  }
  ctx.stroke();
  // (the fog banks and the colonnade drawn next sink it further: it sits behind the room's haze)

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

  // 9. Vignette, then (P3) the walls close in: a deep box shade hugging the frame, so the finale
  //    is the darkest field of the fight (no light bleeds in at the edges any more).
  ctx.drawImage(vignetteSprite(mood.vignette, mood.vignetteInner), 0, 0, S, S);
  if (mood.edgeDeep > 0) {
    const L = ARENA_INNER.left;
    const T = ARENA_INNER.top;
    const W = ARENA_INNER.right - L;
    const H = ARENA_INNER.bottom - T;
    const D = 150;
    const steps = 15;
    const sd = D / steps;
    ctx.fillStyle = "rgb(0, 0, 2)";
    for (let k = 0; k < steps; k++) {
      ctx.globalAlpha = mood.edgeDeep * Math.pow(1 - (k + 0.5) / steps, 1.6);
      const o = k * sd;
      ctx.fillRect(L + o, T + o, W - o * 2, sd);
      ctx.fillRect(L + o, T + H - o - sd, W - o * 2, sd);
      ctx.fillRect(L + o, T + o + sd, sd, H - o * 2 - sd * 2);
      ctx.fillRect(L + W - o - sd, T + o + sd, sd, H - o * 2 - sd * 2);
    }
    ctx.globalAlpha = 1;
  }

  return canvas;
}
