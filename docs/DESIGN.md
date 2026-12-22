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

Aphelion has five points, then seven, then eleven, and is vain about it. An aphelion is the farthest a thing gets from its sun, and the sun is behind the arena the whole time: large on the title, smaller each time he grows. He was a square once. He added a side to be more than that, and has been getting farther from the light ever since.

- The first octave he hears in each phase stops him mid-attack. *I know that song.* *Don't play that here.* *How does it end?*
- Each time you fall he says one line. In order, they stop being taunts.
- When he falls, his points drop off one by one, and each one lets some of the light back in. What is left is a square your size with your eyes.
- The game ends when you walk over and stand next to him, and he finds out how it ends.
- After that, the thing in the O of the title has a face, and he greets you as someone he has met.

Nobody else speaks. Every line is in [words.ts](../src/game/words.ts).

## His attacks

| Attack  | Phase | What it asks                                                                  |
| ------- | ----- | ----------------------------------------------------------------------------- |
| Ring    | 1     | find a gap and go through it, or strike your way in                           |
| Slam    | 1, 2  | be elsewhere, jump the wave, then punish: he is stuck where he landed         |
| Lunge   | 1, 3  | leave the line after it locks, not before                                     |
| Chords  | 2, 3  | stand in the lanes that sounded last                                          |
| Toss    | 2, 3  | his own points go out and come back; strike one into him and he is staggered  |
| Fan     | 2     | alternate volleys fill each other's gaps                                      |
| Spiral  | 3     | turn with it                                                                  |
| Halo    | 3     | the ring breathes: in is a wall, out is a door                                |

He opens each phase with what is new about it, never repeats himself, and drifts within reach after every attack.

## His court

They come out of the organ pipes, in acts; the next act waits until this one is finished with. Each is a stepping stone with a catch.

- **Mote** (three sides): gathers, shoves, glides. It comes to you.
- **Shell** (half a circle): the first strike only tips it over. On its back it is soft and harmless, so it is worth two notes.
- **Plumb** (long, three sides): asleep on a thread, over somewhere you would like to stand.
- **Spitter** (six sides): keeps away, fills up, spits.
- **Twins** (three and three): a turning wire with a weak point at each end.

Plumbs don't wake while the king is winding up or his pipes are sounding. One thing at a time.

## The stage

The ground goes, and what replaces it is less reliable each time: a hole in the floor; then ledges on rails; then ledges on pistons that sink while you stand on them. Bells hang where the next phase of a climb wants one, and refill from the bottom so you can see when.

## Movement

The twelve principles, as they are used here:

- **Squash and stretch, volume, exaggeration.** Everything alive is on springs that roughly keep its volume. The king is drawn out on the way down and flat for a moment when he lands.
- **Anticipation.** The king always draws away from where he is about to go. The player never does: input is answered on the same frame, so its preparation is replaced by follow-through.
- **Follow-through and overlap.** Each of his points has its own two springs (length and bend), so they trail his movement, crumple on the side that was hit, and settle at different times.
- **Eyes first.** Every character looks before it moves. The player's eyes lead its turns, look at the king when idle, squint into a swing and shut on a heavy landing.
- **Secondary action.** The square runs in little hops, corner to corner, breathes at rest, somersaults on the second jump and shivers on its last edge. The organ pipes rock in their sockets when something heavy lands, nearest first.
- **Arcs.** Struck notes fly from the hit to the pipe they light, so cause and effect are one movement.
- **Timing.** Hit-stop grows with the melody. Octaves and killing blows are followed by a moment of slow time that catches up with itself.
- **Staging.** One idea on screen at a time; the brightest thing is the thing that matters.

None of this moves a hitbox.

## Colour

Four words, and nothing decorative may use them. One of his points turns green when you strike it, because now it is yours.

- **green**: you, and the notes you are holding
- **red**: hurts, and can be struck
- **amber**: is about to hurt, and stops being amber the moment it does
- **bone**: neither; safe to touch

The title is light, the fight gets darker with each phase, and the ending is light again.

## Shape

Circles are safe. His court is triangles and hexagons, and he has an odd number of points. Debris is slivers. Only the player, and in the end the king, is a square. The wordmark is nine squares with as little cut away as will read: three letters at twice the size of six are exactly as wide.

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
src/game/foes.ts       his shots, his thrown points, his court
src/game/arena.ts      layouts, and how one becomes the next
src/game/audio.ts      the synthesiser and the band
src/game/words.ts      everything he says
src/game/render/       the room, the actors and the wordmark
src/ui/                options, credits, results, touch, source viewer
scripts/qa/            the bot that plays it and the camera that photographs it
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
