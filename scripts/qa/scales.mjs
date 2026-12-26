/**
 * Listens to every note that is really played, in every place, and says which ones they were. Fails if a bell ever
 * changes its note, if what they say repeats itself, comes to rest or uses a note that moves, if the tune or the drums
 * don't add up to their bars, or if the note that is being kept for the end, the major third from home, is heard anywhere in the last three fights.
 *
 *   npm run qa:scales
 *
 * It plays the band and every effect on a pretend audio context that writes down what it is asked for, twice round
 * each place, with the tune let in and shut out. Strings and voices are known by the very buffer they are played from.
 *
 * Inside the box it reads both sides of every page as well: that the back of a tune is as long as the front of it, that neither
 * leans for long on a note that rubs against the chord, that nobody plays or is still holding anything in a hole, that no tune
 * comes to rest at home but the one that is meant to, and that on both sides, and that you can go round and
 * round at every level of being hard pressed. `-- --tunes punch,shears` writes the tunes out, front and back.
 */
import path from "path";
import { fileURLToPath } from "url";
import { build } from "vite";
import { arg } from "./browser.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
/** Where the third is withheld altogether; and where it may be heard, but only from the whistle. */
const KEPT = ["three", "threeB", "threeC"];
const HINTED = "down";
/** The lowest and the highest that anything with a tune should go inside, in MIDI numbers; and how many sixteenths is a long note. */
const REACH = [53, 87];
const LONG = 6;

let made = [];
class Param {
  constructor(v) {
    this.value = v;
    this.all = [];
  }
  setValueAtTime(v) {
    this.all.push(v);
  }
  linearRampToValueAtTime() {}
  exponentialRampToValueAtTime(v) {
    this.all.push(v);
  }
  setTargetAtTime(v) {
    this.all.push(v);
  }
  cancelScheduledValues() {}
}
const node = (kind, params = {}) => {
  const it = {
    kind,
    connect: (to) => to,
    disconnect() {},
    start: () => made.push(it),
    stop() {},
    setPeriodicWave: () => (it.type = "reed"),
  };
  for (const p in params) it[p] = new Param(params[p]);
  return it;
};
const sound = (n) => {
  const data = new Float32Array(n);
  return { duration: n / 8000, length: n, getChannelData: () => data };
};
const ctx = {
  currentTime: 1,
  state: "running",
  sampleRate: 8000,
  destination: node("out"),
  createGain: () => node("gain", { gain: 1 }),
  createOscillator: () => Object.assign(node("osc", { frequency: 440, detune: 0 }), { type: "sine" }),
  createBufferSource: () => node("buffer", { playbackRate: 1, detune: 0 }),
  createBiquadFilter: () => node("filter", { frequency: 350, Q: 1, gain: 0 }),
  createStereoPanner: () => node("pan", { pan: 0 }),
  createDynamicsCompressor: () => node("comp", { threshold: 0, ratio: 0, attack: 0, release: 0 }),
  createWaveShaper: () => node("shape"),
  createConvolver: () => node("hall"),
  createDelay: () => node("delay", { delayTime: 0 }),
  createPeriodicWave: () => ({}),
  createBuffer: (_, n) => sound(n),
};
globalThis.window = globalThis;
globalThis.AudioContext = function () {
  return ctx;
};
const ticks = [];
globalThis.setInterval = (f) => ticks.push(f);
const later = globalThis.setTimeout;
globalThis.setTimeout = () => 0;

const { output } = await build({
  root,
  configFile: false,
  logLevel: "silent",
  resolve: { alias: { "@": path.join(root, "src") } },
  build: { write: false, minify: false, lib: { entry: path.join(root, "scripts/qa/listen.entry.ts"), formats: ["es"], name: "Listen" } },
}).then((r) => (Array.isArray(r) ? r[0] : r));
globalThis.setTimeout = later;
const { audio, SCORE, climb, phrase, pitch, LEAD, stringOf, choirOf, barOf, openMixer, rubs } = await import(
  `data:text/javascript;base64,${Buffer.from(output[0].code).toString("base64")}`
);
globalThis.setTimeout = () => 0;
audio.setVolumes(1, 1);
audio.unlock();
const strings = new Map();
for (const touch of ["pick", "mute", "harp", "quill"])
  for (let midi = 24; midi < 112; midi++) strings.set(stringOf(openMixer(), midi, touch), midi);
const choir = choirOf(openMixer());
const bars = new Map([
  [barOf(openMixer(), "tine"), 72],
  [barOf(openMixer(), "wood"), 60],
  [barOf(openMixer(), "felt"), 72],
]);

const midiOf = (freq) => 69 + 12 * Math.log2(freq / 440);
/** Every pitch a source settles on or passes through on purpose, in MIDI numbers, and what played it. */
function heard(n) {
  const rates = (p) => (p.all.length ? p.all : [p.value]);
  if (n.kind === "buffer") {
    if (strings.has(n.buffer)) return [["string", strings.get(n.buffer)]];
    if (bars.has(n.buffer)) return [["bar", bars.get(n.buffer) + 12 * Math.log2(n.playbackRate.value)]];
    if (n.buffer === choir) return [["voice", midiOf(262 * n.playbackRate.value)]];
    return [];
  }
  if (n.kind !== "osc") return [];
  if (n.type === "reed") return rates(n.frequency).map((f) => ["whistle", midiOf(f)]);
  // A drum or a slide isn't a note. Something that stays where it is may be one.
  return rates(n.frequency).length === 1 || !n.frequency.all.length ? [["wave", midiOf(rates(n.frequency)[0])]] : [];
}

const wrong = [];
/** A line of a tune in the names of its notes, with a dot for every sixteenth that each is held. */
const spell = (bar, notes) =>
  notes
    .map((q) => {
      const midi = pitch(bar.mode, LEAD, q.step);
      return `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}${".".repeat(q.len)}${q.len >= 4 && rubs(bar, q.step) ? "!" : ""}`;
    })
    .join(" ");
const shown = arg("tunes", "").split(",");
/** The one part of the inside, from which level on, that is allowed to come home. */
const HOMECOMING = { hand: 3 };
/** Whether a side of a section ends at rest: a last long note, home or the fifth from it, over the chord of home. */
function rests(part, face) {
  const end = face.tune?.findLast((bar) => bar.length)?.at(-1);
  const bar = part.bars[face.tune?.findLastIndex((b) => b.length) ?? 0];
  return !!end && end.len >= LONG && bar.on === 0 && end.step % 7 === 0;
}
/** Both sides of one section of a place inside the box. */
function readPage(mood, at, zone, part, len) {
  const { gap } = zone;
  const inHole = (n) => gap && n >= gap[0] && n < gap[1];
  for (const [side, face] of [
    ["front", part],
    ["back", part.back],
  ]) {
    const mayRest = (part.press?.[0] ?? 0) >= (HOMECOMING[mood] ?? Infinity);
    if (rests(part, face) !== mayRest) wrong.push(`${at}, ${side}: the tune ${mayRest ? "doesn't come" : "comes"} home`);
    for (const drums of [...face.kit, ...(face.fill ?? [])])
      if (/[^.ksgrochmlbdfpqwB]/.test(drums)) wrong.push(`${at}, ${side}: there is something in "${drums}" that nobody can hit`);
    for (const drums of [...face.kit, ...(face.fill ?? []), ...(side === "front" ? part.low : [])]) {
      if (drums.length !== len) wrong.push(`${at}, ${side}: "${drums}" is ${drums.length} long, not ${len}`);
      if ([...drums].some((c, n) => inHole(n) && !".-".includes(c))) wrong.push(`${at}, ${side}: "${drums}" plays in the hole`);
    }
    for (const who of ["tune", "second"]) {
      if (!face[who]) continue;
      if (face[who].length !== part.bars.length)
        wrong.push(`${at}, ${side}: the ${who} is ${face[who].length} bars, not ${part.bars.length}`);
      face[who].forEach((notes, n) => {
        const bar = part.bars[n];
        const full = notes.reduce((end, q) => Math.max(end, q.at + q.len), 0);
        if (full > len) wrong.push(`${at}, ${side}: bar ${n + 1} of the ${who} is ${full} long, not ${len}`);
        for (const q of notes) {
          const midi = pitch(bar.mode, LEAD, q.step);
          if (midi < REACH[0] - (who === "second" ? 12 : 0) || midi > REACH[1])
            wrong.push(`${at}, ${side}: bar ${n + 1} of the ${who} goes to ${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`);
          if (q.len >= LONG && rubs(bar, q.step))
            wrong.push(`${at}, ${side}: bar ${n + 1} of the ${who} leans on ${NAMES[midi % 12]}, which rubs`);
          if (gap && q.at < gap[1] && q.at + q.len > gap[0])
            wrong.push(`${at}, ${side}: bar ${n + 1} of the ${who} has a note in the hole`);
        }
        if (shown.includes(mood))
          console.log(`${at.padEnd(20)} ${side.padEnd(5)} ${who.padEnd(6)} ${String(n + 1).padStart(2)}  ${spell(bar, notes)}`);
      });
    }
  }
}
const table = {};
const EFFECTS = {
  bells: { ring: [0, 8, 300, true, 1], open: [], glint: [300], allLost: [8, 8], preview: [2, 8, 300], refuse: [300] },
  player: { hurt: [], heal: [], shatter: [], jump: [true], dash: [], strike: ["king", 300] },
  shield: { shatter: [], close: [8, false, true], answer: [1, 8, 300], losePlate: [] },
  king: {
    warn: [0],
    fireLanes: [[0, 2, 4]],
    orbit: [0.5, 300],
    wound: [true],
    growPoint: [3],
    losePoint: [2],
    pointReturned: [],
    beaten: [],
    roar: [],
  },
  bowstrings: { release: [1, 300, 200, false] },
};
/** What is only ever heard inside the box. */
const WITHIN = {
  inside: {
    through: [true],
    knock: [500],
    brad: [3, 500],
    snip: [500],
    thread: [500],
    land: [500, 1],
    print: [500],
    press: [500],
    bossHurt: [500],
    stagger: [500],
    breakSection: [500],
    bossDown: [500],
    punchChomp: [500],
    bladeSweep: [500],
    compassTurn: [500],
    blotSplash: [500],
    stampSlam: [500],
    handSlap: [500],
    handFlick: [500],
    ink: [500],
    belt: [500],
    face: [6],
    lid: [],
  },
};
for (const mood of Object.keys(SCORE)) {
  const zone = SCORE[mood];
  const home = zone.form[0].bars[0].mode.root;
  const third = (home + 4) % 12;
  const len = zone.groups.reduce((a, b) => a + b, 0);
  // On paper first.
  for (const [i, part] of [...zone.form, ...(zone.calm ? [zone.calm] : [])].entries()) {
    const at = `${mood}, part ${i + 1}`;
    part.tune?.forEach(
      (bar, n) =>
        bar.reduce((end, q) => (q.at < end && wrong.push(`${at}: bar ${n + 1} of the tune trips over itself`), q.at + q.len), 0) > len &&
        wrong.push(`${at}: bar ${n + 1} of the tune is too long`)
    );
    if (part.tune && part.tune.length !== part.bars.length)
      wrong.push(`${at}: the tune is ${part.tune.length} bars and the chords are ${part.bars.length}`);
    if (zone.sides) readPage(mood, at, zone, part, len);
    for (const drums of [...part.kit, ...(part.fill ?? [])])
      if (drums.length !== len) wrong.push(`${at}: "${drums}" is ${drums.length} long, not ${len}`);
    part.bars.forEach((bar, n) =>
      zone.climb.forEach((step) => {
        const [here, there] = [bar, zone.form[0].bars[0]].map((b) => pitch(b.mode, LEAD, step));
        if (here !== there) wrong.push(`${at}: the bell on step ${step} changes its note in bar ${n + 1}`);
      })
    );
  }
  if (zone.climb.some((s, i) => i && s <= zone.climb[i - 1])) wrong.push(`${mood}: a bell doesn't rise`);
  // What the bells say: only notes that nothing contradicts, never the same one twice running, and never at rest.
  // More than eight only ever hang in the last fight.
  for (let n = 1; mood !== "home" && n <= (mood === "threeC" ? 12 : 8); n++) {
    const said = Array.from({ length: n }, (_, k) => phrase(mood, k, n));
    if (said.some((s) => !zone.climb.includes(s))) wrong.push(`${mood}: ${n} bells use a note that moves: ${said}`);
    if (said.some((s, k) => k && s === said[k - 1])) wrong.push(`${mood}: ${n} bells say a note twice: ${said}`);
    if (n > 3 && said[n - 1] % 7 === 0) wrong.push(`${mood}: ${n} bells come to rest: ${said}`);
  }
  // Then out loud, three times round without the tune and three with it.
  const count = {};
  // Once round is as much of the form as is ever played at one level.
  const at = (level) => zone.form.filter(({ press: [from, to] = [0, 9] }) => from <= level && level <= to);
  const long = Math.max(...[0, 1, 2, 3].map((level) => at(level).reduce((n, f) => n + f.bars.length, 0)));
  const round = long * len * (60 / zone.bpm / 4);
  audio.band.enter(mood);
  for (const open of [false, true]) {
    audio.band.solo(open);
    for (const chain of open ? (mood in HOMECOMING ? [8, 9] : [8]) : [0, 8]) {
      audio.band.setChain(chain);
      // Inside, harder and harder pressed, and the other way up each time.
      if (zone.sides) audio.band.press(chain > 8 ? HOMECOMING[mood] : open ? 2 : chain / 8);
      audio.band.turn(chain > 0);
      let next = ctx.currentTime + 0.3;
      for (const end = ctx.currentTime + round * 2.2; ctx.currentTime < end; ctx.currentTime += 0.03) {
        made = [];
        ticks.forEach((f) => f());
        const band = made;
        made = [];
        // Every effect with a note in it, over every chord there is.
        if (ctx.currentTime > next) {
          next = ctx.currentTime + 0.21;
          const all = zone.sides ? { ...EFFECTS, ...WITHIN } : EFFECTS;
          for (const group in all) for (const name in all[group]) audio[group][name](...all[group][name]);
          audio.band.solo(open);
          audio.band.setChain(chain);
        }
        const notes = band.flatMap(heard).map((n) => [...n, "the band"]);
        for (const n of made) for (const h of heard(n)) if (h[0] !== "wave") notes.push([...h, "an effect"]);
        for (const [who, midi, whose] of notes) {
          const note = ((Math.round(midi) % 12) + 12) % 12;
          if (whose === "the band") count[note] = (count[note] ?? 0) + 1;
          if (note !== third) continue;
          if (KEPT.includes(mood)) wrong.push(`${mood}: ${NAMES[note]} from a ${who}, in ${whose}`);
          if (mood === HINTED) {
            if (whose === "the band" && who !== "whistle") wrong.push(`${mood}: ${NAMES[note]} from a ${who}`);
          }
        }
      }
    }
  }
  table[mood] = {
    home: NAMES[home],
    corners: audio.band.corners,
    notes: Object.keys(count).length,
    which: Array.from({ length: 12 }, (_, i) => (home + i) % 12)
      .filter((n) => count[n])
      .map((n) => NAMES[n])
      .join(" "),
    third: (count[third] ?? 0) + (mood === HINTED ? " (whistle)" : ""),
    played: Object.values(count).reduce((a, b) => a + b, 0),
  };
}
console.table(table);
console.log(
  wrong.length ? [...new Set(wrong)].slice(0, 40).join("\n") : "Every bell keeps its note, and nobody has played the one that is missing."
);
process.exit(wrong.length ? 1 : 0);
