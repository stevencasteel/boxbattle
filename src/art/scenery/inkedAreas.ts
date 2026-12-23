/**
 * Most of a sheet of scenery is holes. This finds the parts of it that aren't, so that only those need laying down
 * each frame and only those need keeping.
 */

import { newCanvas } from "@/art/paper/pen";

/** Left, top, width and height, in the sheet's own pixels. */
export type Area = [x: number, y: number, w: number, h: number];

/** Every `step`th pixel of a sheet. */
function sampled(img: HTMLCanvasElement, step: number): { w: number; h: number; inked(x: number, y: number): boolean } {
  const [c, q] = newCanvas(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  return { w: c.width, h: c.height, inked: (x, y) => data[(y * c.width + x) * 4 + 3] > 0 };
}

const STEP = 8;
const CELL = 8;
/** The parts with anything on them, edge to edge. A good fit, for when the sheet lies square to the window. */
export function inkedTiles(img: HTMLCanvasElement): Area[] {
  const { w: across, h: down, inked } = sampled(img, STEP);
  const cell = (x0: number, y0: number) => {
    // Looks a little past its own edges, in case something fell between the samples.
    for (let y = Math.max(0, y0 - 2); y < Math.min(down, y0 + CELL + 2); y++)
      for (let x = Math.max(0, x0 - 2); x < Math.min(across, x0 + CELL + 2); x++) if (inked(x, y)) return true;
    return false;
  };
  const areas: Area[] = [];
  for (let y = 0; y < down; y += CELL) {
    for (let x = 0; x < across; x += CELL) {
      if (!cell(x, y)) continue;
      const from = x;
      while (x + CELL < across && cell(x + CELL, y)) x += CELL;
      const [px, w] = [from * STEP, Math.min(img.width, (x + CELL) * STEP) - from * STEP];
      const h = Math.min(STEP * CELL, img.height - y * STEP);
      // The same run as the row above is one taller piece.
      const above = areas.find((p) => p[0] === px && p[2] === w && p[1] + p[3] === y * STEP);
      if (above) above[3] += h;
      else areas.push([px, y * STEP, w, h]);
    }
  }
  return areas;
}

/** The same, cut only where there is nothing, for when the sheet is stretched or leaning and a join would show. */
export function islands(img: HTMLCanvasElement): Area[] {
  const step = Math.max(1, Math.round(img.width / 110));
  const { w, h, inked } = sampled(img, step);
  type Box = [left: number, top: number, right: number, bottom: number];
  let boxes: Box[] = [];
  // Every run in every row, with some room round it; and then any that touch are one.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inked(x, y)) continue;
      const from = x;
      while (x + 1 < w && inked(x + 1, y)) x++;
      let run: Box = [from - 2, y - 2, x + 3, y + 3];
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b[0] > run[2] || b[2] < run[0] || b[1] > run[3] || b[3] < run[1]) continue;
        run = [Math.min(b[0], run[0]), Math.min(b[1], run[1]), Math.max(b[2], run[2]), Math.max(b[3], run[3])];
        boxes.splice(i, 1);
        i = -1;
      }
      boxes.push(run);
    }
  }
  // A great many little ones is no better than all of it.
  if (boxes.length > 12) boxes = [[0, 0, w, h]];
  return boxes.map(([x0, y0, x1, y1]) => {
    const [x, y] = [Math.max(0, x0 * step), Math.max(0, y0 * step)];
    return [x, y, Math.min(img.width, x1 * step) - x, Math.min(img.height, y1 * step) - y];
  });
}
