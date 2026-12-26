# Design

This is about the first game, the way round the square. What is in the carton afterwards has an idea of its own, and [INSIDE.md](INSIDE.md) is about that.

## One idea

Every bell you ring is the next note of the tune. Touch the floor and the music stops.

Everything in the game is there because it serves that sentence. If something new doesn't, it shouldn't go in.

| So…                             | …this                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| the melody needs a score        | bells hang where the tune wants you, and each lights a piece of the scene behind you              |
| the melody needs to be worth it | ring every bell and whatever is shut opens: a door, a ledge that wasn't there, or him             |
| staying up needs to be possible | every strike gives back the jump and the dash, and downward strikes bounce off anything           |
| staying up needs to be hard     | side strikes in a row hold you up less and less, until you bounce; hit him too often and he moves |
| the boss is the other musician  | he is counted in his own points, and his pipes fire in chords on the same eight lanes             |
| the floor is the enemy          | each corner takes ground away, until there is one ledge, and it swings                            |

## A shape is a sound you can see

This is why there are bells, and why he has corners. Nobody in the game says it. It is all behaviour and background, and if you never notice, nothing is missing.

He keeps adding corners because he thinks enough of them make a circle. They never do. A square is what two equal voices draw. He never needed more corners, only somebody else.

- **He counts his corners and you count four.** Five beats of his go into the same bar as four of yours; then seven, then eleven. You meet once each time round. At home he has four as well, and you meet on every one.
- **His shield is tuned.** Each plate is a sheet of metal with sand on it, and the sand lies in the still lines of that plate's own note. Stand by a bell and the plate it belongs to stirs. Ring it, and the plate answers, shivers and goes. That is all that is keeping you out.
- **There is a dial round the sun**, very faint. Every bell draws one more stroke of his star, in the colour of the bells: one line that goes through all his corners without lifting the pen. Your square is on it too.
- **One note is missing.** In the last three fights the band uses eleven notes of the twelve. The twelfth is the one that would make it happy, and he finds it at the end, under your tune.
- **In the last fight he goes round the sun.** It is a real orbit: the sun is at one focus, he sweeps equal areas in equal times, and the farthest point is where he hangs when his shield is off. The name was always going to come to that. One soft note goes up and down with his speed. (You see it from one side, because face on it wouldn't fit in the room.)
- **He folds the five perfect solids**, one inside the next, and then there isn't a sixth. He puts out the thread for it and looks up and down it. So he tries four dimensions.
- **The roads keep simple time.** Two things that turn or swing in one place go round two against three, or three against four, and lean gently on to the beat. The strings of the harp are as long as their notes are low.
- **On the walk home** the two of you are two plain waves, a quarter out of step, and what two of those draw together is a square.

Where the maths made a worse tune or a worse picture, the tune and the picture won. The musical half, and the numbers, are in [MUSIC.md](MUSIC.md); the dial is in [scenery/dial](../src/art/scenery/dial), the sand in [chladni.ts](../src/engine/chladni.ts), the orbit in [orbit.ts](../src/game/king/orbit.ts) and the timing in [timing.ts](../src/game/world/timing.ts). `npm run qa:scales` checks that no bell changes its note and that nobody has played the missing one.

## Shut, and open

He has a shield. It is a ring of plates, and there is a bell to every plate, and a shape in the scene behind you to every bell. Ring the bell, its light flies to the plate and knocks it off, and the shape lights up. That is the whole rule, and there is nothing to count: the bells you still need are the bright ones, each with its own shape cut into it.

Everything else will hold you up, and that is all it does for you. Bells are the only things with a tune in them, so what you hear is how far you have got. There is always somewhere to go, and getting there without touching the floor is the game.

When the last one goes he is on his heels, and for ten or eleven seconds in the first two fights, and about nine after that, he is only a king: anything hurts him, from the ground a little, from the air twice as much, and one of his own points four times. Bumping into him is free then, unless he is coming at you. Then it grows back.

**Nothing is explained in words.** Bell, plate and king always move as one cause and effect, and nothing else moves just then.

- The first time you meet him he has one plate, tied by a cord to one bell, and that hangs right in your way. He doesn't attack. Ring it, and the cord has the plate off him. A retry, or a second run, goes straight to the ordinary shields.
- Hit the shield, in any fight, and it only clanks; every bell that would have done something shivers and catches the light. Of a tune, only the next.
- When a plate goes he flinches, and looks at the next bell.
- With his shield gone the room dims, the bells go grey and draw up a little, and he is the only bright thing in it. In the first fight he sinks to about your height, and the very first time the clock waits for you to hit him (for up to fourteen seconds).
- In the first fight the plates lie where they fell. They rattle, and slide back to him one at a time, and each brings its bell down again. That is the clock. After that it is the same thing in little, on a dashed ring.
- If you let him close, he closes the same shield. Only losing a bar brings a different one.

A new shield brings its own bells. The ones already hanging slide to their new places, more come down or some go up, and it is never the same number twice running, nor the same thing that fills up:

**A bell keeps its note.** Whatever it said the first time is what it says from then on, however often you come back to it.

**A bell in a fight wants a moment to itself.** It drains when you strike it and fills again from the bottom, in 1.1 seconds. Strike it before then and it still holds you up, but it gives less, and wants longer: 155 high, then 109, then 69, then 32. You can always save yourself on the bell you have just left. You can't live there. On a road they are ready again before you come down.

| Fight | Shields, in order, and round again                         | What is new about the bells                                     |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| 1     | three organ pipes; four lanterns                           | nothing. They are bells                                         |
| 2     | five moons, which wax; four chimes                         | some **swing**, and some go round each other                    |
| 3     | four windows, with somebody home; a harp with five strings | some wear **hats**: knock it off from the side or from below    |
| 4     | five flowers; a rose window with six petals                | some have a **crane** sitting on them; one wants striking twice |
| 5     | four chimes; five moons                                    | some are a **tune**: he plays it to you, and you play it back   |
| 6     | five stars; six; seven                                     | all of the above                                                |

One new thing to a fight, and the first time it is shown there are plain bells beside it. **A bell that won't ring yet still holds you up**, as high as any other, and always shows you why: the hat rattles, the crane says something rude, the right one in the tune puts its hand up. So getting it wrong costs you a moment and never a fall.

In the first fight a bell stays rung for good. After that they fall quiet while you stand about, the last one first: you can see the light run out of it, and its plate come creeping back. Leave the ground and both recover, in a third of a second. Each fight is a little less patient than the one before; the very first time is very slow, and waits for him to stop whatever he is doing.

The plates on him, the marks on the bells and the shapes behind you are all one shape and one colour. The same light is the clock while he is open: the pieces go out one by one. His health is in two bars, or three in the last fight, and one bar is the most you can take while he is open. A bar is five to seven blows from the air, so that each is long enough to be a battle. It is not meant to be a siege: every time he has to be opened again for the same bar your blows count for more, twice as much the second time and three times the third.

**Losing a bar ends it, there and then.** The world stops for a moment, he roars, you are thrown clear (which never hurts), and the new shield slams round him a plate at a time. There used to be a second or two when you could go on hitting him and nothing happened, and nobody could tell why. After that he is a little quicker and has something new to do, and it is the first thing he does. Taking your time over a shield doesn't do that.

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

| Fight | Where         | Then                                                             |
| ----- | ------------- | ---------------------------------------------------------------- |
| 1     | five          | he leaves through the roof, and you go **up** after him          |
| 2     | seven         | the room tips over: new ground, new court, new attacks, new key  |
| 3     | seven, again  | he goes through the wall, and you go **right**                   |
| 4     | eleven        | the two sides of the room pull apart                             |
| 5     | eleven, again | almost all of what you stand on goes                             |
| 6     | eleven, last  | there is nowhere left to go up to. Everything goes **down**      |
| none  | the ground    | and **left**, back past the bells, to the title you started from |

Down and left are the joke and the point. The game teaches that up is good and the ground is death for as long as it can. Then it drops you, and the ground is where he stops being afraid.

A small square in the corner of the screen draws itself as you go.

## The roads

A road is a few stretches of about five to ten seconds with a ledge between them: seven going up, five going right, four going down. Each road has a few things to teach, and always goes about it in the same order: here it is, with nothing to be afraid of; here it is again, with thorns beside it; here is something you didn't know about it; now all of that at once.

Something on every stretch is shut, and ringing everything on the way opens it: again a shape to a bell. What you have rung stays rung until you slip.

- **Up: bounce, and the way appears.** Six bells over solid ground, and the ledge they lead to isn't there until you have rung them all. Then **bowstrings**. Then a ladder between thorns, to a door. Saws for rungs, because a saw is only a bell that moves. One bell that runs ahead of you along a rail each time you hit it. **Pages** that all turn over when a bell rings, thorns on one side and a floor on the other. And beads: a bell to be struck once, then twice, then three times, and at the top a harp that comes down one string at a time to throw you out through the roof.
- **Right: what he throws at you is a bell that comes to meet you.** A bell that runs, over stepping stones. Strings that lean, one flinging you to the next. Gates, one of them shut. **Shears**, which open and close on the beat, and a bell in the jaws of one pair. Then no floor, and what he is firing goes by underneath and will catch you if you miss.
- **Down: the ground isn't what hurts any more; it is what's in the way.** Floors that give, after two strikes from above, or three. Floors of paper that you can't break at all, and a **punch** that follows you about overhead and can: stand where you want the hole, and don't stay there. A chute. Then nothing at all, in more and more light, past everything he has left. What you have broken stays broken, however often you land or slip.
- **Left.** A flat floor and thirteen bells. Nothing can hurt you.

### Bowstrings

The harp in the background was always the best thing to watch, so now there are strings you can touch. Land on one and it gives, and goes on giving while you stand there; a dotted line shows where you will come down; then it wants to be straight again and you are in the way. It throws you square to itself, so the way it leans is the way you go, and how far it was drawn is how far. Press down to draw it quicker, and jump or strike to let go early. It never hurts, and it always lets go by itself. The others nearby shiver, and he would like you to put it down, because it's tuned.

There is one in the last fight, across the corner his pinwheel is never in.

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
| Up                                   | 63–83%     | 95–100%   | 98–100%   |
| Right                                | 65–100%    | 93–100%   | 95–100%   |
| Down                                 | 70–93%     | 90–98%    | 98–100%   |

## You and him

You are a square of thick card, folded once down the middle, with one corner a little dog-eared. Your four edges are your health. The edge that breaks is the one that was hit.

Aphelion has five points, then seven, then eleven, and is vain about it. An aphelion is the farthest a thing gets from its sun, and the sun is behind the arena the whole time: large on the title, smaller each time he grows. He was a square once. He added a side to be more than that, and has been getting farther from the light ever since.

- He isn't made of points. He is made of squares, taped over one another at angles, and each fight tears one loose. You can see the tape, and there is more of it every time.
- There are six fights, so there are **six squares**. They follow you about on a thread, get in the way of nothing, and he looks round at them more the more there are.
- Losing a fight stops him mid-attack. _I know that song._ _Don't play that here._ _How does it end?_
- The first time you fall in a fight, and every third time after that, he says one line. In order, they stop being taunts.
- When he falls, his points drop off one by one, and each one lets some of the light back in. What is left is a square your size with your eyes.
- You walk him home. He has things to say on the way, and gets smaller words for them.
- The game ends where it began. He hops up into the O of the title, which was always his, and it is the title again.
- And then the six squares lie down in a cross, and fold up into a box. It is big enough for two. That is all the name of the game ever meant. (The ending itself hasn't changed by a word or a moment. This comes after it, and can be skipped once you have seen it.)
- After that, the thing in the O of the title has a face, and he greets you as someone he has met. _Once more, then?_ He keeps count of how often, and says something else each time.

Nobody else speaks. What he says hangs on a strip of torn paper, on two threads. It looks for a space with nothing in it, he flies round it, and if you come its way it is pulled up until you have gone. He never says what to do. Now and then, with nothing planned, he mutters: when he misses, when you stand too long. There are six of those, never twice in a run, and none after the third fight: by then his saying nothing is worse. Every line is in [words.ts](../src/game/story/words.ts).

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
- **Toss, Volley**: two of his points at once, or three of them one at a time. Strike them back.
- **Halo**: five of them step off and circle him. In is a wall, and out is a door.
- **Feint**: one skip, to get above you, and then the lunge. He looks the wrong way first. The amber doesn't.
- **Saw**: up against the wall until his teeth can't be told apart, then down it, over whatever there is to stand on, and up the other wall until he bites. Everything above him is safe, and so is the top of him.

**He gets better at it.** The warnings and what they cover never change their meaning. What changes is how he winds up, how he finishes, and what it costs him, all in [manners.ts](../src/game/king/manners.ts). While he is getting over something he can't hurt you.

| Fight | How he goes about it                                                                                                                                       | Good for nothing for |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1     | ends the swing wound up in his own thread; falls flat, and his crooked point sticks in the floor                                                           | 1.2 s                |
| 2     | his heavy side pulls him over; stays on the wall he hit; hunts for the notes, and is startled by them                                                      | 1.1 s                |
| 3     | it works, more or less. The first good roll makes him laugh, for the last time                                                                             | 0.95 s               |
| 4     | the saw. His teeth stick in the wall. His first lie                                                                                                        | 0.8 s                |
| 5     | stops dead, and nothing wasted                                                                                                                             | 0.65 s               |
| 6     | perfectly still until it clicks; goes straight from one thing into another. In the last bar the crooked point slips, and he shoves it back without slowing | 0.5 s                |

The first is where you find out what bells are for, so it asks for one thing at a time. All the floor is there, the bells can be reached from it, nobody else is, he has one slow attack until he has lost a bar, and with his shield down he doesn't fight back. He doesn't in the second either.

| Fight | Attacks                                         | Once he has lost a bar | What they ask                                                              |
| ----- | ----------------------------------------------- | ---------------------- | -------------------------------------------------------------------------- |
| 1     | Swing                                           | Slam                   | get above it, or get on it; leave the shadow, and jump the wave            |
| 2     | Chords, Skip                                    | Lunge, Toss            | stand in the lanes that sounded last; go under him while he is up          |
| 3     | Stakes, Slam                                    | Roll, Swing twice      | let him build you a way across the thorns                                  |
| 4     | Saw, Halo, Swing twice                          | Toss, Feint            | go over the top of him; the ring breathes; strike his points back into him |
| 5     | Stakes, Chorale, Skip                           | Lunges                 | chords and steps, from the two sides of a room with no middle              |
| 6     | Volley, Halo, Skip into Swing, Swing into Lunge | Chorale, Feint         | everything he has, over one ledge that swings                              |

He opens each fight with what is new about it, and each new bar with what losing one taught him, never repeats himself, and drifts within reach after every attack. He is also shy: a few hits in a row (fewer, the farther you get) and he darts to the far side of the room, so a tune has to travel to follow him. Not while he is open; then he stays and takes it.

## His court

They were squares too. He throws one, and it is folded into something with more points before it lands. Knock it back into shape and it unfolds, looks about, and is on your side: it finds somewhere to sit and watch, cheers, ducks when he roars, and now and then rings a bell for you. When you walk him home they come along behind.

They come a few at a time, and the next lot wait until these are finished with. Each is a stepping stone with a catch, and each shows you in amber, all the way to where it ends, before it comes at you.

| Who          | From fight | What it does                                            | What it is good for                                     |
| ------------ | ---------- | ------------------------------------------------------- | ------------------------------------------------------- |
| **Frog**     | 2          | squats, and hops at you                                 | land on it while it is squashed flat: up to the ceiling |
| **Dart**     | 3          | glides about, lines you up, swoops                      | its back is as good as a bell                           |
| **Crane**    | 4          | has its wings round a bell                              | strike it, and the bell is yours                        |
| **Pinwheel** | 5          | winds itself up, and blows you about. It can't hurt     | ride it                                                 |
| **Dolls**    | 6          | cut from one sheet, holding hands, and go over in a row | each you let go looks for the others                    |

Nothing starts while he is winding up, or while another of them is. One thing at a time.

**From the fourth fight he folds solids instead.** Each starts as a flat sheet, a true net, and shuts one crease at a time. Then it goes along in front of him over its real edges, and each has more faces than the last, so each is nearer to rolling. The top is always safe to land on, and struck, most of them fall open into something to stand on.

| Fight | He folds                                                          | How it goes                                                                    |
| ----- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 4     | a tetrahedron, then a cube                                        | too pointed to roll, so it leaps; the cube goes over a quarter turn at a time  |
| 5     | an octahedron, then a dodecahedron                                | two faces at a time; twelve faces, and it goes over twelve times, and rests    |
| 6     | an icosahedron, until there is nothing after it; then a hypercube | always one face too far, and has to rock back. The hypercube never quite shuts |

When one is spent the next shows round it for a moment in dashed lines, with the old one fitting exactly inside.

## The stage

The ground goes, and what replaces it is less reliable each time, and all of it hangs from something:

1. all of it, there and solid
2. half of it, and a plank on two ropes over the hole, that swings
3. a rope bridge that sags where you stand
4. two ledges on one rope: stay on this and it goes down, and that one comes up. It stops just above the thorns
5. a ledge at each side on its own pulley, and one in the middle that sinks
6. one, on a trapeze, and a bowstring

Bells hang where a climb wants one, no farther apart than three quarters of a bounce, and refill from the bottom so you can see when.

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
- The downward strike is wider than it looks: you needn't be over the middle of a thing to bounce off it. In the air with no direction held, it goes down if there is anything under you. Struck from where you stand, a floor that can be broken only shudders: it wants it from higher up.
- Thorns only bite what is moving towards them.

## Animation

The twelve principles, as they are used here:

- **Squash and stretch, volume, exaggeration.** Everything alive is on springs that roughly keep its volume. The king is drawn out on the way down and flat for a moment when he lands. How flat the player goes is by how far it fell: hardly at all off a step, and from the top of the room it stays down for a moment before it gets up.
- **Anticipation.** The king always draws away from where he is about to go. The player never does: input is answered on the same frame, so its preparation is replaced by follow-through.
- **Follow-through and overlap.** Each of his points has its own two springs (length and bend), so they trail his movement, crumple on the side that was hit, and settle at different times.
- **Eyes first.** Every character looks before it moves. The player's eyes lead its turns, look at the king when idle, squint into a swing and shut on a heavy landing. With time on its hands it looks round, at the next bell and over its shoulder, and always comes back to him.
- **Acting.** It has no eyelids and no mouth, so what it feels is in the size and the cut of two black marks, and in how it stands: slits while he is talking, small and leaning away from what is coming, slanted in when it means it and out on its last edge, large for a bell close by, and two arches when a shield goes. It is small on purpose. See `player/feeling.ts`. Left alone it finds things to do: little ones first, then it has had enough of waiting, then it shows off, then it nods off (`player/idling.ts`). It is only ever drawn, there is more stillness than fidgeting, and the first thing you press is the end of it. Those he sends have opinions as well: they look to him for leave, laugh when you are hurt and worry when he is open. The ones you free keep a habit of what they were.
- **He thinks.** On the roads you can watch him make up his mind. Going up he is unsure: he turns a thing over, holds his breath while it stays on, sees himself, looks to see whether you saw, and whips it off, or hurls it, or only lets go of it. Going across he flinches at the stone, and then he likes it: he blows off the dust, tries the edge, counts his teeth, shows you. By the end he does it with his eye shut. Now and then he sees how plain you are, and goes small, and presses harder. He notices you too: when you come close, when you fall, when you play well, when you only stand there. He doesn't start until you can see him, and no two benches go the same way. See `king/trying.ts`, `grinding.ts` and `noticing.ts`. In a fight there is only time for it in the gaps: he crows when he has hurt you, feels for a shield that isn't there, admires a point, and taps when you hang back. That is laid over how he is drawn, never over what he does, and it is gone before he can be warning you of anything (`king/airs.ts`).
- **Secondary action.** The square runs in little hops, corner to corner, breathes at rest, somersaults on the second jump and shivers on its last edge. Anything on a thread is really on one: bells, lanterns, washing, tassels, his words, the frame round his health. One wind blows through all of it, and dashes, landings, pages, shears and roars push that wind, so whatever happens in the room is felt a moment later by everything near it.
- **Arcs.** Struck notes fly from the hit to the piece they light, so cause and effect are one movement.
- **Timing.** Everything stops for a moment on a blow, and longer for the ones that matter. A broken shield is followed by a moment of slow time that catches up with itself.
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

Circles are safe, unless they have teeth: a saw is round because it turns. **Red and pointed hurts**: thorns, saws, stakes, shears, the teeth of a punch, his court while it is folded. He has an odd number of points. Debris is slivers. A square is somebody: you, the ones he folded, and in the end him. The wordmark is nine squares with as little cut away as will read: three letters at twice the size of six are exactly as wide.

## Paper

Nothing on screen is meant to look like a clean shape. It is a paper theatre: card cut with a knife, printed off a block that has seen some use, and stood up in rows with a light behind it. All of it is worked out from numbers, in [ink.ts](../src/art/paper/ink.ts): edges that waver, ink that didn't take everywhere, hatching on the side away from the light, gouge marks, and the shadow each sheet throws on the one behind.

**It is a pop-up book.** When you come to a new place the old one folds flat and the next stands up out of the page, the back first, with its shadow running ahead of it.

**There is always something behind it.** From the back: rings of sky with the sun in them; something very far off; something far; something nearer; the thing that is lighting up; something nearer still; dust in the light; the fight; the edges of whatever you are looking through, in front of everybody; and then something so close that it is out of focus, only ever at the edges. On a road each goes by at its own speed, and the thing that is lighting up steps back to be part of the far distance, so that it goes by with that and not with the window. In a fight, where the window mustn't move, they stir in the draught by different amounts, and when the room is hit the near ones are shaken more than the far ones.

**Every place is a place.** A hall with a round window. Towers with nothing under them. A loft full of bells. Rooftops, and whoever sits on wires. An aqueduct with most of one arch of it down, and a street of tall fronts that lean over. A hedge with the sky in the middle of it. Two cliffs and some chains. What he looks like from a long way off, one inside another, all the way in. Everything that was up there, on its way down with you. And hills, with houses that have four sides. They are in [places](../src/art/scenery/places), and the things that light up in [instruments](../src/art/scenery/instruments).

**The light is never the colour of the shadows.** Every place has a colour for its sun (`sun` in [palette.ts](../src/game/palette.ts)), and what is near it is bathed in that, and what faces it is edged with it. Rose on indigo, ice on purple, cream on blue. All in one colour, a place is flat however many sheets there are in it.

**A place shows you which way you are going.** On the way up the sky is lightest at the top, and on the way down at the foot. On the road across, the sun is low, in front of you and a long way off, and everything between you and it is dark, with a lit edge on that side of it. Where the room has tipped over, everything that was built leans and everything that hangs doesn't.

**The big moments are made of card too.** When his shield goes, strips of it fly out from behind him, never at you, and then a lamp has found him. When you come apart there is a hole torn in the picture, and half of you on each side of it, and in a fight the same lamp has found that. Each is printed once ([rays.ts](../src/art/world/rays.ts), [spot.ts](../src/art/king/spot.ts), [torn.ts](../src/art/characters/torn.ts)). They go by what is so in the game, and [moment.ts](../src/art/moment.ts) notices when it became so.

**You can still read it.** Far things are pale, near things are dark, and what you play on is brighter than any of it, with a bone line along the top. Nothing in the scenery is red, green or amber, and none of it is ever solid.

The king makes himself, six times, and gets better at it. A big square of quilted cardboard with one silly point taped on top; the same with painted scraps and pins, pulled round by its heavy side; two squares crossed, tin over card; a saw; the saw with dark glass coming in over it; and black obsidian with nothing inside but an eye. Every fight tears a square out of him and he covers it with something longer. What hurts on him is a **serrated red edge**. For five fights it is only the ends of his points, so that he is mostly the colour of what he is made of. In the last it runs the whole way round, and that is how you know he has finished. The crooked cardboard point is on him the whole time, a little late in everything he does, and it is the last thing he loses. His shape is in [forms.ts](../src/game/king/forms.ts), and what he is made of is in [art/king](../src/art/king).

**Somebody lives here.** Washing on the lines. The door he left by, and tally marks beside it. A shop that sells crowns, with as many points as you like, and on the next road another branch of it. His workbench, with what he has in mind pinned up over it in order, and a sheet of paper with a square cut out. Notices, on which he has improved since the last one. A statue of him that they had got as far as the ninth point of. Nobody points any of it out. Each is there once, a long way from the next.

**His planks hold you.** The one he stands on at each of his benches looks like a ledge, so it is one, with the same bright line along the top. What stands on it is only scenery. None of them hangs over a ledge you are falling towards, or just under a bell: it would catch you when you didn't want it to.

Each sheet is printed once, at the size of the screen, a place or two ahead of you, and afterwards only laid down, and only the parts of it with anything on them. If a machine still can't keep up, it is given a smaller picture. What stands still in the world goes through `still` in [still.ts](../src/art/world/still.ts), which does the same for one ledge or one row of thorns: say everything that can change about it in `like`, or it will go on looking as it did. What a fight will want all at once is made a piece at a time beforehand, in [ahead.ts](../src/art/king/ahead.ts).

## Sound

It is a small math rock band, two tapped guitars, a bass and drums, that has been spending time with some people who play whistles, pipes and a harp. The strings are Karplus-Strong, a burst of noise going round a delay line, through a clean amplifier. The whole score is in [score.ts](../src/audio/score.ts), and what we listened for in other people's music, and what we did with it, is in [MUSIC.md](MUSIC.md).

**He counts it in.** Five points is 5/4, seven is 7/8, eleven is 11/8. When he is a square again it is in four, for the first and only time.

**You have the bells.** Ring them in whatever order you like: they say the theme, as that place has it, and a bell keeps the note it was given. Each is one warm, short note, a soft string and a round tone, and it lets go of the one before, so that what you hear is your tune and not a heap of notes. Only the last has its octave under it and the theme beginning again off the top, so the last one always sounds like the last one. A bell you have rung already says its own note again, small and dry. When one falls quiet you hear it go. For a while every bell had two strings, a glass mallet and a jingle of its own, and with a strike every second it was one long shimmer on top of everything else. And until then they only climbed, a scale from home to home, which was in tune with everything and part of none of it: you heard the ladder and not the music.

**It is all one tune.** The bells say the theme, being hurt is the beginning of it falling over and going flat, being mended is its first two notes, a shield going is the first four in a rush and the rest in the glass, every blow that tells is the next note, and when he is beaten it rings out over the chord. It asks and never gets an answer: nowhere does it come to rest, until the walk home, where the bells climb, and the last eight notes finish it. The phrases are `SAID` in `score.ts`, written by hand; `npm run qa:scales` checks them.

**Everything else you strike is the rhythm section.** Each begins with the same small bright tick, because it is always your stroke, and then says what it was: stopped strings and a drum for him, a dry chink on top if his shield is up, a wooden bar for his court, a scrape for a saw. They are in tune with whatever chord the band is on, and there is no tune in them, so they sit in the music and don't sound like getting anywhere. For one version they had no pitch in them at all, and were fifteen decibels under the bells with nothing above 200 Hz: correct, and miserable to listen to.

**Only bells ring.** Small high things that aren't bells are paper, wood and thud, not notes. Feet, air, folding and the little ones go on a fader of their own (`mixer.small`), which drops for a moment when something has to be heard: his warnings, a blow landing, being hurt, a bell, his shield breaking. What one thing can do many times a second (a saw, creases, pages, the little square on a falling floor) has a least time between two of them.

**The band has the tune, and you let it in.** Eight notes: four, then nearly the same four again, and every place grows a whole tune of its own out of them, sixteen bars in two halves. While his shield is up you get only the bones, the one note each bar leans on, sung a long way off. When it breaks the band dips for a breath (it used to stop dead, which with the picture stopped as well felt like the game had stuck), and then the whole thing comes in over everything, and stops when the shield is back. So the first time you hear it you know it already. The first fight has it in five, the last fight has it in the minor, and at the end it comes home. On the roads you don't have to earn it: a whistle has it going up and coming down, and pipes going across.

**The home note stays put. The light on it changes.** A place never leaves its key, or the tune would stop being one, and the notes that do move are ones no bell is hung on. What moves is the chord and the mode underneath, borrowed from other modes on the same home note, voiced wide: root, fifth, ninth, tenth, seventh.

| Place    | Bar       | Home, and what it is seen through                                   |
| -------- | --------- | ------------------------------------------------------------------- |
| Title    | 4/4, 126  | F Lydian, with an E♭ out of Mixolydian                              |
| Five     | 5/4, 148  | the same, reordered                                                 |
| Up       | 5/4, 176  | a slip jig and a jig, one after the other, which makes his five     |
| Seven    | 7/8, 152  | two guitars, nearly alone; the same room again, darker, with a harp |
| Right    | 7/8, 148  | a reel with its last step missing, over one long held note          |
| Eleven   | 11/8, 154 | one guitar in the cold; the next room along, everybody at once      |
| The last | 11/8, 164 | the title's tune, gone dark                                         |
| Down     | 11/8, 148 | the brightest chords there are, and the bass goes down the stairs   |
| Home     | 4/4, 100  | F, and nothing but F                                                |

**However odd the bar, there is a beat to nod to.** The cymbal counts straight through the bar lines and never starts over. Bass and kick are one instrument, and the last note of each bar steps towards the next chord. The second guitar plays the same shape every bar, with holes in it where you go.

It is quiet while you stand. The band opens up as the shield comes off, plays everything it has while he is open, and closes when you touch the floor.

## The page around it

Everything outside a fight (the title, the options, the results, the buttons under your thumbs, his health, his words) is part of the game and is made as carefully. We read what six companies tell their own designers, kept what suits a paper game that lives in a square, and left the rest. Where they agree with each other, we took it as settled.

### What we took

**1. Space is how you say what belongs together.** Things that are near each other are read as related, and the more room something has round it the more it seems to matter. So groups are made with space first, and with a line only when space can't do it. ([Microsoft](https://fluent2.microsoft.design/layout), [IBM](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview), [Atlassian](https://atlassian.design/foundations/spacing/), [Ant](https://ant.design/docs/spec/proximity/) and [Google](https://m3.material.io/foundations/layout/understanding-layout/spacing) all say this, nearly in the same words.)

**2. There are only so many distances.** All of them build on 4 and 8. Ours are 4, 8, 12, 16, 24, 32, 48 and 64, in [tokens.css](../src/app/styles/tokens.css), and nothing in a style sheet uses any other.

| Distance | What it says             | For instance                                         |
| -------- | ------------------------ | ---------------------------------------------------- |
| 4, 8     | the same thing           | a name and the note under it; a key and the next key |
| 12, 16   | the same group           | one row and the next; the inside of a button         |
| 24, 32   | another group            | sound, then keys, then leaving; the edge of a sheet  |
| 48, 64   | another part of the page | the picture and what stands beside it                |

The distances don't change with the size of the window. A smaller window takes the next one down. (IBM)

**3. Then use your eyes.** A torn edge, a slanted ticket or a letter with a tail can sit exactly on the measure and look wrong. Move it by one step until it looks right. (Atlassian calls this optical adjustment, and Ant says of its own numbers that they are for inspiration, not limitation.)

**4. One thing on a page is the most important.** It is the largest, or has the most room, and it is where you look first and where your thumb already is. Nothing else is dressed the same. Anything that can't be undone stands apart from what you press without thinking, and is set differently, because things spaced alike are taken to be alike. (Microsoft)

**5. One left edge.** What is read in a list starts on one line. Numbers and settings end on another. (Ant, Apple)

**6. It is the room that matters, not the machine.** Apple and Google both say to go by how much space there is and never by what device it is or which way up. The game is a square, so there are only three questions: is there room **beside** it, **below** it, or **neither**? And is it so short a window that a sheet has to spread sideways instead?

| Room    | When                                  | What goes there                                                                       |
| ------- | ------------------------------------- | ------------------------------------------------------------------------------------- |
| beside  | wider than 118 to 100                 | thumbs at both sides; the links by the picture                                        |
| below   | narrower than 88 to 100               | thumbs underneath; the links between                                                  |
| neither | in between                            | the picture gives up a strip along the bottom; under a finger, enough for both thumbs |
| short   | under 580 high, and at least 480 wide | sheets go to two columns                                                              |

Whatever can be done in one can be done in all of them.

**7. Big enough to hit, big enough to read.** Anything you tap is at least 48 across, counting the empty space round it that also answers, and 8 from the next; what your thumbs live on is a good deal bigger. Google asks for 48, Apple and Microsoft for 44. Words are 16 or more, and never under 14. That goes for the ones painted in the picture too: on a phone the picture is a third of the size, so what has to be read in it has a least size on the glass as well as a size in the picture: 24 for your health, 15 for a mutter. They don't all grow alike. Your health grows most and the map least, because what you care about is what you want to see better. (Apple: never under 11 on a phone, text in a game should be as easy to read as text anywhere, and not everything is equally important when things get bigger.) Words and what they are on differ by at least 4.5 to 1.

**8. Thumbs.** From [Apple, on game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls):

- The stick is wherever the thumb comes down, in as large an area as there is.
- The button you use most is where the other thumb already rests, and the others are round it.
- A button shows what it does with a picture, never a word or a letter.
- It answers when pressed, at once, and so that you can tell with your thumb on top of it: by something round its edge, and by a tick in the hand where the phone can do that.
- What isn't any use at the moment isn't shown.
- Nothing is under a notch, a rounded corner or the bar along the bottom.

**9. A list and what is in it.** Google's list-and-detail: side by side when there is room for both, one at a time when there isn't. There is room when the writing still gets its 40 letters. The source viewer is the only place here with that much in it.

**10. Reading.** A line of writing is 40 to 60 letters long. (Google)

### What we left

- **Columns.** Twelve, or twenty-four, are for pages with a great deal on them. We have one thing in the middle.
- **Glass, cards, rounded corners, shadows by the level.** Theirs is a material, and so is ours, and ours is paper: it is cut, torn, hung on threads and lit from the top left. A control is a piece of card.
- **Symbols everybody knows.** For pause, yes. For the rest we draw our own.
- **Making the layout fill a large window.** Google itself says that one pane is right for playing a game. The square stays a square.
- **Explaining.** Apple says to teach through play and to keep any written tutorial optional. We don't have one.

`npm run qa:layout` opens every screen at nine sizes of window and measures it: what you can tap, how small the words are, what overlaps, and what has fallen off the edge.

## Fairness

- Nothing hurts without an amber warning and a low organ breath first, and a click when the warning has stopped moving.
- The hurtbox is smaller than the square; reaches are longer than the blade looks.
- Presses are buffered in game time, so hit-stop never eats one, and a jump asked for during a dash waits for the end of it.
- What he throws goes from where you were shown it would. He stands still from the click until it is gone.
- Seeing stars, or on his way to the middle to begin something, he can't hurt you. The waves he sends along the ground are seen for a tenth of a second before they can.
- In a fight, spikes throw you back up, with your jump and dash returned.
- Falling in a fight restarts that fight in under two seconds, never an earlier one, and a little sooner once you have seen him enjoy it. Whichever way you are still holding when you are put back takes you to the edge of what you are standing on, and no farther until you let go or press something. Each fall slows him by 8%, down to 60%, and after the first, each leaves one more bell already rung on every shield, up to four and never more than half. After two, bells stay rung, a bar he has lost stays lost, breaking a shield mends all of you, your blows count once more, and he stops insisting on showing you what is new. None of this is announced.
- Breaking a shield mends one of your edges, and clears the air. Taking a bar off him mends all of you. In the first fight a broken shield does too.
- `npm run qa:fights` sends bots of four abilities at every fight, from somebody who has only just put a hand on the keys to somebody comfortable. They see everything late, aim off, and lapse. Again a model, not people: it is for comparing one fight with another, and with last week. Falls before winning:

| Bot           | 1   | 2   | 3   | 4   | 5   | 6   |
| ------------- | --- | --- | --- | --- | --- | --- |
| First minutes | 0   | 1.6 | 1.4 | 3.1 | 4.4 | 4.5 |
| First evening | 0   | 0.5 | 0.3 | 1.9 | 2.8 | 2.8 |
| Has the hang  | 0   | 0   | 0   | 0.1 | 0.1 | 0.1 |
| Comfortable   | 0   | 0   | 0   | 0   | 0   | 0   |

The bots don't learn, and people do. The first fight has twice been too hard for a person when they said it was fine, so read the top two rows first.

- Every stretch of road is proved passable by a search through the real game, twice: once as fast as it can be done, and once with five or six decisions a second and no dash.
- After two slips on a stretch of road, or forty seconds of trying with nothing new to show for it, dots in your own colour show the way.
- A run is kept at the start of every fight and road and at every ledge, and begins again from there. Two tabs at once can't lose each other a win or a best time.
- _Unbreakable_, in Options, lets anyone see the ending. A run it has made a difference to sets no best time.

## The camera

In a fight it does not move. On a road it goes where the road goes and looks ahead. Going up, it holds on the last thing you stood on or bounced off instead of bobbing with you, so what you are aiming at keeps still. Going down is the same: it goes down with you, and a bounce doesn't bring it back. It never zooms, and the window never changes shape (see [DESIGN_EXCLUSIONS.txt](DESIGN_EXCLUSIONS.txt)). It shakes, along the direction of the blow, and that can be turned off.

## Where things are

```
src/engine/            what any game would want: time, scripts, dice, noise, boxes, anything on a thread
src/audio/             the synthesiser, the band, and the music written down
src/game/game.ts       the parts, the order they go in every tick, and which scene it is
src/game/tuning.ts     every number that shapes the feel
src/game/duel.ts       you and him: what he has left, and what happens when a piece of him goes
src/game/road.ts       the way from one corner to the next, while you are on it
src/game/glass.ts      how large the picture is on the glass, and so how large its words and your health are drawn.
                       Only for drawing: nothing that happens in the game may ask
src/game/save.ts       what is kept in the browser: settings, keys, the best time, and the run you are on
src/game/kept.ts       writing that run down, and beginning again in the middle of it
src/game/clock.ts      stopping dead on a blow, and time running slow after a big one
src/game/falls.ts      coming apart, being put back, and what you are let off
src/game/speech.ts     his words, and where on the screen there is room for them
src/game/player/       what the buttons do and what being struck does, what stops you, the blade, the dash, and how you look doing it
src/game/bells/        ringing something: the swing, the tune, the lights that fly, and what lights up behind you
src/game/king/         his body, face and mind, how he moves, his shield, how he manages in each fight, and what he does on the road
src/game/king/attacks/ each of his attacks, a file apiece, and the list of them
src/game/court/        whoever he sends (minions/), what he folds (solids/), and whatever he throws
src/game/world/        the six fights, the four roads (roads/) and what they are made of: ground, thorns, saws, bells (bells/) and hazards
                       (hazards/, one file and one line in the list to a kind; the same in art/world/). How often anything
                       comes round is in timing.ts
src/game/story/        the scenes from title to last word, everything he says, and what becomes of everybody
src/art/paper/         the ink, the folds and the pen that everything is drawn with
src/art/scenery/       each place, sheet by sheet, the things that light up in it, and the dial round the sun
src/art/king/          him: what he is made of, how it is fixed on, his edges, his eye and his shield
src/art/characters/    you, his court, his solids, and everybody he used to be
src/art/world/         what you stand on, strike and avoid
src/art/overlay/       health, his words, and the frame of the window
src/app/               the page round it: options, credits, results, touch, source viewer, and ways in for testing
src/app/styles/        the measurements everything is laid out with (tokens.css), and a sheet to each screen
src/app/padMenu.ts     working the menus with a gamepad
scripts/qa/            the bot that plays it, the search that proves the roads, the hands that judge them, the camera
```

`docs/archive` holds notes from earlier versions. The game as it was before this one is at commit `22be310`.
