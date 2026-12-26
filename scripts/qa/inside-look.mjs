/**
 * Pictures of the box, into shots/inside: each room as it is when you come in, from both sides of the page, and all of it at once.
 *
 *   npm run build && node scripts/qa/inside-look.mjs [--room corrugate-1] [--side back] [--x 1200 --y 500]
 */
import fs from "fs";
import { arg, open } from "./browser.mjs";

fs.mkdirSync("shots/inside", { recursive: true });
const { page, errors, close } = await open();
try {
  const p = await page({ viewport: { width: 1000, height: 1000 } });
  const only = arg("room", null);
  const ids = (await p.evaluate(() => window.__BOX__.rooms().map((r) => r.id))).filter((id) => !only || id === only);
  for (const id of ids) {
    const size = await p.evaluate((id) => {
      const { game: g } = window.__BOX__;
      g.debugInside(id);
      window.__BOX__.step(30);
      return [g.inside.room.wide, g.inside.room.high];
    }, id);
    for (const side of ["front", "back"]) {
      // A window at a time, all the way across and down.
      let n = 0;
      for (let y = 0; y < size[1]; y += 1000)
        for (let x = 0; x < size[0]; x += 1000) {
          await p.evaluate(
            ([x, y, side]) => {
              const { game: g } = window.__BOX__;
              g.inside.page.show(side);
              g.inside.page.since = 99;
              Object.assign(g.cam, { x, y, px: x, py: y });
              g.redraw();
            },
            [Math.min(x, size[0] - 1000), Math.min(y, size[1] - 1000), side]
          );
          await p.screenshot({ path: `shots/inside/${id}-${side}-${n++}.png` });
        }
    }
  }
} finally {
  await close();
}
if (errors.length) console.error(errors);
process.exit(errors.length ? 1 : 0);
