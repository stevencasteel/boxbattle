# Box Battle

![Box Battle](public/cover.png)

**Ring the bells, and each is the next note. Touch the floor, and the music stops.**

You are a square. He has more sides than you, and keeps growing them. Ring every bell in the room and his shield comes apart; hit him while it is down, before it grows back. Beat him and the whole place changes: up through the roof after him, along, and then the other way. Six fights and four roads, once round a square.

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
- **Bells break his shield.** Each one is the next note of the tune, lights a shape in the scene behind you, and takes a plate off him. The bright ones are the ones you still need. After the first fight they fall quiet if you stand about, so stay in the air. Some swing, some wear hats, some have somebody sitting on them, and some want playing in order: any of them will still hold you up.
- **Then hit him.** You have a few seconds before it grows back, and it hurts him twice as much from the air.
- **His court were squares once.** Strike them and they unfold, and are on your side.
- **Between fights there are roads**: thorns, saws, shears, bowstrings that fling you, pages that turn, floors that break, and doors and ledges that open to bells too. Miss, and you are back on the last ledge, no worse off. Miss twice, and it shows you the way.
- **He throws parts of himself.** Strike one and it goes back and stops him cold.
- **Your four edges are your health.** When a side is hit, that side breaks.
- **Red hurts and can be struck. Amber is about to hurt. Bone is safe.**

If you fall, you start again at the fight you reached. He is a little more tired each time, and after a while some of the bells are already rung. If you leave, the title takes you back to the fight or road you were on; _Start over_ is in Options.

## Working on it

```bash
npm install
npm run dev
```

```bash
npm run build
npm run qa:play      # a bot plays nine whole runs and reports times, deaths and errors
npm run qa:fights    # four bots, from clumsy to good, at each of the six fights
npm run qa:roads     # searches for a way through every stretch of road, quick and unhurried
npm run qa:hands     # asks how often a person would manage each one, first time and practised
npm run qa:scales    # checks that every bell keeps its note
npm run qa:listen    # records any fight or road to a sound file
npm run qa:layout    # measures every menu and button at nine sizes of window
npm run qa:capture   # photographs every scene into ./shots (some of them: -- --only 12,31)
```

The QA scripts need Playwright available globally. [docs/DESIGN.md](docs/DESIGN.md) explains why the game is the way it is; [src/game/tuning.ts](src/game/tuning.ts) is where to change how it feels. [AGENTS.md](AGENTS.md) is what to know before changing anything, and [docs/TODO.md](docs/TODO.md) is what is left.

React and TypeScript for the shell, Canvas 2D for the picture, raw Web Audio for the sound. No image or audio files: every texture, sheet of scenery and sound is made as you play.

By [Steven Casteel](https://www.stevencasteel.com).
