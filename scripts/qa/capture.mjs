/**
 * Photographs every scene of the production build.
 *
 *   npm run build && npm run qa:capture -- --out shots
 */
import fs from "fs";
import path from "path";
import { arg, open } from "./browser.mjs";

const out = path.resolve(arg("out", "shots"));
fs.mkdirSync(out, { recursive: true });
const { page, errors, close } = await open();

const SCENES = {
  "01-title": () => window.__BOX__.step(80),
  "02-first-notes": () => {
    const { step, game: g } = window.__BOX__;
    step(80);
    g.player.place(330, 700);
    step(3);
    step(2, ["up", "slash"]);
    step(14);
    step(2, ["up", "slash"]);
    step(3);
  },
  "03-he-wakes": () => {
    const { step, game: g } = window.__BOX__;
    step(80);
    g.begin();
    step(100);
  },
  "04-phase-one": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(11);
    g.debugPhase(0);
    step(110);
    g.chain = g.lit = 4;
    g.player.edges = [true, true, true, false];
    g.king.quiet();
    g.player.place(g.king.x - 125, g.king.y - 10);
    g.player.face = 1;
    step(5, ["slash"]);
  },
  "05-chords": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(11);
    g.debugPhase(1);
    for (let i = 0; i < 400 && !g.king.pipes.some((p) => p.t > p.warn + 0.04); i++) step(1, [], false);
    const hot = new Set(g.king.pipes.map((p) => p.lane));
    g.player.place(97 + 115 * [2, 3, 4, 5, 1, 6].find((i) => !hot.has(i)), 520);
    g.chain = g.lit = 3;
    step(3);
  },
  "05b-thrown-back": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(4);
    g.debugPhase(1);
    step(60);
    g.king.x = g.king.tx = 640;
    g.king.y = g.king.ty = 470;
    g.player.place(250, 520);
    g.player.invuln = 9;
    g.king.script = g.king.toss(3, 1);
    let i = 0;
    for (; i < 200 && !g.shots.some((s) => s.kind === "point" && s.age > 0.3); i++) {
      g.player.place(250, 520);
      step(1, [], false);
    }
    const s = g.shots.find((q) => q.kind === "point");
    g.chain = g.lit = 5;
    g.player.place(s.x - 70, s.y);
    g.player.face = 1;
    step(2, ["slash"]);
    step(9);
  },
  "05c-he-listens": () => {
    const { step, game: g } = window.__BOX__;
    g.debugPhase(0);
    step(60);
    g.chain = g.lit = 7;
    g.player.place(g.king.x - 50, g.king.y - 125);
    g.player.invuln = 1;
    step(2, ["down", "slash"]);
    step(75);
  },
  "06-spiral": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(3);
    g.debugPhase(2);
    for (let i = 0; i < 230; i++) {
      g.player.place(215, 640);
      step(1, [], false);
    }
    step(1);
  },
  "07-octave": () => {
    const { step, game: g } = window.__BOX__;
    g.reseed(3);
    g.debugPhase(2);
    for (let i = 0; i < 190; i++) {
      g.player.place(215, 640);
      step(1, [], false);
    }
    g.chain = g.lit = 7;
    g.player.edges = [true, false, true, true];
    g.player.place(g.king.x - 50, g.king.y - 135);
    g.player.invuln = 1;
    step(2, ["down", "slash"]);
    step(16);
  },
  "08-in-pieces": () => {
    const { step, game: g } = window.__BOX__;
    g.debugPhase(1);
    step(60);
    g.player.edges = [false, false, true, false];
    g.player.invuln = 0;
    g.player.hurt(g.player.x + 50, g.player.y);
    step(24);
  },
  "09-coming-apart": () => {
    const { step, game: g } = window.__BOX__;
    g.debugPhase(2);
    step(60);
    g.king.hp = 1;
    g.player.place(g.king.x - 90, g.king.y - 90);
    step(2, ["down", "slash"]);
    step(330);
  },
  "10-four": () => {
    const { step, game: g } = window.__BOX__;
    g.debugPhase(2);
    step(60);
    g.king.hp = 1;
    g.player.place(g.king.x - 90, g.king.y - 90);
    step(2, ["down", "slash"]);
    for (let i = 0; i < 2000 && !(g.word && g.word.text.startsWith("I had")); i++) step(1, [], false);
    step(40, ["right"]);
  },
  "11-results": () => {
    const { step, game: g } = window.__BOX__;
    g.debugPhase(2);
    g.run = 171.4;
    g.deaths = 3;
    g.longest = 21;
    step(60);
    g.king.hp = 1;
    g.player.place(g.king.x - 90, g.king.y - 90);
    step(2, ["down", "slash"]);
    for (let i = 0; i < 2000 && g.scene !== "done"; i++) step(1, g.core && Math.abs(g.core.x - g.player.x) > 55 ? [g.core.x > g.player.x ? "right" : "left"] : [], false);
    step(1);
  },
};

try {
  await Promise.all(
    Object.entries(SCENES).map(async ([name, stage]) => {
      const p = await page();
      await p.evaluate(stage);
      await p.waitForTimeout(name === "11-results" ? 900 : 150);
      await p.screenshot({ path: path.join(out, `${name}.png`) });
    }),
  );
} finally {
  await close();
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${Object.keys(SCENES).length} scenes in ${out}, no errors.`);
