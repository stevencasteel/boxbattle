import { draw } from "./render/draw";
import type { Game } from "./game";
import { css } from "./palette";
import { SIZE } from "./tuning";

/** Owns the canvas: keeps it crisp at any size, and runs the frame. */
export function run(game: Game, canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("This browser cannot draw a 2D canvas.");
  let raf = 0;
  let last = performance.now();

  const fit = () => {
    const px = Math.max(1, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
    if (canvas.width !== px) canvas.width = canvas.height = px;
  };
  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  fit();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.manual) draw(ctx, game, canvas.width / SIZE, game.advance(dt));
    page();
  };

  let painted = "";
  const page = () => {
    const wall = css(game.wall);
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
