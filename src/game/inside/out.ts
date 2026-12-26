import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { THEMES } from "@/game/palette";
import { Carton } from "@/game/story/carton";
import { Core } from "@/game/story/core";
import { WORDMARK } from "@/game/story/wordmark";
import { FLOOR } from "@/game/tuning";
import { LEDGE_H, OPEN_FLOOR, slab } from "@/game/world/ground";
import type { Glove } from "./bosses/hand/glove";
import { leap, over, smooth } from "./bosses/moves";
import { progress } from "./progress";
import type { Leaf } from "./room";
import { Rider } from "./things/rider";
import { carry } from "./things/thing";

/**
 * How it ends. The hand comes back with its palm up, and somebody sitting on it, and you get on. Outside, your six faces fold
 * themselves up round you: you were a square, and now you are a box. And then you are asked something.
 */
export class Out {
  /** You, as a box. */
  readonly box: Carton;
  on = false;

  constructor(private readonly g: Game) {
    this.box = new Carton(g);
    this.box.yours = true;
  }

  clear(): void {
    this.on = this.box.here = false;
    this.box.awake = 0;
  }

  update(): void {
    if (this.on) this.box.update(DT);
  }

  // --- inside -------------------------------------------------------------------------------------------------------

  /** Only this part of it, for somebody who was called away in the middle, and has come back in to see. */
  again(): void {
    this.outside();
  }

  *lifted(h: Glove): Script {
    const { g } = this;
    progress.putOn("lid", g.inside.page.side);
    const { page } = g.inside;
    const { player: p } = g;
    yield* h.to(360, -460, Math.PI, 1.2);
    yield* wait(0.9);
    // Flat, and the right way up to be stood on.
    Object.assign(h, { grip: "open", x: 330, y: -300, lift: 0, liftTo: 0 });
    h.pose.tilt = Math.PI / 2;
    h.pose.palm = 1;
    h.pose.spread = 0.2;
    const top = () => h.y - 106;
    const rider = new Rider(g, h.x - 40, top() - 20);
    const plate: Leaf = { ...slab("palm", "here", false, h.x - 120, top(), 380, LEDGE_H), side: "both" };
    page.things.push(rider);
    const ride = () => {
      rider.x = h.x - 40;
      rider.y = top() - 20;
      carry(plate, h.x - 120, top());
    };
    audio.inside.lid();
    yield* h.to(330, 846, Math.PI / 2, 2.4, ride);
    ride();
    page.leaves.push(plate);
    page.refresh();
    yield* wait(0.4);
    // Well, come on.
    for (let i = 0; !this.aboard(plate); i++) {
      for (let t = 0; t < 1.6 && !this.aboard(plate); t += DT) yield;
      if (this.aboard(plate)) break;
      rider.sq = 0.7;
      yield* leap(rider, rider.x, top() - 20, 0.26, 40);
      rider.sq = 0.72;
    }
    yield* wait(0.55);
    g.fx.shake(4, 0, 1);
    audio.band.still();
    audio.inside.lid();
    const y0 = h.y;
    let shut: Script | null = null;
    yield* over(2.6, (u) => {
      h.y = y0 - 1000 * u * smooth(u);
      ride();
      if (u > 0.72) (shut ??= g.falls.shut(true, 0.6)).next();
    });
    yield* g.falls.shut(true, 0.1);
    p.vy = 0;
    this.outside();
  }

  private aboard(plate: Leaf): boolean {
    return this.g.player.ground === plate;
  }

  // --- and out ------------------------------------------------------------------------------------------------------

  private outside(): void {
    const { g, box } = this;
    // The rest of this belongs to nobody but the two of you, and `reset` puts everything else away, the script it is in as well.
    g.reset();
    g.arena.morph(OPEN_FLOOR, true);
    g.arena.stand(WORDMARK.letters, 0, "here");
    g.backdrop.set(THEMES.light);
    g.companions.carton.stand(846, 96, false);
    g.sleeper.eye = 0;
    this.on = true;
    g.play("intro", this.fold(box));
  }

  private *fold(box: Carton): Script {
    const { g } = this;
    const { player: p, falls } = g;
    p.renew(430, -60);
    p.led = 430;
    p.invuln = 99;
    const c = (g.core = new Core(600, -190, { vy: 0, sq: 1, open: 1, openTo: 1, size: 40, to: 610 }));
    falls.shutter = 1;
    yield* falls.shut(false, 0.5);
    while (!p.ground) yield;
    yield* wait(1);
    // One after another, from all round you: every face you have, and then the lid.
    g.gaze = { x: p.x, y: p.y - 60 };
    c.lookX = -1;
    const { x } = p;
    box.lay(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.05 + 0.4) * 300, FLOOR - 330 - Math.sin(i * 1.05) * 130]));
    box.x = x;
    box.size = 74;
    audio.paper.turnPage(x);
    while (!box.laid) {
      p.pose.glance(Math.sin(g.time * 5), -0.4);
      yield;
    }
    yield* wait(0.35);
    for (const [k, i] of [1, 2, 3, 4].entries()) {
      box.to[i] = 1;
      yield* wait(0.17);
      audio.story.raiseSide(k + 1);
      g.fx.shake(2, 0, 1);
      yield* wait(0.17);
    }
    p.pose.squash(1.3, 0.7);
    yield* wait(0.2);
    p.led = null;
    p.tucked = true;
    box.cover = 1;
    audio.story.raiseSide(5);
    box.jog(5);
    g.dust(x, FLOOR, 7);
    yield* wait(0.7);
    // Is this what that's like?
    box.awake = 1;
    audio.story.pop();
    box.jog(-3);
    yield* wait(0.7);
    for (const look of [-1, 1, 0]) {
      box.you.lookX = look;
      yield* wait(0.4);
    }
    box.jog(6);
    audio.inside.land(x, 0.4);
    yield* wait(0.8);
    box.you.lookX = 1;
    yield* wait(0.5);
    c.lookX = -1;
    c.sqV = -5;
    yield* wait(0.5);
    g.speech.say("Is there room?", 2.4, 56, 300);
    yield* wait(1.7);
    // There is.
    box.cover = -0.3;
    box.jog(-4);
    audio.story.raiseSide(2);
    yield* wait(0.7);
    c.sq = 0.6;
    yield* wait(0.16);
    audio.player.jump(true);
    const [mx, my] = box.mouth;
    const [x0, y0] = [c.x, c.y];
    c.to = mx;
    yield* over(0.6, (u) => {
      c.landed = true;
      c.vx = c.vy = 0;
      c.x = x0 + (mx - x0) * u;
      c.y = y0 + (my - y0) * u - Math.sin(u * Math.PI) * 150;
      c.sq = 1 + Math.sin(u * Math.PI) * 0.25;
    });
    g.core = null;
    box.him.x = box.him.to = 0;
    box.receive(box.him);
    audio.story.thud();
    g.dust(x, FLOOR, 5);
    yield* wait(0.5);
    Object.assign(box.him, { want: 0.9, lookX: 0, lookY: 0 });
    box.cover = 0.6;
    yield* wait(0.8);
    box.him.lookX = 1;
    box.you.lookX = 1;
    yield* wait(0.6);
    box.him.blink = 0;
    yield* wait(0.25);
    box.you.blink = 0;
    yield* wait(0.8);
    this.done();
  }

  /** What it came to. */
  private done(): void {
    const { g } = this;
    const { time, falls } = progress.now;
    progress.now.out = true;
    progress.write();
    g.result = { time, deaths: falls, notes: 0, best: null, record: false, first: true, inside: true };
    g.gaze = null;
    g.player.invuln = 0;
    audio.band.enter("title");
    g.go("done");
  }

  /** You are a box now. You can still jump. */
  hop(): void {
    if (this.box.awake && Math.abs(this.box.sqV) < 0.6) this.box.jog(-4);
  }
}
