/**
 * How hard is each fight? Bots of four different abilities have several goes at every one, and this says how
 * often they fall, how long it takes them, and what it was that hurt.
 *
 *   npm run build && npm run qa:fights        [--acts 1,2,3] [--seeds 12] [--skill 0.12,0.25,0.5,1]
 *
 * Fails if anybody is still there after ten minutes, or if anything throws.
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const acts = arg("acts", "1,2,3,4,5,6").split(",").map(Number);
const skills = arg("skill", "0.12,0.25,0.5,1").split(",").map(Number);
const seeds = Number(arg("seeds", "12"));
const { page, errors, close } = await open();
const rows = await Promise.all(
  acts.map(async (n) => {
    const p = await page();
    await p.addScriptTag({ path: path.join(here, "bot.js") });
    return p.evaluate(
      ([act, skills, seeds]) => {
        const { game: g, step } = window.__BOX__;
        const why = {};
        const row = { fight: act + 1 };
        const { hurt } = Object.getPrototypeOf(g.player);
        g.player.hurt = function (...a) {
          const was = this.edgeCount;
          const out = hurt.apply(this, a);
          if (this.edgeCount < was) why[g.king.mind.last || "?"] = (why[g.king.mind.last || "?"] ?? 0) + 1;
          return out;
        };
        let [stuck, shields, guarded, n] = [0, 0, 0, 0];
        for (const skill of skills) {
          let [falls, secs, clean] = [0, 0, 0];
          for (let seed = 1; seed <= seeds; seed++) {
            g.reseed(seed * 7 + act);
            g.debugFight(act);
            g.run.falls = 0;
            const play = window.makeBot(skill);
            let t = 0;
            for (; t < 60 * 600 && g.fight === act; t++) {
              step(1, g.scene === "fight" ? play() : [], false);
              if (g.scene === "fight" && !(g.shield.open > 0)) guarded++;
            }
            if (g.fight === act) stuck++;
            falls += g.run.falls;
            secs += t / 60;
            clean += g.run.falls ? 0 : 1;
            shields += g.shield.nth;
            n++;
          }
          row[`${skill} falls`] = +(falls / seeds).toFixed(1);
          row[`${skill} s`] = Math.round(secs / seeds);
          row[`${skill} first go`] = `${Math.round((100 * clean) / seeds)}%`;
        }
        row["behind it"] = `${Math.round(guarded / 60 / n)}s`;
        row.stuck = stuck;
        row.why = Object.entries(why)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([k, v]) => `${k} ${v}`)
          .join(", ");
        return row;
      },
      [n - 1, skills, seeds]
    );
  })
);
await close();
for (const { why, ...r } of rows)
  console.log(
    Object.entries(r)
      .map(([k, v]) => `${k} ${v}`)
      .join(" | "),
    "\n    ",
    why
  );
if (errors.length) console.error([...new Set(errors)].join("\n"));
const bad = errors.length > 0 || rows.some((r) => r.stuck);
console.log(bad ? "FAILED" : "Nobody was left there.");
process.exit(bad ? 1 : 0);
