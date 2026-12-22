# Design

## One idea

Every hit you land in the air is the next note of a tune. Touch the floor and the music stops.

Everything in the game is there because it serves that sentence. If something new doesn't, it shouldn't go in.

| So…                             | …this                                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| the melody needs a score        | the arena is eight organ pipes, each as tall as its note is high; the skyline is the tune          |
| the melody needs an end         | eight notes, the last one on him. Then the place you are in is over                                |
| staying up needs to be possible | every strike gives back the jump and the dash, and downward strikes bounce off anything             |
| staying up needs to be hard     | side strikes in a row hold you up less and less, until you bounce; hit him too often and he moves   |
| the boss is the other musician  | he is counted in his own points, and his pipes fire in chords on the same eight lanes               |
| the floor is the enemy          | each corner takes ground away, until there is one ledge, and it sinks                              |

There is no health bar for him. The phrase is the health bar.

## The world is a square

The window is always square and always the same size. The world is one too, four windows to a side, and a run is once round it.

```
   seven ───── right ─────▶ eleven
     ▲                        │
     up                      down
     │                        ▼
   five ◀────── home ────── four
```

Every finished phrase changes something, and never the same thing twice running:

| Phrase | Where        | Then                                                                       |
| ------ | ------------ | -------------------------------------------------------------------------- |
| 1      | five         | he leaves through the roof, and you go **up** after him                    |
| 2      | seven        | the room tips over: new ground, new court, new attacks, new key            |
| 3      | seven, again | he goes through the wall, and you go **right**                             |
| 4      | eleven       | the two sides of the room pull apart                                       |
| 5      | eleven, again | almost all of what you stand on goes                                      |
| 6      | eleven, last | there is nowhere left to go up to. Everything goes **down**                |
| none   | the ground   | and **left**, back past the bells, to the title you started from           |

Down and left are the joke and the point. The game teaches that up is good and the ground is death for as long as it can. Then it drops you, and the ground is where he stops being afraid.

A small square in the corner of the screen draws itself as you go.

## The roads

These are the hard, exact part: thorns, saws, and a bell exactly where you will need one. Each road has one thing to say, says it alone, then says it with something in the way.

- **Up.** A ladder of bells. Then thorned switchbacks with a saw on each turn. Then two clockworks, where the saws are the ladder. Then two lanes with nothing in them but what he is dropping on you.
- **Right.** Bells through hanging blocks. Then four gates, each tight, with a saw keeping time in the gaps. Then a low roof, no floor, and the stream of what he is firing back at you.
- **Down.** Shelves with thorns on both faces. Then a chute with four saws. Then nothing at all, in more and more light, past the points he has lost.
- **Left.** A flat floor and thirteen bells. Nothing can hurt you.

Falling costs an edge and puts you on the last ledge in under a second. Losing the last edge costs nothing more than that. Ledges mend one edge, and so does a whole phrase.

## You and him

You are the only square, and your four edges are your health. The edge that breaks is the one that was hit.

Aphelion has five points, then seven, then eleven, and is vain about it. An aphelion is the farthest a thing gets from its sun, and the sun is behind the arena the whole time: large on the title, smaller each time he grows. He was a square once. He added a side to be more than that, and has been getting farther from the light ever since.

- The end of each phrase stops him mid-attack. *I know that song.* *Don't play that here.* *How does it end?*
- Each time you fall he says one line. In order, they stop being taunts.
- When he falls, his points drop off one by one, and each one lets some of the light back in. What is left is a square your size with your eyes.
- You walk him home. He has things to say on the way, and gets smaller words for them.
- The game ends where it began. He hops up into the O of the title, which was always his, and it is the title again.
- After that, the thing in the O of the title has a face, and he greets you as someone he has met.

Nobody else speaks. Every line is in [words.ts](../src/game/words.ts), and the few he says on the road are in [path.ts](../src/game/path.ts).

## His attacks

Six fights, and each has its own set. He brings none of them to the next place.

| Phrase | Attacks              | What they ask                                                                     |
| ------ | -------------------- | --------------------------------------------------------------------------------- |
| 1      | Ring, Slam, Lunge    | find the gap; jump the wave, then punish; leave the line after it locks            |
| 2      | Chords, Toss         | stand in the lanes that sounded last; strike his thrown points back into him       |
| 3      | Fan, Slams, Rings    | alternate volleys fill each other's gaps, and now there are stairs to do it on     |
| 4      | Spiral, Halo         | turn with it; the ring breathes, in is a wall and out is a door                    |
| 5      | Chorale, Lunges      | chords and lines together, from the two sides of a room with no middle             |
| 6      | Storm, Halo, Spiral  | everything he has, over one ledge that sinks                                       |

He opens each fight with what is new about it, never repeats himself, and drifts within reach after every attack. He is also shy: a few hits in a row (fewer, the farther you get) and he darts to the far side of the room, so a phrase has to travel to follow him. Touching him while he is getting away is free.

## His court

They come out of the organ pipes, in waves; the next wave waits until this one is finished with. Each is a stepping stone with a catch.

- **Mote** (three sides): gathers, shoves, glides. It comes to you.
- **Shell** (half a circle): the first strike only tips it over. On its back it is soft and harmless, so it is worth two notes.
- **Plumb** (long, three sides): asleep on a thread, over somewhere you would like to stand.
- **Spitter** (six sides): keeps away, fills up, spits.
- **Twins** (three and three): a turning wire with a weak point at each end.

Plumbs don't wake while the king is winding up or his pipes are sounding. One thing at a time.

## The stage

The ground goes, and what replaces it is less reliable each time: a hole in the floor; then ledges on rails; then stairs; then ledges on pistons that sink while you stand on them; then one of those. Bells hang where the next phase of a climb wants one, and refill from the bottom so you can see when.

## Movement

The twelve principles, as they are used here:

- **Squash and stretch, volume, exaggeration.** Everything alive is on springs that roughly keep its volume. The king is drawn out on the way down and flat for a moment when he lands.
- **Anticipation.** The king always draws away from where he is about to go. The player never does: input is answered on the same frame, so its preparation is replaced by follow-through.
- **Follow-through and overlap.** Each of his points has its own two springs (length and bend), so they trail his movement, crumple on the side that was hit, and settle at different times.
- **Eyes first.** Every character looks before it moves. The player's eyes lead its turns, look at the king when idle, squint into a swing and shut on a heavy landing.
- **Secondary action.** The square runs in little hops, corner to corner, breathes at rest, somersaults on the second jump and shivers on its last edge. The organ pipes rock in their sockets when something heavy lands, nearest first.
- **Arcs.** Struck notes fly from the hit to the pipe they light, so cause and effect are one movement.
- **Timing.** Hit-stop grows with the melody. The end of a phrase is followed by a moment of slow time that catches up with itself.
- **Staging.** One idea on screen at a time; the brightest thing is the thing that matters.

None of this moves a hitbox.

## Colour

Four words, and nothing decorative may use them. One of his points turns green when you strike it, because now it is yours.

- **green**: you, and the notes you are holding
- **red**: hurts, and can be struck
- **amber**: is about to hurt, and stops being amber the moment it does
- **bone**: neither; safe to touch

The title is light, it gets darker all the way to eleven, and the fall is out of the dark into morning.

## Shape

Circles are safe, unless they have teeth: a saw is round because it turns. His court is triangles and hexagons, and he has an odd number of points. Debris is slivers. Only the player, and in the end the king, is a square. The wordmark is nine squares with as little cut away as will read: three letters at twice the size of six are exactly as wide.

## Sound

It is a small math rock band: two tapped guitars, a bass and drums. The strings are Karplus-Strong, a burst of noise going round a delay line, through a clean amplifier. The whole score is in [score.ts](../src/game/score.ts).

**He counts it in.** Five points is 5/4, seven is 7/8, eleven is 11/8. When he is a square again it is in four, for the first and only time.

**You are the lead.** A hit does not go up a scale. Each place has its own riff of eight notes, wide and crooked, and each strike plays the next one in whatever mode the band has just moved to. So the same eight strikes make a different tune in every bar, and the end of a phrase is the end of a phrase. A strike sounds the moment it lands; echoes of it are tapped in time with the band.

**The chords never settle.** One mode to a bar, chosen so that neighbours pull:

| Place         | Bar          | Modes                                                                             |
| ------------- | ------------ | --------------------------------------------------------------------------------- |
| Title         | 4/4          | F Lydian, D Dorian, A♭ Lydian, B♭ Lydian                                          |
| Five          | 5/4, 148     | Lydian sliding down in whole steps (F, E♭, D♭), then C Lydian dominant             |
| Up            | 5/4, 152     | Lydian, each bar a minor third higher (D♭, E, G, B♭). It never arrives            |
| Seven         | 7/8, 156     | the modes of the melodic and harmonic minor, which won't say if they are happy    |
| Right         | 7/8, 160     | the way up, falling instead: B♭, G, E, D♭                                         |
| Eleven        | 11/8, 160–168 | Lydian augmented in major thirds: three roots equally far apart, no way home     |
| Down          | 11/8, 172    | Lydian, dropping a semitone a bar: E, E♭, D, D♭                                   |
| Home          | 4/4, 100     | F, and nothing but F                                                              |

The second guitar's pattern is never the length of the bar, so it lands somewhere new each time round. Drums, bass and chords come in as the phrase fills, and drop out when you touch the floor.

## Fairness

- Nothing hurts without an amber warning and a low organ breath first.
- The hurtbox is smaller than the square; reaches are longer than the blade looks.
- A strike with no direction held picks whichever way has something to hit.
- Presses are buffered in game time, so hit-stop never eats one.
- Spikes throw you back up, with your jump and dash returned.
- Falling in a fight restarts that fight in under two seconds, never an earlier one. Each fall slows him by 5%, down to 78%, and after the first, each leaves you one note of the phrase to start from, up to four.
- Every stretch of road is proved passable by a search through the real game, twice: once as fast as it can be done, and once with five or six decisions a second and no dash.
- *Unbreakable*, in Options, lets anyone see the ending.

## The camera

In a fight it does not move. On a road it goes where the road goes, looks a little ahead, and settles square on the next corner. It never zooms, and the window never changes shape (see [DESIGN_EXCLUSIONS.txt](DESIGN_EXCLUSIONS.txt)). It shakes, along the direction of the blow, and that can be turned off.

## Where things are

```
src/game/tuning.ts     every number that shapes the feel
src/game/game.ts       the world, the melody, and the scenes from title to last word
src/game/acts.ts       the six fights: ground, court, attacks, key
src/game/path.ts       the four roads
src/game/score.ts      the music, written down
src/game/player.ts     movement, striking, edges
src/game/king.ts       his mind: each attack is a short generator that reads as choreography
src/game/foes.ts       his shots, his thrown points, his court
src/game/arena.ts      ground, bells, thorns and saws, and how one place becomes the next
src/game/audio.ts      the synthesiser and the band
src/game/words.ts      everything he says
src/game/render/       the room, the actors and the wordmark
src/ui/                options, credits, results, touch, source viewer
scripts/qa/            the bot that plays it, the search that proves the roads, the camera
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
