/**
 * A strip of pictures of a fight in the box, into shots/inside/<who>/: one every so many ticks, played by a hand.
 *
 *   npm run build && node scripts/qa/inside-bout.mjs --who punch [--from 0 --every 20 --count 24 --stage 0]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const who = arg("who", "punch");
const [from, every, count, stage] = [Number(arg("from", 0)), Number(arg("every", 20)), Number(arg("count", 24)), Number(arg("stage", 0))];
fs.mkdirSync(`shots/inside/${who}-${stage}`, { recursive: true });
const { page, errors, close } = await open();
try {
  const p = await page({ viewport: { width: 760, height: 760 } });
  await p.addScriptTag({ path: path.join(here, "hand-inside.js") });
  await p.evaluate(
    ([who, from, stage]) => {
      const { game: g, step } = window.__BOX__;
      g.reseed(3);
      g.debugInside(who);
      window.hand = window.makeHand(2);
      if (stage) {
        for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
        const b = g.inside.boss;
        b.hp = b.hpWas = b.each * (b.bars - stage);
      }
      for (let i = 0; i < from; i++) step(1, g.scene === "bout" ? window.hand() : [], false);
    },
    [who, from, stage]
  );
  for (let n = 0; n < count; n++) {
    await p.evaluate((every) => {
      const { game: g, step } = window.__BOX__;
      for (let i = 0; i < every; i++) step(1, g.scene === "bout" ? window.hand() : [], false);
      g.redraw();
    }, every);
    await p.screenshot({ path: `shots/inside/${who}-${stage}/${String(n).padStart(2, "0")}.png` });
  }
} finally {
  await close();
}
if (errors.length) console.error(errors);
process.exit(errors.length ? 1 : 0);
