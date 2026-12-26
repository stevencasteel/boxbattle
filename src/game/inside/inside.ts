import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { INSIDE } from "@/game/palette";
import { PLAYER, SIZE } from "@/game/tuning";
import { pace } from "@/game/world/clock";
import { Bout } from "./bout";
import type { Boss, BossId } from "./bosses/boss";
import { FACES, roomPlan, type DenPlan } from "./faces";
import { Door } from "./door";
import { Out } from "./out";
import { Page } from "./page";
import { progress } from "./progress";
import { Room, type Exit } from "./room";
import type { Side } from "./side";
import { Stack } from "./stack";
import { biteInside } from "./strike";
import { wearing } from "./worn";

/** Where somebody is put back to. */
interface Home {
  x: number;
  y: number;
  side: Side;
}

/**
 * The inside of the box: which room you are in, and everything about being in it that isn't the same as it is outside.
 * While it is `on`, the king, his bells and his roads are all put away, and this has the tick to itself.
 */
export class Inside {
  on = false;
  room: Room | null = null;
  readonly page: Page;
  readonly bout: Bout;
  /** The way in. */
  readonly door: Door;
  /** All of them, one after another. */
  readonly stack: Stack;
  /** And the way out. */
  readonly out: Out;
  home: Home = { x: 500, y: 500, side: "front" };
  /** How many brads have been given a note. */
  sung = 0;
  /** Seconds since you got into the seam. */
  seam = 0;
  /** Falls since you last got somewhere new. */
  slips = 0;

  constructor(private readonly g: Game) {
    this.page = new Page(g);
    this.bout = new Bout(g, this);
    this.door = new Door(g);
    this.out = new Out(g);
    this.stack = new Stack(g);
  }

  get boss(): Boss | null {
    return this.bout.boss;
  }

  clear(): void {
    this.on = false;
    this.room = null;
    this.sung = this.slips = 0;
    this.page.clear();
    this.bout.clear();
    this.door.clear();
    this.out.clear();
    this.stack.clear();
  }

  // --- getting about ----------------------------------------------------------------------------------------------

  /** Be in this room, having come from that one. At once: whoever calls this has the shutters down. */
  arrive(id: string, from?: string): void {
    const { g } = this;
    const plan = roomPlan(id);
    this.on = true;
    this.bout.clear();
    this.sung = this.slips = 0;
    const room = (this.room = new Room(plan, g, from));
    this.page.open(room);
    g.arena.bells = [];
    g.arena.saws = [];
    Object.assign(g.bounds, { l: 0, r: room.wide, t: 0, bed: Infinity, thorny: 9999, rise: 0 });
    g.fx.clear();
    g.lights.clear();
    g.backdrop.set(plan.theme);
    this.home = { ...room.start(from), side: "front" };
    g.player.renew(this.home.x, this.home.y);
    g.input.carryOver();
    g.cam.foot = this.home.y;
    g.cam.jump();
    if (id === "seam-1" && from === "bottom") this.seam = 0;
    if (id === "seam-top" && this.seam) progress.climbed(this.seam);
    if (!this.stack.on) progress.reach(id);
    progress.news = false;
    if ("who" in plan) {
      const boss = (plan as DenPlan).who(g, room);
      audio.band.still();
      g.play("turn", this.bout.begin(boss));
      if (this.stack.on) {
        this.stack.carryIn();
        this.bout.then = () => this.stack.next();
      }
      return;
    }
    audio.band.enter(plan.mood);
    g.go("inside");
  }

  /** Off to another room, behind the shutters. */
  leave(to: string): void {
    const { g } = this;
    const from = this.room?.plan.id;
    g.play("turn", this.changeRooms(to, from));
  }

  private *changeRooms(to: string, from?: string): Script {
    const { falls } = this.g;
    yield* falls.shut(true, 0.22);
    this.arrive(to, from);
    // `arrive` may have begun something of its own, and that goes on instead of this.
    this.opening = 0.24;
  }

  /** Seconds left of the shutters going up, while something else is already happening. */
  private opening = 0;

  /** This dash bites, and hasn't yet. */
  private bites = false;

  /** Through the page, because you have dashed. */
  through(): void {
    const { g, page } = this;
    this.bites = wearing(g) === "corrugate";
    if (!page.turn()) {
      audio.inside.knock(g.player.x - g.cam.x);
      g.fx.shake(3);
      g.player.pose.wince = 0.1;
      return;
    }
    audio.inside.through(page.side === "back");
    audio.band.turn(page.side === "back");
  }

  /** How much of the band is playing. */
  stir(): void {
    audio.band.setChain(Math.min(8, this.g.melody.chain));
  }

  // --- being hurt -------------------------------------------------------------------------------------------------

  /** An edge has gone, in a fight; or on a climb, the last few seconds. */
  hurt(): void {
    const { g } = this;
    if (g.scene === "bout") {
      if (!g.player.edgeCount) this.bout.fallen();
      return;
    }
    if (g.scene !== "inside") return;
    this.slips++;
    progress.fell();
    g.falls.shatter(true);
    g.play("dead", this.putBack());
  }

  private *putBack(): Script {
    const { g, home, page } = this;
    yield* wait(0.22);
    yield* g.falls.shut(true, 0.13);
    page.rewind();
    page.show(home.side);
    audio.band.turn(home.side === "back");
    page.since = 99;
    g.fx.clear();
    g.player.renew(home.x, home.y);
    g.input.carryOver();
    g.player.invuln = 0.4;
    g.cam.foot = home.y;
    g.cam.jump();
    g.go("inside");
    yield* g.falls.shut(false, 0.13);
  }

  /** The room as it was when the fight began. */
  renew(): void {
    const { g } = this;
    const room = (this.room = new Room(this.room!.plan, g));
    this.page.open(room);
    this.home = { ...room.start(), side: "front" };
    g.player.renew(this.home.x, this.home.y);
    g.input.carryOver();
  }

  /** The fight is over: nothing in the room moves any more. */
  tidy(): void {
    this.page.things = [];
  }

  /** One of the faces is yours. */
  *gain(id: BossId): Script {
    const face = FACES.find((f) => f.boss === id)!;
    progress.win(face.id);
    audio.inside.face(progress.now.won.length);
    yield* wait(1.4);
    yield* this.changeRooms("bottom", face.id);
  }

  // --- a tick at a time ---------------------------------------------------------------------------------------------

  tick(): void {
    const { g, page } = this;
    const { player: p, scene } = g;
    if (this.opening > 0) {
      this.opening = Math.max(0, this.opening - DT);
      g.falls.shutter = this.opening / 0.24;
    }
    page.update(DT, pace(page.t));
    this.boss?.update(DT);
    // Before you move, or you would have been put out at the side of it already, into whatever is there.
    const crushed = page.squeeze();
    p.update(DT);
    if (p.dashing && !p.dead) g.fx.ghosts.push({ x: p.x, y: p.y, sx: p.pose.sx, sy: p.pose.sy, life: 1 });
    if (!p.dashing) this.bites = false;
    else if (this.bites && scene !== "dead" && biteInside(g)) this.bites = false;
    if (scene === "inside" || scene === "bout") {
      progress.spend(DT);
      if (this.stack.on) this.stack.time += DT;
      if (this.room!.plan.theme === INSIDE.seam) this.seam += DT;
      if (crushed) this.flatten();
      this.contacts();
    }
    if (g.scene === "inside") this.look();
    g.cam.update();
    g.fx.update(DT);
    g.backdrop.update();
    g.speech.update();
    if (p.dashing) for (const s of g.fx.streaks) Object.assign(s, { x1: p.x, y1: p.y, life: 1 });
  }

  /** Everything that hurts, on your side of the page. The first that does is the only one that does. */
  private contacts(): void {
    const { g, page, boss } = this;
    const { player: p, arena } = g;
    if (p.dead) return;
    const h = PLAYER.hurtHalf;
    const b: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    if (p.y > this.room!.high + 80) {
      this.fallOut();
      return;
    }
    // What is under the ink is blunt.
    const thorn = arena.pricks(p.x - 17, p.y - 17, p.x + 17, Math.min(p.y + 17, page.wet(p.x)), 10);
    if (thorn) {
      const [x, y] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[thorn.way];
      // Knocked into them, in a fight: that has been paid for already.
      if (g.scene === "bout" && thorn.way === "u" && p.ground && p.invuln > 0 && p.blown <= 0 && !p.dashing) {
        this.tossOut();
        return;
      }
      // Only what is coming at them. Brushing past on the way out is free.
      if (p.vx * x + p.vy * y <= 0 && p.hurt(p.x - x * 40, p.y - y * 60)) {
        if (g.scene === "bout" && thorn.way === "u") this.tossOut();
        return;
      }
    }
    const bite = boss?.touch(b, page.side);
    if (bite && p.hurt(bite.x, bite.y)) return;
    for (const t of page.things) {
      const it = t.touch?.(b, page.side);
      if (it && p.hurt(it.x, it.y)) return;
    }
  }

  /** Up off the thorns, in a fight, and down on the middle of whatever floor there is nearest to there. Once is enough. */
  private tossOut(): void {
    const { player: p, arena } = this.g;
    const at = p.y;
    this.boss?.under?.(p.x);
    // Something long is as good at any part of it that isn't the edge.
    const near = (s: { x: number; w: number }) => {
      const edge = Math.min(s.w / 2, 60);
      return Math.max(s.x + edge, Math.min(s.x + s.w - edge, p.x));
    };
    const [s] = arena.slabs
      .filter((q) => q.w > 70 && q.y < at && q.y > at - 400)
      .sort((a, b) => Math.abs(near(a) - p.x) - Math.abs(near(b) - p.x));
    if (s) p.blow(near(s), s.y, 940);
  }

  /** Something came down on you and there was nowhere to go. Neither luck nor a dash is any help with that. */
  private flatten(): void {
    const { player: p } = this.g;
    p.dash.stop();
    if (this.g.scene === "inside") p.invuln = 0;
    p.hurt(p.x, p.y - 40);
  }

  /** Out of the bottom of the room. In a fight you are put back on your feet, with an edge less. */
  private fallOut(): void {
    const { g } = this;
    const { player: p } = g;
    p.invuln = 0;
    p.dash.stop();
    if (!p.hurt(p.x, p.y + 60) || g.scene !== "bout") return;
    p.place(this.home.x, this.home.y - 200);
    p.invuln = PLAYER.invulnerable;
  }

  /** Where you have got to: somewhere to be put back to, or a way out. */
  private look(): void {
    const { player: p } = this.g;
    const room = this.room!;
    if (p.ground) {
      const a = room.anchors.find((q) => Math.abs(q.x - p.x) < 60 && Math.abs(q.y - p.y) < 24);
      if (a) for (const t of this.page.things) t.keep?.();
      if (a && (a.x !== this.home.x || a.y !== this.home.y)) {
        this.home = { x: a.x, y: a.y, side: this.page.side };
        this.slips = 0;
      }
    }
    const out = room.exits.find((e) => p.x > e.x0 && p.x < e.x1 && p.y > e.y0 && p.y < e.y1);
    if (out && this.lets(out)) this.leave(out.to);
  }

  /** Is that way open yet? */
  lets(e: Exit): boolean {
    return progress.opens(e.to);
  }

  /** Where the window goes. It holds on whatever you last stood on or bounced off, and never on anything outside the room. */
  aim(): { x: number; y: number } {
    const { player: p, cam } = this.g;
    const room = this.room!;
    if (this.boss) return { x: 0, y: 0 };
    const lead = Math.max(-90, Math.min(90, p.vx * 0.22));
    const x = p.x - SIZE / 2 + lead;
    const y = Math.max(p.y - 720, Math.min(p.y - 300, cam.foot - 620));
    return { x: Math.max(0, Math.min(room.wide - SIZE, x)), y: Math.max(0, Math.min(room.high - SIZE, y)) };
  }
}
