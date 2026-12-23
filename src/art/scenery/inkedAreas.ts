import { sheet } from "@/art/paper/pen";
import type { Print } from "./prints";

/** TEMP */

/** Most of a sheet is holes. Laying down only the rest of it is a good deal less work. */
export function pieces(img: HTMLCanvasElement): Print["parts"] {
  const step = 8;
  const cell = 8;
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  const inked = (x0: number, y0: number) => {
    // Looks a little past its own edges, in case something fell between the samples.
    for (let y = Math.max(0, y0 - 2); y < Math.min(c.height, y0 + cell + 2); y++)
      for (let x = Math.max(0, x0 - 2); x < Math.min(c.width, x0 + cell + 2); x++) if (data[(y * c.width + x) * 4 + 3]) return true;
    return false;
  };
  const size = step * cell;
  const parts: Print["parts"] = [];
  for (let y = 0; y < c.height; y += cell) {
    for (let x = 0; x < c.width; x += cell) {
      if (!inked(x, y)) continue;
      const from = x;
      while (x + cell < c.width && inked(x + cell, y)) x += cell;
      const [px, w] = [from * step, Math.min(img.width, (x + cell) * step) - from * step];
      const h = Math.min(size, img.height - y * step);
      // The same run as the row above is one taller piece.
      const above = parts.find((p) => p[0] === px && p[2] === w && p[1] + p[3] === y * step);
      if (above) above[3] += h;
      else parts.push([px, y * step, w, h]);
    }
  }
  return parts;
}

export function isles(img: HTMLCanvasElement): Print["isles"] {
  const step = Math.max(1, Math.round(img.width / 110));
  const [c, q] = sheet(Math.ceil(img.width / step), Math.ceil(img.height / step));
  q.drawImage(img, 0, 0, img.width / step, img.height / step);
  const { data } = q.getImageData(0, 0, c.width, c.height);
  let boxes: Print["isles"] = [];
  // Every run in every row, with some room round it; and then any that touch are one.
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (!data[(y * c.width + x) * 4 + 3]) continue;
      const from = x;
      while (x + 1 < c.width && data[(y * c.width + x + 1) * 4 + 3]) x++;
      let run: [number, number, number, number] = [from - 2, y - 2, x + 3, y + 3];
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
  if (boxes.length > 12) boxes = [[0, 0, c.width, c.height]];
  return boxes.map(([x0, y0, x1, y1]) => {
    const [x, y] = [Math.max(0, x0 * step), Math.max(0, y0 * step)];
    return [x, y, Math.min(img.width, x1 * step) - x, Math.min(img.height, y1 * step) - y];
  });
}
