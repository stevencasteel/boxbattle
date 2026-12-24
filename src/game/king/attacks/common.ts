import { clamp } from "@/engine/math";
import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import { point, wave, type Shot } from "@/game/court/shots";
import type { King, Way } from "@/game/king/king";
import { RED } from "@/game/palette";
import { FLOOR, L, R } from "@/game/tuning";

/**
 * What the king's attacks are made of: showing you what is coming, setting off, getting there, hitting things, and
 * throwing parts of himself.
 */

/**
 * Show you, for `s` seconds, where he is about to be. `ways` is asked again until it is fixed, `lock` of the way
 * through; `lean` is what he does meanwhile, given how far through it is, and how far he has gathered himself: all
 * of the way by the click, and held there until he goes.
 */
export function* warn(
  k: King,
  s: number,
  ways: () => readonly Way[],
  lean?: (t: number, locked: boolean, pose: number) => void,
  lock = 0.62
): Script {
  const { body } = k;
  const span = s / k.tempo;
  audio.king.warn(k.corner);
  let now = ways();
  for (let t = 0; t < span; t += DT) {
    const u = t / span;
    const locked = u >= lock;
    if (locked && !k.warning?.locked && t > 0) {
      audio.king.lock();
      // A last little gathering-in.
      body.sizeV -= 1.6;
      for (const l of body.limbs) l.v -= 4;
    }
    if (!locked) now = ways();
    lean?.(u, locked, 1 - (1 - Math.min(1, u / lock)) ** 2);
    fidget(k, u, locked);
    k.warning = { ways: now, t: u, locked };
    yield;
  }
  k.warning = null;
}

/** Stay where he is, with nothing pulling at him: what he is about to throw goes from here, and you have been shown where. */
export function hold(k: King): void {
  k.drifting = false;
  k.vx *= 0.6;
  k.vy *= 0.6;
}

/** What shows of the state he is in while he winds up. `u` is how far through it he is. */
function fidget(k: King, u: number, locked: boolean): void {
  const { body } = k;
  const { wobble, lurch, still } = k.manner;
  if (still && !locked) {
    body.stretchTo = body.spinSpeed = 0;
    body.limbsTo = 1;
    body.cock();
  }
  body.spin += Math.cos(k.g.time * 13) * 2.4 * wobble * (0.4 + u) * DT;
  // Whatever is heaviest would like to be at the bottom.
  body.spin += Math.sin(Math.PI / 2 - body.limbAngle(body.heavyLimb)) * 1.5 * lurch * u * DT;
}

/** Everywhere that all of him will go, if his middle goes along this. */
export function bodyPath(k: King, pts: Way["pts"]): Way {
  return { pts, w: k.r * 1.5 };
}

export function towardPlayer({ x, y, g }: King): number {
  return Math.atan2(g.player.y - y, g.player.x - x);
}

/** As near to being above you as the walls let him. */
export function overPlayer({ r, g }: King): number {
  return clamp(g.player.x, L + r, R - r);
}

/** Off, along whatever that was. */
export function launch(k: King, a: number): void {
  const { body } = k;
  const { fx, wind } = k.g;
  const { theme } = k.g.backdrop;
  body.steer = null;
  wind.push(k.x, k.y, Math.cos(a) * 1100, Math.sin(a) * 1100, 300);
  // Everything that isn't stuck down is left behind for a moment.
  body.limbs.forEach((l, i) => {
    const across = Math.sin(body.limbAngle(i) - a);
    l.bv += across * 9;
    l.v -= Math.cos(body.limbAngle(i) - a) * 3;
  });
  const [x, y] = [k.x - Math.cos(a) * k.r * 0.6, k.y - Math.sin(a) * k.r * 0.6];
  fx.burst(x, y, 9, theme.text, 420, a + Math.PI, 0.8);
  fx.ring(k.x, k.y, k.r * 0.7, k.r * 1.7, RED, 7, 0.26);
}

/** Be there by the end of this tick. */
export function carry(k: King, x: number, y: number): void {
  k.vx = (x - k.x) / DT;
  k.vy = (y - k.y) / DT;
}

/** Go and stand somewhere, and take no longer about it than this. Running into him on the way there is free. */
export function* goTo(k: King, x: number, y: number, s: number): Script {
  k.drifting = true;
  k.toX = x;
  k.toY = y;
  k.setOff();
  for (let t = 0; t < s / k.tempo && Math.hypot(k.x - x, k.y - y) > 26; t += DT) yield;
  k.arrive();
}

/** How high up his middle is when he is sitting on whatever is at this x. Spikes don't bother him. */
export function restingHeight(k: King, x: number): number {
  return (k.g.arena.groundAt(x) ?? FLOOR + 26) - k.r * 0.72;
}

/** He has hit something. Everybody notices. */
export function land(k: King, hard: number): void {
  const { g, body } = k;
  body.stretchAxis = Math.PI / 2;
  body.stretch = -0.46 * hard;
  for (const l of body.limbs) {
    l.v += 8 * hard;
    l.bv += (Math.random() - 0.5) * 14 * hard;
  }
  g.fx.shake(14 * hard, 0, 1);
  // A scrap or two off him, and the air out from under.
  for (const d of [-1, 1]) {
    g.wind.push(k.x + d * 90, k.y, d * 900 * hard, -260 * hard, 300);
    g.fx.scrap(k.x + d * k.r * 0.6, k.y, d > 0 ? -0.7 : -2.4, 520 * hard, 9, body.scrapColor());
  }
  g.instruments.quake(k.x, hard);
  audio.king.slam();
  if (g.arena.groundAt(k.x) !== null) g.dust(k.x, k.y + k.r * 0.72, Math.round(16 * hard));
}

/** The ground runs away from him on both sides, if there is any. */
export function sendWaves({ x, r, g }: King): void {
  if (g.arena.groundAt(x) !== null) for (const d of [-1, 1]) g.shots.push(wave(x + d * r * 0.7, d));
}

/** He has got as far as the wall on this side of the room (-1 or 1), and is stopped by it. */
export function hitWall(k: King, way: number, squash: number, quake: number): void {
  const { g, body } = k;
  k.vx = k.vy = 0;
  body.stretchAxis = 0;
  body.stretch = -squash;
  g.fx.shake(12, way, 0);
  g.fx.burst(way > 0 ? R : L, k.y, 11, g.backdrop.theme.slab, 420, way > 0 ? Math.PI : 0, 1);
  g.instruments.quake(k.x, quake);
  g.clock.freeze(0.05);
  audio.king.slam();
}

/** The end of any effort: everything flung outward, then caught. */
export function springOut(k: King): void {
  const { body } = k;
  body.sizeV += 4.5;
  body.sizeTo = body.limbsTo = 1;
  for (const l of body.limbs) l.v += 9;
}

/** Point `i` comes off him, going this way at this speed. */
export function throwLimb(k: King, i: number, a: number, speed: number, mode: Shot["mode"]): Shot {
  k.body.detach(i);
  const shot = point(k.x + Math.cos(a) * k.r * 0.8, k.y + Math.sin(a) * k.r * 0.8, a, speed, i, mode);
  k.g.shots.push(shot);
  return shot;
}

/** Wait for these to be gone, but not for ever. */
export function* untilGone(shots: readonly Shot[], s: number): Script {
  for (let t = 0; t < s && shots.some((q) => q.alive); t += DT) yield;
}

/** Where a point goes that is thrown this way: this far, before it turns round. */
export function throwPath(k: King, a: number, far = k.r + 415): Way {
  return {
    pts: [
      [k.x + Math.cos(a) * k.r, k.y + Math.sin(a) * k.r],
      [k.x + Math.cos(a) * far, k.y + Math.sin(a) * far],
    ],
    w: 46,
  };
}
