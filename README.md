# Box Battle

![Box Battle](public/cover.png)

**Strike in the air, and every hit is the next note. Touch the floor, and the music stops.**

You are a square. He has more sides than you, and keeps growing them. Play eight notes in the air, land the last one on him, and the whole place changes: up through the roof after him, along, and then the other way. Six fights and four roads, once round a square.

Play it on [GitHub Pages](https://stevencasteel.github.io/boxbattle/) or [itch.io](https://stevencasteel.itch.io/boxbattle).

## How to play

|        | Keyboard                | Gamepad      |
| ------ | ----------------------- | ------------ |
| Move   | Arrows or WASD          | Stick or pad |
| Jump   | X, Space or `.` (twice) | A            |
| Strike | C, J or `,`             | X            |
| Dash   | Z, Shift or `/`         | B            |
| Pause  | Esc                     | Start        |

Touch controls appear on phones. Every key can be changed in Options.

- **Every strike gives back your jump and your dash.** Hit something and you can keep going up.
- **Strike downward to bounce**: off the king, his court, his shots, the bells, even the spikes.
- **Eight notes is a phrase, and the last one has to be on him.** That is how you win a fight. He has no health bar.
- **Between fights there are roads**: thorns, saws, and a bell where you need one. Miss, and you are back on the last ledge, no worse off. Miss twice, and it shows you the way.
- **He throws parts of himself.** Strike one and it goes back and stops him cold.
- **Your four edges are your health.** When a side is hit, that side breaks.
- **Red hurts and can be struck. Amber is about to hurt. Bone is safe.**

If you fall, you start again at the fight you reached. He is a little more tired each time, and after a while you keep a few of your notes.

## Working on it

```bash
npm install
npm run dev
```

```bash
npm run build
npm run qa:play      # a bot plays nine whole runs and reports times, deaths and errors
npm run qa:roads     # searches for a way through every stretch of road, quick and unhurried
npm run qa:hands     # asks how often a person would manage each one, first time and practised
npm run qa:capture   # photographs every scene into ./shots
```

The QA scripts need Playwright available globally. [docs/DESIGN.md](docs/DESIGN.md) explains why the game is the way it is; [src/game/tuning.ts](src/game/tuning.ts) is where to change how it feels.

React and TypeScript for the shell, Canvas 2D for the picture, raw Web Audio for the sound. No image or audio files: everything is drawn and synthesised as you play.

By [Steven Casteel](https://www.stevencasteel.com).
