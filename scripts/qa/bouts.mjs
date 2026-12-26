/**
 * Fights everybody in the box, by hands of differing skill, and says how long it takes and what it costs.
 * It is no proof that a fight is a good one, only that it can be won, and can be lost.
 *
 *   npm run build && node scripts/qa/bouts.mjs [--who punch]
 *   node scripts/qa/bouts.mjs --who punch --idle      (by somebody who stands in one place and swings, who ought to lose)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { page, errors, close } = await open();
let failed = true;
try {
  const p0 = await page();
  const who = arg("who", null);
  const dens = (await p0.evaluate(() => window.__BOX__.faces.map((f) => f.den.id))).filter((d) => !who || d === who);
  const idle = process.argv.includes("--idle");
  const queue = dens.flatMap((den) => (idle ? [80, 300, 500, 920] : [0.25, 0.5, 1, 2]).map((skill) => ({ den, skill, idle })));
  const rows = [];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let j; (j = queue.shift()); ) {
        const p = await page();
        await p.addScriptTag({ path: path.join(here, "hand-inside.js") });
        rows.push(
          await p.evaluate(({ den, skill, idle }) => {
            const { game: g, step } = window.__BOX__;
            const out = [];
            for (let seed = 1; seed <= 4; seed++) {
              g.reseed(seed);
              g.debugInside(den);
              const hand = idle ? window.makeIdler(skill) : window.makeHand(skill);
              let ticks = 0;
              let lost = 0;
              let was = 4;
              for (
                let i = 0;
                i < 60 * (idle ? 150 : 420) && g.inside.boss && (g.scene === "bout" || g.scene === "turn" || g.scene === "dead");
                i++
              ) {
                const fighting = g.scene === "bout";
                step(1, fighting ? hand() : [], false);
                if (!fighting) continue;
                ticks++;
                const n = g.player.edgeCount;
                if (n < was) lost++;
                was = n;
              }
              const { boss, bout } = g.inside;
              out.push({ won: !boss || boss.hp <= 0, seconds: Math.round(ticks / 60), falls: bout.falls, lost });
            }
            const mean = (k) => +(out.reduce((a, o) => a + o[k], 0) / out.length).toFixed(1);
            return {
              den,
              [idle ? "stands at" : "skill"]: skill,
              won: `${out.filter((o) => o.won).length}/${out.length}`,
              seconds: mean("seconds"),
              falls: mean("falls"),
              "edges lost": mean("lost"),
            };
          }, j)
        );
        await p.close();
      }
    })
  );
  rows.sort((a, b) => dens.indexOf(a.den) - dens.indexOf(b.den) || (a.skill ?? a["stands at"]) - (b.skill ?? b["stands at"]));
  console.table(rows);
  failed = rows.some((r) => (idle ? r.won !== "0/4" : r.skill >= 1 && r.won !== "4/4"));
} finally {
  await close();
}
if (errors.length) console.error(errors);
process.exit(failed || errors.length ? 1 : 0);
