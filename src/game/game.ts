import { Dice } from "@/engine/dice";
import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import { Court } from "@/game/court/court";
import { stepShot, type Shot } from "@/game/court/shots";
import { Solids } from "@/game/court/solids/solids";
import { King } from "@/game/king/king";
import { Shield } from "@/game/king/shield";
import { Transformation } from "@/game/king/transformation";
import { Workshop } from "@/game/king/workshop";
import { Inside } from "@/game/inside/inside";
import { progress } from "@/game/inside/progress";
import { Input } from "@/game/player/input";
import { Player } from "@/game/player/player";
import { climbOut } from "@/game/story/carton";
import { Companions } from "@/game/story/companions";
import { Core } from "@/game/story/core";
import { Freed } from "@/game/story/freed/freed";
import { intro } from "@/game/story/scenes/opening";
import { Sleeper } from "@/game/story/sleeper";
import { WORDMARK } from "@/game/story/wordmark";
import { Arena } from "@/game/world/arena";
import type { Bell } from "@/game/world/bells/bell";
import { FIGHTS } from "@/game/world/fights";
import { OPEN_FLOOR } from "@/game/world/ground";
import { Hazards } from "@/game/world/hazards/hazards";
import { EIGHT } from "@/game/world/wards";
import { Wind } from "@/game/world/wind";
import { Backdrop } from "./backdrop";
import { Instruments } from "./bells/instruments";
import { Lights } from "./bells/lights";
import { Melody } from "./bells/melody";
import { Tune } from "./bells/tune";
import { Bounds } from "./bounds";
import { Camera } from "./camera";
import { Clock } from "./clock";
import { contacts } from "./contacts";
import { Duel } from "./duel";
import { Falls } from "./falls";
import { Fx } from "./fx";
import { keep, resume, tally } from "./kept";
import { THEMES } from "./palette";
import type { Road } from "./road";
import { Run, type Result } from "./run";
import { catchUp, save } from "./save";
import { Speech } from "./speech";
import { SUN } from "./tuning";

/** `turn` is everything between a phrase and whatever comes after it: he is talking, you can't be hurt. */
export type Scene = "title" | "intro" | "fight" | "turn" | "road" | "dead" | "ending" | "home" | "done" | InTheBox;
/** Getting about in there, and fighting somebody. `turn` and `dead` are the same as they are outside. */
type InTheBox = "inside" | "bout";

/**
 * The whole of it: every part, the order they go in, and which scene it is. Each part keeps its own state and does its
 * own work; they find one another through here. The page starts one of these, and art/draw.ts draws whatever it finds.
 */
export class Game {
  // What everything else stands on.
  readonly input = new Input();
  readonly clock = new Clock();
  /** What is up to chance and matters. What doesn't matter uses Math.random. */
  readonly dice = new Dice(1);
  readonly fx = new Fx();
  readonly cam = new Camera(this);
  readonly bounds = new Bounds();
  readonly backdrop = new Backdrop(this);
  readonly speech = new Speech(this);

  // Ringing things.
  readonly melody = new Melody(this);
  readonly tune = new Tune(this);
  readonly lights = new Lights(this);
  readonly instruments = new Instruments(this);

  // The place.
  readonly arena = new Arena();
  /** Everything that hangs is moved by this. */
  readonly wind = new Wind();
  readonly hazards = new Hazards(this);

  // Everybody in it.
  readonly player = new Player(this);
  readonly falls = new Falls(this);
  readonly king = new King(this);
  readonly shield = new Shield(this);
  readonly duel = new Duel(this);
  /** What he is up to on the road, and what he does it with. */
  readonly workshop = new Workshop(this);
  /** What he looks like while he is turning into something else. */
  readonly transformation = new Transformation();
  readonly court = new Court(this);
  readonly solids = new Solids(this);
  /** Whatever he has thrown that is still about. */
  shots: Shot[] = [];
  readonly freed = new Freed(this);
  readonly companions = new Companions(this);
  readonly sleeper = new Sleeper(this);
  /** Everything after the first game. While it is on, it has the tick to itself. */
  readonly inside = new Inside(this);
  /** The king with everything taken off him. */
  core: Core | null = null;

  // How far you have got.
  scene: Scene = "title";
  /** Which fight we are in, or on the way to: an index into FIGHTS. */
  fight = 0;
  /** The corner we are at, or the one we left. 0 to 3. */
  stop = 0;
  /** The way to the next, if we are on it. */
  road: Road | null = null;
  /** The road is still lying about, just out of the window. */
  littered = false;
  run = new Run();
  /** How the run went, once it is over. */
  result: Result | null = null;
  /** Written down already, the last words having been said. */
  won: Result | null = null;
  /** This run is the one that is kept. */
  inRun = false;

  /** Seconds since the page was opened, not counting pauses. */
  time = 0;
  paused = false;
  /** When both of them are looking at the same thing. */
  gaze: { x: number; y: number } | null = null;
  /** What is being acted out, a tick at a time. */
  private show: Script | null = null;
  private readonly listeners = new Set<() => void>();
  /** The QA harness drives the clock itself. */
  manual = false;
  /** Draw it again now. The loop puts this here. */
  redraw: () => void = () => {};

  constructor() {
    this.toTitle();
  }

  /** The same fight again. What happens is decided by these dice; what it is dressed up in, by Math.random. */
  reseed(n: number): void {
    this.dice.reseed(n);
  }

  /** Be told when the scene changes, or it is paused. */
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

  /** Only what it is called. */
  go(scene: Scene): void {
    this.scene = scene;
    keep(this);
    this.tell();
  }

  setPaused(p: boolean): void {
    if (this.paused === p) return;
    this.paused = p;
    this.input.clear();
    this.input.enabled = !p;
    if (!p) this.input.resume();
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
    return this.road ? this.road.side + this.road.along : this.stop;
  }

  /** What there is to look at. */
  get focus(): { x: number; y: number } {
    if (this.core) return this.core;
    if (this.king.here) return this.king;
    return this.scene === "title" ? { x: 500, y: WORDMARK.eyeY } : this.backdrop.sunAt;
  }

  /** Knocked off whatever the ground is made of. */
  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.backdrop.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  /** Returns how far between ticks the picture should be drawn. */
  advance(dt: number): number {
    this.input.poll();
    if (this.paused) return 1;
    // Shaking settles in real time, so it is still moving while a blow holds the world.
    this.fx.settle(dt);
    return this.clock.advance(dt, () => this.tick());
  }

  /** A sixtieth of a second. The order matters: who moves before whom decides who hits whom. */
  tick(): void {
    this.time += DT;
    this.duel.snapped += DT;
    this.wind.update(DT);
    if (this.scene === "fight" || this.scene === "road") this.run.time += DT;
    this.input.tick();
    this.show?.next();
    if (this.inside.on) {
      this.inside.tick();
      return;
    }
    this.arena.update(DT);
    for (const b of this.arena.landed) {
      this.fx.shake(b.w > 100 ? 5 : 3, 0, 1);
      this.dust(b.x, b.y + b.h / 2, 4);
      audio.player.land(b.w > 100 ? 1 : 0.5);
    }
    this.player.update(DT);
    if (this.player.dashing && !this.player.dead) {
      const { x, y } = this.player;
      const { sx, sy } = this.player.pose;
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
    this.road?.update();
    this.workshop.update(DT);
    this.transformation.update(DT);
    this.cam.update();
    this.tidy();
    this.lights.update();
    this.core?.update(this);
    this.fx.update(DT);

    this.melody.update();
    if (this.scene === "fight") this.duel.update();
    this.instruments.update();
    this.bounds.update(this.scene);
    this.backdrop.update();
    this.speech.update();
    if (this.scene === "title") {
      this.sleeper.update();
      this.inside.door.update();
    }
    this.inside.out.update();
    // A dash draws its line behind you for as long as it lasts.
    const { x, y, dashing } = this.player;
    if (dashing) for (const s of this.fx.streaks) Object.assign(s, { x1: x, y1: y, life: 1 });
  }

  /** Corners are all the same place. It is the rest of the world that moves. */
  shift(dx: number, dy: number): void {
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

  /** What is left of the road goes, once it is out of the window. */
  private tidy(): void {
    const { cam } = this;
    if (this.road || !this.littered || Math.hypot(cam.x, cam.y) >= 0.6) return;
    cam.x = cam.y = 0;
    this.littered = false;
    this.arena.sweep();
    this.hazards.set(FIGHTS[this.fight]?.hazards ?? []);
  }

  /** Woken by hand, to do the first of it over again. */
  private again = false;

  /** The word, with an eye in it. */
  toTitle(): void {
    tally(this);
    this.setPaused(false);
    this.reset();
    this.backdrop.set(THEMES.light);
    this.arena.morph(OPEN_FLOOR, true);
    this.arena.spell(WORDMARK.letters);
    this.backdrop.sun = SUN.near;
    this.player.renew(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
    if (save.wins) this.inside.door.ready();
    audio.band.enter("title");
    this.go("title");
  }

  /** As if nothing had happened yet. */
  reset(): void {
    this.show = null;
    this.shots.length = 0;
    for (const o of [
      this.arena,
      this.fx,
      this.lights,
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
      this.falls,
      this.sleeper,
      this.clock,
      this.inside,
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
    this.fight = this.stop = 0;
    this.melody.start(EIGHT, "title", true);
    this.result = this.won = null;
    this.inRun = false;
    audio.band.setChain(0);
  }

  /** The eye is struck, and he wakes up. Every time. */
  begin(): void {
    if (this.scene !== "title" && this.scene !== "done") return;
    if (this.result?.inside) {
      this.toTitle();
      return;
    }
    // Where you left off, if you did.
    if (this.scene === "title") catchUp();
    if (this.scene === "title" && save.kept) {
      resume(this, save.kept);
      return;
    }
    // Once you have been all the way round, there is only one way left to go. The O still goes round again.
    if (this.scene === "title" && save.wins && !this.again) {
      this.inside.door.enter();
      return;
    }
    this.again = false;
    const { companions } = this;
    // The first time, asleep in the O. After that, wherever he has got to.
    let bed: [number, number] = [500, WORDMARK.eyeY];
    if (this.scene === "done") {
      if (this.player.tucked) climbOut(this);
      const { x, y, face } = this.player;
      const { x: at, size } = companions.carton;
      bed = companions.carton.mouth;
      this.reset();
      this.arena.morph(OPEN_FLOOR, true);
      this.arena.stand(WORDMARK.letters, 0, "here");
      this.player.renew(x, y);
      this.player.face = face;
      this.backdrop.set(THEMES.light);
      companions.carton.stand(at, size, false);
    }
    companions.take();
    this.play("intro", intro(this, ...bed));
  }

  /** Some of the letters have been struck. */
  knock(letters: readonly Bell[]): void {
    const { scene, sleeper } = this;
    if (scene === "title") sleeper.nudge();
    const awake = scene === "done" || (scene === "title" && sleeper.stir > 0.6);
    if (!awake || !letters.some((b) => b.letter === "O")) return;
    this.again = true;
    this.begin();
    this.again = false;
  }

  /** The last word has been said. */
  finish(): void {
    // The notes are the only thing that can have gone up since it was written down.
    this.result = this.won ? { ...this.won, notes: this.run.notes } : this.run.finish();
    audio.band.enter("title");
    this.go("done");
  }

  /** The page may be going. Count what has happened since the start of this fight or road. */
  tally(): void {
    tally(this);
    if (this.inside.on) progress.write();
  }

  destroy(): void {
    this.input.destroy();
  }
}
