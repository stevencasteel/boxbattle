import { sleeper } from "@/art/king/core";
import { emblem } from "@/art/paper/emblem";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { seen, type View } from "./view";
import { TAU, easeOut, lerp } from "@/engine/math";
import type { Bell, Hat } from "@/game/world/arena";
import type { Game } from "@/game/game";
import { BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";
import { save } from "@/game/save";
import { T } from "@/game/tuning";
import { LEFT, PETALS } from "@/game/world/wards";
import { rigs } from "./rigging";
import { traceLetter } from "@/game/story/wordmark";

/** Bells, and the letters, which are bells. */

function letter(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g.backdrop;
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
  const mine = b.marks.length ? g.instruments.now.glow[b.marks[0]] : 0;
  ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : Math.max(b.ring, mine)));
  ctx.fill("evenodd");
  // Pulled off a wooden block that has seen a lot of use.
  ctx.save();
  ctx.clip("evenodd");
  ctx.beginPath();
  ctx.rect(-b.w, -b.h, b.w * 2, b.h * 2);
  inkOver(ctx, "bare", 0.3);
  inkOver(ctx, "gleam", 0.12);
  ctx.restore();
  if (b.letter === "O" && b.w > 100 && !b.falling) {
    const c = b.w * 0.34;
    ctx.beginPath();
    ctx.rect(-c / 2, -c / 2, c, c);
    ink(ctx, mix(th.field, th.slab, 0.14), 0.12);
    ctx.fillStyle = css(INK, 0.16);
    ctx.fillRect(-c / 2, -c / 2, c, c * 0.09);
    ctx.fillRect(-c / 2, -c / 2, c * 0.07, c);
    // The more it is awake the more it fills the place, and the redder that gets.
    const throb = g.sleeper.stir * Math.max(0, 1 - (g.time - g.sleeper.throbbed) / 0.5);
    if (g.sleeper.stir) {
      ctx.fillStyle = css(RED, 0.16 * g.sleeper.stir + 0.3 * throb);
      ctx.fillRect(-c / 2, -c / 2, c, c);
    }
    sleeper(
      ctx,
      c * (1 + 0.3 * g.sleeper.stir + 0.25 * throb),
      g.sleeper.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1),
      g.player.x - b.x,
      g.player.y - b.y,
      save.wins > 0
    );
  }
  ctx.restore();
}

/** Somewhere it goes next, and after that. */
function rail(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g.backdrop;
  const { hue } = g.melody.ward;
  const stops = b.rail!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [w, color, a] of [
    [9, th.wall, 0.45],
    [2.5, hue, 0.5],
  ] as const) {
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
      ctx.bezierCurveTo(
        Math.cos(a - half * 0.8) * r * 1.16,
        Math.sin(a - half * 0.8) * r * 1.16,
        Math.cos(a + half * 0.8) * r * 1.16,
        Math.sin(a + half * 0.8) * r * 1.16,
        Math.cos(a + half) * r * 0.8,
        Math.sin(a + half) * r * 0.8
      );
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

/** A bell, `k` times its size, hung by its crown from (0, -26). Round enough to be safe, and then a lip. */
function dome(ctx: Ctx, k: number): void {
  ctx.beginPath();
  ctx.moveTo(-23 * k, 15 * k);
  ctx.quadraticCurveTo(-16 * k, 9 * k, -16.5 * k, -4 * k);
  ctx.bezierCurveTo(-16.5 * k, -17 * k, -9 * k, -25 * k, 0, -25 * k);
  ctx.bezierCurveTo(9 * k, -25 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
  ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
  ctx.quadraticCurveTo(0, 23 * k, -23 * k, 15 * k);
  ctx.closePath();
}

/** What the card is, what is cut into it, and how much of its spring it has got back. */
interface Coat {
  color: RGB;
  mark: RGB | null;
  rim: RGB | null;
  full: number;
  /** And how much of its light has gone. */
  ebb: number;
}

function body(ctx: Ctx, g: Game, b: Bell, k: number, { color, mark, rim, full, ebb }: Coat): void {
  const { theme: th } = g.backdrop;
  const day = isDay(th);
  const low = day ? BONE : INK;
  ctx.save();
  ctx.translate(6, 9);
  dome(ctx, k);
  ctx.fillStyle = `rgb(0 0 0 / ${day ? 0.14 : 0.3})`;
  ctx.fill();
  ctx.restore();
  // The clapper: behind the lip, and always a little late.
  ctx.save();
  ctx.translate(0, -12 * k);
  ctx.rotate(b.clap - b.tip);
  ctx.strokeStyle = css(mix(color, low, 0.55));
  ctx.lineWidth = 2.6 * k;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 34 * k);
  ctx.stroke();
  disc(ctx, 0, 37 * k, 6.4 * k);
  ink(ctx, mix(color, low, 0.24), 0.3);
  ctx.restore();
  dome(ctx, k);
  if (full < 1) {
    // Spent. It fills again from the bottom.
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = css(rim ?? th.text, 0.45);
    ctx.fillRect(-30 * k, (20 - 46 * full) * k, 60 * k, 60 * k);
    ctx.restore();
    ctx.strokeStyle = css(rim ?? th.text, 0.7);
    ctx.lineWidth = 2.6;
    dome(ctx, k);
    ctx.stroke();
  } else {
    ink(ctx, color, 0.24, day ? "bare" : "worn");
    // Lit from the left, and folded once down the side that isn't.
    ctx.beginPath();
    ctx.moveTo(3 * k, -25 * k);
    ctx.bezierCurveTo(12 * k, -24 * k, 16.5 * k, -17 * k, 16.5 * k, -4 * k);
    ctx.quadraticCurveTo(16 * k, 9 * k, 23 * k, 15 * k);
    ctx.quadraticCurveTo(16 * k, 18.5 * k, 9 * k, 19 * k);
    ctx.quadraticCurveTo(11 * k, -14 * k, 3 * k, -25 * k);
    ctx.fillStyle = css(low, 0.17);
    ctx.fill();
  }
  if (ebb > 0) {
    ctx.save();
    dome(ctx, k);
    ctx.clip();
    ctx.fillStyle = css(mix(th.field, th.text, 0.12));
    ctx.fillRect(-30 * k, -26 * k, 60 * k, 47 * k * ebb);
    ctx.fillStyle = css(BONE, 0.85);
    ctx.fillRect(-30 * k, (-27 + 47 * ebb) * k, 60 * k, 2.4 * k);
    ctx.restore();
  }
  ctx.strokeStyle = css(low, full < 1 ? 0.2 : 0.3);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17.5 * k, 9 * k);
  ctx.quadraticCurveTo(0, 16 * k, 17.5 * k, 9 * k);
  ctx.stroke();
  // Its mark: cut into it, and full of light once it has been rung.
  if (mark && full >= 1) {
    ctx.save();
    ctx.translate(0, -5 * k);
    emblem(ctx, g.melody.ward.shape, 23 * k);
    ink(ctx, mark, 0.1);
    ctx.restore();
  }
  if (rim && full >= 1) {
    ctx.strokeStyle = css(rim);
    ctx.lineWidth = 3;
    dome(ctx, k);
    ctx.stroke();
  }
  // What it hangs by.
  ctx.strokeStyle = css(full < 1 ? (rim ?? th.text) : mix(color, low, 0.3), full < 1 ? 0.7 : 1);
  ctx.lineWidth = 3;
  disc(ctx, 0, -27.5 * k, 4 * k);
  ctx.stroke();
}

/** The light catching the shoulder of it, for a moment. */
function glint(ctx: Ctx, t: number): void {
  const r = 52 * Math.sin(t * Math.PI);
  ctx.save();
  ctx.translate(-9, -13);
  halo(ctx, 0, 0, r * 2, BONE, 0.6);
  ctx.rotate((1 - t) * 0.9);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const [a, d] = [(i / 8) * TAU, i % 2 ? r * 0.17 : r * (i % 4 ? 0.7 : 1)];
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.fillStyle = css(BONE);
  ctx.fill();
  ctx.restore();
}

/** A hat, folded out of a sheet of paper the way everybody knows how. It sits at (0, 0). */
function hat(ctx: Ctx, h: Hat, hue: RGB): void {
  const cone = (side: number) => {
    ctx.beginPath();
    ctx.moveTo(side * 2, -43);
    ctx.lineTo(side * 29, 0);
    ctx.lineTo(0, 5);
    ctx.lineTo(-side * 2, -43);
    ctx.closePath();
  };
  const brim = () => {
    ctx.beginPath();
    ctx.moveTo(-41, -1);
    ctx.lineTo(-30, -14);
    ctx.lineTo(0, -7);
    ctx.lineTo(30, -14);
    ctx.lineTo(41, -1);
    ctx.lineTo(0, 11);
    ctx.closePath();
  };
  ctx.save();
  ctx.rotate(h.a);
  ctx.scale(1 + h.sq * 0.8, 1 - h.sq);
  ctx.save();
  ctx.translate(6, 9);
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  brim();
  ctx.fill();
  cone(-1);
  ctx.fill();
  cone(1);
  ctx.fill();
  ctx.restore();
  cone(-1);
  ink(ctx, mix(hue, BONE, 0.18), 0.3);
  cone(1);
  ink(ctx, mix(hue, INK, 0.42), 0.4);
  brim();
  ink(ctx, mix(hue, BONE, 0.42), 0.3);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.lineTo(41, -1);
  ctx.lineTo(0, 11);
  ctx.closePath();
  ctx.fillStyle = css(INK, 0.2);
  ctx.fill();
  ctx.strokeStyle = css(INK, 0.4);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-30, -14);
  ctx.lineTo(0, -7);
  ctx.lineTo(30, -14);
  ctx.moveTo(0, -7);
  ctx.lineTo(0, 11);
  ctx.stroke();
  ctx.restore();
}

/** Tied on underneath: blank, until it turns over to say which of them this is. */
function tag(ctx: Ctx, b: Bell, hue: RGB, lit: boolean, sway: number): void {
  ctx.save();
  ctx.translate(0, 18);
  ctx.rotate(sway);
  ctx.strokeStyle = css(BONE, 0.7);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22);
  ctx.stroke();
  const turned = Math.cos(b.tag * Math.PI);
  ctx.translate(0, 22);
  ctx.scale(Math.max(0.08, Math.abs(turned)) * (1 + 0.24 * b.tag), 1 + 0.24 * b.tag);
  const wide = 38;
  const card = () => {
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(5, -4);
    ctx.lineTo(wide / 2, 5);
    ctx.lineTo(wide / 2, 27);
    ctx.lineTo(-wide / 2, 27);
    ctx.lineTo(-wide / 2, 5);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 6);
  card();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  const front = turned < 0;
  card();
  ink(ctx, front ? (lit ? hue : BONE) : mix(hue, INK, 0.4), 0.24);
  ctx.fillStyle = css(front ? INK : BONE, front ? 1 : 0.35);
  if (front)
    for (let i = 0; i < b.nth; i++) {
      disc(ctx, (i - (b.nth - 1) / 2) * 11, 15.5, 4.6);
      ctx.fill();
    }
  else ctx.fillRect(-9, 13, 18, 2.4);
  ctx.restore();
}

/** Somebody has hold of it: bound round and round with a strip of paper, and it can hardly breathe. */
function bound(ctx: Ctx, th: Theme): void {
  dome(ctx, 1.08);
  ctx.save();
  ctx.clip();
  for (const [y, a] of [
    [-15, 0.42],
    [6, 0.36],
    [-5, -0.4],
    [15, -0.34],
  ]) {
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.rect(-34, -5, 68, 10);
    ink(ctx, mix(th.slab, BONE, a < 0 ? 0.4 : 0.22), 0.4);
    ctx.fillStyle = css(INK, 0.45);
    ctx.fillRect(-34, 4, 68, 1.8);
    ctx.restore();
  }
  ctx.restore();
}

/** Where one that swings is going to go, lightly, in chalk. */
function arc(ctx: Ctx, th: Theme, b: Bell): void {
  const [rx, ry] = b.sway!;
  const { x, y } = b.home;
  const far = 1 + b.wide;
  if (far < 0.1) return;
  ctx.strokeStyle = css(mix(th.haze, BONE, 0.5), 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 9]);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (ry) ctx.ellipse(x, y, rx * far, ry * far, 0, 0, TAU);
  else {
    const long = y - b.hook;
    const a = Math.atan((rx * far) / long);
    ctx.arc(x, b.hook, long, Math.PI / 2 - a, Math.PI / 2 + a);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

export function bells(ctx: Ctx, g: Game, v: View): void {
  rigs(ctx, g, v);
  const { theme: th } = g.backdrop;
  const { hue } = g.melody.ward;
  const day = isDay(th);
  for (const b of g.arena.bells) {
    if (b.rail && b.born > 0 && seen(v, Math.min(...b.rail.map((p) => p[0])) - 20, Math.min(...b.rail.map((p) => p[1])) - 20, 2000, 2000))
      rail(ctx, g, b);
    if (b.sway && !b.to && !b.going && seen(v, b.x - 300, b.y - 300, 600, 600)) arc(ctx, th, b);
  }
  // Once it is open, or he is, a bell is only something to bounce on.
  const counted = g.shield.exposed || !!g.road?.unlocked;
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
    if (b.letter) {
      letter(ctx, g, b);
      continue;
    }
    const y = lerp(b.hook, b.y, easeOut(b.born));
    // How many layers there are round it, and how much of its spring it has got back.
    const layers = b.beads > 1 ? b.beads - 1 : 0;
    const full = b.rest > 0 ? 1 - b.rest / b.spent : 1;
    const k = (layers ? 0.74 : b.beads ? 1.14 : 1) * (1 + b.ring * 0.16);
    // One with a piece of its own wears the mark of it, and is the brightest thing about until it has been rung.
    const counts = !counted && b.marks.length > 0;
    const rung = counts && b.marks.every((i) => g.melody.alight(i));
    const due = counts && !rung && !b.held;
    // Standing about lets the light run out of it, from the top down.
    const ebb = rung && b.marks.includes(g.melody.waning) ? g.melody.drain : 0;
    // While he is open they are none of them any use, and know it.
    const idle = g.shield.exposed && b.of === "here" && !b.letter;
    const beat = due ? 0.5 + 0.5 * Math.sin(g.time * 3.4 - b.x * 0.01) : 0;
    // Its turn, and it has begun to wonder whether you know.
    const asks = rung ? 0 : b.tag;
    if (b.beads) halo(ctx, b.x, y, 84 + layers * 26 + b.ring * 60 + beat * 14, LEFT[layers], 0.5 + beat * 0.16);
    else
      halo(
        ctx,
        b.x,
        y,
        74 + b.ring * 70 + beat * 16 + asks * 34,
        rung || due ? hue : b.rest > 0 ? th.haze : mix(th.text, hue, 0.12),
        (idle ? 0 : due ? 0.34 + beat * 0.14 + asks * 0.24 : rung ? 0.24 * (1 - ebb) : b.rest > 0 ? 0.1 : 0.2) + b.ring * 0.4
      );

    // The thread. A bell that swings pulls it over; any other only shivers it.
    const from = b.sway ? b.home.x : b.x;
    const lean = Math.atan2(from - b.x, y - b.hook);
    const shiver = Math.sin(b.a) * Math.min(90, y - b.hook);
    ctx.save();
    ctx.translate(b.x - shiver, y);
    ctx.strokeStyle = css(th.text, b.sway ? 0.42 : 0.26);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!b.rail) {
      ctx.moveTo(from - b.x + shiver, b.hook - y);
      ctx.quadraticCurveTo((from - b.x + shiver) / 2 - b.av * 14, (b.hook - y) / 2, 0, -29);
    }
    if (b.hook !== T && !b.rail) {
      ctx.moveTo(from - b.x + shiver - 11, b.hook - y);
      ctx.lineTo(from - b.x + shiver + 11, b.hook - y);
    }
    ctx.stroke();

    // From its crown: leaning with the thread, blown about, wondering, or saying no.
    const [ax] = g.wind.at(b.x, y);
    const no = b.no > 0 ? Math.sin(b.no * 34) * Math.min(1, b.no * 3) * 0.42 : 0;
    const want = asks * Math.sign(g.player.x - b.x) * (0.2 + 0.07 * Math.sin(g.time * 7));
    ctx.translate(0, -26);
    ctx.rotate(b.tip + lean + Math.max(-0.3, Math.min(0.3, ax * 0.0015)) - want + no);
    ctx.translate(0, 26);
    ctx.scale(1 + b.sq, 1 - b.sq);
    for (let i = layers; i > 0; i--) {
      // Those that are left jump when one goes.
      const pop = 1 + b.ring * 0.16 + beat * 0.03;
      ctx.save();
      ctx.scale(pop, pop);
      petals(ctx, i, g.time * (i % 2 ? 0.5 : -0.36) + i, b.ring, 1 - full, th);
      ctx.restore();
    }
    const marked = (counts || idle) && !b.rail && (b.of !== "road" || !b.count);
    const dull = mix(th.field, th.text, 0.26);
    const color = idle ? dull : b.held ? mix(th.text, th.slab, 0.5) : rung ? mix(th.field, hue, 0.5) : th.text;
    body(ctx, g, b, k, {
      color,
      mark: !marked
        ? null
        : idle
          ? mix(dull, th.field, 0.45)
          : rung
            ? mix(mix(hue, BONE, 0.35 + b.ring * 0.4), th.field, ebb * 0.7)
            : mix(th.field, hue, day ? 0.6 : 0.3),
      rim: rung ? mix(hue, th.field, ebb * 0.7) : null,
      full,
      ebb,
    });
    if (b.held) bound(ctx, th);
    if (b.glint > 0) glint(ctx, b.glint);
    if (b.nth) tag(ctx, b, hue, rung, b.clap * 0.8);
    if (b.hat?.on) {
      ctx.translate(0, -17 - (1 - easeOut(b.hat.down)) * (y - b.hook));
      hat(ctx, b.hat, mix(hue, th.slab, 0.42));
    }
    ctx.restore();
    if (b.hat && !b.hat.on) {
      ctx.save();
      ctx.strokeStyle = css(th.text, 0.4);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(b.x, b.hook - 10);
      ctx.lineTo(b.hat.x, b.hat.y - 36);
      ctx.stroke();
      ctx.translate(b.hat.x, b.hat.y);
      hat(ctx, b.hat, mix(hue, th.slab, 0.42));
      ctx.restore();
    }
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
