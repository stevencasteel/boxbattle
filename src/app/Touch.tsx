import { useRef, useState, type PointerEvent } from "react";
import type { Input } from "@/game/player/input";
import type { Action } from "@/game/save";

const DEAD = 14;

/** Left thumb: a stick that appears wherever it lands. Right thumb: three buttons. */
export function Touch({ input }: { input: Input }) {
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);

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
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    origin.current = { x: e.clientX, y: e.clientY };
    setStick({ x: e.clientX - box.left, y: e.clientY - box.top, dx: 0, dy: 0 });
  };
  const move = (e: PointerEvent) => {
    if (!origin.current) return;
    const dx = e.clientX - origin.current.x;
    const dy = e.clientY - origin.current.y;
    const k = Math.min(1, 46 / (Math.hypot(dx, dy) || 1));
    setStick((s) => s && { ...s, dx: dx * k, dy: dy * k });
    steer(dx, dy);
  };
  const up = () => {
    origin.current = null;
    setStick(null);
    steer(0, 0);
  };

  const button = (a: Action, label: string) => (
    <button
      className={`pad-${a}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.press(a, true);
      }}
      onPointerUp={() => input.press(a, false)}
      onPointerCancel={() => input.press(a, false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );

  return (
    <div className="pad">
      <div className="stick" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {stick ? (
          <i style={{ left: stick.x, top: stick.y }}>
            <b style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }} />
          </i>
        ) : (
          <span>Move</span>
        )}
      </div>
      <div className="buttons">
        {button("dash", "Dash")}
        {button("slash", "Strike")}
        {button("jump", "Jump")}
      </div>
    </div>
  );
}
