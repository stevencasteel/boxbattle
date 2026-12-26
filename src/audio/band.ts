/**
 * The band: where in the score it is, and how much of it is playing. It goes round by itself a sixteenth at a
 * time, handing each one to arrangement.ts to be played, and it listens: the longer you stay up, the more of it plays. Land, and it closes back
 * down. Anything it does about you it does on the next beat. The game calls it through `audio.band`, and the
 * effects ask it what chord it is on, so that they are in tune with it.
 *
 * Inside the box there are two sides to everything, and to the band as well: `turn` says which of them is up.
 */
import type { Bar } from "./harmony";
import { letGo, seatBoth } from "./instruments/cue";
import type { Mixer } from "./mixer";
import { play, type Step } from "./arrangement";
import { playInside } from "./arrangementInside";
import { barLength, cycleLength, type Section, type Zone } from "./notation";
import { SCORE, climb, phrase, type Mood } from "./score";
import { Page } from "./sides";

/** How far down the band goes while something winds itself up. */
const ATTENDING = 0.55;

export class Band {
  private mixer: Mixer | null = null;
  private mood: Mood = "title";
  private playing = false;
  /** The next sixteenth to be played: which, and when. */
  private step = 0;
  private nextStep = 0;
  private chain = 0;
  /** The band has heard that something has changed, and will do something about it on the next beat. */
  private stirred = false;
  /** Whether the tune has been let in, and whether anybody is playing it in this bar. */
  private let = false;
  private singing = false;
  /** What is being played: which part of the form, since when, and how many times it has been right round. */
  private section: Section = SCORE.title.form[0];
  private place = 0;
  private from = 0;
  private pass = 0;
  /** Where to go instead, and not before when. */
  private cued: { place: number; t: number } | null = null;
  /** Bars for the drums to sit out. */
  private hole = 0;
  /** He is down to his last. */
  private last = false;
  /** The two sides of the page, once there has been a place that has them; which is up; and how hard pressed you are. */
  private page: Page | null = null;
  private back = false;
  private pressed = 0;
  /** Until when they have been told to be quiet. */
  private hushed = 0;
  /** What chord we are on, and what chord we will be on shortly. */
  private bars: { t: number; bar: Bar }[] = [{ t: 0, bar: SCORE.title.form[0].bars[0] }];

  /** There is a desk to plug into at last. */
  join(mixer: Mixer): void {
    this.mixer = mixer;
    this.nextStep = mixer.ctx.currentTime + 0.1;
    window.setInterval(() => this.keepUp(), 30);
    this.setFaders(mixer.ctx.currentTime);
  }

  // --- what the game tells it ----------------------------------------------------------------------------

  /** Move to another part of the score. It starts from the top, on the beat. */
  enter(mood: Mood): void {
    if (mood === this.mood && this.playing) return;
    this.breathe();
    this.mood = mood;
    this.playing = true;
    this.step = 0;
    this.hole = (SCORE[mood].alone ?? -1) + 1;
    this.place = this.pass = -1;
    this.cued = null;
    this.last = false;
    this.pressed = 0;
    // Always the top of the page, and not one of the last place's.
    this.section = SCORE[mood].form[0];
    this.moveOn(SCORE[mood], true);
    const { sides } = SCORE[mood];
    seatBoth(!!sides);
    if (!this.mixer) return;
    if (sides) {
      this.page ??= new Page(this.mixer, this.back);
      this.page.front.bright.value = sides.front.bright;
      this.page.back.bright.value = sides.back.bright;
    }
    const { ctx, echoTime } = this.mixer;
    const t = ctx.currentTime + 0.06;
    this.nextStep = t;
    this.bars = [this.bars[0], { t, bar: this.section.bars[0] }];
    echoTime.setTargetAtTime(this.sixteenth * 3, t, 0.05);
    this.setFaders(ctx.currentTime);
  }

  /** The band stops. Whatever was ringing rings. */
  still(): void {
    this.playing = false;
    this.breathe();
    if (this.mixer) this.setFaders(this.mixer.ctx.currentTime);
  }

  /** His shield is down, and the band has the tune until it is up again. It comes in from the top, through the gap. */
  solo(on: boolean): void {
    if (on === this.let) return;
    this.let = on;
    if (!on || !this.mixer) return;
    this.cued = { place: 0, t: this.mixer.ctx.currentTime + 0.25 };
    this.hole = 0;
  }

  /**
   * Through the page, and you are on its other side. Both of them have been playing all the time, so nothing starts or stops:
   * one is let up as the other is let down, in about a twentieth of a second, and it can be called as often as you like.
   */
  turn(back: boolean): void {
    if (back === this.back) return;
    this.back = back;
    if (this.page && this.mixer) this.page.turn(back, this.mixer.ctx.currentTime);
  }

  /**
   * How hard pressed you are, from 0, in a fight inside the box. It goes up as each section of whoever it is breaks: they break
   * off where they are, on the beat, there is a bar with no drums in it, and then it is the next part of the music. Going back
   * to 0 starts the fight's music again from the top. Two is the most, except for THE HAND, where 3 is when it opens.
   */
  press(hard: number): void {
    const { form } = SCORE[this.mood];
    // No harder than there is anything written for.
    const level = Math.min(hard, Math.max(...form.map((part) => part.press?.[0] ?? 0)));
    if (level === this.pressed) return;
    this.pressed = level;
    this.stirred = true;
    const first = form.findIndex((part) => (part.press?.[0] ?? 0) === level);
    if (first < 0 || !this.mixer) return;
    this.cued = { place: first, t: this.mixer.ctx.currentTime };
    this.hole = level ? 2 : 0;
  }

  /** The band opens up as the chain climbs, to eight, and closes when it breaks. */
  setChain(n: number): void {
    if (n === this.chain) return;
    this.chain = n;
    if (this.playing) this.stirred = true;
    else if (this.mixer) this.setFaders(this.mixer.ctx.currentTime);
  }

  // --- what the game asks it -----------------------------------------------------------------------------

  /** Which steady beat is sounding now, counting from wherever; null if nobody is listening. */
  get beat(): number | null {
    const t = this.mixer?.now ?? null;
    if (t === null || !this.playing) return null;
    return Math.floor((this.step - (this.nextStep - t) / this.sixteenth) / SCORE[this.mood].foot);
  }

  /** Where in his cycle the music is, from 0 up to 1, smoothly. Null when nobody can hear it. */
  get cycle(): number | null {
    const t = this.mixer?.now ?? null;
    if (t === null || !this.playing) return null;
    const long = cycleLength(SCORE[this.mood]);
    const at = (this.step - this.from - (this.nextStep - t) / this.sixteenth) / long;
    return at - Math.floor(at);
  }

  /** How many even beats he counts to a cycle here. You always have four. */
  get corners(): number {
    const zone = SCORE[this.mood];
    return cycleLength(zone) / zone.foot;
  }

  /** Seconds from one steady beat to the next in here, whether or not anybody can hear it. */
  get beatLength(): number {
    return this.sixteenth * SCORE[this.mood].foot;
  }

  /** Seconds to the next steady beat that is at least `least` away. With no band, whenever suits you. */
  untilBeat(least: number): number {
    const t = this.mixer?.now ?? null;
    const { foot } = SCORE[this.mood];
    const long = this.beatLength;
    if (t === null || !this.playing) return Math.ceil(least / long) * long;
    const next = this.nextStep + ((foot - (this.step % foot)) % foot) * this.sixteenth - t;
    return next + Math.ceil((least - next) / long) * long;
  }

  /**
   * Seconds to the next hole in the bar that is at least `least` away, for whoever it was left for: THE STAMP comes down in his. Where there isn't
   * one, or nobody is playing, it is the next steady beat.
   */
  untilGap(least: number): number {
    const zone: Zone = SCORE[this.mood];
    const t = this.mixer?.now ?? null;
    if (!zone.gap || t === null || !this.playing) return this.untilBeat(least);
    const len = barLength(zone);
    const into = (((zone.gap[0] - (this.step - this.from)) % len) + len) % len;
    const next = this.nextStep + into * this.sixteenth - t;
    const long = len * this.sixteenth;
    return next + Math.ceil((least - next) / long) * long;
  }

  // --- what the effects ask and tell it ------------------------------------------------------------------

  /** The chord that is sounding at `t`. */
  barAt(t: number): Bar {
    while (this.bars.length > 1 && this.bars[1].t <= t) this.bars.shift();
    return this.bars[0].bar;
  }

  /** Which step of the mode bell `k` of `n` is, in this place: a note of the theme, or on the walk home the next one up. */
  bell(k: number, n: number): number {
    return this.homeward ? climb(this.mood, k, n) : phrase(this.mood, k, n);
  }

  /** Always the next one up. For what comes after the last fight. */
  climb(k: number, n: number): number {
    return climb(this.mood, k, n);
  }

  /** Note `k` of the theme as this place has it, round and round. */
  theme(k: number): number {
    return phrase(this.mood, k % 8, 8);
  }

  /** Whether it is the back of the page that is up. */
  get reversed(): boolean {
    return this.back;
  }

  /** The walk home, which sounds as it always did. */
  get homeward(): boolean {
    return this.mood === "home";
  }

  /** You rang a bell. Whoever has the tune leans back for it. */
  leanBack(): void {
    if (!this.mixer) return;
    const { tuneFader: fader, ctx } = this.mixer;
    fader.cancelScheduledValues(ctx.currentTime);
    fader.setTargetAtTime(0.42, ctx.currentTime, 0.012);
    fader.setTargetAtTime(1, ctx.currentTime + 0.22, 0.2);
    if (SCORE[this.mood].sides) this.page?.yield(ctx.currentTime);
  }

  /** Down `to` so much, all of them at once, and back up by the end of `secs`. */
  hush(to: number, secs: number): void {
    if (!this.mixer) return;
    const { duck, ctx } = this.mixer;
    const t = ctx.currentTime;
    this.hushed = t + secs;
    duck.cancelScheduledValues(t);
    duck.setValueAtTime(to, t);
    duck.setValueAtTime(to, t + secs * 0.6);
    duck.linearRampToValueAtTime(1, t + secs);
  }

  /**
   * Down a little for `secs`, and up again, both of them gently: something is coming, and it has to be heard over the drums. If they
   * are already down for something bigger, they stay there.
   */
  attend(secs: number): void {
    if (!this.mixer) return;
    const { duck, ctx } = this.mixer;
    const t = ctx.currentTime;
    if (t < this.hushed) return;
    duck.cancelScheduledValues(t);
    duck.setTargetAtTime(ATTENDING, t, 0.03);
    duck.setTargetAtTime(1, t + secs, 0.05);
  }

  /** Whoever is holding a long note lets go of it. */
  breathe(): void {
    if (this.mixer) letGo(this.mixer);
  }

  /** His shield is back. If that cost him something they break off and come back somewhere else; on his `last` they hold nothing back. */
  regroup(spent: boolean, last: boolean): void {
    this.last = last;
    if (!spent || !this.mixer) return;
    this.cued = { place: SCORE[this.mood].form.length - 1, t: this.mixer.ctx.currentTime };
    this.hole = 2;
  }

  // --- keeping time --------------------------------------------------------------------------------------

  get sixteenth(): number {
    return 60 / SCORE[this.mood].bpm / 4;
  }

  /** Everything that falls in the next tenth of a second or so. Called more often than that. */
  private keepUp(): void {
    const { mixer } = this;
    if (!mixer || mixer.now === null || !this.playing) return;
    const zone: Zone = SCORE[this.mood];
    if (this.nextStep < mixer.now - 0.2) this.nextStep = mixer.now + 0.05;
    while (this.nextStep < mixer.now + 0.12) {
      // Told to go somewhere else, they stop dead until there is a beat to go on. The gap is a real one.
      if (!this.cued || (this.nextStep >= this.cued.t && this.step % zone.foot === 0)) {
        const step = this.count(mixer, zone, this.nextStep);
        if (mixer.hasMusic) {
          if (this.page && zone.sides) playInside(step, this.page, this.back, this.pressed);
          else play(step);
        }
      }
      this.step++;
      this.nextStep += this.sixteenth;
    }
  }

  /** On to the next eight bars or so: what comes next, or where it has been told to go, or somewhere to wait. */
  private moveOn(zone: Zone, idle: boolean): void {
    this.from = this.step;
    if (this.cued) this.place = this.cued.place;
    else if (zone.calm && idle && this.section !== zone.calm) {
      this.section = zone.calm;
      return;
    } else this.place = this.after(zone, this.place);
    if (this.place === 0 && !this.cued) this.pass++;
    this.cued = null;
    this.section = zone.form[this.place];
  }

  /** Which part of the form comes after that one, leaving out those that are for when you are pressed harder, or less hard. */
  private after(zone: Zone, place: number): number {
    const { form } = zone;
    for (let i = 1; i <= form.length; i++) {
      const next = (place + i) % form.length;
      const { press: [from, to] = [0, Infinity] } = form[next];
      if (from <= this.pressed && this.pressed <= to) return next;
    }
    return 0;
  }

  /** Works out where we are, whether or not anybody is going to hear it, and changes whatever changes there. */
  private count(mixer: Mixer, zone: Zone, t: number): Step {
    const len = barLength(zone);
    const since = this.step - this.from;
    if (this.cued) this.moveOn(zone, false);
    else if (since % len === 0) {
      const over = since >= len * this.section.bars.length;
      if (over || (this.section === zone.calm && this.chain > 2)) this.moveOn(zone, over && this.chain < 2 && !this.let);
    }
    const { section } = this;
    const { bars } = section;
    const count = this.step - this.from;
    const n = Math.floor(count / len);
    const s = count % len;
    const bar = bars[n];
    const calm = section === zone.calm;
    if (s === 0) {
      if (this.bars[this.bars.length - 1].bar !== bar) this.bars.push({ t, bar });
      const sings = !!section.tune && (this.let || calm || !zone.waits);
      if (sings !== this.singing) this.stirred = true;
      this.singing = sings;
      if (this.hole > 0) this.hole--;
      // Every other time round, the drums get out of the way for two bars.
      else if (n === 4 && this.pass % 2 > 0 && !calm && !this.let) this.hole = 2;
    }
    let group = 0;
    let at = 0;
    while (at + zone.groups[group] <= s) at += zone.groups[group++];
    const accent = s === at;
    const late = group === zone.groups.length - 1;
    if (accent && this.stirred) this.setFaders(t);
    // Everybody stops, just before it comes round again, and the drums fall through the hole.
    const stop = late && n === bars.length - 1 && this.after(zone, this.place) <= this.place && !calm && !!section.fill;
    // Your four, across all of his: whatever he counts, the first of yours is on the first of his. They needn't fall on a sixteenth.
    const long = cycleLength(zone);
    const beat = Math.ceil(((count % long) * 4) / long);
    const into = (beat * long) / 4 - (count % long);
    return {
      mixer,
      t,
      six: this.sixteenth,
      zone,
      section,
      step: this.step,
      count,
      s,
      n,
      len,
      bar,
      next: bars[(n + 1) % bars.length],
      accent,
      late,
      calm,
      stop,
      four: beat < 4 && into < 1 && !zone.empty ? { beat, late: into * this.sixteenth } : null,
      singing: this.singing,
      again: this.pass % 2 > 0,
      fill: section.fill?.[Math.max(0, this.pass) % section.fill.length],
      hole: this.hole,
      chain: this.chain,
      high: this.chain >= 4 || this.last || this.pressed > 0,
      fills: this.mood !== "home",
    };
  }

  /** How loud each of them is, from `t` on. */
  private setFaders(t: number): void {
    if (!this.mixer) return;
    const { layers, bandTone } = this.mixer;
    const { mood, playing } = this;
    this.stirred = false;
    const c = Math.min(8, this.chain) / 8;
    const quiet = mood === "title" || mood === "home";
    const set = (part: GainNode, level: number, secs: number) => part.gain.setTargetAtTime(playing ? level : 0, t, playing ? secs : 0.12);
    const up = c > 0 ? 0.08 : 0.25;
    set(layers.bass, mood === "title" ? 0.46 * c : mood === "home" ? 0.34 + 0.12 * c : 0.46, 0.08);
    set(layers.drums, mood === "title" ? 0.4 * Math.max(0, c - 0.25) : quiet ? 0.3 : 0.28 + 0.16 * c, 0.08);
    set(layers.four, quiet ? 0.8 : 0.5 + 0.3 * c, 0.08);
    // The other guitars sit back for whoever has the tune.
    const room = this.singing ? 0.68 : 1;
    set(layers.tap, quiet ? 0.4 : (0.28 + 0.24 * c) * room, up);
    set(layers.weave, quiet ? 0 : 0.34 * Math.max(0, c - 0.25) * room, up);
    set(layers.chords, quiet ? 0.42 : 0.3 + 0.14 * c, 0.1);
    set(layers.pad, quiet ? 0 : 0.5, 0.2);
    set(layers.tune, 1, 0.05);
    this.setPage(set, up);
    bandTone.setTargetAtTime(quiet ? 3200 : 2200 + 7000 * c * c, t, up);
  }

  /** The same for both sides of the page. Being hard pressed counts for as much as having stayed up a long time. */
  private setPage(set: (part: GainNode, level: number, secs: number) => void, up: number): void {
    if (!this.page) return;
    const { sides } = SCORE[this.mood];
    const c = Math.max(0.4 + 0.3 * this.pressed, Math.min(8, this.chain) / 8);
    for (const side of ["front", "back"] as const) {
      const { layers } = this.page[side];
      const on = sides ? (sides[side].loud ?? 1) : 0;
      set(layers.tap, on * (0.26 + 0.2 * c), up);
      set(layers.chords, on * (0.3 + 0.12 * c), 0.1);
      set(layers.held, on * 0.5, 0.2);
      set(layers.drums, on * (0.24 + 0.2 * c), 0.08);
      set(layers.second, on * 0.72, 0.08);
      set(layers.tune, on, 0.05);
    }
  }
}

/** The only one there is. The game has it as `audio.band`. */
export const band = new Band();
