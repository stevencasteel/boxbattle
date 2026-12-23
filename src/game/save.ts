/** One profile, in localStorage: settings, bindings and the best run. */
export type Action = "left" | "right" | "up" | "down" | "jump" | "slash" | "dash";
export const ACTIONS: readonly Action[] = ["left", "right", "up", "down", "jump", "slash", "dash"];

export type Bindings = Record<Action, string[]>;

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
});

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
