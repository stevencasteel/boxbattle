import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, lerp } from "@/engine/math";
import type { Thing } from "@/game/inside/things/thing";
import type { Wheel } from "@/game/inside/things/wheel";
import { BLOOD, BONE, RED, css, mix, type Theme } from "@/game/palette";
import { cutline } from "./cutline";

/**
 * How each kind of thing in a room is drawn. `here` is whether it is on your side of the page: if it isn't, only the line round
 * it is wanted. Whatever can be stood on is drawn with the rest of the card, so a thing that is only that needs nothing here.
 */
export interface Look {
  ctx: Ctx;
  th: Theme;
  time: number;
  /** How far between ticks this is. */
  alpha: number;
  here: boolean;
}
export type Draw<T extends Thing = Thing> = (thing: T, look: Look) => void;

const DRAWN: Record<string, Draw> = {};
/** Say how one is drawn. */
export const draws = <T extends Thing>(kind: string, how: Draw<T>): void => void (DRAWN[kind] = how as unknown as Draw);
export const drawThing = (t: Thing, look: Look): void => DRAWN[t.kind]?.(t, look);

const TEETH = 13;

draws<Wheel>("wheel", (w, { ctx, th, alpha, here }) => {
  const { plan } = w;
  const slot = () => {
    if (plan.round) ctx.arc(plan.x, plan.y, plan.round, 0, TAU);
    else {
      ctx.moveTo(plan.x - (plan.ax ?? 0), plan.y - (plan.ay ?? 0));
      ctx.lineTo(plan.x + (plan.ax ?? 0), plan.y + (plan.ay ?? 0));
    }
  };
  ctx.lineCap = "round";
  for (const [c, wide] of [
    [css(mix(th.wall, [0, 0, 0], 0.3), here ? 0.5 : 0.2), 9],
    [css(th.text, here ? 0.2 : 0.1), 2],
  ] as const) {
    ctx.beginPath();
    slot();
    ctx.strokeStyle = c;
    ctx.lineWidth = wide;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(lerp(w.px, w.x, alpha), lerp(w.py, w.y, alpha));
  ctx.rotate(w.a);
  const r = w.r * (1.16 + w.kick * 0.12);
  const teeth = () => {
    for (let i = 0; i < TEETH; i++) {
      const a = (i / TEETH) * TAU;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + 0.2) * (r - 9), Math.sin(a + 0.2) * (r - 9));
    }
    ctx.closePath();
  };
  if (!here) cutline(ctx, teeth, th, RED, 0.7);
  else {
    ctx.beginPath();
    teeth();
    ink(ctx, mix(RED, BONE, Math.max(0, w.kick * 3 - 2.2)), 0.4);
    disc(ctx, 0, 0, w.r * 0.56);
    ink(ctx, BLOOD, 0.4);
    disc(ctx, 0, 0, w.r * 0.2);
    ink(ctx, BONE, 0.2);
  }
  ctx.restore();
});
