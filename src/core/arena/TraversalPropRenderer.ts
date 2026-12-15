/**
 * Traversal props drawn in the arena layer, obeying the chromatic grammar:
 *  - Dash-reset gate: GREEN (player agency) pickup: a bobbing four-point star with a "»" dash
 *    glyph and a circling refresh arrow (↻): it gives the dash back. It never rotates, so it can
 *    never read as a square (the player is the only perfect square).
 *  - Pogo post: purely VIOLET (resolve) faceted crystal with a bobbing down-arrow cue: strike down.
 *  - Dissolve platform: brittle segmented stone; cracks in YELLOW only while it warns, then gone,
 *    with a faint ghost outline showing where it will return.
 */
import { DissolvePlatform, PogoPost, DashResetGate } from "@/core/systems/TraversalHazards";
import { ArenaMood, hash01 } from "./ArenaMood";
import { glowSprite, stonePattern, verticalRamp } from "./ArenaSprites";

const GREEN = "hsl(142, 72%, 56%)";
const GREEN_LIGHT = "hsl(142, 100%, 80%)";
const GREEN_DARK = "hsla(148, 65%, 12%, 0.85)";
const VIOLET = "hsl(286, 85%, 62%)";
const VIOLET_LIGHT = "hsl(292, 100%, 84%)";
const VIOLET_DARK = "hsl(278, 70%, 28%)";
const VIOLET_MID = "hsl(284, 78%, 46%)";
const YELLOW = "hsl(45, 100%, 60%)";
const YELLOW_LIGHT = "hsl(52, 100%, 82%)";
const INERT = "hsla(215, 12%, 58%, 0.55)";

function starPath(ctx: CanvasRenderingContext2D, R: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -R);
  ctx.lineTo(r, -r);
  ctx.lineTo(R, 0);
  ctx.lineTo(r, r);
  ctx.lineTo(0, R);
  ctx.lineTo(-r, r);
  ctx.lineTo(-R, 0);
  ctx.lineTo(-r, -r);
  ctx.closePath();
}

/** Seconds for the gate's refresh arrow to sweep once around (slow: a pickup idles, it never hunts). */
const REFRESH_PERIOD = 2.4;

/**
 * Refresh arrow ("↻"): an open arc with an arrowhead on its leading end, centred on the origin.
 * `sweep` is the arc's angular length; the arrowhead points along the direction of travel (clockwise).
 */
function refreshArrow(ctx: CanvasRenderingContext2D, radius: number, start: number, sweep: number, head: number) {
  const end = start + sweep;
  ctx.beginPath();
  ctx.arc(0, 0, radius, start, end);
  ctx.stroke();
  // arrowhead at the arc's end, pointing clockwise along the tangent
  const ex = Math.cos(end) * radius;
  const ey = Math.sin(end) * radius;
  const tx = -Math.sin(end);
  const ty = Math.cos(end);
  const nx = Math.cos(end);
  const ny = Math.sin(end);
  ctx.beginPath();
  ctx.moveTo(ex + tx * head * 1.2, ey + ty * head * 1.2);
  ctx.lineTo(ex - tx * head * 0.35 + nx * head * 0.85, ey - ty * head * 0.35 + ny * head * 0.85);
  ctx.lineTo(ex - tx * head * 0.35 - nx * head * 0.85, ey - ty * head * 0.35 - ny * head * 0.85);
  ctx.closePath();
  ctx.fill();
}

/** Dash glyph "»": two chevrons pointing forward, centred on the origin. */
function dashGlyph(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(-s * 1.05, -s * 0.8);
  ctx.lineTo(-s * 0.2, 0);
  ctx.lineTo(-s * 1.05, s * 0.8);
  ctx.moveTo(s * 0.05, -s * 0.8);
  ctx.lineTo(s * 0.9, 0);
  ctx.lineTo(s * 0.05, s * 0.8);
  ctx.stroke();
}

/**
 * Dash-reset gate, drawn as a PICKUP that gives the player their dash back:
 *  - a green four-point star (player agency; never a square) that bobs gently like a collectible,
 *  - a bold white "»" dash glyph at its heart,
 *  - a slowly circling green refresh arrow (↻) around it: "this restores your dash",
 *  - on a slow beat the star flashes and a soft green ripple leaves it (an invitation, not a threat).
 * Once taken it goes hollow grey and the refresh arrow fills back around it as it recharges.
 */
export function drawDashGate(ctx: CanvasRenderingContext2D, gate: DashResetGate, t: number): void {
  const cx = gate.rect.x + gate.rect.width / 2;
  const cy = gate.rect.y + gate.rect.height / 2;
  const base = Math.min(gate.rect.width, gate.rect.height) * 0.62;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (gate.active) {
    // collectible bob (pickups float; enemies hunt)
    ctx.translate(cx, cy + Math.sin(t * 2.3) * 3);
    const beat = (t % REFRESH_PERIOD) / REFRESH_PERIOD;
    const ping = Math.max(0, 1 - beat / 0.22);
    const R = base * (0.84 + ping * 0.08);
    const ring = base + 10;

    // additive bloom (swells on each beat: an invitation, not a threat)
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.36 + ping * 0.34;
    ctx.drawImage(glowSprite(40, 220, 110), -R * 2.2, -R * 2.2, R * 4.4, R * 4.4);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    // refresh arrow (↻) circling the gate clockwise: an open arc whose gap and arrowhead read as
    // "restore", over a dark under-stroke so it holds against any backdrop
    const spin = beat * Math.PI * 2 - Math.PI / 2;
    const sweep = Math.PI * 1.35;
    ctx.strokeStyle = GREEN_DARK;
    ctx.fillStyle = GREEN_DARK;
    ctx.lineWidth = 6;
    refreshArrow(ctx, ring, spin, sweep, 7.4);
    const arrow = ping > 0 ? GREEN_LIGHT : GREEN;
    ctx.strokeStyle = arrow;
    ctx.fillStyle = arrow;
    ctx.lineWidth = 2.8;
    refreshArrow(ctx, ring, spin, sweep, 5.6);

    // star body
    starPath(ctx, R, R * 0.42);
    ctx.fillStyle = GREEN_DARK;
    ctx.fill();
    ctx.strokeStyle = ping > 0 ? GREEN_LIGHT : GREEN;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // the dash glyph at its heart: white-hot over a green under-stroke
    ctx.strokeStyle = GREEN;
    ctx.lineWidth = 4.6;
    dashGlyph(ctx, 6);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.2;
    dashGlyph(ctx, 6);
  } else {
    ctx.translate(cx, cy);
    const ring = base + 10;
    // spent: hollow grey star with a dim glyph; the refresh arrow fills back around as it recharges
    starPath(ctx, base * 0.84, base * 0.35);
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = INERT;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = INERT;
    ctx.lineWidth = 1.6;
    dashGlyph(ctx, 5);
    const progress = Math.max(0, Math.min(1, 1 - gate.cooldownTimer / 2.0));
    if (progress > 0.02) {
      ctx.strokeStyle = "hsla(142, 40%, 62%, 0.7)";
      ctx.fillStyle = "hsla(142, 40%, 62%, 0.7)";
      ctx.lineWidth = 2;
      refreshArrow(ctx, ring, -Math.PI / 2, progress * Math.PI * 1.9, 3.6);
    }
  }
  ctx.restore();
}

export function drawPogoPost(ctx: CanvasRenderingContext2D, post: PogoPost, t: number): void {
  const { x, y, width: w, height: h } = post.rect;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const hw = w / 2;
  const hh = h / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // bloom
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.38 + Math.sin(t * 3.4) * 0.08;
  ctx.drawImage(glowSprite(180, 70, 255), -w * 1.1, -h * 1.6, w * 2.2, h * 3.2);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";

  // faceted crystal lozenge (elongated hexagon): lit top facet, deep lower facet
  const q = hw * 0.48;
  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(-q, -hh);
  ctx.lineTo(q, -hh);
  ctx.lineTo(hw, 0);
  ctx.lineTo(q, hh);
  ctx.lineTo(-q, hh);
  ctx.closePath();
  ctx.fillStyle = VIOLET_MID;
  ctx.fill();
  ctx.strokeStyle = VIOLET_LIGHT;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(-q, -hh);
  ctx.lineTo(q, -hh);
  ctx.lineTo(hw, 0);
  ctx.lineTo(q * 0.55, -hh * 0.2);
  ctx.lineTo(-q * 0.55, -hh * 0.2);
  ctx.closePath();
  ctx.fillStyle = VIOLET;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(-q * 0.55, hh * 0.25);
  ctx.lineTo(q * 0.55, hh * 0.25);
  ctx.lineTo(hw, 0);
  ctx.lineTo(q, hh);
  ctx.lineTo(-q, hh);
  ctx.closePath();
  ctx.fillStyle = VIOLET_DARK;
  ctx.fill();

  // strike face: bright top edge (where the down-slash lands)
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-q + 2, -hh);
  ctx.lineTo(q - 2, -hh);
  ctx.stroke();

  // down-arrow cue: two chevrons bobbing toward the strike face
  const bob = (t * 1.5) % 1;
  ctx.strokeStyle = VIOLET_LIGHT;
  ctx.lineWidth = 3;
  for (let i = 0; i < 2; i++) {
    const k = (bob + i * 0.5) % 1;
    const ay = -hh - 30 + k * 18;
    ctx.globalAlpha = Math.sin(k * Math.PI);
    ctx.beginPath();
    ctx.moveTo(-9, ay - 7);
    ctx.lineTo(0, ay);
    ctx.lineTo(9, ay - 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawDissolvePlatform(ctx: CanvasRenderingContext2D, dp: DissolvePlatform, mood: ArenaMood, t: number): void {
  const { x, y, width: w, height: h } = dp.rect;
  if (dp.state === "gone") {
    // where it will return
    ctx.save();
    ctx.setLineDash([2, 6]);
    ctx.strokeStyle = "hsla(215, 12%, 60%, 0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.restore();
    return;
  }
  if (dp.state === "respawning") {
    const k = Math.max(0, Math.min(1, 1 - dp.timer / 0.5));
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.45 * k;
    ctx.fillStyle = stonePattern(ctx, mood);
    ctx.fillRect(x, y + h * (1 - k), w, h * k);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "hsla(215, 15%, 72%, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
    return;
  }

  const cracking = dp.state === "cracking";
  const crack = cracking ? Math.max(0, Math.min(1, 1 - dp.timer / 0.45)) : 0;
  const tiles = Math.max(2, Math.round(w / 56));
  const tw = w / tiles;
  const seed = Math.round(x * 3 + y * 7);
  ctx.save();
  for (let i = 0; i < tiles; i++) {
    const jitterX = cracking ? Math.sin(t * 90 + i * 2.1) * 1.6 * (0.4 + crack) : 0;
    const drop = cracking ? crack * crack * (2 + hash01(seed, i) * 4) : 0;
    const tx = x + i * tw + 1.5 + jitterX;
    const ty = y + drop;
    const tW = tw - 3;
    ctx.fillStyle = stonePattern(ctx, mood);
    ctx.fillRect(tx, ty, tW, h);
    ctx.drawImage(verticalRamp("rgba(255,255,255,0.14)", "rgba(0,0,0,0.5)"), tx, ty, tW, h);
    // lit rim per tile
    ctx.fillStyle = cracking ? YELLOW : mood.rimLight;
    ctx.globalAlpha = cracking ? 0.6 + 0.4 * Math.sin(t * 40) : 0.75;
    ctx.fillRect(tx, ty, tW, 2);
    ctx.globalAlpha = 1;
    // brittle hairline on each tile
    ctx.strokeStyle = cracking ? YELLOW_LIGHT : "rgba(0,0,0,0.55)";
    ctx.lineWidth = cracking ? 1.6 : 1;
    ctx.beginPath();
    const sx = tx + tW * (0.25 + hash01(seed, i + 9) * 0.5);
    ctx.moveTo(sx, ty + 2);
    ctx.lineTo(sx + (hash01(seed, i + 3) - 0.5) * 10, ty + h * 0.55);
    ctx.lineTo(sx + (hash01(seed, i + 5) - 0.5) * 14, ty + h);
    ctx.stroke();
  }
  // under-lip dots: reads as "breakable", distinct from solid stone
  ctx.fillStyle = cracking ? YELLOW : "hsla(215, 12%, 62%, 0.45)";
  for (let px = x + 6; px < x + w - 4; px += 10) ctx.fillRect(px, y + h + 3, 3, 2);

  if (cracking) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.35 + crack * 0.4;
    ctx.drawImage(glowSprite(255, 200, 60), x - 20, y - 22, w + 40, h + 44);
  }
  ctx.restore();
}
