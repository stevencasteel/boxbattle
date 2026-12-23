import { draw } from "@/art/draw";
import type { Game } from "@/game/game";
import { css } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/**
 * Watches how long frames are taking. If the machine can't keep up it is given a smaller picture to fill,
 * and if that turns out not to help (some screens only go that fast) it gets the big one back.
 */
function pacer(): { size: number; frame(ms: number): boolean } {
  const SIZES = [1, 0.8, 0.64, 0.5];
  let level = 0;
  // Nothing is judged while it is still settling in.
  let n = -90;
  let sum = 0;
  let was = 0;
  let done = false;
  return {
    size: 1,
    frame(ms) {
      // Longer than this is a hitch, or another tab.
      if (done || ms > 120) return false;
      if (++n <= 0) return false;
      sum += ms;
      if (n < 100) return false;
      const mean = sum / n;
      n = sum = 0;
      const helped = !was || mean < was * 0.95;
      was = 0;
      if (!helped) {
        level--;
        done = true;
      } else if (mean > 19.5 && level < SIZES.length - 1) {
        was = mean;
        level++;
      } else return false;
      n = -90;
      this.size = SIZES[level];
      return true;
    },
  };
}

/** Owns the canvas: keeps it crisp at any size, and runs the frame. */
export function run(game: Game, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("This browser cannot draw a 2D canvas.");
  let raf = 0;
  let last = performance.now();

  const pace = pacer();
  const fit = () => {
    const px = Math.max(1, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1) * pace.size));
    if (canvas.width !== px) canvas.width = canvas.height = px;
  };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  fit();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    if (!game.manual && pace.frame(now - last)) fit();
    last = now;
    if (!game.manual) draw(ctx, game, canvas.width / SIZE, game.advance(dt));
    page();
  };

  let painted = "";
  const page = () => {
    const wall = css(game.backdrop.wall);
    if (wall === painted) return;
    painted = wall;
    document.documentElement.style.setProperty("--wall", wall);
  };
  raf = requestAnimationFrame(frame);
  game.redraw = () => draw(ctx, game, canvas.width / SIZE, 1);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
  };
}
