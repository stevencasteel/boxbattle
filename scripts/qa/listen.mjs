/**
 * Lets you hear the music without playing. Every place in the score, put through the game's own band and mixing
 * desk faster than real time, with bells being rung and the tune let in part of the way through, as in a fight.
 * Then it says how loud each one is, whether anything clips, and how far the bells stand out.
 *
 *   npm run qa:listen                            all of them, to ./listen
 *   npm run qa:listen -- --only one,home --out /tmp/music
 *   npm run qa:listen -- --only journey,ending   a minute that goes through the whole game, and how it ends
 *   npm run qa:listen -- --only punch --side back   one side of the page all the way through; both, turning over, if it isn't said
 *   npm run qa:listen -- --only within,effects   the same minute for the inside of the box, and everything that makes a noise in there
 *   npm run qa:listen -- --only bottom,punch --brads   strikes brads in both sides of those places and says how far each stands out
 *
 * With `--brads` there is no mp3: it fails if they aren't BRAD_OVER decibels over the band at their own pitch.
 */
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";
import { build } from "vite";
import { arg, launch } from "./browser.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.resolve(arg("out", "listen"));
const RATE = 44100;
/**
 * How far over the band, in decibels at its own pitch, a brad has to be: usually, and at the very worst, which is when whoever has the
 * tune is on that note at that moment.
 */
const BRAD_OVER = { middle: 20, worst: 4 };

/** How many bells there are, about, in each place; and what is pressing on you there. */
const PLACES = {
  title: { n: 0 },
  one: { n: 5, fight: true },
  up: { n: 5 },
  two: { n: 7, fight: true },
  twoB: { n: 7, fight: true },
  right: { n: 7 },
  three: { n: 8, fight: true, late: true },
  threeB: { n: 8, fight: true },
  threeC: { n: 8, fight: true },
  down: { n: 7 },
  home: { n: 0 },
};

/** The places inside the box, with how long to stay, and when each part of whoever is there breaks. */
const INSIDE = {
  bottom: { secs: 58 },
  corrugate: { secs: 46 },
  punch: { secs: 112, breaks: [44, 82] },
  workbasket: { secs: 58 },
  shears: { secs: 104, breaks: [37, 74] },
  board: { secs: 78 },
  compass: { secs: 100, breaks: [34, 72] },
  spill: { secs: 50 },
  blot: { secs: 104, breaks: [40, 80] },
  post: { secs: 50 },
  stamp: { secs: 104, breaks: [36, 74] },
  lid: { secs: 64 },
  hand: { secs: 138, breaks: [48, 78, 106] },
};
const SIDE = arg("side", null);

/** Inside, you go through the page every few seconds, and now and then three times in one; and strike what there is to strike. */
function within(mood) {
  const { secs, breaks = [] } = INSIDE[mood];
  const cues = [
    [0, "band.enter", mood],
    [0, "band.turn", SIDE === "back"],
  ];
  if (SIDE) return { secs, cues: [...cues, ...breaks.map((t, i) => [t, "band.press", i + 1])] };
  let back = false;
  const turn = (t) => cues.push([t, "band.turn", (back = !back)], [t, "inside.through", back]);
  for (let t = 5; t < secs - 2; t += 7.3) {
    turn(t);
    if (Math.round(t) % 3 === 0) for (const d of [0.33, 0.66]) turn(t + d);
    for (let k = 0; k < 4; k++) cues.push([t + 1.6 + k * 0.5, "inside.brad", k, 350 + k * 90]);
  }
  breaks.forEach((t, i) => cues.push([t, "inside.breakSection", 500], [t, "band.press", i + 1]));
  for (const t of breaks.length ? [12, 13, 14, 30, 31] : []) cues.push([t, "inside.bossHurt", 600]);
  return { secs, cues };
}

/** The whole of the inside, seven seconds of each, over and back. */
function tour() {
  const cues = [];
  let t = 0;
  for (const mood of Object.keys(INSIDE)) {
    const { breaks } = INSIDE[mood];
    cues.push([t, "band.enter", mood], [t, "band.turn", false]);
    if (breaks) cues.push([t + 0.02, "band.press", 2]);
    const at = breaks ? 5.5 : 4.5;
    cues.push([t + at, "band.turn", true], [t + at, "inside.through", true]);
    t += breaks ? 10 : 8;
  }
  return { secs: t, cues };
}

/** Everything that makes a noise in there, one after another, with the band playing quietly enough to be in tune with. */
function effects() {
  const list = [
    ["through", true],
    ["through", false],
    ["knock", 500],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => ["brad", k, 500]),
    ["snip", 500],
    ["thread", 500],
    ["land", 500, 0.4],
    ["land", 500, 1],
    ["print", 500],
    ["press", 500],
    ["bossHurt", 500],
    ["bossHurt", 500],
    ["stagger", 500],
    ["punchChomp", 500],
    ["bladeSweep", 500],
    ["compassTurn", 500],
    ["blotSplash", 500],
    ["stampSlam", 500],
    ["handSlap", 500],
    ["handFlick", 500],
    ["ink", 500],
    ["belt", 500],
    ["breakSection", 500],
    ["bossDown", 500],
    ["face", 1],
    ["face", 6],
    ["lid"],
  ];
  const cues = [];
  let t = 0.5;
  for (const [name, ...rest] of list) {
    cues.push([t, `inside.${name}`, ...rest]);
    t += name === "brad" ? 0.45 : ["bossDown", "face", "lid"].includes(name) ? 3.4 : 1.2;
  }
  return { secs: t, cues };
}

/** Bells `gap` seconds apart from `from`, all the way up, and what the chain does as they are rung. */
const bells = (from, n, gap) =>
  Array.from({ length: n }, (_, k) => [
    [from + k * gap, "bells.ring", k, n, 260 + ((k * 370) % 480), true, 1],
    [from + k * gap, "band.setChain", Math.round((8 * (k + 1)) / n)],
  ]).flat();

/** What happens in a clip, as [when, what, ...with]. Bells first, then his shield goes and the tune comes in, and at the end it closes. */
function script(mood) {
  const { n, fight, late } = PLACES[mood];
  if (!n) return { secs: 28, cues: [[0, "band.enter", mood]] };
  if (!fight) return { secs: 32, cues: [[0, "band.enter", mood], ...bells(5, n, 1.3), [20, "band.setChain", 0], ...bells(22, n, 1.1)] };
  const start = late ? 9 : 4;
  const open = start + n * 1.1 + 0.3;
  // His last fight is an orbit, twice as far off at one end as at the other, and he sings as he goes.
  const orbit = [];
  if (mood === "threeC")
    for (let t = open + 5; t < open + 14; t += 1 / 30) {
      const near = (1 + Math.cos(((t - open) * 2 * Math.PI) / 6)) / 2;
      orbit.push([t, "king.orbit", near, 500 + 300 * Math.sin(t)]);
    }
  return {
    secs: open + 21,
    cues: [
      [0, "band.enter", mood],
      ...bells(start, n, 1.1),
      ...orbit,
      ...Array.from({ length: n }, (_, k) => [start + k * 1.1, "shield.answer", k, n, 500]),
      [open, "shield.shatter"],
      [open, "band.solo", true],
      [open + 4, "player.strike", "king", 500],
      [open + 8, "king.wound", false],
      [open + 14, "shield.close", n, true, false],
      [open + 14, "band.solo", false],
      [open + 14, "band.setChain", 0],
      ...bells(open + 16, 3, 1.1),
    ],
  };
}

/** The whole game in about a minute: five or six seconds of everywhere, with the tune in. */
function journey() {
  const cues = [];
  let t = 0;
  for (const mood of Object.keys(PLACES)) {
    const { n, fight } = PLACES[mood];
    const secs = mood === "home" ? 9 : mood === "title" ? 4 : fight ? 5.6 : 5.2;
    cues.push([t, "band.enter", mood], [t, "band.setChain", n ? 6 : 0], [t + 0.02, "band.solo", !!fight]);
    if (n) for (const k of [0, 2, 4]) cues.push([t + 1.4 + k * 0.55, "bells.ring", k, n, 300 + k * 90, true, 1]);
    t += secs;
  }
  return { secs: t + 2, cues };
}

/** The box going up round him, and the last eight notes, as far apart as they are in the game. */
const ending = () => ({
  secs: 11,
  cues: [
    ...Array.from({ length: 6 }, (_, i) => [0.3 + i * 0.75, "story.raiseSide", i]),
    ...Array.from({ length: 8 }, (_, i) => [6 + i * 0.24, "story.finalNote", i]),
  ],
});

const MADE_UP = {
  journey,
  ending,
  within: tour,
  effects,
  ...Object.fromEntries(Object.keys(INSIDE).map((mood) => [mood, () => within(mood)])),
};

/** Runs in the page. Plays the cues on a context that isn't in any hurry, and gives back what came out of it. */
async function render({ secs, cues, rate, only }) {
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const context = new OfflineAudioContext(2, Math.ceil(secs * rate), rate);
  // It counts as running even while it is being held still for us to do the next bit.
  Object.defineProperty(context, "state", { get: () => "running" });
  window.AudioContext = function () {
    return context;
  };
  const ticks = [];
  window.setInterval = (f) => ticks.push(f);
  const { audio } = window.Listen;
  audio.setVolumes(0.8, 0.6);
  audio.unlock();
  const todo = cues
    .filter(([, what]) => !only || (only === "bells" ? what !== "band.enter" : what.startsWith("band.")))
    .sort((a, b) => a[0] - b[0]);
  const work = () => {
    while (todo.length && todo[0][0] <= context.currentTime) {
      const [, what, ...rest] = todo.shift();
      const [group, name] = what.split(".");
      audio[group][name](...rest);
    }
    ticks.forEach((f) => f());
  };
  work();
  for (let t = 0.02; t < secs; t += 0.02)
    context.suspend(t).then(() => {
      work();
      return context.resume();
    });
  const sound = await context.startRendering();
  const [l, r] = [sound.getChannelData(0), sound.getChannelData(1)];
  const both = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) [both[i * 2], both[i * 2 + 1]] = [l[i], r[i]];
  const url = await new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsDataURL(new Blob([both.buffer]));
  });
  return url.slice(url.indexOf(",") + 1);
}

const ffmpeg = (...args) => {
  const { status, stderr } = spawnSync("ffmpeg", ["-hide_banner", "-y", ...args], { encoding: "utf8" });
  if (status) throw new Error(stderr);
  return stderr;
};

/** Sixteen brads in a row in the middle of the band at its fullest, on each side: how far each is over what is playing anyway. */
async function bradsIn(mood, render) {
  const row = {};
  const notes = await browser.newPage();
  await notes.addScriptTag({ content: output[0].code });
  for (const side of ["front", "back"]) {
    const { breaks } = INSIDE[mood];
    const cues = [
      [0, "band.enter", mood],
      [0, "band.turn", side === "back"],
    ];
    if (breaks) cues.push([0.02, "band.press", 2]);
    const struck = Array.from({ length: 16 }, (_, k) => [5 + k * 0.47, "inside.brad", k, 500]);
    const [all, alone] = [await render(14, [...cues, ...struck]), await render(14, cues)];
    const over = [];
    for (const [t, , k] of struck) {
      const freq = await notes.evaluate(([mood, k]) => window.Listen.bellAt(mood, k % 8, 8), [mood, k]);
      const [from, long] = [Math.floor((t + 0.03) * RATE), Math.floor(0.25 * RATE)];
      over.push(db(tone(all, from, long, freq) / Math.max(1e-6, tone(alone, from, long, freq))));
    }
    over.sort((a, b) => a - b);
    row[`${side}, worst`] = +over[0].toFixed(1);
    row[`${side}, middle`] = +over[8].toFixed(1);
  }
  await notes.close();
  return row;
}

/** Loudness by the broadcaster's measure, true peak, and how many samples are right against the end stop. */
function measure(wav, samples) {
  const said = ffmpeg("-nostats", "-i", wav, "-af", "ebur128=peak=true", "-f", "null", "-");
  const last = (what) => Number([...said.matchAll(what)].pop()[1]);
  return {
    LUFS: last(/I:\s+(-?[\d.]+) LUFS/g),
    range: last(/LRA:\s+(-?[\d.]+) LU/g),
    peak: last(/Peak:\s+(-?[\d.]+) dBFS/g),
    clipped: samples.reduce((n, v) => n + (Math.abs(v) >= 0.999), 0),
  };
}

/** How strong `freq` is in a stretch of one side of it, by Goertzel. */
function tone(samples, from, n, freq) {
  const w = 2 * Math.cos((2 * Math.PI * freq) / RATE);
  let [a, b] = [0, 0];
  for (let i = 0; i < n; i++) [a, b] = [(samples[(from + i) * 2] ?? 0) + (samples[(from + i) * 2 + 1] ?? 0) + w * a - b, a];
  return Math.sqrt(Math.max(0, a * a + b * b - w * a * b)) / n;
}

const db = (v) => 20 * Math.log10(v);

const { output } = await build({
  root,
  configFile: false,
  logLevel: "silent",
  resolve: { alias: { "@": path.join(root, "src") } },
  build: { write: false, minify: false, lib: { entry: path.join(root, "scripts/qa/listen.entry.ts"), formats: ["iife"], name: "Listen" } },
}).then((r) => (Array.isArray(r) ? r[0] : r));

const browser = await launch();
fs.mkdirSync(out, { recursive: true });
const wanted = arg("only", [...Object.keys(PLACES), ...Object.keys(MADE_UP)].join(",")).split(",");
const rows = {};
/** What comes out of `secs` of these cues, in a page of its own. */
async function hear(secs, cues, only) {
  const page = await browser.newPage();
  await page.addScriptTag({ content: output[0].code });
  const raw = Buffer.from(await page.evaluate(render, { secs, cues, rate: RATE, only }), "base64");
  await page.close();
  return new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
}
const BRADS = process.argv.includes("--brads");
for (const name of wanted) {
  if (BRADS) {
    if (INSIDE[name]) rows[name] = await bradsIn(name, hear);
    continue;
  }
  const { secs, cues } = MADE_UP[name]?.() ?? script(name);
  const play = (only) => hear(secs, cues, only);
  const samples = await play();
  const wav = path.join(out, `${name}.wav`);
  fs.writeFileSync(`${wav}.raw`, Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
  ffmpeg("-f", "f32le", "-ar", String(RATE), "-ac", "2", "-i", `${wav}.raw`, "-c:a", "pcm_s16le", wav);
  rows[name] = { secs: Math.round(secs), ...measure(wav, samples) };
  // The bells against the band alone, at the bell's own pitch, just after it is struck.
  const rung = cues.filter(([, what]) => what === "bells.ring");
  if (rung.length && !MADE_UP[name]) {
    const [alone, notes] = [await play("band"), await browser.newPage()];
    await notes.addScriptTag({ content: output[0].code });
    const over = [];
    for (const [t, , k, n] of rung) {
      const freq = await notes.evaluate(([mood, k, n]) => window.Listen.bellAt(mood, k, n), [name, k, n]);
      const [from, long] = [Math.floor((t + 0.03) * RATE), Math.floor(0.25 * RATE)];
      over.push(db(tone(samples, from, long, freq) / Math.max(1e-6, tone(alone, from, long, freq))));
    }
    await notes.close();
    over.sort((a, b) => a - b);
    Object.assign(rows[name], { "bell over band": +over[over.length >> 1].toFixed(1), "worst bell": +over[0].toFixed(1) });
  }
  const fade = `afade=t=in:d=0.02,afade=t=out:st=${secs - 1.5}:d=1.5`;
  ffmpeg("-i", wav, "-af", fade, "-c:a", "libmp3lame", "-b:a", "160k", path.join(out, `${name}.mp3`));
  fs.unlinkSync(`${wav}.raw`);
  if (!process.argv.includes("--wav")) fs.unlinkSync(wav);
}
await browser.close();
console.table(rows);
if (
  Object.values(rows).some(
    (r) => r.clipped || ["front", "back"].some((side) => ["worst", "middle"].some((how) => r[`${side}, ${how}`] < BRAD_OVER[how]))
  )
)
  process.exitCode = 1;
