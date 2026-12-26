/**
 * Opens every screen outside the picture at nine sizes of window and measures it against "The page around it"
 * in docs/DESIGN.md: what can be tapped, how small the words are, what overlaps, what has fallen off the edge,
 * and whether the style sheets keep to the distances in tokens.css.
 *
 *   npm run build && npm run qa:layout      [--screens options,paused] [--sizes phone,side] [--shots ./layout]
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

/** Width, height, and whether it is touched. */
const SIZES = {
  phone: [390, 844, true],
  small: [320, 568, true],
  side: [844, 390, true],
  short: [960, 540, false],
  tablet: [820, 1180, true],
  tabletside: [1180, 820, true],
  laptop: [1366, 768, false],
  square: [1000, 940, false],
  big: [1920, 1080, false],
};
const SCREENS = ["title", "options", "paused", "boxed", "credits", "source", "fight", "results", "out"];
const TAP = 48;
const CLICK = 32;
const APART = 8;
const SMALLEST = 14;

const pick = (name, all) => (arg(name, "") ? arg(name, "").split(",") : all);
const shots = arg("shots", "");
if (shots) fs.mkdirSync(shots, { recursive: true });

/** Any distance written out by hand. Things that are drawn (borders, shapes, the size of a thing) are nobody's business but their own. */
function strays() {
  const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src/app/styles");
  return fs
    .readdirSync(dir)
    .filter((f) => f !== "tokens.css")
    .flatMap((f) =>
      fs
        .readFileSync(path.join(dir, f), "utf8")
        .split("\n")
        .flatMap((line, i) =>
          /^\s*(gap|(row|column)-gap|padding[\w-]*|margin[\w-]*|font-size):.*\b\d*\.?\d+px/.test(line)
            ? [`${f}:${i + 1} ${line.trim()}`]
            : []
        )
    );
}

/** Run in the page: everything about it that breaks a rule. */
function measure({ TAP, CLICK, APART, SMALLEST, touch, screen }) {
  const bad = [];
  const seen = (e) => {
    const s = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  const name = (e) => `${e.getAttribute("aria-label") || e.textContent.trim().slice(0, 24) || e.className || e.type}`;
  const scrolls = (e) => {
    for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return true;
    return false;
  };
  const controls = [...document.querySelectorAll("button, a[href], input")].filter(seen);
  const least = touch ? TAP : CLICK;
  const boxes = controls.map((e) => ({ e, r: e.getBoundingClientRect() }));
  for (const { e, r } of boxes) {
    const inWriting = e.tagName === "A" && e.closest("p, pre");
    const [w, h] = [Math.round(r.width), Math.round(r.height)];
    if (!inWriting && (h < least || (w < least && e.tagName !== "INPUT"))) bad.push(`small: ${name(e)} is ${w} by ${h}, not ${least}`);
    if (!scrolls(e) && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1))
      bad.push(`off the edge: ${name(e)}`);
  }
  for (const [i, a] of boxes.entries())
    for (const b of boxes.slice(i + 1)) {
      if (a.e.contains(b.e) || b.e.contains(a.e) || scrolls(a.e) !== scrolls(b.e)) continue;
      const [dx, dy] = [Math.max(a.r.left - b.r.right, b.r.left - a.r.right), Math.max(a.r.top - b.r.bottom, b.r.top - a.r.bottom)];
      if (a.e.closest(".buttons") && b.e.closest(".buttons")) {
        // Under a thumb they are as good as round, so it is the middles that say how far apart they are.
        const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];
        const [[ax, ay], [bx, by]] = [mid(a.r), mid(b.r)];
        const between = Math.hypot(ax - bx, ay - by) - (a.r.width + b.r.width) / 2;
        if (between < APART) bad.push(`too close: ${name(a.e)} and ${name(b.e)}, ${between.toFixed(0)} apart`);
      } else if (dx < -1 && dy < -1) bad.push(`on top of each other: ${name(a.e)} and ${name(b.e)}`);
    }
  const picture = document.querySelector("canvas")?.getBoundingClientRect();
  if (screen === "fight" && picture)
    for (const { e, r } of boxes)
      if (
        Math.min(r.right, picture.right) - Math.max(r.left, picture.left) > 1 &&
        Math.min(r.bottom, picture.bottom) - Math.max(r.top, picture.top) > 1
      )
        bad.push(`over the picture: ${name(e)}`);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const small = new Set();
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement;
    if (!walk.currentNode.data.trim() || /SCRIPT|STYLE/.test(e.tagName) || e.closest("pre") || !seen(e)) continue;
    const size = parseFloat(getComputedStyle(e).fontSize);
    if (size < SMALLEST) small.add(`tiny: "${walk.currentNode.data.trim().slice(0, 24)}" is ${size.toFixed(1)}`);
  }
  // A long list says the same thing a hundred times.
  return [...bad.slice(0, 12), ...small, ...(document.documentElement.scrollWidth > innerWidth + 1 ? ["the page scrolls sideways"] : [])];
}

const { page, errors, close } = await open();
const found = [];
const jobs = pick("sizes", Object.keys(SIZES)).flatMap((size) => pick("screens", SCREENS).map((screen) => ({ size, screen })));
const one = async ({ size, screen }) => {
  const [width, height, touch] = SIZES[size];
  const p = await page({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  if (["options", "credits", "source"].includes(screen))
    await p.locator(".links button").nth(["options", "credits", "source"].indexOf(screen)).click();
  if (["fight", "paused"].includes(screen))
    await p.evaluate(() => {
      window.__BOX__.game.debugFight(2);
      window.__BOX__.step(240);
    });
  // In a fight in the box there are more ways out of it.
  if (screen === "boxed")
    await p.evaluate(() => {
      const { game, step } = window.__BOX__;
      game.debugInside("punch");
      for (let i = 0; i < 900 && game.scene !== "bout"; i++) step(1, [], false);
      step(1);
    });
  if (["paused", "boxed"].includes(screen)) await p.keyboard.press("Escape");
  if (screen === "results")
    await p.evaluate(() => {
      const { game } = window.__BOX__;
      game.result = { ...game.run.finish(), time: 291.4, notes: 164, deaths: 3, first: false, record: false, best: 254.2 };
      game.go("done");
    });
  if (screen === "out")
    await p.evaluate(() => {
      const { game } = window.__BOX__;
      game.result = { time: 11045, notes: 0, deaths: 214, first: true, record: false, best: null, inside: true };
      game.go("done");
    });
  await p.waitForTimeout(900);
  for (const b of await p.evaluate(measure, { TAP, CLICK, APART, SMALLEST, touch, screen })) found.push(`${screen}, ${size}: ${b}`);
  if (shots) await p.screenshot({ path: path.join(shots, `${screen}-${size}.png`) });
  await p.context().close();
};
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (jobs.length) await one(jobs.shift());
  })
);
await close();

const loose = strays();
if (loose.length) console.log(`Distances written out by hand:\n  ${loose.join("\n  ")}`);
if (found.length) console.log(`Out of place:\n  ${found.sort().join("\n  ")}`);
if (errors.length) console.log("Errors:", errors);
if (found.length || loose.length || errors.length) process.exitCode = 1;
else console.log("Everything is where it should be, and big enough.");
