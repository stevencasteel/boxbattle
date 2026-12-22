import type { Bell } from "../arena";
import type { Game } from "../game";
import { BONE, INK, css, mix, type Theme } from "../palette";
import { save } from "../save";
import { T } from "../tuning";
import { LEFT, PETALS } from "../ward";
import { blob, halo, ink, over } from "./ink";
import { sleeper } from "./king";
import { disc, easeOut, lerp, type Ctx } from "./pen";
import { plate, seen, type View } from "./plate";
import { isDay } from "./scenery";
import { traceLetter } from "./wordmark";

/** Bells, and the letters, which are bells. */

function letter(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  ctx.save();
  ctx.translate(b.x, b.y - b.lift + b.h / 2);
  ctx.rotate(b.a);
  // Falling letters stretch; landed ones squash from the foot up.
  const fall = b.lift > 0 ? Math.min(0.22, -b.liftV / 9000) : 0;
  ctx.scale(1 + b.sq * 0.8 - fall * 0.6, 1 - b.sq + fall);
  ctx.translate(0, -b.h / 2);
  const shape = (dx: number, dy: number) => {
    ctx.beginPath();
    traceLetter(ctx, b.letter!, -b.w / 2 + dx, -b.h / 2 + dy, b.w);
  };
  shape(b.w * 0.045, b.w * 0.07);
  ctx.fillStyle = css(mix(th.slab, INK, 0.2), 0.36);
  ctx.fill("evenodd");
  shape(0, 0);
  // Yours for as long as its pipe is.
  const mine = b.marks.length ? g.organ.glow[b.marks[0]] : 0;
  ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : Math.max(b.ring, mine)));
  ctx.fill("evenodd");
  // Pulled off a wooden block that has seen a lot of use.
  ctx.save();
  ctx.clip("evenodd");
  ctx.beginPath();
  ctx.rect(-b.w, -b.h, b.w * 2, b.h * 2);
  over(ctx, "bare", 0.3);
  over(ctx, "gleam", 0.12);
  ctx.restore();
  if (b.letter === "O" && b.w > 100 && !b.falling) {
    const c = b.w * 0.34;
    ctx.beginPath();
    ctx.rect(-c / 2, -c / 2, c, c);
    ink(ctx, mix(th.field, th.slab, 0.14), 0.12);
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(-c / 2, -c / 2, c, c * 0.09);
    ctx.fillRect(-c / 2, -c / 2, c * 0.07, c);
    sleeper(ctx, c, g.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1), g.player.x - b.x, g.player.y - b.y, save.wins > 0);
  }
  ctx.restore();
}

/** Somewhere it goes next, and after that. */
function rail(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g;
  const { hue } = g.ward;
  const stops = b.rail!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, color, a] of [[9, th.wall, 0.45], [2.5, hue, 0.5]] as const) {
    ctx.strokeStyle = css(color, a * b.born);
    ctx.lineWidth = w;
    ctx.beginPath();
    stops.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
  }
  stops.forEach(([x, y], i) => {
    if (i <= b.at) return;
    disc(ctx, x, y, i === b.at + 1 ? 15 + Math.sin(g.time * 6) * 1.5 : 11);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4), 0.85);
    ctx.fill();
    ctx.strokeStyle = css(hue, i === b.at + 1 ? 1 : 0.55);
    ctx.lineWidth = i === b.at + 1 ? 3.5 : 2.5;
    ctx.stroke();
  });
}

/** How far out layer `i` of a bell comes. The one in the middle is the bell. */
const REACH = [21, 31, 41] as const;

/**
 * One layer of paper petals, folded shut round what is inside. There is one for each strike it will take
 * after the next, each its own colour and size; they go round slowly, each the other way from the last.
 */
function petals(ctx: Ctx, i: number, turn: number, flash: number, dull: number, th: Theme): void {
  const n = PETALS[i];
  const [r, color] = [REACH[i], mix(mix(LEFT[i], th.field, dull * 0.45), BONE, flash * 0.6)];
  const half = Math.PI / n;
  const trace = () => {
    for (let k = 0; k < n; k++) {
      const a = turn + k * half * 2;
      if (!k) ctx.moveTo(Math.cos(a - half) * r * 0.8, Math.sin(a - half) * r * 0.8);
      ctx.bezierCurveTo(Math.cos(a - half * 0.8) * r * 1.16, Math.sin(a - half * 0.8) * r * 1.16, Math.cos(a + half * 0.8) * r * 1.16, Math.sin(a + half * 0.8) * r * 1.16, Math.cos(a + half) * r * 0.8, Math.sin(a + half) * r * 0.8);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 7);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ink(ctx, color, 0.3);
  // Folds, and the dark it is folded round.
  ctx.strokeStyle = css(mix(color, INK, 0.5), 0.75);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = turn + (k * 2 + 1) * half;
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
  }
  ctx.stroke();
  disc(ctx, 0, 0, REACH[i - 1] + 2.5);
  ctx.fillStyle = css(mix(color, INK, 0.72));
  ctx.fill();
}

export function bells(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g;
  const { hue } = g.ward;
  for (const b of g.arena.bells) if (b.rail && b.born > 0 && seen(v, Math.min(...b.rail.map((p) => p[0])) - 20, Math.min(...b.rail.map((p) => p[1])) - 20, 2000, 2000)) rail(ctx, g, b);
  // Once it is open, or he is, a bell is only something to bounce on.
  const counted = g.exposed || (!!g.lock?.opens && g.arena.opened.has(g.lock.opens));
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
    if (b.letter) {
      letter(ctx, g, b);
      continue;
    }
    // Hung on a thread from the ceiling; a circle, because circles are safe.
    const y = lerp(b.hook, b.y, easeOut(b.born));
    // How many layers there are round it, and how much of its spring it has got back.
    const layers = b.beads > 1 ? b.beads - 1 : 0;
    const full = b.rest > 0 ? 1 - b.rest / b.spent : 1;
    const r = (layers ? 15 : b.beads ? 23 : 20) + b.ring * 5;
    // One with a piece of its own wears the mark of it, and is the brightest thing about until it has been rung.
    const counts = !counted && b.marks.length > 0;
    const rung = counts && b.marks.every((i) => g.alight(i));
    const due = counts && !rung;
    const flicker = rung && b.marks.includes(g.waning) ? 0.5 + 0.5 * Math.sin(g.time * 26) : 0;
    const beat = due ? 0.5 + 0.5 * Math.sin(g.time * 3.4 - b.x * 0.01) : 0;
    if (b.beads) halo(ctx, b.x, y, 84 + layers * 26 + b.ring * 60 + beat * 14, LEFT[layers], 0.5 + beat * 0.16);
    else halo(ctx, b.x, y, 74 + b.ring * 70 + beat * 16, rung || due ? hue : b.rest > 0 ? th.haze : mix(th.text, hue, 0.12), (due ? 0.34 + beat * 0.14 : rung ? 0.12 : b.rest > 0 ? 0.1 : 0.2) + b.ring * 0.4);
    ctx.save();
    ctx.translate(b.x, b.hook);
    ctx.rotate(b.a);
    ctx.strokeStyle = css(th.text, 0.26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!b.rail) {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-b.av * 3, (y - b.hook) / 2, 0, y - b.hook - 20);
    }
    if (b.hook !== T && !b.rail) {
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
    }
    ctx.stroke();
    ctx.translate(0, y - b.hook);
    ctx.scale(1 + b.sq, 1 - b.sq);
    for (let i = layers; i > 0; i--) {
      // Those that are left jump when one goes.
      const pop = 1 + b.ring * 0.16 + beat * 0.03;
      ctx.save();
      ctx.scale(pop, pop);
      petals(ctx, i, g.time * (i % 2 ? 0.5 : -0.36) + i, b.ring, 1 - full, th);
      ctx.restore();
    }
    disc(ctx, 6, 9, r);
    ctx.fillStyle = `rgb(0 0 0 / ${isDay(th) ? 0.14 : 0.3})`;
    ctx.fill();
    if (b.rest > 0) {
      // Spent. It fills again from the bottom.
      disc(ctx, 0, 0, r);
      ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(rung ? hue : th.text, 0.45);
      ctx.fillRect(-30, r - full * r * 2, 60, 80);
      ctx.restore();
      ctx.strokeStyle = css(rung ? hue : th.text, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.beginPath();
      blob(ctx, 0, 0, r, 0.7, b.y * 0.01);
      ink(ctx, rung ? mix(mix(th.field, hue, 0.5), BONE, flicker * 0.7) : th.text, 0.24, isDay(th) ? "bare" : "worn");
      // A round thing, lit from the left; then the slot and the hole that make it a bell.
      const low = isDay(th) ? BONE : INK;
      ctx.fillStyle = css(low, 0.17);
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.9, 2.3);
      ctx.quadraticCurveTo(r * 0.36, r * 0.36, Math.cos(-0.9) * r, Math.sin(-0.9) * r);
      ctx.fill();
      if (counts && !b.beads && !b.rail) {
        // Its mark: cut into it, and full of light once it has been rung.
        ctx.beginPath();
        plate(ctx, g.ward.shape, r * 1.15);
        if (rung) ink(ctx, mix(hue, BONE, 0.35 + b.ring * 0.4), 0.1);
        else {
          ctx.fillStyle = css(mix(th.field, hue, 0.3));
          ctx.fill();
        }
        ctx.strokeStyle = css(rung ? hue : mix(th.wall, hue, 0.4), rung ? 1 : 0.9);
        ctx.lineWidth = 3;
        disc(ctx, 0, 0, r + 1);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = css(low, 0.34);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, r * 0.1);
      ctx.quadraticCurveTo(0, r * 0.36, r * 0.92, r * 0.1);
      ctx.stroke();
      ctx.fillStyle = css(low, 0.72);
      disc(ctx, 0, r * 0.34, r * 0.15);
      ctx.fill();
      ctx.fillRect(-1.4, r * 0.36, 2.8, r * 0.5);
    }
    ctx.restore();
    if (b.count) {
      // Beads: this many more.
      for (let i = 0; i < b.count; i++) {
        const a = Math.PI / 2 - (i - (b.count - 1) / 2) * 0.4;
        const [px, py] = [b.x + Math.cos(a) * 56, y + Math.sin(a) * 56];
        disc(ctx, px, py, 7.5);
        ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
        ctx.fill();
        if (i < b.beads) {
          disc(ctx, px, py, 6.5);
          ink(ctx, LEFT[i], 0.2);
        } else {
          ctx.strokeStyle = css(LEFT[i], 0.4);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }
}
