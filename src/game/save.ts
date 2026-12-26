/** One profile, in localStorage: settings, bindings and the best run. */
export type Action = "left" | "right" | "up" | "down" | "jump" | "slash" | "dash";
export const ACTIONS: readonly Action[] = ["left", "right", "up", "down", "jump", "slash", "dash"];

export type Bindings = Record<Action, string[]>;

/** A run that isn't over, as it stood at the start of a fight or of a road. */
export interface Kept {
  /** `bottom` is where the two of you stand after the way down. */
  kind: "fight" | "road" | "bottom";
  /** Which fight, or which side of the square. */
  i: number;
  /** On a road, how many ledges you had got to. */
  leg: number;
  time: number;
  falls: number;
  notes: number;
  saved: number;
  /** Falls in this fight, which mercy counts, and what he had left. */
  here: number;
  hp: number;
  /** Unbreakable has made a difference to it, so it sets no times. */
  spared: boolean;
}

/** What came of the last fight they were in, for somebody who would like to say something about it. */
export interface Told {
  who: string;
  won: boolean;
  /** How many times they had been beaten by them, before this. */
  goes: number;
  /** What they had left at the end of it, how often they had gone through, and what they had on. */
  edges: number;
  through: number;
  worn: string[];
}

/** How far somebody has got inside the box. */
export interface Boxed {
  /** The faces that are theirs. */
  won: string[];
  /** Which of those is on each side of them. */
  worn: { front: string | null; back: string | null };
  /** Every offcut they have brought back, by the room it was in. */
  cuts: string[];
  /** The room they were last in, or null if they have never been; and where in it they would be put back to. */
  room: string | null;
  at: [number, number, "front" | "back"] | null;
  /** The same for each of the faces that they haven't won yet: as far as they have got in it. */
  places: Record<string, { room: string; at: [number, number, "front" | "back"] | null; door?: boolean }>;
  /** They have been all the way out of it, and seen how it ends. */
  out: boolean;
  time: number;
  falls: number;
  /** The quickest they have been through the stack; the same on one edge, with nothing on; and the seam. */
  stack: number | null;
  bare: number | null;
  seam: number | null;
  /** Seconds into a climb of the seam that was begun at the bottom of it, or null if there isn't one. */
  climb: number | null;
  /** How many times each of the bosses has beaten them. */
  lost: Record<string, number>;
  last: Told | null;
  /** What the small red square has said to them, so that he only says it once; and how many faces he has counted. */
  told: string[];
  counted: number;
  /** How many of the offcuts he has put up on his wall, and how long they had been in there when they last came by. */
  hung: number;
  seen: number;
}

export interface Save {
  sound: number;
  music: number;
  shake: boolean;
  /** Edges never break. For seeing the ending, or just making noise. */
  unbreakable: boolean;
  bindings: Bindings;
  /** Which game the times below were set in. A best from the single fight can't be raced round the square. */
  edition: number;
  wins: number;
  bestTime: number | null;
  /** How far down each of his lists he had got, so that he goes on from there and not from the top. */
  said: Record<string, number>;
  kept: Kept | null;
  /** Null until they have been in the box. */
  inside: Boxed | null;
}

export const DEFAULT_BINDINGS: Bindings = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  jump: ["KeyX", "Space", "Period"],
  slash: ["KeyC", "KeyJ", "Comma"],
  dash: ["KeyZ", "ShiftLeft", "Slash"],
};

/**
 * Whether a key can be played with. Escape and P pause, and a key held with Ctrl or the command key belongs to the
 * browser, so those two never reach the game either.
 */
export const playable = (code: string): boolean => !!code && !/^(Escape$|KeyP$|Control|Meta|OS)/.test(code);

/** A key does one thing and everything has a key, whatever was saved. */
function mend(saved: Partial<Bindings> | undefined): Bindings {
  const taken = new Set<string>();
  const claim = (keys: unknown) =>
    (Array.isArray(keys) ? keys : []).filter((k): k is string => typeof k === "string" && playable(k) && !taken.has(k) && !!taken.add(k));
  // What was saved first, in the order the game looks them up, so that a key held twice goes on doing what it did.
  const out = Object.fromEntries(ACTIONS.map((a) => [a, claim(saved?.[a])])) as Bindings;
  for (const a of ACTIONS) {
    if (out[a].length) continue;
    out[a] = claim(DEFAULT_BINDINGS[a]);
    if (out[a].length) continue;
    const spare = Object.values(DEFAULT_BINDINGS)
      .flat()
      .find((k) => !taken.has(k));
    if (!spare) return structuredClone(DEFAULT_BINDINGS);
    out[a] = claim([spare]);
  }
  return out;
}

const KEY = "box-battle";
const EDITION = 3;

const fresh = (): Save => ({
  sound: 0.8,
  music: 0.6,
  // A device that asks for less motion starts without it.
  shake: !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  unbreakable: false,
  bindings: structuredClone(DEFAULT_BINDINGS),
  edition: EDITION,
  wins: 0,
  bestTime: null,
  said: {},
  kept: null,
  inside: null,
});

/** Whether the shake was ever chosen. Until it is, it isn't written down, so it can go on following the device. */
let chosen = false;
let untouched = true;

/** Anything odd about it and there is no run: never half of one. */
function sound(k: Partial<Kept> | null | undefined): Kept | null {
  if (!k || typeof k !== "object") return null;
  const last = { fight: 5, road: 3, bottom: 3 };
  const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
  const amount = (v: unknown) => Number.isFinite(v) && (v as number) >= 0;
  const { kind, i, time, falls, notes, saved, here, hp } = k;
  // Neither of these was always written down.
  const { leg = 0, spared = false } = k;
  if (!kind || !Object.keys(last).includes(kind) || !count(i) || i! > last[kind]) return null;
  if (![falls, notes, saved, here, leg].every(count) || !amount(time) || !amount(hp)) return null;
  return { kind, i, leg, time, falls, notes, saved, here, hp, spared: !!spared } as Kept;
}

/** Or there is nothing to say about it. */
function told(k: Partial<Told> | null | undefined): Told | null {
  if (!k || typeof k !== "object" || typeof k.who !== "string") return null;
  const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0);
  const worn = Array.isArray(k.worn) ? k.worn.filter((f): f is string => typeof f === "string") : [];
  return { who: k.who, won: !!k.won, goes: count(k.goes), edges: count(k.edges), through: count(k.through), worn };
}

/** The same for this: what can't be read is left out, and the rest of it kept, because it took somebody a good deal longer. */
function boxed(k: Partial<Boxed> | null | undefined): Boxed | null {
  if (!k || typeof k !== "object") return null;
  const amount = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
  const best = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
  type At = Boxed["at"];
  const spot = (v: unknown): At => {
    const [x, y, side] = Array.isArray(v) ? (v as unknown[]) : [];
    return Number.isFinite(x) && Number.isFinite(y) ? [x as number, y as number, side === "back" ? "back" : "front"] : null;
  };
  const table = <T>(v: unknown): [string, Partial<T>][] =>
    v && typeof v === "object" ? Object.entries(v).filter((e): e is [string, Partial<T>] => !!e[1] && typeof e[1] === "object") : [];
  const won = Array.isArray(k.won) ? k.won.filter((f): f is string => typeof f === "string") : [];
  const on = (f: unknown) => (typeof f === "string" && won.includes(f) ? f : null);
  return {
    won: [...new Set(won)],
    worn: { front: on(k.worn?.front), back: on(k.worn?.back) },
    cuts: Array.isArray(k.cuts) ? [...new Set(k.cuts.filter((c): c is string => typeof c === "string"))] : [],
    room: typeof k.room === "string" ? k.room : null,
    at: spot(k.at),
    places: Object.fromEntries(
      table<Boxed["places"][string]>(k.places)
        .filter(([, p]) => typeof p.room === "string")
        .map(([f, p]) => [f, { room: p.room!, at: spot(p.at), door: p.door === true }])
    ),
    // From before it was written down, anybody who had won had been.
    out: typeof k.out === "boolean" ? k.out : won.includes("lid"),
    time: amount(k.time),
    falls: Math.round(amount(k.falls)),
    stack: best(k.stack),
    bare: best(k.bare),
    seam: best(k.seam),
    climb: best(k.climb),
    lost: Object.fromEntries(Object.entries(k.lost && typeof k.lost === "object" ? k.lost : {}).map(([who, n]) => [who, amount(n)])),
    last: told(k.last),
    told: Array.isArray(k.told) ? k.told.filter((t): t is string => typeof t === "string") : [],
    // From before he counted, he has nothing to say about it.
    counted: typeof k.counted === "number" ? amount(k.counted) : won.length,
    hung: amount(k.hung),
    seen: amount(k.seen),
  };
}

function load(): Save {
  const base = fresh();
  untouched = base.shake;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Save>;
    chosen = typeof raw.shake === "boolean";
    const same = raw.edition === EDITION;
    const unit = (v: unknown, d: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
    return {
      sound: unit(raw.sound, base.sound),
      music: unit(raw.music, base.music),
      shake: raw.shake ?? base.shake,
      unbreakable: raw.unbreakable ?? base.unbreakable,
      bindings: mend(raw.bindings),
      edition: EDITION,
      wins: same ? Number(raw.wins) || 0 : 0,
      bestTime: same && typeof raw.bestTime === "number" ? raw.bestTime : null,
      said: raw.said && typeof raw.said === "object" ? raw.said : {},
      kept: same ? sound(raw.kept) : null,
      inside: same ? boxed(raw.inside) : null,
    };
  } catch {
    return base;
  }
}

export const save: Save = load();

const parts = (s: Save): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, JSON.stringify(v)]));
/** What this tab last read or wrote, part by part. */
let mine = parts(save);

/** Another tab may have got further. Only if nothing here is still waiting to be written. */
export function catchUp(): void {
  try {
    const disk = JSON.parse(localStorage.getItem(KEY)!) as Partial<Save>;
    if (disk.edition !== EDITION || JSON.stringify(save.kept) !== mine.kept) return;
    save.kept = sound(disk.kept);
    mine.kept = JSON.stringify(save.kept);
  } catch {
    // Nothing to catch up with.
  }
}

/** The next one of these, and it is remembered that it has been. */
export function nextOf<T>(key: string, lines: readonly T[]): T {
  const n = Number(save.said[key]) || 0;
  save.said[key] = n + 1;
  persist();
  return lines[n % lines.length];
}

export function persist(): void {
  chosen ||= save.shake !== untouched;
  try {
    let disk: Partial<Save> = {};
    try {
      disk = (JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}) as Partial<Save>;
    } catch {
      // Unreadable: write it afresh.
    }
    // A newer game's save is not ours to write over.
    if (Number(disk.edition) > EDITION) return;
    const now = parts(save);
    const out: Record<string, unknown> = { ...save, shake: chosen ? save.shake : undefined };
    if (disk.edition === EDITION) {
      // Only what this tab has changed. The rest stays as whoever wrote last left it.
      for (const k of Object.keys(now)) if (now[k] === mine[k]) out[k] = disk[k as keyof Save];
      // Records only ever get better.
      out.wins = Math.max(save.wins, Number(disk.wins) || 0);
      const times = [save.bestTime, disk.bestTime].filter((t): t is number => typeof t === "number");
      out.bestTime = times.length ? Math.min(...times) : null;
    }
    localStorage.setItem(KEY, JSON.stringify(out));
    mine = now;
  } catch {
    // Private mode or a sandboxed iframe: play on without saving.
  }
}

const NAMES: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Space: "Space",
  Period: ".",
  Comma: ",",
  Slash: "/",
  Semicolon: ";",
  Quote: "'",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl",
  AltLeft: "Alt",
  AltRight: "Alt",
  Enter: "Enter",
};

export const keyName = (code: string): string => NAMES[code] ?? code.replace(/^(Key|Digit|Numpad)/, "");
