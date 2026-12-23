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
  time: number;
  falls: number;
  notes: number;
  saved: number;
  /** Falls in this fight, which mercy counts, and what he had left. */
  here: number;
  hp: number;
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

const KEY = "box-battle";
const EDITION = 3;

const fresh = (): Save => ({
  sound: 0.8,
  music: 0.6,
  shake: true,
  unbreakable: false,
  bindings: structuredClone(DEFAULT_BINDINGS),
  edition: EDITION,
  wins: 0,
  bestTime: null,
  said: {},
  kept: null,
});

/** Anything odd about it and there is no run: never half of one. */
function sound(k: Partial<Kept> | null | undefined): Kept | null {
  if (!k || typeof k !== "object") return null;
  const last = { fight: 5, road: 3, bottom: 3 };
  const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
  const amount = (v: unknown) => Number.isFinite(v) && (v as number) >= 0;
  const { kind, i, time, falls, notes, saved, here, hp } = k;
  if (!kind || !Object.keys(last).includes(kind) || !count(i) || i! > last[kind]) return null;
  if (![falls, notes, saved, here].every(count) || !amount(time) || !amount(hp)) return null;
  return { kind, i, time, falls, notes, saved, here, hp } as Kept;
}

function load(): Save {
  const base = fresh();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Save>;
    const bindings = { ...base.bindings };
    for (const a of ACTIONS) {
      const keys = raw.bindings?.[a];
      if (Array.isArray(keys) && keys.length > 0 && keys.every((k) => typeof k === "string")) bindings[a] = keys;
    }
    const same = raw.edition === EDITION;
    const unit = (v: unknown, d: number) => (typeof v === "number" && v >= 0 && v <= 1 ? v : d);
    return {
      sound: unit(raw.sound, base.sound),
      music: unit(raw.music, base.music),
      shake: raw.shake ?? base.shake,
      unbreakable: raw.unbreakable ?? base.unbreakable,
      bindings,
      edition: EDITION,
      wins: same ? Number(raw.wins) || 0 : 0,
      bestTime: same && typeof raw.bestTime === "number" ? raw.bestTime : null,
      said: raw.said && typeof raw.said === "object" ? raw.said : {},
      kept: same ? sound(raw.kept) : null,
    };
  } catch {
    return base;
  }
}

export const save: Save = load();

/** The next one of these, and it is remembered that it has been. */
export function nextOf<T>(key: string, lines: readonly T[]): T {
  const n = Number(save.said[key]) || 0;
  save.said[key] = n + 1;
  persist();
  return lines[n % lines.length];
}

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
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
