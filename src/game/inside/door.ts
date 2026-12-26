import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { FLOOR, PLAYER } from "@/game/tuning";
import { leap } from "./bosses/moves";
import { progress } from "./progress";

/**
 * The carton on the title, once there is somebody who has seen what it is. There is a light in it, and somebody else has got
 * there first. Get in and it goes a great deal farther down than it ought to.
 */
export class Door {
  /** How much light there is coming out of it. */
  light = 0;
  /** He has gone: the bottom went from under him while you were looking. */
  private gone = false;
  /** You are on your way in, and nothing of the first game is any business of yours. */
  going = false;
  private t = 0;
  private doing: Script | null = null;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.light = this.t = 0;
    this.gone = this.going = false;
    this.g.companions.carton.yours = false;
    this.doing = null;
  }

  /** On the title, where it stands. */
  ready(): void {
    const { carton } = this.g.companions;
    this.clear();
    carton.stand(846, 96, false);
    this.gone = !progress.fresh;
    carton.deep = this.gone ? 1 : 0;
    this.light = 0.25;
    if (progress.now.out) {
      // It is the one that you were, and he lives there.
      carton.yours = true;
      Object.assign(carton.him, { in: true, x: 0, to: 0, up: 0.85, want: 0.85 });
      this.doing = this.home();
      return;
    }
    if (this.gone) return;
    Object.assign(carton.him, { in: true, x: 0, to: 0, up: 0, want: 0 });
    this.doing = this.peep();
  }

  get here(): boolean {
    return this.g.scene === "title" && this.g.companions.carton.here;
  }

  update(): void {
    if (!this.here) return;
    const { g } = this;
    const { carton } = g.companions;
    const { player: p } = g;
    this.t += DT;
    this.doing?.next();
    const want = this.gone ? 1 : 0.35;
    this.light += (want - this.light) * (1 - Math.exp(-3 * DT));
    carton.cover = this.gone ? -0.3 : 0.62;
    if (this.gone) carton.deep += (1 - carton.deep) * (1 - Math.exp(-5 * DT));
    const [x, y] = carton.mouth;
    const over = Math.abs(p.x - x) < carton.size * 0.5;
    // In at the top. Or having hit it, which is what you would do with anything else here.
    if (over && p.vy > 0 && p.y > y - 14 && p.y < y + 60) this.enter();
    else if (over && p.y > y + 40 && p.ground) p.x = x + Math.sign(p.x - x || -1) * carton.size * 0.5;
  }

  /** The blade has been swung, here. */
  knock(x0: number, x1: number, y1: number): boolean {
    if (!this.here) return false;
    const { x, size } = this.g.companions.carton;
    if (x1 < x - size * 0.5 || x0 > x + size * 0.6 || y1 < FLOOR - size) return false;
    this.enter();
    return true;
  }

  /** Up, a look round, and down again. And then he sees you coming. */
  private *peep(): Script {
    const { g } = this;
    const { him } = g.companions.carton;
    const { carton } = g.companions;
    const near = () => Math.abs(g.player.x - carton.x) < 330 && g.player.ground;
    yield* wait(1.4);
    for (let i = 0; !near(); i++) {
      him.want = 0.85;
      him.lookX = i % 2 ? -0.9 : 0.7;
      him.lookY = -0.2;
      for (let t = 0; t < 1.1 && !near(); t += DT) yield;
      him.lookX *= -1;
      for (let t = 0; t < 0.9 && !near(); t += DT) yield;
      if (near()) break;
      him.want = 0;
      for (let t = 0; t < 2.2 && !near(); t += DT) yield;
    }
    him.want = 1;
    him.lookX = Math.sign(g.player.x - carton.x);
    him.lookY = 0;
    yield* wait(0.45);
    carton.jog(3);
    him.v = 5;
    yield* wait(0.42);
    him.lookY = 1;
    him.lookX = 0;
    him.blink = 0;
    carton.jog(-4);
    audio.inside.land(carton.x, 0.4);
    yield* wait(0.3);
    // Down, and down, and down.
    him.want = -3;
    him.v = -14;
    this.gone = true;
    audio.paper.unfold(5, carton.x);
    yield* wait(0.6);
    him.in = false;
  }

  /** Looking out, at you or at nothing much, and glad when you come near. */
  private *home(): Script {
    const { g } = this;
    const { him } = g.companions.carton;
    for (let was = false, t = 0; ; t += DT) {
      const far = g.player.x - g.companions.carton.x;
      const near = Math.abs(far) < 330;
      him.lookX = near ? Math.max(-1, Math.min(1, far / 200)) : Math.sin(t * 0.5);
      if (near && !was) him.v = 6;
      was = near;
      yield;
    }
  }

  /** In you go. */
  enter(): void {
    const { g } = this;
    g.play("intro", this.fall());
  }

  private *fall(): Script {
    const { g } = this;
    const { player: p, companions, falls } = g;
    const { carton } = companions;
    this.gone = this.going = true;
    this.doing = null;
    // Whoever is in it goes first.
    Object.assign(carton.him, { want: -3, v: -14 });
    p.vx = p.vy = 0;
    p.ground = null;
    p.invuln = 9;
    const [x, y] = carton.mouth;
    if (Math.abs(p.x - x) > 20 || p.y > y) {
      p.pose.squash(1.2, 0.75);
      audio.player.jump(true);
      yield* leap(p, x, y - 10, 0.4, 110);
    }
    carton.him.in = false;
    carton.receive(carton.you);
    Object.assign(carton.you, { x: 0, to: 0, up: 0.2, want: 0.55, lookY: 0 });
    p.away = true;
    audio.story.thud();
    g.dust(x, FLOOR, 6);
    // Two eyes over the rim, and a look down.
    yield* wait(0.3);
    carton.you.lookY = 1;
    yield* wait(0.35);
    carton.you.want = -3;
    carton.you.v = -12;
    audio.inside.through(true);
    audio.band.still();
    yield* wait(0.25);
    carton.you.in = false;
    carton.cover = 1;
    yield* wait(0.45);
    audio.inside.land(x, 0.7);
    carton.jog(4);
    g.fx.shake(5, 0, 1);
    yield* wait(0.35);
    yield* falls.shut(true, 0.4);
    this.go();
  }

  /** Straight to wherever you had got to. */
  go(): void {
    const { g } = this;
    const { room, at, out } = progress.now;
    // The end of it is still to come.
    if (progress.has("lid") && !out) {
      g.inside.out.again();
      return;
    }
    g.reset();
    g.inside.arrive(room ?? "bottom", room === "bottom" ? "again" : undefined, room === "bottom" ? null : at);
    g.falls.shutter = 0;
    g.player.vy = PLAYER.maxFall * 0.6;
  }
}
