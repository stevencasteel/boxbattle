import { clock } from "@/engine/time";
import type { Told } from "@/game/save";
import { NUMBER } from "@/game/world/wards";
import type { BossId } from "../bosses/boss";
import { FACES, type FaceId } from "../faces";
import { progress } from "../progress";
import type { News } from "../stack";

/**
 * What the small red square has to say, which is very little: one thing in a visit at the most, about something that has happened,
 * and as a rule never again. It is made up as you come in, and he keeps it until you are standing there. How many of them you have
 * beaten he doesn't say: he puts it on the wall.
 */
export interface Remark {
  /** What it is written down as having been, if he only ever says it once. */
  key?: string;
  text: string;
  /** How long it is up for, and what he does with himself: hops about, or looks at something. */
  life?: number;
  glad?: number;
}
type Line = readonly [key: string, so: unknown, text: string];

/** Losing to somebody this often is worth a word; and so is this many falls; and this many seconds with nothing to show for them. */
const OFTEN = 5;
const LOTS = 12;
const MANY = 100;
const LONG = 600;

/** About whoever it was, now that they aren't. */
const BEATEN: Readonly<Record<BossId, string>> = {
  punch: "He was only hungry.",
  shears: "They were a pair, once.",
  compass: "She never used to miss.",
  blot: "It never knew what to be.",
  stamp: "He had it all in writing.",
  hand: "It only wanted the lid on.",
};

/** And about whoever it is, when they have sent you back down here. */
const LOST: Readonly<Record<BossId, string>> = {
  punch: "He does that to everybody.",
  shears: "After you. No, after you.",
  compass: "She does that every morning.",
  blot: "I thought that was you.",
  stamp: "He did me on both sides.",
  hand: "It put me back, too.",
};

/** What you had on when you did it. */
const WITH: Readonly<Record<FaceId, string>> = {
  corrugate: "It had teeth in it.",
  workbasket: "That was a neat cut.",
  board: "You sent it back.",
  spill: "Both sides at once.",
  post: "I heard that from here.",
  lid: "You hardly came down.",
};

/** How many offcuts you have, for as many as there is something to say about. */
const CUTS: Readonly<Record<number, string>> = {
  1: "Half.",
  2: "That’s a side.",
  4: "That’s a corner.",
  6: "Half of it.",
  9: "It nearly stands up.",
  11: "One more.",
};

/** About the stack. That comes before anything else. */
function ofStack({ all, bare, time, got }: News): Remark | null {
  if (all) return { text: bare ? `On one edge. ${clock(time)}.` : `All of them, in ${clock(time)}.`, life: 3, glad: 3 };
  return got ? { text: `${NUMBER[got]}.`, life: 1.5 } : null;
}

const first = (all: readonly Line[]): Remark | null => {
  const it = all.find(([key, so]) => so && !progress.now.told.includes(key));
  return it ? { key: it[0], text: it[2], glad: 1 } : null;
};

/** You have beaten somebody, just now. What was out of the way about it, if anything was; and otherwise them, or how you did it. */
function ofWin({ who, goes, edges, through, worn }: Told, n: number): Remark | null {
  const them: Line = [`won-${who}`, who in BEATEN, BEATEN[who as BossId]];
  const how: Line[] = [
    ["stopped", goes >= LOTS, "I nearly stopped counting."],
    ["often", goes >= OFTEN, "That took some doing."],
    ...worn.map((f): Line => [`with-${f}`, f in WITH, WITH[f as FaceId]]),
    ["nothing", n > 1 && !worn.length, "With nothing on."],
  ];
  return first([
    ["close", edges === 1, "That was your last one."],
    ["round", !through, "You went round."],
    ["first", !goes, "First go."],
    // Turn about, or he would only ever talk about one of you.
    ...(n % 2 ? [...how, them] : [them, ...how]),
  ]);
}

/** Or they have beaten you, and you have come away. */
const ofLoss = ({ who }: Told): Remark | null =>
  first([
    [`lost-${who}`, who in LOST, LOST[who as BossId]],
    [`again-${who}`, (progress.now.lost[who] ?? 0) >= OFTEN, "That one again."],
    ["pencil", (progress.now.lost[who] ?? 0) >= LOTS, "I need a new pencil."],
  ]);

/** And when all of that has been said, he still likes to be asked. These come round again. */
const STILL = [
  "Still here.",
  "It’s quiet, now.",
  "I had a sleep.",
  "Listen to it creak.",
  "You’ve grown, I think.",
  "Mind the curly bits.",
];
let nth = 0;

/** The first of these that is so, and that he hasn't said. */
export function remark(news: News | null, cuts: number): Remark | null {
  const { now, worn } = progress;
  const n = now.won.length;
  const have = now.cuts.length;
  if (news) return ofStack(news);
  const { last } = now;
  const all = cuts > 0 && have >= cuts;
  return (
    first([
      ["back", now.out, "You came back."],
      ["made", all, "There’s no bottom."],
    ]) ??
    (last?.won ? ofWin(last, n) : null) ??
    (CUTS[have] ? first([[`cuts-${have}`, true, CUTS[have]]]) : null) ??
    (last && !last.won ? ofLoss(last) : null) ??
    first([
      ["high", now.seam !== null, "Nice, up there."],
      ["everything", now.seam !== null && now.bare !== null && all && now.out, "That’s everything. Stay, if you like."],
      ["both", worn.front && worn.back, "Something for each side."],
      ["just", n > 1 && !worn.front && !worn.back, "Just you, then."],
      ["corner", n > 4, "I got a corner in."],
      ["falls", now.falls >= MANY, "That was a hundred."],
      ["kept", now.seen > 0 && now.time - now.seen > LONG, "I kept count."],
      ["home", now.out && n >= FACES.length, "I live here now."],
      ["hour", now.time > 3600, "That’s an hour. I don’t mind."],
      ["more", now.falls >= MANY * 3, "I’ve run out of wall."],
      ["idle", now.out, "I was going to try the wall."],
    ]) ??
    (now.out ? { text: STILL[nth++ % STILL.length] } : null)
  );
}

/** He has said it. */
export function said({ key }: Remark): void {
  if (key) progress.now.told.push(key);
}
