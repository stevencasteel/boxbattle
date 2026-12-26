import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { MERCY_FLOOR, MERCY_STEP, BOUT } from "@/game/tuning";
import type { Boss } from "./bosses/boss";
import { FACES } from "./faces";
import type { Inside } from "./inside";
import { progress } from "./progress";

/** A fight inside the box: how it begins, what a blow does, how it is begun again, and how it ends. */
export class Bout {
  boss: Boss | null = null;
  /** How many times you have fallen in this one. */
  falls = 0;
  /** And how many times you have gone through. */
  through = 0;
  /** What there is to do once it is won, if it isn't one of the ordinary ones. */
  then: (() => void) | null = null;

  constructor(
    private readonly g: Game,
    private readonly inside: Inside
  ) {}

  clear(): void {
    this.boss = this.then = null;
    this.falls = this.through = 0;
  }

  /** They come in, and are announced. Not the second time. */
  begin(boss: Boss): Script {
    this.boss = boss;
    this.falls = 0;
    boss.begin(1);
    const coming = boss.enter();
    // As far as being out of sight.
    coming.next();
    return this.opening(boss, coming);
  }

  private *opening(boss: Boss, coming: Script): Script {
    const { g } = this;
    const { stack } = this.inside;
    if (stack.on) {
      // The card has said who it is, and they come in as it opens.
      yield* stack.hurried(coming, 1.5);
      while (stack.table) yield;
      this.engage();
      return;
    }
    yield* wait(0.5);
    yield* coming;
    // As large as will go across the window.
    g.speech.say(boss.name, 2, boss.name.length > 7 ? 98 : 118, 200, true);
    yield* wait(1.1);
    this.engage();
  }

  private engage(): void {
    const { g, boss } = this;
    g.player.invuln = Math.max(g.player.invuln, BOUT.grace);
    boss!.wake();
    audio.band.press(0);
    audio.band.enter(this.inside.room!.plan.mood);
    g.go("bout");
  }

  /** Hit them this hard, from that way. */
  wound(n: number, ox: number, oy: number): void {
    const { g, boss } = this;
    if (!boss || !boss.live || !boss.wound(n, ox, oy)) return;
    const { fx, clock, player: p, cam } = g;
    const { x, y } = boss.seenAt?.(this.inside.page.side) ?? boss.pose;
    fx.flash = 0.35;
    fx.shake(14, ox, oy);
    fx.ring(x, y, 40, 420, g.backdrop.theme.text, 12, 0.55);
    fx.burst(x, y, 22, g.backdrop.theme.text, 720, Math.atan2(oy, ox), 1.2);
    p.invuln = Math.max(p.invuln, BOUT.grace);
    clock.freeze(0.1);
    clock.slow(0.45, 0.22);
    if (boss.hp <= 0) {
      boss.quiet();
      boss.snapped = 0;
      boss.live = false;
      audio.inside.bossDown(x - cam.x);
      g.play("turn", this.won(boss));
      return;
    }
    audio.inside.breakSection(x - cam.x);
    audio.band.press(boss.stage);
    boss.stagger();
    // One of theirs is worth one of yours.
    if (!this.inside.stack.bare) p.heal();
    g.wind.push(x - cam.x, y, 0, 600, 400);
  }

  private *won(boss: Boss): Script {
    audio.band.still();
    this.inside.tidy();
    // From this moment, whatever happens to the page. Whoever has something more to come sees to it themselves.
    const { stack } = this.inside;
    if (stack.on) yield* stack.hurried(boss.fall(), 1.5);
    else {
      this.note(boss, true);
      if (!boss.after) progress.win(FACES.find((f) => f.boss === boss.id)!.id);
      yield* boss.fall();
    }
    yield* wait(stack.on ? 0.15 : 0.5);
    if (!stack.on) while (this.g.player.heal()) yield* wait(0.16);
    const { then } = this;
    if (!then && boss.after) {
      yield* boss.after();
      return;
    }
    this.boss = null;
    if (then) then();
    else yield* this.inside.gain(boss.id, boss.x, boss.y);
  }

  /** How it went, for somebody at the bottom of the box who would like to know. */
  private note(boss: Boss, won: boolean): void {
    const { front, back } = progress.worn;
    progress.now.last = {
      who: boss.id,
      won,
      goes: progress.now.lost[boss.id] ?? 0,
      edges: this.g.player.edgeCount,
      through: this.through,
      worn: [front, back].filter((f) => f !== null),
    };
  }

  /** You have no edges left. The shutters fall, and it begins again. */
  fallen(): void {
    const { g, inside, boss } = this;
    boss?.quiet();
    this.falls++;
    progress.fell(boss?.id);
    if (boss && !inside.stack.on) this.note(boss, false);
    g.falls.shatter(false);
    audio.band.still();
    g.play("dead", inside.stack.on ? inside.stack.over() : this.again(this.falls > 1 ? 0.35 : 0.7));
  }

  /** From the beginning, because you have asked. Nobody counts it. */
  restart(): void {
    const { g, boss } = this;
    boss?.quiet();
    audio.band.still();
    g.play("turn", this.again(0));
  }

  private *again(after: number): Script {
    const { g, inside, boss } = this;
    yield* wait(after);
    yield* g.falls.shut(true, 0.28);
    g.fx.clear();
    this.through = 0;
    inside.renew();
    // A little slower every time. Nobody says so.
    boss!.begin(Math.max(MERCY_FLOOR, 1 - this.falls * MERCY_STEP));
    yield* wait(0.08);
    yield* g.falls.shut(false, 0.28);
    for (let t = 0; t < 0.35; t += DT) yield;
    this.engage();
  }
}
