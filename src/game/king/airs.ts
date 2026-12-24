import { Dice } from "@/engine/dice";
import { clamp, lerp } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import type { At } from "@/game/world/wards";
import type { King } from "./king";

/**
 * What he lets you see of himself in a fight, in the gaps when he isn't doing anything to you. All of it is only laid over
 * how he is drawn: where he is, which way round, and what he does next are never any different for it. It has gone again
 * before he could be warning you of anything, and nothing in the game may ask about it.
 */

interface Eye {
  lid: number;
  tilt: number;
  pupil: number;
  lookX: number;
  lookY: number;
}

/** How he is for a moment, `t` seconds into it. */
type Air = (a: Airs, t: number) => void;

/** Seconds it takes to come over him and to go, and how long before the end of a gap there must be nothing left of it. */
const FADE = 0.16;
const CLEAR = 0.06;
/** A gap shorter than this isn't long enough to feel anything in. */
const LEAST = 0.7;
/** How much of him joins in, fight by fight. By the end there is nothing left to see but the eye. */
const MUCH = [1, 1, 0.9, 0.8, 0.45, 0.25];
/** Farther off than this, for this long, is keeping out of his way. */
const ALOOF = 400;
const PATIENT = 3;

/** That went in. He looks you up and down, all shoulders. */
const crows: Air = (a, t) => {
  a.eye(t < 0.75 ? 0.55 : 0.42, 0.92, a.you);
  a.tall = 0.09 + 0.045 * Math.sin(t * 21) * clamp(1.1 - t);
  a.size = 1.03;
  a.lean = -0.12;
};

/** He feels for the shield on one side of him, and on the other. It isn't there. He looks at you. */
const misses: Air = (a, t) => {
  // Not while he is still seeing stars.
  if (t < 0.5) {
    a.wanted = 0;
    return;
  }
  if (t < 0.68) a.eye(0.1, 0.8, [1, 0.3]);
  else if (t < 0.86) a.eye(0.1, 0.8, [-1, 0.3]);
  else a.eye(-0.15, 0.5, a.you);
  if (t < 0.86) return;
  a.size = 0.94;
  a.tall = 0.1;
};

/** One more like that and it's over. He leans away, and can't decide which to watch, you or the bells. */
const wary: Air = (a, t) => {
  const bell = a.nearestBell;
  a.eye(0, 0.62, bell && t % 0.95 > 0.62 ? bell : a.you);
  a.size = 0.95;
  a.lean = -0.1;
};

/** Well? He hasn't got all day. */
const waits: Air = (a, t) => {
  a.eye(0.44, 0.84, t > 0.45 && t < 0.8 ? [0.2, -1] : a.you);
  a.tall = -0.09 * Math.max(0, Math.sin(t * 15)) * (t < 0.85 ? 1 : 0);
};

/** Look at that one. Now look at him looking at it. */
const admires: Air = (a, t) => {
  a.point = a.chosen;
  a.out = 0.16 * clamp(t * 6);
  if (t < 0.55) a.eye(0, 1.18, a.along(a.chosen));
  else a.eye(0.5, 0.95, a.you);
  a.lean = 0.05 * Math.sin(t * 9);
};

/** The first one he ever made. Is it still on? It's still on. */
const checks: Air = (a, t) => {
  a.point = a.last;
  a.eye(t < 0.6 ? 0.05 : 0.2, t < 0.6 ? 0.66 : 1.05, a.along(a.last));
  a.out = -0.12 * Math.max(0, Math.sin(clamp(t / 0.6) * Math.PI * 2));
};

/** You are rather good at that. He would never say. */
const hears: Air = (a, t) => {
  a.eye(0.06, 1.14, a.you);
  a.lean = 0.09 * Math.sin(t * 7);
};

export class Airs {
  /** How much of this there is to be seen, 0 to 1, and how much there would be, left to itself. */
  shown = 0;
  wanted = 0;
  /** Laid over him: turned by this, taller, larger, and one of his points this much longer. */
  lean = 0;
  tall = 0;
  size = 1;
  point = -1;
  out = 0;
  /** The point that has caught his eye. */
  chosen = 0;
  private readonly face: Eye = { lid: 0, tilt: 0, pupil: 1, lookX: 0, lookY: 0 };

  private air: Air | null = null;
  private t = 0;
  /** Seconds of the gap left. */
  private left = 0;
  /** What has happened since he last had a moment to himself. */
  private struck = false;
  private edges = 4;
  private away = 0;
  /** Nobody else throws these, so the fight falls out the same with him or without him. */
  private readonly dice = new Dice(11);

  constructor(private readonly k: King) {}

  clear(): void {
    this.air = null;
    this.shown = this.left = this.away = 0;
    this.struck = false;
    this.edges = this.k.g.player.edgeCount;
  }

  /** He has this long to himself. `bare` is that his shield has just gone, and he hasn't noticed yet. */
  begin(s: number, bare = false): void {
    this.left = s;
    if (bare) this.put(misses);
    else if (s >= LEAST) this.put(this.feel());
  }

  /** That's over: something has happened to him, or he is about to do something, and means it. */
  end(): void {
    this.air = null;
    this.shown = this.left = 0;
  }

  update(dt: number): void {
    const { k } = this;
    const { player: p, scene } = k.g;
    if (p.edgeCount < this.edges && scene === "fight") this.struck = true;
    this.edges = p.edgeCount;
    this.away = scene === "fight" && !p.dead && Math.hypot(p.x - k.x, p.y - k.y) > ALOOF ? this.away + dt : 0;
    this.left = Math.max(0, this.left - dt);
    this.t += dt;
    const { face } = k;
    [this.lean, this.tall, this.size, this.point, this.out, this.wanted] = [0, 0, 1, -1, 0, 1];
    if (!this.air || !this.left || k.warning || k.pipes.length || !k.live) {
      this.end();
      return;
    }
    this.air(this, this.t);
    // Stars have to wear off, but anything else that takes hold of his face can have it.
    if (face.taken && this.air !== misses) this.wanted = 0;
    const to = Math.min(this.wanted, clamp((this.left - CLEAR) / FADE));
    this.shown = to < this.shown ? Math.max(to, this.shown - dt / 0.08) : Math.min(to, this.shown + dt / FADE);
    // Never more than there is time to be rid of.
    this.shown = Math.min(this.shown, clamp((this.left - CLEAR) / FADE));
    const much = MUCH[k.fight] * this.shown;
    this.lean *= much * (Math.sign(p.x - k.x) || 1);
    this.tall *= much;
    this.size = lerp(1, this.size, much);
    this.out *= Math.max(0.5, MUCH[k.fight]) * this.shown;
    // It begins from wherever his eye was.
    if (this.shown) return;
    const { lid, tilt, pupil, lookX, lookY } = face;
    Object.assign(this.face, { lid, tilt, pupil, lookX, lookY });
  }

  /** His eye, as it is to be drawn. */
  get look(): Eye {
    const { face: a, shown } = this;
    const { face: f } = this.k;
    if (!shown) return f;
    const mix = (key: keyof Eye) => lerp(f[key], a[key], shown);
    // He goes on blinking.
    const lid = f.lid > 0.8 ? f.lid : mix("lid");
    return { lid, tilt: mix("tilt"), pupil: mix("pupil"), lookX: mix("lookX"), lookY: mix("lookY") };
  }

  // --- what there is for him to look at ----------------------------------------------------------------------------

  get you(): At {
    return this.toward(this.k.g.player);
  }

  /** The nearest of the bells you still want. */
  get nearestBell(): At | null {
    const { x, y, g } = this.k;
    const far = (b: { x: number; y: number }) => Math.hypot(b.x - x, b.y - y);
    const [bell] = g.melody.wanted.sort((a, b) => far(a) - far(b));
    return bell ? this.toward(bell) : null;
  }

  /** The crooked one. */
  get last(): number {
    return this.k.body.limbs.length - 1;
  }

  along(i: number): At {
    const a = this.k.body.limbAngle(i);
    return [Math.cos(a), Math.sin(a)];
  }

  private toward(q: { x: number; y: number }): At {
    const [x, y] = [q.x - this.k.x, q.y - this.k.y];
    const d = Math.hypot(x, y) || 1;
    return [x / d, y / d];
  }

  /** Towards this lid, this pupil, and a look this way. Eyes are quick. */
  eye(lid: number, pupil: number, [x, y]: At): void {
    const f = this.face;
    f.lid = lerp(f.lid, lid, 0.3);
    f.pupil = lerp(f.pupil, pupil, 0.24);
    f.tilt = lerp(f.tilt, 0, 0.24);
    f.lookX = lerp(f.lookX, x, 0.22);
    f.lookY = lerp(f.lookY, y, 0.22);
  }

  private put(air: Air | null): void {
    this.air = air;
    this.t = this.shown = 0;
    this.struck = false;
    if (air === waits) this.away = 0;
    this.chosen = Math.floor(this.dice.roll() * this.last);
  }

  /** What there is to feel about how it's going. */
  private feel(): Air | null {
    const { k } = this;
    const { duel, melody, shield } = k.g;
    if (shield.lesson) return null;
    if (this.struck) return crows;
    if (this.away > PATIENT) return waits;
    const near = duel.hp <= FIGHTS[k.fight].hp;
    const roll = this.dice.roll();
    if (near) return roll < 0.75 ? wary : checks;
    if (shield.exposed) return roll < 0.6 ? wary : null;
    if (melody.chain > 3) return hears;
    if (roll < 0.45) return admires;
    return roll < 0.7 ? checks : null;
  }
}
