# For anyone, or anything, working on this

Box Battle is a finished small game by Steven Casteel. Read this first, then [docs/DESIGN.md](docs/DESIGN.md) (why it is the way it is, and where things are), [docs/INSIDE.md](docs/INSIDE.md) (the second half, inside the box, and how to make more of it) and, for sound, [docs/MUSIC.md](docs/MUSIC.md). What is left to do is in [docs/TODO.md](docs/TODO.md).

## Pushing to `main` makes it public

[deploy.yml](.github/workflows/deploy.yml) checks everything that is pushed, and puts `main` on GitHub Pages and itch.io, where people play it. Documents count too. Work on a branch, and only merge or push to `main` when Steven has asked for it.

## What Steven has decided

Don't change these without asking.

- **The ending** stays exactly as it is: the words, the timing, the sizes and the small red square. So does _Once more, then?_
- **The colours** stay. Green is you, bone is safe, amber is about to hurt, red and pointed hurts. Don't use them for anything else.
- **No instructions**, in words or in signs. If something isn't obvious, change the thing itself.
- **A bell never changes its note.** Ringing them says the theme of the place, and it doesn't come to rest before the walk home.
- **No sprays of bullets.** Every attack is one big move that you can bounce on.
- **No clutter, and nothing that looks like clean vector art.** It is all cut paper, printed by hand.
- **When unsure, make it easier.** The bots don't learn and don't get frustrated. If a person says it is too hard, it is.
- **If the maths makes a worse tune, the tune wins.**
- **His health** is shown in sections. Keep them.

## The kits

[Design Kit](https://github.com/stevencasteel/design-kit) is shared design guidance, and [Agent Kit](https://github.com/stevencasteel/agent-kit) is about several agents working together. They live in `kits/`, are not part of the game and are never committed.

- Before each task, one agent runs `npm run kit`, which looks for anything new once a day at the most, and everybody keeps to that revision until the task is done. If it reports a problem, say so and get on with whatever doesn't need it. Never reset or delete a copy it has left alone.
- For a design review, read this file and [docs/DESIGN.md](docs/DESIGN.md) first, then `kits/design-kit/START.md`. What Steven has decided comes before anything in the kit. A review ends with findings, unless he has asked for changes.
- When more than one agent is working, start from `kits/agent-kit/START.md`. It gives nobody leave to do anything: this file does.

## Working on it

- Node 20.19 or later, or 22.12 or later. `npm ci`, then `npm run dev`.
- Each layer may only use the ones before it: `src/engine`, `src/audio`, `src/game`, `src/art`, `src/app`. ESLint checks.
- How it feels is all in [src/game/tuning.ts](src/game/tuning.ts).
- Nothing that happens in the game may depend on the size of the window. `src/game/glass.ts` and `word.shown` are only for drawing.
- On the pages around the game, every distance and size of type comes from [tokens.css](src/app/styles/tokens.css).
- `npm run dev` and `npm run build` write `docs/boxbattle_source_code.txt`, `public/boxbattle_source_code.txt` and `src/app/sourceCodeManifest.ts` again. If only those have changed, nothing has.

Before calling it done, run `npm run build`, and then what fits the change. These need Playwright installed globally.

| Changed                   | Run                                                      |
| ------------------------- | -------------------------------------------------------- |
| A fight, or how you move  | `npm run qa:fights` and `npm run qa:play`                |
| A road, or how you move   | `npm run qa:roads` (some minutes) and `npm run qa:hands` |
| Bells or music            | `npm run qa:scales`, and listen with `npm run qa:listen` |
| A menu, a button, a style | `npm run qa:layout`                                      |
| How anything looks        | `npm run qa:paint`, then `npm run qa:capture`, and look  |
| A room inside the box     | `npm run qa:inside`                                      |
| A fight inside the box    | `npm run qa:bouts`                                       |
| What is kept, or options  | `npm run qa:keep`                                        |

[docs/AI_INSTRUCTIONS.txt](docs/AI_INSTRUCTIONS.txt) has Steven's preferences for commands to paste into a terminal on a Mac.
