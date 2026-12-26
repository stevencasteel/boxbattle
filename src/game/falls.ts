import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { AFTER_FALL, readingTime } from "@/game/story/words";
import { FIGHTS } from "@/game/world/fights";
import { rack } from "@/game/world/wards";
import type { Game } from "./game";
import type { Road } from "./road";
import { nextOf } from "./save";
import { MERCY_FLOOR, MERCY_NOTES, MERCY_STEP } from "./tuning";

/** What happens when you come apart, how you are put back, and what you are let off for having done it so often. */
export class Falls {
  /** How many times in this place. */
  here = 0;
  /** Plates that are off to begin with. He is not a monster. */
  kept = 0;
  /** The shutters that come down while you are put back: 0 open, 1 shut. */
  shutter = 0;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.here = this.kept = this.shutter = 0;
  }

  /** An edge has gone. In a fight you go on without it; on the road you go back to the last ledge. */
  hurt(): void {
    if (this.g.inside.on) {
      this.g.inside.hurt();
      return;
    }
    const { scene, road, player } = this.g;
    if (scene === "road") this.slip(road!);
    else if (scene === "fight" && !player.edgeCount) this.fall();
  }

  /** On the road a mistake costs you the last few seconds and nothing else. */
  private slip(road: Road): void {
    road.slips++;
    this.shatter(true);
    this.g.play("dead", this.putBack(road));
  }

  private fall(): void {
    const { king } = this.g;
    this.shatter(false);
    king.quiet();
    king.live = false;
    king.face.gloat = 1.1;
    audio.band.still();
    this.g.play("dead", this.retry());
  }

  /** The square comes apart into its four edges. */
  shatter(quick: boolean): void {
    const { player: p, fx, clock, run, melody, backdrop } = this.g;
    const color = backdrop.theme.player;
    p.dead = true;
    run.falls++;
    this.here++;
    melody.land();
    audio.player.shatter();
    clock.freeze(quick ? 0.09 : 0.26);
    if (!quick) clock.slow(0.35, 0.3);
    fx.shake(quick ? 8 : 14);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU - Math.PI / 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      fx.shards.push({
        x: p.x + c * 18,
        y: p.y + s * 18,
        vx: c * 210,
        vy: s * 210 - 160,
        a: a + Math.PI / 2,
        va: (Math.random() - 0.5) * 9,
        len: 38,
        wide: 7,
        g: 1000,
        life: 1.1,
        max: 1.1,
        color,
      });
    }
    fx.burst(p.x, p.y, 16, color, 420);
  }

  *shut(closing: boolean, seconds: number): Script {
    for (let t = 0; t < seconds; t += DT) {
      this.shutter = closing ? t / seconds : 1 - t / seconds;
      yield;
    }
    this.shutter = closing ? 1 : 0;
  }

  /** Back to the last ledge, quickly. Nobody learns anything from waiting. */
  private *putBack(road: Road): Script {
    const { g } = this;
    const { player: p, cam, arena, hazards } = g;
    yield* wait(0.24);
    yield* this.shut(true, 0.14);
    const { home, plan } = road;
    p.place(home?.x ?? plan.from.x, home ? home.y - 21 : plan.from.y);
    g.input.carryOver();
    p.invuln = 0.5;
    cam.foot = p.y;
    arena.rewind();
    hazards.rewind();
    arena.settle();
    // What you broke on the way down stays broken.
    if (!road.unlocked && road.side !== 2) g.melody.lit = [];
    g.fx.clear();
    g.lights.clear();
    road.stock();
    cam.jump();
    g.go("road");
    yield* this.shut(false, 0.14);
  }

  /** No menu, no score screen: the shutters fall, and you are back at the start of the phrase. */
  private *retry(): Script {
    const { g } = this;
    const { king, player, arena, shield, speech } = g;
    const { layout, corner, mood } = FIGHTS[g.fight];
    // The first time you see what happened, and how pleased he is about it. After that you would rather get on.
    yield* wait(this.here > 1 ? 0.3 : 0.65);
    yield* this.shut(true, 0.36);
    g.shots.length = g.court.minions.length = 0;
    g.solids.clear();
    g.fx.clear();
    g.lights.clear();
    shield.nth = shield.open = shield.solid = 0;
    arena.morph(layout, true);
    arena.hang(rack(shield.ward, mood), true);
    player.renew(layout.start.x, layout.start.y);
    g.input.carryOver();
    player.invuln = 1.2;
    king.setFight(g.fight, Math.max(MERCY_FLOOR, 1 - this.here * MERCY_STEP));
    king.place(500, 300);
    king.toX = 500;
    king.toY = 400;
    // Each fall leaves one more bell already rung.
    this.kept = Math.min(MERCY_NOTES, this.here - 1);
    speech.word = null;
    yield* wait(0.1);
    yield* this.shut(false, 0.36);
    // Not until they are out of the way, so that all of its time is time to read it.
    if (this.here % 3 === 1) {
      const line = nextOf(`fall${corner}`, AFTER_FALL[corner]);
      speech.say(line, readingTime(line, 2.1), 46);
    }
    g.duel.engage(2.5);
  }
}
