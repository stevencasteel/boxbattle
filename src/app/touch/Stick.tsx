import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Input } from "@/game/player/input";
import type { Action } from "@/game/save";
import { round, shape } from "./cut";

const DEAD = 14;
/** How far the card slides from the middle. */
const SLIDE = 42;
/** A thumb that goes farther than this takes the whole thing along, so that turning round is never far. */
const LEASH = 64;

const WELL = round(60, 12, 19);
const CARD = shape(
  [
    [-25, -26],
    [26, -25],
    [25, 26],
    [-26, 25],
  ],
  7
);
/** You are folded once, corner to corner, and so is this. */
const FOLD = shape(
  [
    [26, -25],
    [25, 26],
    [-26, 25],
  ],
  7
);
const MARK = shape(
  [
    [0, -56],
    [13, -43],
    [-12, -42],
  ],
  5,
  0.6
);
const WAYS = [
  ["up", 0],
  ["right", 90],
  ["down", 180],
  ["left", 270],
] as const satisfies readonly (readonly [Action, number])[];

interface Thumb {
  finger: number;
  /** The middle, and how far the thumb is from it. */
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Left thumb: a square of card in a shallow well, which is wherever the thumb comes down. */
export function Stick({ input }: { input: Input }) {
  const thumb = useRef<Thumb | null>(null);
  const [shown, setShown] = useState<Thumb | null>(null);

  const steer = (dx: number, dy: number) => {
    const set = (a: Action, on: boolean) => {
      if (input.touch[a] !== on) input.press(a, on);
    };
    const flat = Math.abs(dx) > Math.abs(dy) * 0.45;
    set("left", flat && dx < -DEAD);
    set("right", flat && dx > DEAD);
    set("up", dy < -DEAD * 1.8);
    set("down", dy > DEAD * 1.8);
  };
  const put = (t: Thumb | null) => {
    thumb.current = t;
    steer(t?.dx ?? 0, t?.dy ?? 0);
    setShown(t);
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    put({ finger: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    const t = thumb.current;
    if (t?.finger !== e.pointerId) return;
    const [dx, dy] = [e.clientX - t.x, e.clientY - t.y];
    const k = Math.min(1, LEASH / (Math.hypot(dx, dy) || 1));
    put({ ...t, x: e.clientX - dx * k, y: e.clientY - dy * k, dx: dx * k, dy: dy * k });
  };
  const up = (e: PointerEvent) => {
    if (thumb.current?.finger === e.pointerId) put(null);
  };

  // Put away with a thumb still on it, there is nobody left to hear the thumb come up.
  useEffect(
    () => () => {
      for (const [a] of WAYS) if (input.touch[a]) input.press(a, false);
    },
    [input]
  );

  const found = input.used.has("left") || input.used.has("right");
  return (
    <div className="stick" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
      {shown ? <Well {...shown} input={input} /> : !found && <Well dx={0} dy={0} input={input} />}
    </div>
  );
}

/** Where the thumb is; or, for somebody who hasn't used it yet, where it would like one. */
function Well({ x, y, dx, dy, input }: { x?: number; y?: number; dx: number; dy: number; input: Input }) {
  const k = Math.min(1, SLIDE / (Math.hypot(dx, dy) || 1));
  const slide = `translate(${dx * k}px, ${dy * k}px)`;
  return (
    <svg className={x === undefined ? "resting" : ""} style={{ left: x, top: y }} viewBox="-60 -60 120 120" aria-hidden="true">
      <path className="well" d={WELL} />
      <path className="bottom" d={WELL} />
      {WAYS.map(([a, turn]) => (
        <g key={a} transform={`rotate(${turn})`}>
          <path className={`mark ${x !== undefined && input.touch[a] ? "on" : ""}`} d={MARK} />
        </g>
      ))}
      <g style={{ transform: `${slide} rotate(${dx * k * 0.2}deg)` }}>
        <path className="shadow" d={CARD} />
        <path className="thick" d={CARD} />
        <path className="face" d={CARD} />
        <path className="fold" d={FOLD} />
      </g>
    </svg>
  );
}
