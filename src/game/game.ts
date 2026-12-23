import { TAU } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import { Arena, OPEN_FLOOR, type Bell } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import { Wind } from "@/game/world/wind";
import { Companions } from "@/game/story/companions";
import { Transformation, LAYER, SHED } from "@/game/king/transformation";
import { Hazards } from "@/game/world/hazards";
import { Freed } from "@/game/story/freed";
import { Solids } from "@/game/court/solids";
import { orb, point, stepShot, type Shot } from "@/game/court/shots";
import { Backdrop } from "./backdrop";
import { Bounds } from "./bounds";
import { Camera } from "./camera";
import { Clock } from "./clock";
import { contacts } from "./contacts";
import { Court } from "@/game/court/court";
import { Duel } from "./duel";
import { Run, type Result } from "./run";
import { Speech } from "./speech";
import { Instruments } from "./bells/instruments";
import { Lights } from "./bells/lights";
import { Melody } from "./bells/melody";
import { Tune } from "./bells/tune";
import { Core, uncover } from "@/game/story/core";
import { Sleeper } from "@/game/story/sleeper";
import { Fx } from "./fx";
import { Input } from "@/game/player/input";
import { King } from "@/game/king/king";
import { RED, THEMES } from "./palette";
import { ROADS, tally, type Lock, type RoadPlan } from "@/game/world/roads";
import { Shield } from "@/game/king/shield";
import { Player } from "@/game/player/player";
import { nextOf, save } from "./save";
import { asleep, corner, ending, intro } from "@/game/story/scenes";
import { wait, type Script } from "@/engine/script";
import { Dice } from "@/engine/dice";
import { DT } from "@/engine/time";
import { FLOOR, L, MERCY_FLOOR, MERCY_NOTES, MERCY_STEP, PHASES, PLAYER, SIZE, SUN } from "./tuning";
import { EIGHT, rack } from "@/game/world/wards";
import { WORDMARK } from "@/game/story/wordmark";
import { Workshop } from "@/game/king/workshop";
import { AFTER_FALL, ON_THE_ROAD, ROAD_AGAIN } from "@/game/story/words";

/** `turn` is everything between a phrase and whatever comes after it: he is talking, you can't be hurt. */
export type Scene = "title" | "intro" | "fight" | "turn" | "road" | "dead" | "ending" | "home" | "done";

/** Where on the way round we are, when we are not at a corner. */
export interface Journey {
  plan: RoadPlan;
  /** 0 up, 1 right, 2 down, 3 left. */
  side: number;
  /** Ledges reached. */
  leg: number;
}

export class Game {
  readonly input = new Input();
  readonly clock = new Clock();
  readonly cam = new Camera(this);
  readonly backdrop = new Backdrop(this);
  readonly speech = new Speech(this);
  readonly instruments = new Instruments(this);
  readonly melody = new Melody(this);
  readonly tune = new Tune(this);
  readonly lights = new Lights(this);
  readonly bounds = new Bounds();
  readonly sleeper = new Sleeper(this);
  run = new Run();
  readonly dice = new Dice(1);
  readonly fx = new Fx();
  readonly arena = new Arena();
  readonly player = new Player(this);
  readonly king = new King(this);
  /** Everything that hangs is moved by this. */
  readonly wind = new Wind();
  readonly hazards = new Hazards(this);
  readonly solids = new Solids(this);
  readonly freed = new Freed(this);
  readonly companions = new Companions(this);
  /** What he is up to on the road, and what he does it with. */
  readonly workshop = new Workshop(this);
  /** What he looks like while he is turning into something else. */
  readonly transformation = new Transformation();
  readonly shield = new Shield(this);
  readonly duel = new Duel(this);
  readonly court = new Court(this);
  shots: Shot[] = [];

  scene: Scene = "title";
  paused = false;

  /** Plates that are off to begin with. He is not a monster. */
  kept = 0;

  time = 0;
  /** Which phrase we are on. */
  fight = 0;
  road: Journey | null = null;
  /** The corner we are at, or the one we left. 0 to 3. */
  stop = 0;
  /** Pieces of him hung along the way down so far. */
  private shedN = 0;
  /** And what each of them lights. */
  shedMarks: readonly (readonly number[])[] = [];
  /** The road is still lying about, just out of the window. */
  littered = false;
  deathsHere = 0;
  /** Slips on this stretch of road. After a couple, it shows you the way. */
  slips = 0;
  /** Lane shutters for the retry: 0 open, 1 shut. */
  shutter = 0;
  /** The king with everything taken off him. */
  core: Core | null = null;
  /** When both of them are looking at the same thing. */
  gaze: { x: number; y: number } | null = null;

  private show: Script | null = null;
  private listeners = new Set<() => void>();
  result: Result | null = null;
  /** The QA harness drives the clock itself. */
  manual = false;
  redraw: () => void = () => {};

  constructor() {
    this.toTitle();
  }

  // --- small services ---------------------------------------------------------------------------------------

  /** The same fight again. What happens is decided by these dice; what it is dressed up in, by Math.random. */
  reseed(n: number): void {
    this.dice.reseed(n);
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private tell(): void {
    for (const fn of this.listeners) fn();
  }

  /** Go on to this, and let it take its time. */
  play(scene: Scene, script: Script): void {
    this.go(scene);
    this.show = script;
  }

  go(scene: Scene): void {
    this.scene = scene;
    this.tell();
  }

  setPaused(p: boolean): void {
    if (this.paused === p) return;
    this.paused = p;
    this.input.clear();
    this.input.enabled = !p;
    this.tell();
  }

  /** Nothing bites while anyone is talking, nor on the first climb, where a fall costs you the climb. */
  get safeSpikes(): boolean {
    if (this.scene === "road") return this.road?.side === 0 && this.road.leg === 0;
    return this.scene !== "fight";
  }

  /** How far round the square we are: 0 to 4. */
  get lap(): number {
    if (this.scene === "title") return 0;
    if (!this.road) return this.stop;
    const { plan, side } = this.road;
    const { x, y } = this.player;
    return side + Math.max(0, Math.min(1, ((x - 500) * plan.dx + (y - (plan.dy > 0 ? 500 : 880)) * plan.dy) / plan.long));
  }

  /** What there is to look at. */
  get focus(): { x: number; y: number } {
    if (this.core) return this.core;
    if (this.king.here) return this.king;
    return this.scene === "title" ? { x: 500, y: WORDMARK.eyeY } : this.backdrop.sunAt;
  }

  /** What is shut on this stretch of road, if anything is. */
  get lock(): Lock | null {
    return this.road ? (this.road.plan.locks[this.road.leg] ?? null) : null;
  }

  get unlocked(): boolean {
    const { lock } = this;
    return !!lock?.opens && this.arena.opened.has(lock.opens);
  }

  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.backdrop.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  // --- the frame ---------------------------------------------------------------------------------------------

  /** Returns how far between ticks the picture should be drawn. */
  advance(dt: number): number {
    this.input.poll();
    if (this.paused) return 1;
    // Shaking settles in real time, so it is still moving while a blow holds the world.
    this.fx.settle(dt);
    return this.clock.advance(dt, () => this.tick());
  }

  tick(): void {
    this.time += DT;
    this.duel.snapped += DT;
    this.wind.update(DT);
    if (this.scene === "fight" || this.scene === "road") this.run.time += DT;
    this.input.tick();
    this.show?.next();
    this.arena.update(DT);
    for (const b of this.arena.landed) {
      this.fx.shake(b.w > 100 ? 5 : 3, 0, 1);
      this.dust(b.x, b.y + b.h / 2, 4);
      audio.land(b.w > 100 ? 1 : 0.5);
    }
    this.player.update(DT);
    if (this.player.dashing && !this.player.dead) {
      const { x, y, sx, sy } = this.player;
      this.fx.ghosts.push({ x, y, sx, sy, life: 1 });
    }
    this.king.update(DT);

    for (const s of this.shots) stepShot(this, s, DT);
    this.shots = this.shots.filter((s) => s.alive);
    this.court.update();
    this.hazards.update(DT);
    this.solids.update(DT);
    this.freed.update(DT);
    this.companions.update(DT);
    if (this.scene === "fight") this.court.muster();
    if (this.scene === "fight" || this.scene === "road") contacts(this);
    if (this.road) this.travel(this.road);
    this.workshop.update(DT);
    this.transformation.update(DT);
    this.cam.update();
    this.afterCam();
    this.lights.update();
    this.core?.update(this);
    this.fx.update(DT);

    this.melody.update();
    if (this.scene === "fight") this.duel.update();
    this.instruments.update();
    this.bounds.update(this.scene);
    this.backdrop.update();
    this.speech.update();
    if (this.scene === "title") this.sleeper.update();
    for (const s of this.fx.streaks) {
      if (this.player.dashing) {
        s.x1 = this.player.x;
        s.y1 = this.player.y;
        s.life = 1;
      }
    }
  }

  // --- the melody ----------------------------------------------------------------------------------------------

  // --- the fight ---------------------------------------------------------------------------------------------------

  // --- the way round ----------------------------------------------------------------------------------------------------

  /** Open the frame on one side, and put a road there. */
  lay(side: number): void {
    const path = ROADS[side];
    const { long } = path;
    // The sheets of the scenery only come round again every four thousand. No corner has any that go by, so
    // that is where to begin again from nothing.
    if (side < 3) this.cam.gone.x = this.cam.gone.y = 0;
    this.hazards.set(path.hazards ?? []);
    const act = side < 2 ? FIGHTS[this.fight] : null;
    this.arena.pave(path, act?.layout ?? OPEN_FLOOR, act ? rack(act.wards[0], act.mood) : []);
    // A floor of paper isn't for breaking. Not by you.
    this.arena.slabs
      .filter((s) => s.id === "drum")
      .forEach((s, i) => {
        if (path.drums?.[i].paper) Object.assign(s, { id: "sheet", hits: 0 });
      });
    this.shedMarks = tally(path).shed;
    this.workshop.clear();
    if (side === 3) this.arena.stand(WORDMARK.letters, -long, "next");
    if (side === 3) this.freed.gather();
    this.road = { plan: path, side, leg: 0 };
    this.bounds.along(path, side < 2);
    this.shedN = this.slips = 0;
    this.melody.chain = this.melody.blaze = this.shield.open = this.shield.solid = 0;
    this.melody.start(path.locks[0].ward, path.mood);
    audio.enter(path.mood);
    this.melody.updateBand();
  }

  private travel(r: Journey): void {
    const { plan, side } = r;
    const { player: p } = this;
    const ahead = (q: { x: number; y: number }) => (q.x - p.x) * plan.dx + (q.y - p.y) * plan.dy;
    if (this.scene === "road") {
      const rest = plan.rests[r.leg];
      if (rest && (p.ground?.id === `rest${r.leg}` || ahead(rest) < -240)) this.reach(r);
      for (const s of plan.streams ?? []) {
        const t = this.arena.t + s.ph;
        if (s.leg === r.leg && ahead(s) > 230 && Math.floor(t / s.every) !== Math.floor((t - DT) / s.every)) this.drop(s, 0);
      }
    }
    // Nothing he throws gets as far as a ledge. You can stand there and watch how they come.
    const home = plan.rests[r.leg - 1];
    if (home && plan.dx)
      for (const s of this.shots) {
        if (s.kind !== "orb" || (s.x - home.x) * plan.dx > home.w / 2 + 50) continue;
        s.alive = false;
        this.fx.burst(s.x, s.y, 3, RED, 160);
      }
    if (side === 0 && r.leg > 0) {
      // The thorns come up after you.
      const { bounds: b } = this;
      b.bed = Math.max(plan.rests[r.leg - 1].y + 190, Math.min(b.bed, this.cam.y + SIZE + 40) - 700 * DT);
    }
    if (side === 2) this.tumble(plan);

    const { x, y } = p;
    const there = [y < FLOOR - 30 - plan.long, x > plan.long + L + 36, !!p.ground && y > plan.long + 800, x < 760 - plan.long][side];
    if (there && !p.dead) this.arrive(r);
  }

  private drop(s: { x: number; y: number; vx: number; vy: number }, age: number): void {
    const v = Math.hypot(s.vx, s.vy);
    this.shots.push({ ...orb(s.x + s.vx * age, s.y + s.vy * age, Math.atan2(s.vy, s.vx), v), r: 15, age: 1 });
  }

  /** Whatever hangs or falls along this stretch, as if it had always been there. */
  private stock(r: Journey): void {
    this.shots.length = 0;
    for (const s of r.plan.streams ?? []) {
      if (s.leg !== r.leg) continue;
      const since = (this.arena.t + s.ph) % s.every;
      const home = r.plan.rests[r.leg - 1];
      const far = Math.abs(s.vx ? (s.x - home.x - home.w / 2 - 50) / s.vx : (home.y - s.y) / s.vy);
      for (let t = since; t < far; t += s.every) this.drop(s, t);
    }
    r.plan.shed?.slice(0, this.shedN).forEach((q, i) => this.shots.push({ ...point(q.x, q.y, 0, 0, i, "loose"), age: 0.2 }));
  }

  /** A ledge. Breathe. */
  private reach(r: Journey): void {
    const { player: p } = this;
    const rest = r.plan.rests[r.leg];
    this.deathsHere = this.slips = 0;
    // It is possible to go straight past a ledge before it has appeared. You will want it there if you fall.
    const { opens } = r.plan.locks[r.leg];
    if (opens && !this.arena.opened.has(opens)) this.arena.open(opens);
    r.leg++;
    // What is behind you is only something to be confused by.
    this.arena.leave((b) => (b.x - rest.x) * r.plan.dx + (b.y - rest.y) * r.plan.dy < -40);
    if (r.plan.streams?.some((s) => s.leg === r.leg)) this.stock(r);
    this.backdrop.change(r.plan.themes[r.leg] ?? this.backdrop.theme, rest.x, rest.y);
    if (this.lock) this.melody.start(this.lock.ward, r.plan.mood);
    this.fx.ring(rest.x, rest.y, 20, 200, this.backdrop.theme.text, 5, 0.5);
    if (p.heal()) audio.heal();
    else audio.tick();
    const line = (save.wins ? ROAD_AGAIN : ON_THE_ROAD)[r.side];
    if (line?.ledge === r.leg) this.speech.say(line.text, 2.3, 38, 88);
  }

  /** He falls ahead of you, and comes apart as he goes. */
  private tumble(path: RoadPlan): void {
    const { king, player: p, fx } = this;
    if (!king.here) return;
    king.free = false;
    king.awe = 1;
    king.vx = (500 + Math.sin(this.time * 2.3) * 150 - king.x) * 3;
    king.vy = Math.max(0, Math.min(1000, (p.y + 400 - king.y) * 6));
    king.spinV = 2.2;
    const shed = path.shed ?? [];
    const next = shed[this.shedN];
    if (next && king.y > next.y - 30) {
      const { x, y, a } = this.transformation.peel(king, this.shedN + 1);
      this.shots.push({ ...point(next.x, next.y, a, 0, this.shedN, "loose") });
      // One layer after another, and under each of them all the ones he was before.
      const layer = SHED[this.shedN + 1];
      fx.burst(x, y, 6, LAYER[layer], 260, a);
      for (let i = 0; i < 4; i++) fx.chunk(x, y, a + (i - 1.5) * 0.5, 240, 26, 14, LAYER[layer]);
      fx.ring(next.x, next.y, 60, 20, RED, 5, 0.3);
      audio.shed(this.shedN);
      if (layer === "card") audio.tape(king.x - this.cam.x);
      else if (layer === "tin") audio.tin(king.x - this.cam.x);
      else audio.glass(this.shedN);
      this.shedN++;
    } else if (!next) uncover(this, king.x, king.y);
  }

  /** How fast anything can fall here. On the way down there is time to look around. */
  get falling(): number {
    return this.road?.side === 2 ? 520 : PLAYER.maxFall;
  }

  private arrive(r: Journey): void {
    const { dx, dy, long } = r.plan;
    this.heave(-dx * long, -dy * long);
    this.road = null;
    this.stop = r.side + 1;
    this.littered = true;
    this.bounds.corner(r.side < 2);
    this.shots.length = 0;
    this.workshop.clear();
    if (r.side < 2) {
      this.go("turn");
      this.show = corner(this);
    } else if (r.side === 2) {
      this.go("ending");
      this.show = ending(this);
    } else this.show = asleep(this);
  }

  /** Corners are all the same place. It is the rest of the world that moves. */
  private heave(dx: number, dy: number): void {
    const { player, king, core, fx, cam } = this;
    for (const o of [player, core]) {
      if (!o) continue;
      o.x += dx;
      o.px += dx;
      o.y += dy;
      o.py += dy;
    }
    for (const o of [...fx.shards, ...fx.rings, ...fx.ghosts, ...fx.scraps]) {
      o.x += dx;
      o.y += dy;
    }
    fx.streaks.length = 0;
    for (const o of [
      cam,
      king,
      this.arena,
      this.wind,
      this.hazards,
      this.freed,
      this.companions,
      this.shield,
      this.workshop,
      this.instruments,
    ])
      o.shift(dx, dy);
  }

  private afterCam(): void {
    const { cam, road } = this;
    if (road || !this.littered) return;
    if (Math.hypot(cam.x, cam.y) < 0.6) {
      cam.x = cam.y = 0;
      this.littered = false;
      this.arena.sweep();
      this.hazards.set(FIGHTS[this.fight]?.hazards ?? []);
    }
  }

  // --- scenes ---------------------------------------------------------------------------------------------------------

  toTitle(): void {
    this.setPaused(false);
    this.show = null;
    this.reset();
    this.backdrop.set(THEMES.light);
    this.arena.morph(OPEN_FLOOR, true);
    this.arena.spell(WORDMARK.letters);
    this.backdrop.sun = SUN.near;
    this.player.place(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
    this.player.edges = [true, true, true, true];
    this.sleeper.clear();
    if (save.wins) this.companions.carton.stand(884, 58, false);
    audio.enter("title");
    this.go("title");
  }

  private reset(): void {
    this.arena.clear();
    this.shots.length = 0;
    this.fx.clear();
    this.lights.clear();
    for (const o of [
      this.wind,
      this.hazards,
      this.solids,
      this.freed,
      this.companions,
      this.shield,
      this.workshop,
      this.transformation,
      this.instruments,
      this.melody,
      this.duel,
      this.court,
      this.backdrop,
      this.speech,
      this.cam,
    ])
      o.clear();
    this.run = new Run();
    this.king.quiet();
    this.king.here = this.king.live = false;
    this.core = null;
    this.gaze = null;
    this.road = null;
    this.littered = false;
    this.bounds.corner(true);
    this.bounds.rise = 0;
    this.fight = this.stop = this.kept = this.shedN = 0;
    this.melody.start(EIGHT, "title", true);
    this.deathsHere = 0;
    this.shutter = 0;
    this.clock.reset();
    this.result = null;
    audio.setChain(0);
  }

  /** The eye is struck, and he wakes up. Every time. */
  begin(): void {
    if (this.scene !== "title" && this.scene !== "done") return;
    const { companions } = this;
    // The first time, asleep in the O. After that, wherever he has got to.
    let bed: [number, number] = [500, WORDMARK.eyeY];
    if (this.scene === "done") {
      if (this.player.tucked) this.climbOut();
      const { x, y, face } = this.player;
      const { x: at, size } = companions.carton;
      bed = companions.carton.mouth;
      this.reset();
      this.arena.morph(OPEN_FLOOR, true);
      this.arena.stand(WORDMARK.letters, 0, "here");
      this.player.place(x, y);
      this.player.face = face;
      this.player.edges = [true, true, true, true];
      this.backdrop.set(THEMES.light);
      companions.carton.stand(at, size, false);
    }
    companions.take();
    this.show = intro(this, ...bed);
    this.go("intro");
  }

  /** You have thought of something else to do. He will keep your place. */
  climbOut(): void {
    const { player: p } = this;
    const { carton: box } = this.companions;
    box.you.in = false;
    box.him.to = 0;
    box.jog(-3);
    p.place(...box.mouth);
    p.vy = -PLAYER.jump * 0.8;
    p.vx = 260 * (p.face = this.input.x || 1);
    p.squash(0.75, 1.3);
    audio.jump(false);
    this.dust(box.x, FLOOR - 90, 4);
  }

  /** Some of the letters have been struck. */
  knock(letters: readonly Bell[]): void {
    const { scene, sleeper } = this;
    if (scene === "title") sleeper.nudge();
    const awake = scene === "done" || (scene === "title" && sleeper.stir > 0.6);
    if (awake && letters.some((b) => b.letter === "O")) this.begin();
  }

  /** The last word has been said. */
  finish(): void {
    this.result = this.run.finish();
    audio.enter("title");
    this.go("done");
  }

  /** An edge has gone. In a fight you go on without it; on the road you go back to the last ledge. */
  playerHurt(): void {
    const { player: p } = this;
    if (this.scene === "road") this.slip();
    else if (this.scene === "fight" && p.edgeCount === 0) this.fall();
  }

  /** On the road a mistake costs you the last few seconds and nothing else. */
  private slip(): void {
    this.slips++;
    this.shatter(true);
    this.show = this.putBack();
    this.go("dead");
  }

  /** Quickly. Nobody learns anything from waiting. */
  private *putBack(): Script {
    const { player: p, cam } = this;
    const r = this.road!;
    yield* wait(0.24);
    yield* this.shut(true);
    const at = r.leg ? r.plan.rests[r.leg - 1] : r.plan.from;
    p.place(at.x, r.leg ? at.y - 21 : at.y);
    p.invuln = 0.5;
    cam.foot = p.y;
    this.arena.rewind();
    this.hazards.rewind();
    this.arena.settle();
    // What you broke on the way down stays broken.
    if (!this.unlocked && r.side !== 2) this.melody.lit = [];
    this.fx.clear();
    this.lights.clear();
    this.stock(r);
    cam.jump();
    this.go("road");
    yield* this.shut(false);
  }

  private *shut(closing: boolean): Script {
    const s = this.road ? 0.14 : 0.36;
    for (let t = 0; t < s; t += DT) {
      this.shutter = closing ? t / s : 1 - t / s;
      yield;
    }
    this.shutter = closing ? 1 : 0;
  }

  /** The square comes apart into its four edges. */
  private shatter(quick = false): void {
    const { player: p, fx } = this;
    p.dead = true;
    this.run.falls++;
    this.deathsHere++;
    this.melody.land();
    audio.shatter();
    this.clock.freeze(quick ? 0.09 : 0.26);
    if (!quick) this.clock.slow(0.35, 0.3);
    fx.shake(quick ? 8 : 14);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU - Math.PI / 2;
      fx.shards.push({
        x: p.x + Math.cos(a) * 18,
        y: p.y + Math.sin(a) * 18,
        vx: Math.cos(a) * 210,
        vy: Math.sin(a) * 210 - 160,
        a: a + Math.PI / 2,
        va: (Math.random() - 0.5) * 9,
        len: 38,
        wide: 7,
        g: 1000,
        life: 1.1,
        max: 1.1,
        color: this.backdrop.theme.player,
      });
    }
    fx.burst(p.x, p.y, 16, this.backdrop.theme.player, 420);
  }

  private fall(): void {
    const { king } = this;
    this.shatter();
    king.quiet();
    king.live = false;
    king.gloat = 1.1;
    audio.still();
    this.show = this.retry();
    this.go("dead");
  }

  /** No menu, no score screen: the shutters fall, and you are back at the start of the phrase. */
  private *retry(): Script {
    const { king, player, arena } = this;
    const { layout, corner, mood } = FIGHTS[this.fight];
    yield* wait(0.65);
    yield* this.shut(true);
    this.shots.length = this.court.minions.length = 0;
    this.solids.clear();
    this.fx.clear();
    this.lights.clear();
    this.shield.nth = 0;
    arena.morph(layout, true);
    arena.hang(rack(this.shield.ward, mood), true);
    player.place(layout.start.x, layout.start.y);
    player.edges = [true, true, true, true];
    player.invuln = 1.2;
    king.setFight(this.fight, Math.max(MERCY_FLOOR, 1 - this.deathsHere * MERCY_STEP));
    king.x = king.px = 500;
    king.y = king.py = 300;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 400;
    king.s = 1;
    // Each fall leaves one more bell already rung.
    this.kept = Math.min(MERCY_NOTES, this.deathsHere - 1);
    this.shield.open = this.shield.solid = 0;
    this.speech.word = null;
    if (this.deathsHere % 3 === 1) this.speech.say(nextOf(`fall${corner}`, AFTER_FALL[corner]), 2.1, 46);
    yield* wait(0.1);
    yield* this.shut(false);
    this.duel.engage(2.5);
  }

  /** Jump to the start of an act. For testing. */
  debugFight(i: number): void {
    const act = FIGHTS[i];
    this.reset();
    this.fight = i;
    this.stop = act.corner;
    this.bounds.rise = 1;
    this.melody.start(this.shield.ward, act.mood, true);
    this.backdrop.set(act.theme);
    this.arena.morph(act.layout, true);
    this.arena.hang(rack(this.shield.ward, act.mood), true);
    this.player.place(act.layout.start.x, act.layout.start.y);
    this.player.edges = [true, true, true, true];
    const { king } = this;
    king.setFight(i, 1);
    king.here = true;
    king.x = king.px = 500;
    king.y = king.py = 330;
    king.vx = king.vy = 0;
    king.s = 1;
    this.backdrop.sun = PHASES[act.corner].sun;
    this.show = null;
    this.duel.engage(1);
  }

  /** Jump on to one of the roads, at one of its ledges. For testing. */
  debugRoad(side: number, leg = 0): void {
    const before = [0, 2, 5][side];
    this.debugFight(before);
    const { king, player: p } = this;
    king.live = false;
    king.quiet();
    this.fight = before + 1;
    if (side === 2) {
      this.transformation.peel(king, 0);
      this.arena.clear();
    }
    this.lay(side);
    const r = this.road!;
    this.backdrop.set(r.plan.themes[0]);
    this.show = null;
    this.go("road");
    p.place(r.plan.from.x, r.plan.from.y);
    for (let i = 0; i < leg; i++) {
      const { opens } = r.plan.locks[i];
      if (opens) this.arena.open(opens);
      this.reach(r);
    }
    this.arena.settle();
    if (leg) p.place(r.plan.rests[leg - 1].x, r.plan.rests[leg - 1].y - 21);
    if (side === 2 && leg) {
      // He is always just below you, and what he has already lost stays where he lost it.
      king.x = king.px = 500;
      king.y = king.py = p.y + 300;
      for (const q of r.plan.shed ?? []) if (q.y < king.y) this.transformation.peel(king, ++this.shedN);
      this.stock(r);
    }
    if (side < 2) this.workshop.settle();
    p.invuln = 0.5;
    this.cam.jump();
  }

  destroy(): void {
    this.input.destroy();
  }
}
