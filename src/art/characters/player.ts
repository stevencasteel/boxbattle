import { cutline } from "@/art/inside/cutline";
import { heldBlade } from "@/art/inside/heldBlade";
import { wornYou } from "@/art/inside/wornYou";
import { STUFF, WORN, wearing } from "@/game/inside/worn";
import { mendedYou } from "@/art/inside/mendedYou";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { torn } from "./torn";
import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";
import type { Player } from "@/game/player/player";
import { PLAYER } from "@/game/tuning";

/** You: the square and its four edges, its eyes, and the blade. The square and the eyes are shared with everybody else who is one. */

/** Two upright marks. You have them, and so did he. */
export function eyes(
  ctx: Ctx,
  x: number,
  y: number,
  s: number,
  lookX: number,
  lookY: number,
  open: number,
  color: RGB,
  feel?: { size: number; lid: number; slant: number }
): void {
  const { size, lid, slant } = feel ?? { size: 1, lid: 0, slant: 0 };
  const h = Math.max(2.6, 12 * open * size) * s;
  // Nearly shut, they are wider than they are tall.
  const w = (open < 0.3 ? 7.5 : (5.2 + 2.2 * lid) * (0.35 + 0.65 * size)) * s;
  ctx.fillStyle = css(color);
  for (const d of [-1, 1]) {
    // The far eye tucks in as the head turns.
    const ex = x + (d * (6.6 - Math.abs(lookX) * 0.9) + lookX * 6) * s;
    const ey = y + (lookY * 5.5 - 1.5) * s;
    if (!lid && !slant) {
      ctx.fillRect(ex - w / 2, ey - h / 2, w, h);
      continue;
    }
    // Cut across the top. The inside corner comes down when it means it, and the outside one when it is worried.
    const top = ey - h / 2 + Math.min(h - 2.6 * s, h * lid);
    const [inner, outer] = [Math.max(0, slant), Math.max(0, -slant)].map((k) => Math.min(top + 4.6 * s * k, ey + h / 2 - 1.6 * s));
    ctx.beginPath();
    ctx.moveTo(ex - (d * w) / 2, inner);
    ctx.lineTo(ex + (d * w) / 2, outer);
    ctx.lineTo(ex + (d * w) / 2, ey + h / 2);
    ctx.lineTo(ex - (d * w) / 2, ey + h / 2);
    ctx.fill();
  }
}

/** Pleased with itself: two small arches. */
function pleased(ctx: Ctx, x: number, y: number): void {
  ctx.strokeStyle = css(INK);
  ctx.lineWidth = 3.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(x + d * 7 - 4, y + 2);
    ctx.quadraticCurveTo(x + d * 7, y - 7, x + d * 7 + 4, y + 2);
  }
  ctx.stroke();
}

/** Screwed up tight: the outer ends of them pulled in towards the middle. */
function squeezed(ctx: Ctx, x: number, y: number): void {
  ctx.strokeStyle = css(INK);
  ctx.lineWidth = 3.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (const d of [-1, 1]) {
    ctx.moveTo(x + d * 11.5, y - 5.5);
    ctx.lineTo(x + d * 4.5, y - 1);
    ctx.lineTo(x + d * 11.5, y + 3.5);
  }
  ctx.stroke();
}

/** How a square of card is lying: bent, tipped so that you see its edge, one corner lifted. Everything in units of itself. */
export interface Bend {
  curlX: number;
  curlY: number;
  tipX: number;
  tipY: number;
  ear: number;
  /** Which way it is facing: the corner that lifts is the one behind. */
  face: number;
}
const FLAT: Bend = { curlX: 0, curlY: 0, tipX: 0, tipY: 0, ear: 0, face: 1 };

type Pt = [number, number];

/**
 * One square of thick card, four edges. An edge that has been lost is a side that has been bitten.
 * This is the health bar.
 */
export function square(
  ctx: Ctx,
  edges: readonly boolean[],
  mend: readonly number[],
  fill: RGB,
  line: RGB,
  size: number,
  bend: Bend = FLAT
): void {
  const h = size / 2;
  const bite = size * 0.13;
  /** Where that much of the way across and down it really is. The middle leads and the ends come after. */
  const at = (u: number, v: number): Pt => [u * h + bend.curlX * (v * v - 0.35), v * h + bend.curlY * (u * u - 0.35)];
  const turn = (e: number, u: number, v: number): Pt => (e === 0 ? at(u, v) : e === 1 ? at(-v, u) : e === 2 ? at(-u, -v) : at(v, -u));
  // Clockwise from the top left. Straight sides need a few points as well, to bend at.
  const rim: Pt[] = [];
  for (let e = 0; e < 4; e++) {
    const cuts = edges[e] ? [-1, -0.5, 0, 0.5] : [-1, -0.62, -0.3, 0.02, 0.38, 0.66];
    for (const u of cuts) {
      const b = edges[e] || u === -1 ? 0 : ({ "-0.62": 0.9, "-0.3": 0.25, "0.02": 1.35, "0.38": 0.35, "0.66": 1 }[String(u)] ?? 0);
      rim.push(turn(e, u, -1 + (b * bite) / h));
    }
  }
  const trace = (dx = 0, dy = 0) => {
    ctx.beginPath();
    for (const [x, y] of rim) ctx.lineTo(x + dx, y + dy);
    ctx.closePath();
  };
  const { tipX, tipY } = bend;
  if (tipX || tipY) {
    // How thick it is: the same shape again behind, and everything in between.
    const side = mix(fill, INK, 0.52);
    ctx.fillStyle = css(side);
    ctx.strokeStyle = css(side);
    ctx.lineWidth = 1;
    trace(tipX, tipY);
    ctx.fill();
    ctx.beginPath();
    rim.forEach(([x, y], i) => {
      const [p, q] = rim[(i + 1) % rim.length];
      // Only the sides that are turned this way.
      if ((q - y) * tipX - (p - x) * tipY <= 0) return;
      ctx.moveTo(x, y);
      ctx.lineTo(p, q);
      ctx.lineTo(p + tipX, q + tipY);
      ctx.lineTo(x + tipX, y + tipY);
      ctx.closePath();
    });
    ctx.fill();
    ctx.stroke();
    // Layers, if you look closely.
    trace(tipX * 0.55, tipY * 0.55);
    ctx.strokeStyle = css(mix(fill, BONE, 0.25), 0.55);
    ctx.stroke();
  }
  trace();
  ink(ctx, fill, 0.3);
  // Folded once, corner to corner, and the crease still catches the light.
  ctx.save();
  ctx.clip();
  const [a, b, c] = [at(1, -1), at(1, 1), at(-1, 1)];
  const [mx, my] = at(0, 0);
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.quadraticCurveTo(mx * 2 - (a[0] + c[0]) / 2, my * 2 - (a[1] + c[1]) / 2, ...a);
  ctx.closePath();
  ctx.fillStyle = css(line === BONE ? INK : mix(fill, INK, 0.6), 0.2);
  ctx.fill();
  inkOver(ctx, "shade", 0.3);
  if (bend !== FLAT) {
    ctx.beginPath();
    ctx.moveTo(...c);
    ctx.quadraticCurveTo(mx * 2 - (a[0] + c[0]) / 2, my * 2 - (a[1] + c[1]) / 2, ...a);
    ctx.strokeStyle = css(BONE, 0.2 + Math.min(0.5, (Math.abs(bend.curlX) + Math.abs(bend.curlY)) * 0.08));
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();
  const w = (size * 0.115) / h;
  for (let e = 0; e < 4; e++) {
    if (!edges[e]) continue;
    const fresh = clamp(1 - mend[e] / 0.5);
    const out = fresh * 0.3;
    ctx.fillStyle = css(mix(line, BONE, fresh));
    ctx.beginPath();
    for (const u of [-1, -0.5, 0, 0.5, 1]) ctx.lineTo(...turn(e, u * (1 + out), -1 - out));
    for (const u of [1, 0.5, 0, -0.5, -1]) ctx.lineTo(...turn(e, u * (1 + out), -1 + w));
    ctx.closePath();
    ctx.fill();
  }
  if (bend.ear > 0.04) dogEar(ctx, at, bend, fill, line);
}

/** The corner behind, up at the top, coming over towards you. */
function dogEar(ctx: Ctx, at: (u: number, v: number) => Pt, bend: Bend, fill: RGB, line: RGB): void {
  const d = -bend.face;
  const e = 0.18 + bend.ear * 0.66;
  const [p, q] = [at(d * (1 - e), -1), at(d, -1 + e)];
  const tip = at(d * (1 - e * (0.35 + bend.ear * 0.5)), -1 + e * (0.4 + bend.ear * 0.5));
  const corner = at(d, -1);
  // What is under it is the dark behind you.
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(corner[0] + d * 1.5, corner[1] - 1.5);
  ctx.lineTo(...q);
  ctx.closePath();
  ctx.fillStyle = css(mix(fill, INK, 0.72));
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(tip[0] + 1.5, tip[1] + 2.5);
  ctx.lineTo(...q);
  ctx.fillStyle = css(INK, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(...p);
  ctx.lineTo(...tip);
  ctx.lineTo(...q);
  ctx.closePath();
  ctx.fillStyle = css(mix(line, fill, 0.32));
  ctx.fill();
}

export function player(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  for (const s of g.fx.ghosts) {
    const w = 40 * s.sx * (0.5 + 0.5 * s.life);
    const h = 40 * s.sy * (0.5 + 0.5 * s.life);
    ctx.fillStyle = css(th.player, 0.34 * s.life);
    ctx.fillRect(s.x - w / 2, s.y - h / 2, w, h);
  }
  if (p.dead) torn(ctx, g);
  if (p.dead || p.tucked || p.away) return;
  const { pose } = p;
  const [x, y] = [lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha)];
  // Hurt: blink, but never vanish.
  const biting = g.scene === "fight" || g.scene === "road" || g.scene === "bout";
  // Counted from the blow, so that it starts whole: the first of it is held still for you to see.
  const dim = p.invuln > 0 && p.invuln < 90 && biting && Math.floor(Math.abs(PLAYER.invulnerable - p.invuln) * 14) % 2 === 1;
  // Down to the last edge, it cannot quite keep still.
  const shiver = p.edgeCount === 1 && biting ? Math.sin(g.time * 70) * 0.9 : 0;
  halo(ctx, p.x, p.y, 96, th.player, 0.2);
  ctx.save();
  posed(ctx, p, x + 6, y + 9);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fillRect(-20, -20, 40, 40);
  ctx.restore();
  toy(ctx, g, x, y);
  ctx.save();
  posed(ctx, p, x + shiver, y);
  ctx.globalAlpha = dim ? 0.45 : 1;
  // Turned over in the air, its edge is still on the side away from where it is going.
  const a = pose.roll + pose.lean + pose.idling.lean + pose.idling.turn;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const bend: Bend = {
    curlX: pose.curlX,
    curlY: pose.curlY,
    tipX: pose.tipX * c + pose.tipY * s,
    tipY: pose.tipY * c - pose.tipX * s,
    ear: pose.ear,
    face: p.face,
  };
  ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.9);
  ctx.beginPath();
  ctx.rect(-24, -24, 48, 48);
  ctx.rect(-23 + bend.tipX, -23 + bend.tipY, 46, 46);
  ctx.fill();
  // Behind the page it is the back of you.
  const you = g.inside.on && g.inside.page.side === "back" ? mendedYou : square;
  you(ctx, p.edges, p.mend, p.dashing ? mix(th.player, BONE, 0.45) : th.player, th.playerEdge, 40, bend);
  const { carried } = g.inside;
  const worn = wearing(g);
  const look = { you: th.player, behind: mix(th.field, th.wall, 0.4), lift: clamp(p.vy / WORN.drift) * (p.drifting ? 1 : 0.35) };
  if (worn) wornYou(ctx, worn, 40, { ...look, full: carried.chew / WORN.chew, still: clamp(p.blade.still / WORN.still) }, bend);
  // And what you have brought through with you, for as long as you have it.
  const [ex, ey] = [-pose.curlX * 0.35, -pose.curlY * 0.35];
  if (pose.wince > 0) squeezed(ctx, ex, ey);
  else if (pose.glad > 0) pleased(ctx, ex + pose.lookX * 4, ey + pose.lookY * 3);
  else eyes(ctx, ex, ey, 1, pose.lookX, pose.lookY, pose.open, INK, pose.feeling);
  ctx.restore();
  // And what you have brought through with you, on the blade, held out and ready until it has been used.
  if (carried.face && carried.face !== worn && !p.blade.swing) heldBlade(ctx, carried.face, x, y, p.face, carried.left);
}

/** The blade, thrown up from behind it and caught there again. A sliver, no longer than its own side: nobody could be hurt with that. */
function toy(ctx: Ctx, { player: p, backdrop }: Game, x: number, y: number): void {
  const u = p.pose.idling.shape.toss % 1;
  if (!u) return;
  ctx.save();
  ctx.translate(x + p.face * (9 + 8 * u), y - 8 - 50 * 4 * u * (1 - u));
  ctx.rotate(p.face * (0.5 + u * TAU * 1.5));
  const cut = () => {
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(10, -1, 1, 15);
    ctx.quadraticCurveTo(1.5, 0, 0, -15);
    ctx.closePath();
  };
  cut();
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = css(mix(backdrop.theme.field, backdrop.theme.wall, 0.4), 0.9);
  ctx.stroke();
  ctx.fillStyle = css(backdrop.theme.text);
  ctx.fill();
  inkOver(ctx, "drag", 0.4);
  ctx.restore();
}

/** To where it is, pulled and turned however it is. On the ground it is squashed from its feet. */
function posed(ctx: Ctx, { pose, ground }: Player, x: number, y: number): void {
  const feet = ground ? 20 : 0;
  const { idling: q } = pose;
  ctx.translate(x + q.x, y + feet - pose.bob - q.lift);
  if (pose.turned > 0) {
    // Edge on, along the way it is going, and then the other side of it.
    ctx.translate(0, -feet);
    ctx.rotate(pose.turnA);
    ctx.scale(lerp(1, 0.1, pose.turned ** 1.5), 1 + 0.25 * pose.turned);
    ctx.rotate(-pose.turnA);
    ctx.translate(0, feet);
  }
  ctx.rotate(pose.lean + q.lean);
  ctx.transform(1, 0, -pose.twist - q.twist, 1, 0, 0);
  ctx.scale(pose.sx, pose.sy);
  ctx.translate(0, -feet);
  ctx.rotate(pose.roll + q.turn);
}

/** One bone crescent, sweeping. Alternate swings alternate direction, and it grows with the melody. */
export function slash(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p } = g;
  const s = p.blade.swing;
  if (!s) return;
  // Held still by a blow, it is held where it can be seen, and not where it sets off.
  const t = Math.max(s.hit ? 0.3 : 0, clamp((s.t + alpha / 60) / 0.17));
  if (t >= 1) return;
  const base = s.dir === "up" ? -Math.PI / 2 : s.dir === "down" ? Math.PI / 2 : s.face > 0 ? 0 : Math.PI;
  const way = s.flip ? 1 : -1;
  // All the way round, with COMPASS's face on.
  const round = s.faces.includes("board");
  const [from, to] = round ? [-3.3, 3] : [-1.35, 1.25];
  const head = base + way * lerp(from, to, easeOut(t));
  const tail = base + way * lerp(from, to, clamp(t * 1.5 - 0.5) ** 1.5);
  const power = g.melody.shown / g.melody.ward.n;
  const r = ((round ? WORN.round : 98) + power * 14) * (s.faces.includes("workbasket") ? WORN.long : 1);
  const crescent = (color: RGB, thick: number, reach: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = lerp(tail, head, i / steps);
      ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    }
    // Thin at the tail, full at the head.
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const a = lerp(tail, head, u);
      const w = thick * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.62) * (1 - t * 0.55) * u;
      ctx.lineTo(Math.cos(a) * (reach - w), Math.sin(a) * (reach - w));
    }
    ctx.closePath();
    ctx.fill();
    // Dry at the edges, the way a brush is when it moves that fast.
    inkOver(ctx, "drag", 0.4);
  };
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  if (power > 0) crescent(mix(g.backdrop.theme.lit, g.melody.ward.hue, power), 44 + power * 16, r + 5);
  crescent(g.backdrop.theme.text, 34 + power * 8, r);
  // All but the edge of it is whatever it has been brought through as.
  if (s.brought) crescent(STUFF[s.brought], 30, r - 6);
  if (s.faces.includes("spill")) {
    // The same again, on the other side of the page.
    const arc = (reach: number, a: number, b: number, back = false) => ctx.arc(0, 0, reach, a, b, back);
    const [a, b] = head > tail ? [tail, head] : [head, tail];
    if (b - a > 0.2)
      cutline(
        ctx,
        () => {
          arc(r + 13, a, b);
          arc(r - 30, b, a, true);
          ctx.closePath();
        },
        g.backdrop.theme,
        g.backdrop.theme.text,
        0.9 * (1 - t)
      );
  }
  ctx.restore();
}
