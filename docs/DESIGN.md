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

A road is a few stretches of about five to ten seconds with a ledge between them. Each road has one thing to teach, and always goes about it in the same order: here it is, with nothing to be afraid of; here it is again, with thorns beside it; here is something you didn't know about it; now all of that at once.

- **Up: bounce, and keep going.** A ladder of bells over solid ground. The same ladder between thorns. Then every other rung is a saw, because a saw is only a bell that moves. Then both. Then eight in a row with nothing in the way.
- **Right: what he throws at you is a bell that comes to meet you.** Stepping stones, the first few with the ground still under them. Three gates. Then no floor, and the stream of what he is firing, one shot to a bounce.
- **Down: the ground isn't what hurts any more.** Shelves, with something to jump and one of his lost points under each drop. A chute. Then nothing at all, in more and more light, past everything he has left.
- **Left.** A flat floor and thirteen bells. Nothing can hurt you.

### The rules they are built on

Measured against `REACH` in [tuning.ts](../src/game/tuning.ts), not by eye. An earlier version was proved passable by a search with perfect timing, and the first person to play it was stuck at the first turn: the first bell wanted nine tenths of the longest jump there is, and a saw swept the whole of the gap after it.

1. **A bounce alone is enough.** Bells are about half to three quarters of a bounce apart. The second jump and the dash are for putting mistakes right.
2. **Danger is beside the way, never across it.** Nothing sharp hangs where a bounce would throw you if you did nothing.
3. **You can stop and look.** Bells on a road recover before you come down, so you can bounce on the spot and wait. Nothing he throws reaches a ledge.
4. **You can see the next two or three things**, and nothing left over from the last stretch.
5. **A mistake costs a few seconds and nothing else.** You are back on the last ledge in about half a second, with all your edges.
6. **Stuck twice, and the way lights up**: your own arc, dotted from one thing to the next, in your colour.

`npm run qa:hands` sends three modelled pairs of hands down every stretch. They see late, aim off, and press early or late. They are a model, not people, and good for catching a stretch nobody would enjoy, not for saying which ones they would.

| Chance of getting through on one try | First time | Warmed up | Practised |
| ------------------------------------ | ---------- | --------- | --------- |
| Up                                   | 73–92%     | 90–98%    | 97–100%   |
| Right                                | 45–90%     | 85–100%   | 85–100%   |
| Down                                 | 75–98%     | 93–100%   | 98–100%   |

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
| 4      | Spiral, Halo         | two arms, one every few bounces; the ring breathes, in is a wall and out is a door |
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

## How it moves

Set beside the released numbers for Celeste, in bodies, because hands already know them:

|                         | Here          | Celeste       |
| ----------------------- | ------------- | ------------- |
| A full jump rises       | 3.5 in 0.37 s | 2.6 in 0.35 s |
| It comes level again in | 0.75 s        | 0.68 s        |
| Having gone             | 7.2           | 7.7           |
| To full speed           | 0.10 s        | 0.09 s        |
| Running, per second     | 10            | 11.25         |

A bounce goes a little higher than a jump, and comes back down in 0.8 seconds: two beats of the road's music, so climbing well sounds like playing well.

What is quietly on your side:

- You can still jump a tenth of a second after leaving a ledge, and a press up to an eighth of a second early still counts.
- Hold jump and you hang at the top of the arc, where the aiming is done. After a bounce you hang whether you hold it or not.
- Down is how you aim, so it never makes you fall faster.
- Clip the corner of something overhead and you slide round it.
- The downward strike is wider than it looks: you needn't be over the middle of a thing to bounce off it. In the air with no direction held, it goes down if there is anything under you.
- Thorns only bite what is moving towards them.

## Animation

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

**There is one tune, and you play it.** Eight notes: four, then nearly the same four again. The title teaches it, the first fight is it in five, the last fight is it in the minor, and at the end it comes home. The places between have tunes of their own made the same way, small enough to know by the second time round. A strike sounds the moment it lands; its echo, and an answer from the other hand, come back in time with the band.

**The home note stays put. The light on it changes.** A place never leaves its key, or the tune would stop being one. What moves is the chord and the mode underneath, borrowed from other modes on the same home note, voiced wide: root, fifth, ninth, tenth, seventh.

| Place    | Bar             | Home, and what it is seen through                                          |
| -------- | --------------- | -------------------------------------------------------------------------- |
| Title    | 4/4, 126        | F Lydian, with an E♭ out of Mixolydian                                     |
| Five     | 5/4, 148        | the same, reordered                                                        |
| Up       | 5/4, 148        | G major, every other chord borrowed from the minor                         |
| Seven    | 7/8, 152        | D Dorian, with a dark sixth out of the plain minor                         |
| Right    | 7/8, 148        | A Mixolydian, the same trick                                               |
| Eleven   | 11/8, 154       | E minor, until the last bar turns major with a flat sixth and is no happier |
| The last | 11/8, 164       | the title's tune in E Dorian, falling onto a Phrygian second               |
| Down     | 11/8, 148       | E major, and the bass goes down the stairs                                 |
| Home     | 4/4, 100        | F, and nothing but F                                                       |

**However odd the bar, there is a beat to nod to.** The cymbal counts straight through the bar lines and never starts over. Bass and kick are one instrument, and the last note of each bar steps towards the next chord. The second guitar plays the same shape every bar, with holes in it where you go.

It is quiet while you stand. The band opens up as the phrase fills, and closes when you touch the floor.

## Fairness

- Nothing hurts without an amber warning and a low organ breath first.
- The hurtbox is smaller than the square; reaches are longer than the blade looks.
- Presses are buffered in game time, so hit-stop never eats one.
- In a fight, spikes throw you back up, with your jump and dash returned.
- Falling in a fight restarts that fight in under two seconds, never an earlier one. Each fall slows him by 5%, down to 78%, and after the first, each leaves you one note of the phrase to start from, up to four.
- Every stretch of road is proved passable by a search through the real game, twice: once as fast as it can be done, and once with five or six decisions a second and no dash.
- *Unbreakable*, in Options, lets anyone see the ending.

## The camera

In a fight it does not move. On a road it goes where the road goes and looks ahead. Going up, it holds on the last thing you stood on or bounced off instead of bobbing with you, so what you are aiming at keeps still. It never zooms, and the window never changes shape (see [DESIGN_EXCLUSIONS.txt](DESIGN_EXCLUSIONS.txt)). It shakes, along the direction of the blow, and that can be turned off.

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
scripts/qa/            the bot that plays it, the search that proves the roads, the hands that judge them, the camera
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
