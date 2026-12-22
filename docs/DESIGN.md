# Design

## One idea

Every bell you ring is the next note up. Touch the floor and the music stops.

Everything in the game is there because it serves that sentence. If something new doesn't, it shouldn't go in.

| So…                             | …this                                                                                              |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| the melody needs a score        | bells hang where the tune wants you, and each lights a piece of the scene behind you               |
| the melody needs to be worth it | ring every bell and whatever is shut opens: a door, a ledge that wasn't there, or him              |
| staying up needs to be possible | every strike gives back the jump and the dash, and downward strikes bounce off anything             |
| staying up needs to be hard     | side strikes in a row hold you up less and less, until you bounce; hit him too often and he moves   |
| the boss is the other musician  | he is counted in his own points, and his pipes fire in chords on the same eight lanes               |
| the floor is the enemy          | each corner takes ground away, until there is one ledge, and it sinks                              |

## Shut, and open

He has a shield. It is a ring of plates, and there is a bell to every plate, and a shape in the scene behind you to every bell. Ring the bell, the shape lights up, the plate comes off. That is the whole rule, and there is nothing to count: the bells you still need are the bright ones, each with its own shape cut into it.

Everything else will hold you up, and that is all it does for you. Bells are the only things with a tune in them, so what you hear is how far you have got. There is always somewhere to go, and getting there without touching the floor is the game.

When the last one goes he is on his heels, and for ten seconds in the first fight, down to about seven and a half in the last, he is only a king: anything hurts him, from the ground a little, from the air twice as much, and one of his own points four times. Bumping into him is free then, unless he is coming at you. Then it grows back.

Each shield brings its own bells. The ones already hanging slide to their new places, more come down or some go up, and it is never the same number twice running, nor the same thing that fills up:

**A bell keeps its note.** Whatever it said the first time is what it says from then on, however often you come back to it.

**A bell in a fight wants a moment to itself.** It drains when you strike it and fills again from the bottom, in 1.1 seconds. Strike it before then and it still holds you up, but it gives less, and wants longer: 155 high, then 109, then 69, then 32. You can always save yourself on the bell you have just left. You can't live there. On a road they are ready again before you come down.

| Fight | Shields, in order, and round again                       |
| ----- | -------------------------------------------------------- |
| 1     | three organ pipes; four lanterns                         |
| 2     | five moons, which wax; four chimes                       |
| 3     | five windows, with somebody home; a harp with six strings |
| 4     | six flowers; a rose window with five petals              |
| 5     | six chimes; seven moons                                  |
| 6     | five stars; seven; eight                                 |

In the first fight a bell stays rung for good. After that they fall quiet while you stand about, the last one first, after a second or two; each fight is a little less patient than the one before. In the air they never do.

The plates on him, the marks on the bells and the shapes behind you are all one shape and one colour. The same light is the clock while he is open: the pieces go out one by one. His health is in as many bars as he has shields, and one bar is the most a window can take. Losing one makes him a little quicker and gives him something new to do. Taking your time over a shield doesn't.

The roads use the same rule, so nothing there is only for show. See below.

## The world is a square

The window is always square and always the same size. The world is one too, four windows to a side, and a run is once round it.

```
   seven ───── right ─────▶ eleven
     ▲                        │
     up                      down
     │                        ▼
   five ◀────── home ────── four
```

Every fight won changes something, and never the same thing twice running:

| Fight  | Where        | Then                                                                       |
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

Something on every stretch is shut, and ringing everything on the way opens it: again a shape to a bell. What you have rung stays rung until you slip.

- **Up: bounce, and the way appears.** Four bells over solid ground, and the ledge they lead to isn't there until you have struck six times on the way up to it. Then a door, and a ladder of seven bells to open it with; more of them come out when it goes. Then saws for rungs, because a saw is only a bell that moves. Then one bell, that runs ahead of you along a rail each time you hit it. Then bells folded up in paper petals, a layer to each strike they still want: **blue** for three, **violet** for two, and plain white for the last, like any other bell. Each strike bursts the outermost layer and leaves a smaller, brighter bell. The floors on the way down that give way are counted in the same colours.
- **Right: what he throws at you is a bell that comes to meet you.** A bell that runs, over stepping stones. Gates, one of them shut. Then no floor, and three bells to bring out the rest; what he is firing goes by underneath, and will catch you if you miss one.
- **Down: the ground isn't what hurts any more; it is what's in the way.** Floors that give, after two strikes from above, or three. What was running about on them goes with them. A chute of the same. Then nothing at all, in more and more light, past everything he has left. A strike on a floor is a strike on a bell, and what you have broken stays broken, however often you land or slip.
- **Left.** A flat floor and thirteen bells. Nothing can hurt you.

### The rules they are built on

Measured against `REACH` in [tuning.ts](../src/game/tuning.ts), not by eye. An earlier version was proved passable by a search with perfect timing, and the first person to play it was stuck at the first turn: the first bell wanted nine tenths of the longest jump there is, and a saw swept the whole of the gap after it.

0. **What is shut says so.** The door carries its plates, and a ledge that isn't there yet is drawn in dashes with plates of its own. You can always see how many more.
1. **A bounce alone is enough.** Bells are about half to three quarters of a bounce apart. The second jump and the dash are for putting mistakes right.
2. **Danger is beside the way, never across it.** Nothing sharp hangs where a bounce would throw you if you did nothing.
3. **You can stop and look.** Bells on a road recover before you come down, so you can bounce on the spot and wait. Nothing he throws reaches a ledge.
4. **You can see the next two or three things**, and nothing left over from the last stretch.
5. **A mistake costs a few seconds and nothing else.** You are back on the last ledge in about half a second, with all your edges.
6. **Stuck twice, and the way lights up**: your own arc, dotted from one thing to the next, in your colour.

`npm run qa:hands` sends three modelled pairs of hands down every stretch. They see late, aim off, and press early or late. They are a model, not people, and good for catching a stretch nobody would enjoy, not for saying which ones they would.

| Chance of getting through on one try | First time | Warmed up | Practised |
| ------------------------------------ | ---------- | --------- | --------- |
| Up                                   | 55–67%     | 90–100%   | 95–100%   |
| Right                                | 57–85%     | 85–98%    | 95–100%   |
| Down                                 | 73–75%     | 92–97%    | 92–100%   |

## You and him

You are the only square, and your four edges are your health. The edge that breaks is the one that was hit.

Aphelion has five points, then seven, then eleven, and is vain about it. An aphelion is the farthest a thing gets from its sun, and the sun is behind the arena the whole time: large on the title, smaller each time he grows. He was a square once. He added a side to be more than that, and has been getting farther from the light ever since.

- Losing a fight stops him mid-attack. *I know that song.* *Don't play that here.* *How does it end?*
- Each time you fall he says one line. In order, they stop being taunts.
- When he falls, his points drop off one by one, and each one lets some of the light back in. What is left is a square your size with your eyes.
- You walk him home. He has things to say on the way, and gets smaller words for them.
- The game ends where it began. He hops up into the O of the title, which was always his, and it is the title again.
- After that, the thing in the O of the title has a face, and he greets you as someone he has met.

Nobody else speaks. Every line is in [words.ts](../src/game/words.ts), and the few he says on the road are in [path.ts](../src/game/path.ts).

## His attacks

**No sprays.** There used to be rings and fans and spirals of small shots, and none of them had anything to do with bouncing. Now everything he does is one big move, and each has to pass three tests.

1. **You are shown all of it.** The whole path is laid down in amber, exactly as wide as he is, with arrows running along it. It fills up from his end. Part of the way through there is a click, its edges jump, and from then on it won't move; when it is full, he goes. One picture for every attack, so it only has to be learned once.
2. **It leaves you something to bounce on.** Usually that is him.
3. **It has a body.** He draws back, or crouches, or winds up, before; and he pays for it after, flat, stuck or giddy.

- **Swing**: he hangs himself from the ceiling and goes across like a pendulum. The corners are safe, and so is on top of him.
- **Skip**: he has been watching you. He comes after you a bounce at a time, and the last is a heavy one.
- **Stakes**: his points come down through the ceiling, one on each beat. They stick, in the floor or in the thorns, and turn pale, because he has lost hold of them: steps, until he gets them back. Strike one and it goes back harder.
- **Roll**: into the corner, round and round on the spot, and along the floor to the far wall.
- **Slam**: up, over you, and down. The ground runs away from him on both sides.
- **Lunge**: straight at where you were when it clicked.
- **Chords, Chorale**: the organ fires in lanes, three at a time.
- **Toss, Volley**: two of his points at once, or four of them one at a time, on the beat. Strike them back.
- **Halo**: five of them step off and circle him. In is a wall, and out is a door.
- **Feint**: one skip, to get above you, and then the lunge.

The first is where you find out what bells are for, so it asks for one thing at a time. All the floor is there, the bells can be reached from it, nobody else is, he has one slow attack until he has lost a bar, and with his shield down he doesn't fight back. He doesn't in the second either.

| Fight | Attacks             | Once he has lost a bar  | What they ask                                                                      |
| ----- | ------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| 1     | Swing               | Slam                    | get above it, or get on it; leave the shadow, and jump the wave                    |
| 2     | Chords, Skip        | Lunge, Toss             | stand in the lanes that sounded last; go under him while he is up                  |
| 3     | Stakes, Slam        | Roll, Swing twice       | let him build you a way across the thorns                                          |
| 4     | Halo, Swing twice   | Toss, Feint             | the ring breathes; strike his points back into him                                 |
| 5     | Stakes, Chorale, Skip | Lunges                | chords and steps, from the two sides of a room with no middle                      |
| 6     | Volley, Halo, Skip  | Swing, Chorale, Feint   | everything he has, over one ledge that sinks                                       |

He opens each fight with what is new about it, never repeats himself, and drifts within reach after every attack. He is also shy: a few hits in a row (fewer, the farther you get) and he darts to the far side of the room, so a tune has to travel to follow him. Not while he is open; then he stays and takes it.

## His court

They come out of the air, in waves; the next wave waits until this one is finished with. Each is a stepping stone with a catch.

- **Mote** (three sides): gathers, shoves, glides. It comes to you.
- **Shell** (half a circle): the first strike only tips it over. On its back it is soft and harmless, so it will hold you up twice.
- **Plumb** (long, three sides): asleep on a thread, over somewhere you would like to stand.
- **Spitter** (six sides): keeps away, fills up, spits.
- **Twins** (three and three): a turning wire with a weak point at each end.

Plumbs don't wake while the king is winding up or his pipes are sounding. One thing at a time.

## The stage

The ground goes, and what replaces it is less reliable each time: all of it; then half of it, and ledges on rails; then stairs; then ledges on pistons that sink while you stand on them; then one of those. Bells hang where a climb wants one, no farther apart than three quarters of a bounce, and refill from the bottom so you can see when.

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
- **Secondary action.** The square runs in little hops, corner to corner, breathes at rest, somersaults on the second jump and shivers on its last edge. Whatever is hanging behind the fight swings when something heavy lands, nearest first.
- **Arcs.** Struck notes fly from the hit to the piece they light, so cause and effect are one movement.
- **Timing.** Hit-stop grows with the melody. A broken shield is followed by a moment of slow time that catches up with itself.
- **Staging.** One idea on screen at a time; the brightest thing is the thing that matters.

None of this moves a hitbox.

## Colour

Four words, and nothing decorative may use them. One of his points turns green when you strike it, because now it is yours.

- **green**: you
- **red**: hurts, and can be struck
- **amber**: is about to hurt, and stops being amber the moment it does
- **bone**: neither; safe to touch

Notes light up in seven other colours, none of them near enough to any of those to be mistaken for one.

The title is light, it gets darker all the way to eleven, and the fall is out of the dark into morning.

## Shape

Circles are safe, unless they have teeth: a saw is round because it turns. His court is triangles and hexagons, and he has an odd number of points. Debris is slivers. Only the player, and in the end the king, is a square. The wordmark is nine squares with as little cut away as will read: three letters at twice the size of six are exactly as wide.

## Paper

Nothing on screen is meant to look like a clean shape. It is a paper theatre: card cut with a knife, printed off a block that has seen some use, and stood up in rows with a light behind it. All of it is worked out from numbers, in [ink.ts](../src/game/render/ink.ts): edges that waver, ink that didn't take everywhere, hatching on the side away from the light, gouge marks, and the shadow each sheet throws on the one behind.

**There is always something behind it.** From the back: rings of sky with the sun in them; something far off; something nearer; the thing that is lighting up; something nearer still; dust in the light; the fight; and the edges of whatever you are looking through, in front of everybody. On a road each goes by at its own speed, and the thing that is lighting up steps back to be part of the far distance, so that it goes by with that and not with the window. In a fight, where the window mustn't move, they stir in the draught by different amounts, and when the room is hit the near ones are shaken more than the far ones.

**Every place is a place.** A hall with a round window. Towers with nothing under them. A loft full of bells. Rooftops, and whoever sits on wires. An aqueduct, and other people's empty frames. Briars. Two cliffs and some chains. What he looks like from a long way off. Everything that was up there, on its way down with you. And hills, with houses that have four sides. They are in [scenery.ts](../src/game/render/scenery.ts), and the things that light up in [instruments.ts](../src/game/render/instruments.ts).

**You can still read it.** Far things are pale, near things are dark, and what you play on is brighter than any of it, with a bone line along the top. Nothing in the scenery is red, green or amber, and none of it is ever solid.

The king is one sheet folded along every line from his middle to an edge, so the light goes round him as he turns, and he tears as he loses.

Each sheet is printed once, at the size of the screen, a place or two ahead of you, and afterwards only laid down. If a machine still can't keep up, it is given a smaller picture.

## Sound

It is a small math rock band: two tapped guitars, a bass and drums. The strings are Karplus-Strong, a burst of noise going round a delay line, through a clean amplifier. The whole score is in [score.ts](../src/game/score.ts).

**He counts it in.** Five points is 5/4, seven is 7/8, eleven is 11/8. When he is a square again it is in four, for the first and only time.

**You have the bells.** Ring them in whatever order you like: each is higher than the last, from home to home two octaves above, with a jingle running up off the top of it that gets longer the nearer you are to the last. So you can hear how many are left, and the last one always sounds like the last one. A bell you have rung already says its own note again. When one falls quiet you hear it go.

**Everything else you strike is the rhythm section.** Each begins with the same small bright tick, because it is always your stroke, and then says what it was: stopped strings and a drum for him, a chink of glass on top if his shield is up, a wooden bar for his court, steel for a saw. They are in tune with whatever chord the band is on, and they never climb, so they sit in the music and don't sound like getting anywhere. For one version they had no pitch in them at all, and were fifteen decibels under the bells with nothing above 200 Hz: correct, and miserable to listen to.

**The band has the tune, and you let it in.** Eight notes: four, then nearly the same four again. It comes in over everything when his shield breaks and stops when it is back. The first fight has it in five, the last fight has it in the minor, and at the end it comes home. The places between have tunes of their own made the same way, small enough to know by the second time round.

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

It is quiet while you stand. The band opens up as the shield comes off, plays everything it has while he is open, and closes when you touch the floor.

## Fairness

- Nothing hurts without an amber warning and a low organ breath first, and a click when the warning has stopped moving.
- The hurtbox is smaller than the square; reaches are longer than the blade looks.
- Presses are buffered in game time, so hit-stop never eats one.
- In a fight, spikes throw you back up, with your jump and dash returned.
- Falling in a fight restarts that fight in under two seconds, never an earlier one. Each fall slows him by 8%, down to 60%, and after the first, each leaves one more bell already rung on every shield, up to four and never more than half. After two, bells stay rung. After four, a bar he has lost stays lost, and breaking a shield mends all of you. None of this is announced.
- Breaking a shield mends one of your edges, and clears the air. So does taking a bar off him. In the first fight a broken shield mends all of you.
- `npm run qa:fights` sends bots of four abilities at every fight, from somebody who has only just put a hand on the keys to somebody comfortable. They see everything late, aim off, and lapse. Again a model, not people: it is for comparing one fight with another, and with last week. Falls before winning:

| Bot            | 1   | 2   | 3   | 4   | 5   | 6   |
| -------------- | --- | --- | --- | --- | --- | --- |
| First minutes  | 0   | 3   | 4   | 5.5 | 8   | 6.5 |
| First evening  | 0   | 1   | 2   | 3   | 4.5 | 5   |
| Has the hang   | 0   | 0   | 0   | 0.5 | 0.5 | 1.5 |
| Comfortable    | 0   | 0   | 0   | 0.5 | 0.5 | 0.5 |

The bots don't learn, and people do. The first fight has twice been too hard for a person when they said it was fine, so read the top two rows first.

- Every stretch of road is proved passable by a search through the real game, twice: once as fast as it can be done, and once with five or six decisions a second and no dash.
- *Unbreakable*, in Options, lets anyone see the ending.

## The camera

In a fight it does not move. On a road it goes where the road goes and looks ahead. Going up, it holds on the last thing you stood on or bounced off instead of bobbing with you, so what you are aiming at keeps still. It never zooms, and the window never changes shape (see [DESIGN_EXCLUSIONS.txt](DESIGN_EXCLUSIONS.txt)). It shakes, along the direction of the blow, and that can be turned off.

## Where things are

```
src/game/tuning.ts     every number that shapes the feel
src/game/game.ts       the world, the melody, and the scenes from title to last word
src/game/acts.ts       the six fights: ground, court, shields, attacks, key
src/game/ward.ts       what is shut, the bells that open it, and where its pieces hang
src/game/path.ts       the four roads
src/game/score.ts      the music, written down
src/game/player.ts     movement, striking, edges
src/game/king.ts       his mind: each attack is a short generator that reads as choreography
src/game/foes.ts       his shots, his thrown points, his court
src/game/arena.ts      ground, bells, thorns and saws, and how one place becomes the next
src/game/audio.ts      the synthesiser and the band
src/game/words.ts      everything he says
src/game/render/       ink, scenery, the things that light up, the stage, the actors and the wordmark
src/ui/                options, credits, results, touch, source viewer
scripts/qa/            the bot that plays it, the search that proves the roads, the hands that judge them, the camera
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
