import { clock } from "@/engine/time";
import { NUMBER } from "@/game/world/wards";
import { FACES } from "../faces";
import { progress } from "../progress";
import type { News } from "../stack";

/**
 * What the small red square has to say, which is very little: one thing in a visit at the most, about something that has happened,
 * and as a rule never again. It is made up as you come in, and he keeps it until you are standing there.
 */
export interface Remark {
  /** What it is written down as having been, if he only ever says it once. */
  key?: string;
  text: string;
  /** How long it is up for, and what he does with himself: hops about, or looks at something. */
  life?: number;
  glad?: number;
  /** And then this is so. */
  then?: () => void;
}

/** Losing to somebody this often is worth a word; and so is this many falls; and this many seconds with nothing to show for them. */
const OFTEN = 5;
const MANY = 100;
const LONG = 600;

/** About the stack. That comes before anything else. */
function ofStack({ all, bare, time, got }: News): Remark | null {
  if (all) return { text: bare ? `On one edge. ${clock(time)}.` : `All of them, in ${clock(time)}.`, life: 3, glad: 3 };
  return got ? { text: `${NUMBER[got]}.`, life: 1.5 } : null;
}

/** The first of these that is so, and that he hasn't said. */
export function remark(news: News | null, cuts: number): Remark | null {
  const { now, worn } = progress;
  const n = now.won.length;
  if (news) return ofStack(news);
  if (n > now.counted) return { text: `${NUMBER[n]}.`, life: 1.7, glad: n > 4 ? 3 : 1, then: () => (now.counted = n) };
  const have = now.cuts.length;
  // Somebody you keep losing to, and have come away from.
  const hard = FACES.some((f) => !progress.has(f.id) && (now.lost[f.boss] ?? 0) >= OFTEN);
  const all: [string, unknown, string][] = [
    ["back", progress.has("lid"), "You came back."],
    ["made", have >= cuts && cuts > 0, "There’s no bottom."],
    ["high", now.seam !== null, "Nice, up there."],
    ["last", have === cuts - 1, "One more."],
    ["half", have > 0, "Half."],
    ["again", hard, "That one again."],
    ["both", worn.front && worn.back, "Something for each side."],
    ["falls", now.falls >= MANY, "That was a hundred."],
    ["kept", !news && now.seen > 0 && now.time - now.seen > LONG, "I kept count."],
  ];
  const it = all.find(([key, so]) => so && !now.told.includes(key));
  return it ? { key: it[0], text: it[2], glad: 1 } : null;
}

/** He has said it. */
export function said({ key, then }: Remark): void {
  if (key) progress.now.told.push(key);
  then?.();
  progress.write();
}
