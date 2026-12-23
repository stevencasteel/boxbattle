import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import type { Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import { DT } from "@/engine/time";
import { L, PLAYER, R, STRING as S } from "@/game/tuning";
import { slide, type Hazard, type Pt } from "./hazard";

/**
 * A string between two pegs. Land on it and it gives, and goes on giving for as long as you stand there; then
 * it wants to be straight again, and you are in the way. It throws you square to itself, so the way it leans
 * is the way you go, and how far it was drawn is how far. It never hurts, and it always lets go.
 */
export interface StringDef {
  kind: "string";
  x: number;
  y: number;
  x1: number;
  y1: number;
  /** How fast you leave it, fully drawn. */
  power?: number;
  /** Strung tight: it throws you almost as soon as you touch it. */
  quick?: boolean;
  /** Hangs slack until this opens. */
  needs?: string;
  /** And this many seconds later than that. Until then it isn't there at all. */
  after?: number;
}

export class Bowstring implements Hazard {
  readonly soft = true;
  readonly span: Box;
  /** Square to it, upwards. */
  readonly nx: number;
  readonly ny: number;
  readonly len: number;
  readonly power: number;
  readonly quick: boolean;
  readonly needs: string | null;
  x: number;
  y: number;
  x1: number;
  y1: number;
  /** Somebody is on it. */
  on = false;
  /** Seconds they have been. */
  t = 0;
  /** How far drawn, 0 to 1. Everything about where you will go comes from this. */
  draw = 0;
  /** Where along it, and how far down it that is. */
  u = 0.5;
  sag = 0;
  /** How hard they landed. */
  private dent = 0;
  /** Seconds at the end of its reach. */
  private brim = 0;
  /** Seconds before it will take them again. */
  cool = 0;
  /** Shivering, and for how long. */
  hum = 0;
  since = 9;
  /** 0 hanging loose, 1 pulled straight. */
  taut: number;
  /** Seconds before it so much as appears, once it may. */
  after: number;

  constructor(
    private readonly g: Game,
    def: StringDef,
    dx: number,
    dy: number
  ) {
    this.x = def.x + dx;
    this.y = def.y + dy;
    this.x1 = def.x1 + dx;
    this.y1 = def.y1 + dy;
    this.len = Math.hypot(def.x1 - def.x, def.y1 - def.y);
    this.nx = (def.y1 - def.y) / this.len;
    this.ny = -(def.x1 - def.x) / this.len;
    this.power = def.power ?? S.power;
    this.quick = !!def.quick;
    this.needs = def.needs ?? null;
    this.taut = this.needs ? 0 : 1;
    this.after = def.after ?? 0;
    const [top, low] = [Math.min(this.y, this.y1), Math.max(this.y, this.y1)];
    // It hangs from something a little way above it.
    this.span = { x0: this.x, x1: this.x1, y0: top - 50, y1: low };
  }

  get deep(): number {
    return Math.min(S.deep, this.len * 0.3);
  }

  get mid(): { x: number; y: number } {
    return { x: (this.x + this.x1) / 2, y: (this.y + this.y1) / 2 };
  }

  /** The point `u` along it, and `d` below where it lies. */
  at(u: number, d = 0): [number, number] {
    return [this.x + (this.x1 - this.x) * u - this.nx * d, this.y + (this.y1 - this.y) * u - this.ny * d];
  }

  /** How fast it would throw them now. */
  get speed(): number {
    return S.least + (this.power - S.least) * this.draw;
  }

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.x1 += dx;
    this.y += dy;
    this.y1 += dy;
    slide(this.span, dx, dy);
  }

  /** How far above it this is, and how far along. */
  private over(x: number, y: number): [number, number] {
    const [dx, dy] = [x - this.x, y - this.y];
    return [dx * this.nx + dy * this.ny, (dx * -this.ny + dy * this.nx) / this.len];
  }

  update(dt: number): void {
    this.since += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.taut < 1) {
      if (!this.g.arena.opened.has(this.needs!)) return;
      this.after -= dt;
      if (this.after > 0) return;
      if (!this.taut) {
        this.shiver(1);
        audio.bowstrings.release(0.3, this.mid.x - this.g.cam.x, this.len, this.quick);
      }
      this.taut = Math.min(1, this.taut + dt * 7);
      return;
    }
    const { player: p } = this.g;
    if (this.on) {
      // Knocked off it, or put back on a ledge.
      if (p.string !== this) this.on = false;
      return;
    }
    if (this.cool > 0 || p.dead || p.string || p.ground) return;
    const [was] = this.over(p.px, p.py);
    const [now, u] = this.over(p.x, p.y);
    const slip = 16 / this.len;
    if (u < -slip || u > 1 + slip) return;
    const into = -(p.vx * this.nx + p.vy * this.ny);
    if (into < 0) {
      // Up through it from underneath: it only strums.
      if (was < 0 && now >= 0) this.shiver(0.4);
      return;
    }
    if (was > 0 && now < S.touch) this.take(u, into);
  }

  private take(u: number, into: number): void {
    const { player: p } = this.g;
    const hard = Math.min(1, into / PLAYER.maxFall);
    p.nock(this);
    this.on = true;
    this.t = 0;
    this.u = Math.max(0.06, Math.min(0.94, u));
    this.draw = hard * S.landing;
    this.dent = hard;
    this.brim = 0;
    p.pose.squash(1 + 0.4 * hard, 1 - 0.36 * hard);
    this.g.fx.shake(2 + 3 * hard, 0, 1);
    audio.player.land(0.4 + hard * 0.4);
  }

  /** One tick of standing on it. It has you: all you can do is lean, press down, or go. */
  hold(dt: number): void {
    const { player: p, input } = this.g;
    this.t += dt;
    this.draw = Math.min(1, this.draw + (dt / (this.quick ? S.quick : S.slow)) * (input.held.down ? S.press : 1));
    if (this.draw === 1) this.brim += dt;
    this.u += (0.5 + input.x * 0.16 - this.u) * (1 - Math.exp(-8 * dt));
    const e = 1 - (1 - this.draw) ** 2;
    this.sag = this.deep * (0.16 + 0.84 * e) + this.dent * 24 * Math.exp(-8 * this.t) * Math.sin(25 * this.t);
    const [x, y] = this.at(this.u, this.sag);
    [p.x, p.y] = [x + this.nx * 21, y + this.ny * 21];
    p.pose.lean = Math.atan2(this.nx, -this.ny) * Math.min(1, this.t * 9);
    if (Math.round(this.t * 60) % 4 === 0) audio.bowstrings.draw(this.draw, x - this.g.cam.x);
    const now = input.take("slash");
    if (now) this.draw = 1;
    // A press that was meant for the landing still counts, but let them see it give first.
    if (now || (this.t > 0.05 && (input.take("jump") || input.take("dash"))) || this.brim > S.brim) this.loose();
  }

  /** Let go of. */
  loose(): void {
    const { g, nx, ny, draw } = this;
    const { player: p, fx } = g;
    const v = this.speed;
    this.on = false;
    this.cool = 0.4;
    this.shiver(0.45 + 0.55 * draw);
    p.fling(nx * v, ny * v);
    const [x, y] = this.at(this.u, this.sag);
    fx.burst(x, y, 4 + Math.round(draw * 6), g.backdrop.theme.text, 420, Math.atan2(ny, nx), 0.5);
    fx.ring(x, y, 10, 60 + 70 * draw, g.backdrop.theme.lit, 5, 0.3);
    fx.shake(4 + 7 * draw, nx, ny);
    g.clock.freeze(0.035 + 0.045 * draw);
    g.wind.push(p.x, p.y, nx * 1000, ny * 1000, 260);
    audio.bowstrings.release(draw, x - g.cam.x, this.len, this.quick);
    g.speech.mutter("strung", 4);
    // The ones beside it feel it too.
    for (const s of g.hazards.ofKind("string")) {
      const d = Math.hypot(s.mid.x - x, s.mid.y - y);
      if (s !== this && d < 420 && s.taut) s.shiver(0.5 * draw * (1 - d / 420));
    }
  }

  private shiver(k: number): void {
    if (this.on || k < this.hum * Math.exp(-S.fade * this.since)) return;
    this.hum = k;
    this.since = 0;
  }

  /** It never hurts. */
  touch(): null {
    return null;
  }

  meets(b: Box): Pt | null {
    if (this.taut < 1 || this.on) return null;
    for (let i = 0; i <= 16; i++) {
      const [x, y] = this.at(i / 16);
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return { x, y };
    }
    return null;
  }

  /** Struck from above it is drawn all at once, by the blade; any other way it only shivers. */
  struck(_at: Pt, dir: Dir): void {
    const { player: p } = this.g;
    if (this.cool > 0 || p.string) return;
    const [d, u] = this.over(p.x, p.y);
    if (dir !== "down" || d <= 0) {
      this.cool = 0.2;
      this.shiver(0.4);
      return;
    }
    this.u = Math.max(0.06, Math.min(0.94, u));
    this.draw = 1;
    this.sag = this.deep;
    this.loose();
  }

  /** Where they would go if it let go now: every few ticks, up to where they come down on something. */
  flight(from: { x: number; y: number }, speed = this.speed): [number, number][] {
    let { x, y } = from;
    const vx = this.nx * speed;
    let vy = this.ny * speed;
    const out: [number, number][] = [];
    const last = Math.abs(vx) < 120 ? 0 : 620;
    const { bounds: b, arena, hazards } = this.g;
    const others = hazards.ofKind("string").filter((s) => s !== this);
    for (let i = 1; i < 110 && vy < last; i++) {
      // The same sums as player.ts does.
      vy = Math.min(this.g.player.maxFall, vy + PLAYER.gravity * (Math.abs(vy) < PLAYER.apexSpeed ? PLAYER.apexGravity : 1) * DT);
      x += vx * DT;
      y += vy * DT;
      if ((b.l === L && x < L + 20) || (b.r === R && x > R - 20) || arena.within(x, y)) break;
      if (vy > 0 && others.some((s) => s.under(x, y))) break;
      if (i % 3 === 0) out.push([x, y]);
    }
    return out;
  }

  /** Has something here come down on this one? */
  private under(x: number, y: number): boolean {
    const [d, u] = this.over(x, y);
    return this.taut === 1 && u > 0 && u < 1 && d < S.touch && d > -10;
  }
}
