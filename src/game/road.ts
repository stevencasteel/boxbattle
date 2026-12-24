import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import { orb, point } from "@/game/court/shots";
import { LAYER, SHED } from "@/game/king/transformation";
import { uncover } from "@/game/story/core";
import { nextCorner } from "@/game/story/scenes/corner";
import { asleep, ending } from "@/game/story/scenes/ending";
import { WORDMARK } from "@/game/story/wordmark";
import { ON_THE_ROAD, readingTime, ROAD_AGAIN } from "@/game/story/words";
import { OPEN_FLOOR } from "@/game/world/ground";
import { FIGHTS } from "@/game/world/fights";
import type { Lock, RoadPlan, Stream } from "@/game/world/roads/plan";
import { ROADS } from "@/game/world/roads/roads";
import { tally } from "@/game/world/roads/stretches";
import { rack } from "@/game/world/wards";
import type { Game } from "./game";
import { RED } from "./palette";
import { save } from "./save";
import { FLOOR, L, SIZE } from "./tuning";

/** The way from one corner to the next, while you are on it: which ledge you have got to, and what goes on as you go. */
export class Road {
  readonly plan: RoadPlan;
  /** Ledges reached. */
  leg = 0;
  /** Slips on this stretch of it. After a couple, it shows you the way. */
  slips = 0;
  /** Seconds since you got anywhere new, while you are trying to. A long time of that, and it does the same. */
  idle = 0;
  /** The most you have had rung on this stretch, and seconds since you last did anything about it. */
  private most = 0;
  private rested = 0;
  /** Pieces of him hung along the way down so far, */
  shed = 0;
  /** and what each of them lights. */
  readonly shedMarks: readonly (readonly number[])[];

  /** `side`: 0 up, 1 right, 2 down, 3 left. */
  constructor(
    private readonly g: Game,
    readonly side: number
  ) {
    this.plan = ROADS[side];
    this.shedMarks = tally(this.plan).shed;
  }

  /** What is shut on this stretch, if anything is. */
  get lock(): Lock | undefined {
    return this.plan.locks[this.leg];
  }

  get unlocked(): boolean {
    const opens = this.lock?.opens;
    return !!opens && this.g.arena.opened.has(opens);
  }

  /** The last ledge you got to, if you have got to any. */
  get home(): RoadPlan["rests"][number] | undefined {
    return this.plan.rests[this.leg - 1];
  }

  /** How much of it is behind you, 0 to 1. */
  get along(): number {
    const { dx, dy, long } = this.plan;
    const { x, y } = this.g.player;
    return Math.max(0, Math.min(1, ((x - 500) * dx + (y - (dy > 0 ? 500 : 880)) * dy) / long));
  }

  /** Would you like to be shown the way? */
  get lost(): boolean {
    return this.slips > 1 || this.idle > 40;
  }

  update(): void {
    const { g, plan, side } = this;
    const { player: p, arena, bounds } = g;
    if (g.scene === "road") {
      const { jump, slash, dash } = g.input.held;
      this.rested = jump || slash || dash ? 0 : this.rested + DT;
      // Standing and looking is allowed, and isn't being stuck.
      if (this.rested < 5) this.idle += DT;
      const rung = g.melody.lit.length;
      if (rung > this.most) [this.most, this.idle] = [rung, 0];
      const ahead = (q: { x: number; y: number }) => (q.x - p.x) * plan.dx + (q.y - p.y) * plan.dy;
      const rest = plan.rests[this.leg];
      if (rest && (p.ground?.id === `rest${this.leg}` || ahead(rest) < -240)) this.reach();
      for (const s of plan.streams ?? []) {
        const t = arena.t + s.phase;
        if (s.leg === this.leg && ahead(s) > 230 && Math.floor(t / s.every) !== Math.floor((t - arena.step) / s.every)) this.drop(s, 0);
      }
    }
    const { home } = this;
    // Nothing he throws gets as far as a ledge. You can stand there and watch how they come.
    if (home && plan.dx)
      for (const s of g.shots) {
        if (s.kind !== "orb" || (s.x - home.x) * plan.dx > home.w / 2 + 50) continue;
        s.alive = false;
        g.fx.burst(s.x, s.y, 3, RED, 160);
      }
    // The thorns come up after you.
    if (side === 0 && home) bounds.bed = Math.max(home.y + 190, Math.min(bounds.bed, g.cam.y + SIZE + 40) - 700 * DT);
    if (side === 2) this.tumble();

    const { x, y } = p;
    const there = [y < FLOOR - 30 - plan.long, x > plan.long + L + 36, !!p.ground && y > plan.long + 800, x < 760 - plan.long][side];
    if (there && !p.dead) this.arrive();
  }

  /** Something that comes along here over and over, `age` seconds after it set off. */
  private drop(s: Stream, age: number): void {
    const v = Math.hypot(s.vx, s.vy);
    this.g.shots.push({ ...orb(s.x + s.vx * age, s.y + s.vy * age, Math.atan2(s.vy, s.vx), v), r: 15, age: 1 });
  }

  /** Whatever hangs or falls along this stretch, as if it had always been there. */
  stock(): void {
    const { plan, leg, home } = this;
    const { shots, arena } = this.g;
    shots.length = 0;
    for (const s of plan.streams ?? []) {
      if (s.leg !== leg) continue;
      const far = Math.abs(s.vx ? (s.x - home!.x - home!.w / 2 - 50) / s.vx : (home!.y - s.y) / s.vy);
      for (let t = (arena.t + s.phase) % s.every; t < far; t += s.every) this.drop(s, t);
    }
    plan.shed?.slice(0, this.shed).forEach((q, i) => shots.push({ ...point(q.x, q.y, 0, 0, i, "loose"), age: 0.2 }));
  }

  /** A ledge. Breathe. `again` if you are only being put back on it. */
  reach(again = false): void {
    const { g, plan } = this;
    const { player: p, arena, backdrop } = g;
    const rest = plan.rests[this.leg];
    g.falls.here = this.slips = this.idle = this.most = 0;
    // It is possible to go straight past a ledge before it has appeared. You will want it there if you fall.
    const { opens } = plan.locks[this.leg];
    if (opens && !arena.opened.has(opens)) arena.open(opens);
    this.leg++;
    // What is behind you is only something to be confused by.
    arena.leave((b) => (b.x - rest.x) * plan.dx + (b.y - rest.y) * plan.dy < -40);
    if (plan.streams?.some((s) => s.leg === this.leg)) this.stock();
    backdrop.change(plan.themes[this.leg] ?? backdrop.theme, rest.x, rest.y);
    if (this.lock) g.melody.start(this.lock.ward, plan.mood);
    g.fx.ring(rest.x, rest.y, 20, 200, backdrop.theme.text, 5, 0.5);
    // What you have reached, you keep.
    g.tally();
    if (again) return;
    p.pose.cheer();
    if (p.heal()) audio.player.heal();
    else audio.story.tick();
    const line = (save.wins ? ROAD_AGAIN : ON_THE_ROAD)[this.side];
    if (line?.ledge === this.leg) g.speech.say(line.text, readingTime(line.text, 2.3), 38, 88);
  }

  /** He falls ahead of you, and comes apart as he goes. */
  private tumble(): void {
    const { g } = this;
    const { king, player: p, fx, cam } = g;
    if (!king.here) return;
    king.drifting = false;
    king.face.awe = 1;
    king.vx = (500 + Math.sin(g.time * 2.3) * 150 - king.x) * 3;
    king.vy = Math.max(0, Math.min(1000, (p.y + 400 - king.y) * 6));
    king.body.spinSpeed = 2.2;
    const next = this.plan.shed?.[this.shed];
    if (!next) {
      uncover(g, king.x, king.y);
      return;
    }
    if (king.y <= next.y - 30) return;
    const nth = this.shed++;
    const { x, y, a } = g.transformation.peel(king, nth + 1);
    g.shots.push(point(next.x, next.y, a, 0, nth, "loose"));
    // One layer after another, and under each of them all the ones he was before.
    const layer = SHED[nth + 1];
    fx.burst(x, y, 6, LAYER[layer], 260, a);
    for (let i = 0; i < 4; i++) fx.chunk(x, y, a + (i - 1.5) * 0.5, 240, 26, 14, LAYER[layer]);
    fx.ring(next.x, next.y, 60, 20, RED, 5, 0.3);
    audio.king.losePoint(nth);
    if (layer === "card") audio.workshop.tape(king.x - cam.x);
    else if (layer === "tin") audio.workshop.dropTin(king.x - cam.x);
    else audio.workshop.loseGlass(nth);
  }

  /** The next corner. */
  private arrive(): void {
    const { g, side } = this;
    const { dx, dy, long } = this.plan;
    g.shift(-dx * long, -dy * long);
    g.road = null;
    // Slips on the road are not falls in the fight to come.
    g.falls.here = 0;
    g.stop = side + 1;
    g.littered = true;
    g.bounds.corner(side < 2);
    g.shots.length = 0;
    g.workshop.clear();
    if (side < 2) g.play("turn", nextCorner(g));
    else if (side === 2) g.play("ending", ending(g));
    else g.play(g.scene, asleep(g));
  }
}

/** Open the frame on one side, and put a road there. */
export function lay(g: Game, side: number): void {
  const { arena, melody, shield } = g;
  const road = new Road(g, side);
  const { plan } = road;
  // The sheets of the scenery only come round again every four thousand. No corner has any that go by, so
  // that is where to begin again from nothing.
  if (side < 3) g.cam.gone.x = g.cam.gone.y = 0;
  g.hazards.set(plan.hazards ?? []);
  const act = side < 2 ? FIGHTS[g.fight] : null;
  arena.pave(plan, act?.layout ?? OPEN_FLOOR, act ? rack(act.wards[0], act.mood) : []);
  g.workshop.clear();
  if (side === 3) {
    arena.stand(WORDMARK.letters, -plan.long, "next");
    g.freed.gather();
  }
  g.road = road;
  g.bounds.along(plan, side < 2);
  melody.chain = melody.blaze = shield.open = shield.solid = 0;
  melody.start(plan.locks[0].ward, plan.mood);
  audio.band.enter(plan.mood);
  melody.updateBand();
}
