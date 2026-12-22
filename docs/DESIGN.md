# Design

## One idea

Every hit you land in the air is the next note of a scale. Touch the floor and the music stops.

Everything in the game is there because it serves that sentence. If something new doesn't, it shouldn't go in.

| So…                             | …this                                                                                          |
| ------------------------------- | ---------------------------------------------------------------------------------------------- |
| the melody needs a score        | the arena is eight organ pipes; each note lights the next one, and landing puts them all out   |
| staying up needs to be possible | every strike gives back the jump and the dash, and downward strikes bounce off anything         |
| staying up needs to be hard     | side strikes in a row hold you up less and less, until you bounce                              |
| a long melody should matter     | notes 1 to 8 do 1, 1, 2, 2, 3, 3, 4, 4; the octave adds 16, clears the shots and mends an edge |
| the boss is the other musician  | his pipes fire in triads on the same eight lanes, and you hear the chord you are dodging       |
| the floor is the enemy          | each phase takes ground away: six lanes of it, then three, then none                           |

## You and him

You are the only square, and your four edges are your health. The edge that breaks is the one that was hit.

Aphelion has five points, then seven, then eleven, and is vain about it. There is a square in his eye the whole time. When he falls, the points drop off one by one and a square your size is what's left. He had four. The game ends when you walk over and stand next to him.

He speaks five times and never more than four words at once. Nobody else speaks.

## Colour

Four words, and nothing decorative may use them:

- **green**: you, and the notes you are holding
- **red**: hurts, and can be struck
- **amber**: is about to hurt, and stops being amber the moment it does
- **bone**: neither; safe to touch

The title is light, the fight gets darker with each phase, and the ending is light again.

## Shape

Circles are safe. Motes have three sides, spitters six, the king an odd number. Debris is slivers. Only the player, and in the end the king, is a square. The wordmark is nine squares with as little cut away as will read: three letters at twice the size of six are exactly as wide.

## Sound

Everything is in C Dorian at 120 bpm, so anything struck in any order belongs.

- **You are the melody.** One struck-glass voice, one degree per hit, an octave higher the second time round.
- **He is the harmony.** Cm, F, Gm, F, E♭, Dm. Neighbouring chords share no notes, so a lane that has just sounded is always the next safe place to stand.
- **The band listens.** A filter opens and the arpeggio comes up as the chain climbs. Land, and it closes.

## Fairness

- Nothing hurts without an amber warning and a low organ breath first.
- The hurtbox is smaller than the square; reaches are longer than the blade looks.
- A strike with no direction held picks whichever way has something to hit.
- Presses are buffered in game time, so hit-stop never eats one.
- Spikes throw you back up, with your jump and dash returned.
- Falling restarts the phase in under two seconds. Each fall slows him by 5%, down to 78%.
- *Unbreakable*, in Options, lets anyone see the ending.

## The camera

It never moves and never zooms (see [DESIGN_EXCLUSIONS.txt](DESIGN_EXCLUSIONS.txt)). It shakes, along the direction of the blow, and that can be turned off.

## Where things are

```
src/game/tuning.ts     every number that shapes the feel
src/game/game.ts       the world, the melody, and the scenes from title to last word
src/game/player.ts     movement, striking, edges
src/game/king.ts       his mind: each attack is a short generator that reads as choreography
src/game/foes.ts       shots, motes, spitters
src/game/arena.ts      layouts, and how one becomes the next
src/game/audio.ts      the synthesiser and the band
src/game/render/       the picture and the wordmark
src/ui/                options, credits, results, touch, source viewer
scripts/qa/            the bot that plays it and the camera that photographs it
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
