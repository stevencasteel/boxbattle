import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Input } from "@/game/player/input";
import type { Action } from "@/game/save";
import { crescent, hatch, round, scratches, shape, specks } from "./cut";

interface Pad {
  action: Action;
  name: string;
  card: string;
  /** What is stuck to the middle of it. */
  sign: string;
  scratches: string;
}

/** In the order a thumb meets them, from the corner up. Where they go, and how big, is in touch.css. */
const PADS: readonly Pad[] = [
  {
    action: "jump",
    name: "Jump",
    card: round(50, 4),
    // Up.
    sign: shape(
      [
        [1, -34],
        [31, 0],
        [13, 0],
        [11, 29],
        [-12, 28],
        [-13, -1],
        [-30, -2],
      ],
      3
    ),
    scratches: scratches(54, 17, 3),
  },
  {
    action: "slash",
    name: "Strike",
    card: round(50, 9),
    sign: crescent(-13, -14, 44, 23, -0.5, 1.95),
    scratches: scratches(54, 15, 8, 14),
  },
  {
    action: "dash",
    name: "Dash",
    card: round(50, 23, 15),
    // You, and where you were a moment ago.
    sign:
      shape(
        [
          [0, -18],
          [35, -17],
          [34, 18],
          [1, 17],
        ],
        3
      ) +
      shape(
        [
          [-6, -16],
          [-5, -7],
          [-32, -11],
        ],
        4
      ) +
      shape(
        [
          [-6, -4],
          [-5, 5],
          [-40, 1],
        ],
        5
      ) +
      shape(
        [
          [-6, 8],
          [-5, 17],
          [-29, 12],
        ],
        6
      ),
    scratches: scratches(54, 19, 12, 11),
  },
];

const HATCH = PADS.map((_, i) => hatch(50, i * 40 + 7));
const SPECKS = PADS.map((_, i) => specks(34, i * 60 + 5));

/** A thumb that comes down this far outside the edge of one still meant it. */
const NEAR = 24;
/** And one that has pressed it may wander this far off it before it is let go: how long you hold a jump matters. */
const STRAY = 40;

const buzz = () => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(8);
};

/** Right thumb: strike, jump and dash. It can go from one to the next without being lifted. */
export function Buttons({ input }: { input: Input }) {
  const area = useRef<HTMLDivElement>(null);
  /** What each finger is on, or null for nothing. */
  const fingers = useRef(new Map<number, Action | null>());
  const [held, setHeld] = useState<readonly Action[]>([]);

  const put = (finger: number, on: Action | null) => {
    const all = fingers.current;
    const was = all.get(finger) ?? null;
    all.set(finger, on);
    if (was === on) return;
    if (was && ![...all.values()].includes(was)) input.press(was, false);
    if (on) {
      input.press(on, true);
      buzz();
    }
    setHeld([...all.values()].filter((a) => a !== null));
  };

  /** The one nearest to there, and how far outside its edge that is. */
  const nearest = (e: PointerEvent): { action: Action; off: number } =>
    [...area.current!.children]
      .map((b, i) => {
        const { left, top, width } = b.getBoundingClientRect();
        return { action: PADS[i].action, off: Math.hypot(e.clientX - left - width / 2, e.clientY - top - width / 2) - width / 2 };
      })
      .reduce((a, b) => (b.off < a.off ? b : a));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { action, off } = nearest(e);
    put(e.pointerId, off < NEAR ? action : null);
  };
  const move = (e: PointerEvent) => {
    const on = fingers.current.get(e.pointerId);
    if (on === undefined) return;
    const { action, off } = nearest(e);
    if (off < 0) put(e.pointerId, action);
    // Off all of them, or over the gap: it is still on the last one, until it is well away.
    else if (on && off > STRAY) put(e.pointerId, null);
  };
  const up = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return;
    put(e.pointerId, null);
    fingers.current.delete(e.pointerId);
  };

  // Put away with a thumb still on it, there is nobody left to hear the thumb come up.
  useEffect(
    () => () => {
      for (const { action } of PADS) if (input.touch[action]) input.press(action, false);
    },
    [input]
  );

  return (
    <div
      ref={area}
      className="buttons"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(e) => e.preventDefault()}
    >
      {PADS.map(({ action, name, card, sign, scratches }, i) => (
        <button key={action} className={`pad-${action} ${held.includes(action) ? "held" : ""}`} aria-label={name}>
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <path className="scratches" d={scratches} />
            <path className="shadow" d={card} />
            <path className="thick" d={card} />
            <path className="face" d={card} />
            <path className="hatch" d={HATCH[i]} />
            <path className="sign shadow" d={sign} />
            <path className="sign" d={sign} />
            <path className="specks" d={SPECKS[i]} />
          </svg>
        </button>
      ))}
    </div>
  );
}
