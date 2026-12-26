/**
 * The six faces, worn in a fight: how long an ordinary hand takes with each of them on each side, against with nothing on. None of
 * them ought to be worth so much that a fight is over before it has begun, and all of them ought to be worth the trouble.
 *
 *   npm run build && node scripts/qa/worn.mjs --who punch
 *   node scripts/qa/worn.mjs --who punch --both        (each by itself, on both sides at once: which of them is best against whom)
 *   node scripts/qa/worn.mjs --who punch --mash        (somebody who only ever dashes, bounces, or stands there. They ought to lose)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const ALL = ["corrugate", "workbasket", "board", "spill", "post", "lid"];
const PAIRS = ALL.flatMap((a, i) => ALL.slice(i + 1).map((b) => [a, b]));
const MASHES = [
  ["dash", null, null],
  ["dash", "corrugate", null],
  ["dash", "corrugate", "spill"],
  ["dash", "corrugate", "post"],
  ["pogo", null, null],
  ["pogo", "post", null],
  ["pogo", "post", "board"],
  ["stand", null, null],
  ["stand", "workbasket", null],
  ["stand", "board", "spill"],
];

const here = path.dirname(fileURLToPath(import.meta.url));
const { page, errors, close } = await open();
const mash = process.argv.includes("--mash");
const who = arg("who", "punch");
const some = Number(arg("seeds", mash ? 3 : 4));
const queue = mash
  ? [...MASHES]
  : process.argv.includes("--both")
    ? [null, ...ALL].map((f) => ["hand", f, f])
    : [[null, null], ...ALL.map((f) => [f, null]), ...ALL.map((f) => [null, f]), ...PAIRS].map(([a, b]) => ["hand", a, b]);
const rows = [];
try {
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let j; (j = queue.shift()); ) {
        const p = await page();
        await p.addScriptTag({ path: path.join(here, "hand-inside.js") });
        rows.push(
          await p.evaluate(
            ([who, [how, front, back], all, seeds]) => {
              const { game: g, step } = window.__BOX__;
              const ways = {
                hand: () => window.makeHand(1),
                stand: (s) => window.makeIdler([300, 500, 700][s % 3]),
                dash: () => {
                  let n = 0;
                  return () => {
                    n++;
                    const to = g.inside.boss.x > g.player.x ? "right" : "left";
                    return n % 8 < 2 ? [to, "dash"] : n % 8 < 5 ? [to, "slash"] : [to];
                  };
                },
                pogo: () => {
                  let n = 0;
                  return () => {
                    n++;
                    const { player: q } = g;
                    const { boss: b } = g.inside;
                    const held = Math.abs(b.x - q.x) > 14 ? [b.x > q.x ? "right" : "left"] : [];
                    if ((q.ground && n % 10 < 5) || (!q.ground && q.vy > 200 && q.y > b.y - 60 && n % 8 < 3)) held.push("jump");
                    if (!q.ground && q.vy > -100 && n % 6 < 3) held.push("down", "slash");
                    return held;
                  };
                },
              };
              let [won, ticks, lost, falls] = [0, 0, 0, 0];
              for (let s = 1; s <= seeds; s++) {
                g.reseed(s);
                let r = s * 7919;
                Math.random = () => (r = (r * 16807) % 2147483647) / 2147483647;
                g.debugInside(who, all, [front, back]);
                const hand = ways[how](s);
                const masher = how !== "hand";
                let was = 4;
                for (let i = 0; i < 60 * 240 && g.inside.boss && ["bout", "turn", "dead"].includes(g.scene); i++) {
                  if (masher && g.inside.bout.falls) break;
                  const fighting = g.scene === "bout";
                  step(1, fighting ? hand() : [], false);
                  if (!fighting) continue;
                  ticks++;
                  const n = g.player.edgeCount;
                  if (n < was) lost++;
                  was = n;
                }
                const { boss, bout } = g.inside;
                won += !boss || boss.hp <= 0 ? 1 : 0;
                falls += bout.falls;
              }
              return {
                how,
                front,
                back,
                won: `${won}/${seeds}`,
                seconds: Math.round(ticks / seeds / 60),
                lost: +(lost / seeds).toFixed(1),
                falls,
              };
            },
            [who, j, ALL, some]
          )
        );
        await p.close();
      }
    })
  );
} finally {
  await close();
}
rows.sort((a, b) => (mash ? a.how.localeCompare(b.how) : a.seconds - b.seconds));
console.log(who);
console.table(rows);
if (errors.length) console.error(errors);
process.exit(errors.length ? 1 : 0);
