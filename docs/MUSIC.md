# The music: what we listened for, and where it went

None of these is quoted anywhere. Each one does something that works, and it is the _something_ we took.

**How far this can be trusted.** The network here opens search results but not the pages behind them. So the facts with a link come from what a search showed of that page. Nobody here has read a full transcription, or been able to listen. Where a paragraph talks about the feel of a tune with no link beside it, that is general musical knowledge, not something looked up.

Notes are written as steps of the scale: 1 is home, 5 the fifth above it, 1' the next home up. `b3` is the minor third.

## The seed

Our own tune is eight notes: **5 1' 3' 2' | 5 1' 5' 3'**. A jump up of a fourth, a third on top, and one step back; then the same start again, going higher. Every place grows its tune from its own cousin of that, and the scenery stands at the heights of those eight notes.

Until his shield is down you hear only the bones of the tune: the longest note of each bar, sung by a far-off choir. When it finally comes in, you already half know it.

## A shape is a sound you can see

Nobody in the game says any of this. It is here for whoever works on it next.

**He counts his corners and you count four.** Over one cycle he has five even beats, or seven, or eleven, and you have four. It is a real four against five, not a trick of the accents:

|                                      | his beats | the cycle | yours fall on (in sixteenths)        |
| ------------------------------------ | --------- | --------- | ------------------------------------ |
| first fight, and the way up          | 5         | 1 bar     | 0 5 10 15, or 0 7½ 15 22½ in the jig |
| second and third, and the way across | 7         | 2 bars    | 0 7 14 21                            |
| the last three, and the way down     | 11        | 2 bars    | 0 11 22 33                           |
| home                                 | 4         | 1 bar     | 0 4 8 12, and so are his             |

His are the small cymbal, which never stops for long. Yours are the flat of a fist on a wooden box, the same box everywhere, a little louder the longer you stay up. The two of you meet once in each cycle, on the first beat. The kick is on yours, and the bass goes with the kick, and a second hand on the guitar plays four notes there, one to each. The snares mostly sit three or four sixteenths after yours, so that the drums say the same thing twice in a bar of eleven, or in two of seven, while the cymbal is somewhere else each time. At home every beat is both of yours, for the first time. On the title nobody is counting four, because you haven't come yet.

`audio.band.cycle` says how far round the two of you are and `audio.band.corners` how many he has, for anything that wants to be drawn in time.

**The tune is turned like a square of card.**

|                          | steps                 |                                                           |
| ------------------------ | --------------------- | --------------------------------------------------------- |
| title, first fight, home | 4 7 9 8, 4 7 11 9     | the right way up                                          |
| second and third         | 11 8 6 7, 11 8 4 6    | upside down: it falls a fourth where it used to climb one |
| fourth and fifth         | 9 11 7 4, 8 9 7 4     | back to front. The fifth goes to the floor at the end     |
| sixth                    | 9 7 11 14, 10 9 11 14 | both                                                      |

Each was then moved up or down to where it could be sung. The upside-down one that keeps the seed's own middle came out in a tritone. The both-ways one started on the sixth and sat against the bell a semitone below it for most of the fight. It is two steps up from there now.

**The scales go round the circle of fifths.** Letting one note of a mode down by a semitone gives the next one, and the note is always the next one round the circle. The first fight's tune and bells use five notes. The second fight has three sections: mixolydian, dorian, aeolian. The third starts at dorian and goes on down through aeolian to phrygian. When he loses a bar the band goes to the last and darkest.

**The note he can't find.** In the last three fights the band plays eleven notes of the twelve, and the one that is missing is the major third from home, G sharp, the one that would say "home, and happy". It isn't in a chord, a tune, a bell or an ornament. On the way down it isn't there either, although everything else about the place is major: whoever reaches for it gets its neighbour. The whistle touches it once, at the top of the second half, and goes past. At home the band goes round once without it, and then he comes in with it, on his organ, softly, over your bare fifths. Neither part has the whole chord. The last eight notes are the same: you have the tune and he goes under it, and in the last chord the thirds are his.

**Chords with no home.** A diminished seventh is a square on the circle of twelve and an augmented chord is a triangle. All their sides are the same, so no note of them is the bottom. He gets nearer to those as he gets nearer to round: one in the fourth fight, two diminished and one augmented in the fifth, three and one in the sixth. Each falls out into a plain major chord that isn't the one you would expect: E diminished into F, D sharp diminished into G, G augmented into C. The very last one doesn't. It is left hanging, and goes round again. A major chord is lopsided, four semitones and three and five, and it is the one that sounds like somewhere.

**His song.** `audio.king.orbit(speed, x)` is one soft held voice for the last fight, two octaves from his slowest to his quickest, always on a note of the chord. `audio.shield.answer(k, n, x)` is a plate answering the bell it is tuned to, an octave up, just before it goes.

**Where the tune beat the maths.** The eleventh and twelfth notes are mostly in the chords, because a tune with all of them in it isn't one. The harmony under the first fight was left rich: only the tune and the bells are in five. The bells at home and on the way down have no third among them, since a bell may not change its note. The way down lost its one minor chord, which was lovely, because that needed another note the bells there stand on.

## Inside the box

The second half is about going through, so the music has two sides as well.

**Everything has a front and a back.** They are the same bars at the same moment, over one bass and your one four, and both are always being played. On the front it is plucked or struck, except that THE STAMP has a brass band. On the back it is bowed, blown or sung, with softer drums and less of the top. `audio.band.turn(back)` lets one up as it lets the other down, in about a twentieth of a second. Nobody stops and nobody starts, so it can be done four times in a second and the tune is still where it was.

**The back of a tune is the front of it, seen through the paper.** Each bar is turned over about the middle note of its own chord. The root becomes the fifth and the fifth the root, what climbed falls, and it still fits. `over` in `through/turning.ts` does it, puts each bar in the octave where it follows best from the last, and moves any long note that has come to rest just above one in the chord. So **5 1' 3' 2'** at the bottom of the box has **1' 5 3 4** behind it. A tune written for the back by hand is used in its place, and there is one: the end of THE HAND.

**Every bar is the same from either end**: 6 4 6, 4 4 2 4 4, 6 4 4 6. The king's were lopsided. These fold.

**The homes go round the other side of the circle.** The first game used F, G, D, A and E. C is between F and G and nobody had been there: it is the bottom of the box. Then the faces go round the other way, B flat, E flat, A flat, D flat, G flat and B, and the next would be E, where he was last. All twelve have now been home to somebody, once.

|            | home          | a bar, in sixteenths | on the front                    | on the back                      |                                                         |
| ---------- | ------------- | -------------------- | ------------------------------- | -------------------------------- | ------------------------------------------------------- |
| bottom     | C             | 6 4 6                | thumb piano                     | wooden reed                      | the theme as it was, the right way up                   |
| corrugate  | B flat        | 4 4 2 4 4            | guitar                          | a cardboard tube, blown across   | a thumbnail along the flutes                            |
| PUNCH      | B flat minor  | 6 4 4 6              | the big end of a marimba        | a fat reed, very low             | two bites, a gap, and a jump                            |
| workbasket | E flat        | 6 6 6 6              | harp                            | fiddle                           | a treadle                                               |
| THE SHEARS | E flat minor  | 4 2 4                | harpsichord, and a harp answers | tube, and a reed answers         | a bow, all dots, and a bow back                         |
| board      | A flat        | 6 6 4 6 6            | guitar                          | reed, over tines                 | two wheels of different sizes                           |
| COMPASS    | A flat minor  | 4 4 4                | guitar                          | a carpenter's saw, bowed         | one foot on the same note, and the other swinging wider |
| spill      | D flat        | 6 6                  | harp                            | people singing                   | every second bar is the one before it in a glass        |
| BLOT       | D flat minor  | 4 6 6 6 4            | marimba                         | cello                            | every bar is the same from either end                   |
| post       | G flat        | 4 4 4 4              | marimba                         | reed organ                       | always a moment late                                    |
| THE STAMP  | F sharp minor | 4 8 4                | a horn                          | paper on a comb                  | a march with a hole in every bar                        |
| lid        | B             | 6 4 4 4 6            | guitar                          | fiddle                           | six steps for six sides                                 |
| THE HAND   | B minor       | 4 4 4 4 4            | harp                            | cello, and a horn a long way off | two notes, and then one more finger each time           |

**Whoever it is, you should know them with only the rhythm clapped.** They are all made of the theme, but the notes are the least of it. PUNCH: _da da, — daa, da — daaa_. THE SHEARS: a dotted bow. COMPASS: a long and four shorts, and then a pose. BLOT: long outside, longer in the middle. THE STAMP: _da-da-dum_, nothing, _dum_. THE HAND: two notes and a silence.

**Nobody gets home the same way.** Music in games has a habit of ending every eight bars on the chord a fifth up, and by the third place you know bar eight before it comes. Here fewer than one part in four does. PUNCH falls on home from the note just above it, and knocks. COMPASS goes round by fourths, past home, so that each part starts one chord farther on than the last did. The spill fades between two chords and never closes. BLOT ends where it began. THE HAND climbs by thirds: each chord keeps two notes of the one before, and it is eight bars before it is back. The post room and THE STAMP do it the proper way, because they would.

**Fights have parts.** `audio.band.press(level)` goes 0, 1, 2 as whoever it is loses a section. They break off on the beat, there is a bar of drums holding back, and it is the next part. At every level it is about a minute or more before any part comes round again, and none of them is built like another:

- **PUNCH** keeps coming back to the same two bites, and each time there is less on the plate. At 1 every other bar is empty: nobody but your four, and his stomach.
- **THE SHEARS** change places the second time, and what leads is what you had been hearing through the page. Then they go round the room together in the major. At 1 there is only one of them. It says its half, and there is a bar where the answer was. After a while it answers itself. At 2 it plays the tune and the back of the tune at once.
- **COMPASS** pulls her arms in when she is pressed, like a skater: the same circle, in half as many bars.
- **BLOT** plays the first half of its music, folds it, and plays the second half, which is the first in a mirror with the page the other way round. At 2 the tune goes forwards and backwards at once. The chords are the same either way, so it comes out.
- **THE STAMP** has what a march has: a tune, a charming middle, the tune with a xylophone showing off over it, and the small print. Later, everything in triplicate, and please wait. At 2 there is a hymn over it, which stops dead every time he comes down.
- **THE HAND** starts with two notes and builds for a minute without saying anything twice. It has a 3 as well, for when it opens: the theme the right way up, in the major, on the instruments that were at the bottom of the box. It is the only tune in there that comes to rest at home, and there **the back isn't the front turned over any more. It is the same tune an octave down**, so whichever side you are on, you are home. `qa:scales` checks that this one does and that no other does, on both sides.

THE STAMP's hole is the third beat, and he is what falls in it. Nobody starts a note there and nobody is still holding one, which is checked too. `audio.band.untilGap(least)` says how long there is until the next one that is far enough away.

**What you do in there** is in `effects/inside.ts`. `inside.through(back)` is a page, flicked, and you hear it come down flat. **It is what a dash sounds like inside, instead of `player.dash`.** The two together are only a smear. Brads say the theme of the place as the bells did, each its own note: a steel tine on the front, and on the back one with felt on its hammer, which nobody in the band has. When you strike one the drums stay where they are and everybody with a note in them makes room. Blows say the theme as well, and a flurry of them is lighter than the same number one at a time. Each wind-up is made of something nobody else in that fight uses, and the band leans away from it for as long as it lasts (`band.attend`): a spring in jerks, a long whisper with a saw singing in it, a ratchet on a solid table, three bubbles, two knocks and then nothing, all the air in the room, a string being pulled. `inside.face(n)` is the great reward, and it is the end of the theme, **5 1' 5' 1''**, which nobody but you gets to say. It is in the major wherever you are, with one more note in its last chord for each side you have.

**What hasn't been done.** Nobody has listened to it: it was judged by its notes, by how loud each part is alone, by how far things stand out over the band, and by its spectrum. When whoever has the tune is on the very note a brad has, the brad is only 5 decibels or so over it. Making it louder than that was worse: it was a third as loud again as the bells. Nor have these tunes been compared with anybody else's.

## What we took

### Aquatic Ambiance (David Wise)

[C minor, about 75 beats a minute](https://mariowiki.com/Aquatic_Ambiance). It began as an experiment in [playing eight waveforms in a row](https://www.matrixsynth.com/2021/12/patch-of-week-139-aquatic-ambience.html), so the sound itself moves while the harmony hardly does. Water music leans on [long notes and slow repeating chords](https://annatimofeeva.substack.com/p/what-makes-a-video-game-soundtrack).
**Idea:** keep the top notes still and move the bass under them.
**Ours:** when a road goes quiet the drums leave. There are soft, wide chords, a harp turning over, and a bass that walks slowly up and back. On the way up the chords start on the fourth, sixth, third and fifth steps, all over the same home. The moment before he speaks at the end of a fight does it in miniature: a chord hangs, and after a second the bass moves down to the sixth.

### Stickerbush Symphony (David Wise)

[A minor, about 98](https://www.hooktheory.com/theorytab/view/david-wise/stickerbush-symphony), listed as "smooth, unexpected, moody". The trick is a slow, sad line over a beat that is busy and doesn't care.
**Idea:** long notes over quick ones, and a held note that changes meaning because the chord moved.
**Ours:** the bones over the running drums. At the end of the first fight's tune, the tune falls to 2' just as the chord under it turns from bright to dark.

### Tristram (Matt Uelmen)

[A fingerpicked twelve-string](https://www.gamespot.com/articles/sound-byte-meet-the-composer-diablo-iii/1100-6382671/), and he has said [the instrument decided a good deal of the tune](https://classic.battle.net/diablo2exp/mp3/000719.shtml).
**Idea:** one instrument, a lot of air, bare fifths, and one note that shouldn't be there.
**Ours:** the last corner opens with a guitar alone: **1 5 2' 1' | 1 5 b3' 2'**. Then a C chord with a D sharp held over it, one small step above the note the ear is waiting for. The drums come in when you have rung about three bells, or after eight bars.

### Math rock

[Never Meant](https://en.wikipedia.org/wiki/Never_Meant) is a 12/8 riff on two guitars [tuned F A C G C E](https://ragajunglism.org/tunings/menu/f-math-rock/), so even the open strings make a rich chord. Yvette Young plays [the roots with one hand and the tune with the other](https://performermag.com/new-music-and-video/interviews-and-features/yvette-young-covets-ace-guitarist-opens-up-about-unique-tapping-style/). In toe [the drums are the star](<https://en.wikipedia.com/wiki/Toe_(band)>). Elephant Gym's members are [sometimes counting different times at once](https://kexp.org/podcasts/live-on-kexp/2024/6/11/elephant-gym).
**Ours:**

- One guitar repeats the same shape every bar, or every two. Another has a shape that doesn't fit the bar, so it lands somewhere new each time and comes round in the end.
- The chords are spread wide, with a note or two in them that rub slightly. Now and then the note that says happy or sad is held back.
- The drums have [ghost notes](https://www.musicradar.com/tuition/tech/how-to-add-groove-and-pace-to-a-beat-using-ghost-notes-625526), a backbeat that [shifts by a sixteenth](https://www.musicradar.com/how-to/next-level-grooves-part-3-linear-drumming), and fills where [no two things hit together](https://en.wikipedia.org/wiki/Linear_drumming). There is a fill at the end of every eight bars, a different one next time round.
- Before the tune comes in, everybody stops dead.

### Take Five (Paul Desmond)

Five that nobody has to count, because it is always three and then two, over [two chords, back and forth](https://en.wikipedia.org/wiki/Take_Five).
**Ours:** every odd bar is always cut the same way, and under all of them a cymbal keeps a plain even beat. Your foot never gets lost.

### Jigs, reels, whistles and pipes

A [slip jig is a jig with an extra beat in it](https://folkworks.org/article/guide-to-irish-tune-types/). A great many tunes say something on the home chord and then [say it again a step lower](https://dannycarnahan.com/writing/reels-a-la-mode%EF%BF%BC/), without changing anything else. The [cuts, taps and rolls](https://blog.mcneelamusic.com/ornamentation-the-key-to-irish-musics-melodic-charm/) are flicks of a finger and not notes.
**Ours:** the way up is a slip jig and a jig in every bar, which makes his five. The way across is a reel with its last step missing, which makes his seven, on pipes over one long held note, dropping from A to G and back. The whistle cuts, rolls and slides, with a low skin drum under it.

### Clannad and that sound

More than [a hundred voices tracked one over another](https://en.wikipedia.org/wiki/Theme_from_Harry%27s_Game).
**Ours:** the choir is many slightly different voices on each note, wide, and slow to arrive.

### Why some tunes stay

- **One jump, then steps back.** There is a [name for it](https://uq.pressbooks.pub/music-theory/?p=1094). Ours: on the way down, the second half starts with a jump most of an octave up, 2' to 1'', and then comes down it by small steps.
- **An ordinary shape with one odd thing in it.** Tunes that get stuck have [ordinary shapes and unusual jumps, and are quicker than most](https://research.gold.ac.uk/19405). Ours: the seed is simple; the counting, and one chord from somewhere else, are the odd thing.
- **Up two steps from the dark.** The [three rising chords that end a Mario level](https://gamemusictheory.blogspot.com/2011/04/mario-cadence.html). Ours: spread over three bars in the second half of the way up.
- **Two soft chords, turn about.** [Satie's first Gymnopédie](https://en.wikipedia.org/wiki/Gymnop%C3%A9dies) rocks between them and floats. Ours: the quiet part of the road across drifts, and never leans hard on home.
- **Chords as colour.** [Debussy slides whole chords about in parallel](https://teoria.com/en/articles/debussy-fille-aux-cheveux-de-lin/03.php). Ours: the way down is the same kind of chord going down a staircase, one step to a bar, with a step missing.

## The rules it keeps

- **No bell is ever contradicted.** A place never changes home, and the only steps of the scale that change are ones no bell uses. That is checked for every bar.
- **No tune sits right next to a bell.** Two notes as close as neighbouring piano keys, sounding together, are what people hear as "out of tune". Of all the notes in all the tunes, five do it, and each is an eighth note in passing. To get there some tunes moved, the whistle on the way up went an octave higher, and outside the title and the first fight some of the bells got other notes. On the walk home they climb, from home to home; everywhere else they say the theme, in those same notes.
- When you ring a bell, whoever has the tune leans back for a moment.
- What the band does about you, it does on the beat. If he loses a bar of health, it breaks off, fills, and comes back in the second half of the form.
- The title, the walk home and the last eight notes keep their key and speed, and the title and the last eight notes their tune.
- Nobody plays the major third in the last three fights. `npm run qa:scales` plays every place and checks this, and the bells.

## The first twenty seconds

What you hear if you ring a bell now and then.

- **First fight:** a dry, muted guitar in fives over quick drums, with a far-off choir singing the bones of the tune. A second guitar joins after your third bell.
- **The way up:** a whistle skipping, high, over a harp-like guitar and a bass. The skin drum comes in with your third bell.
- **Second fight:** two guitars nearly alone for a bar, a roll on the drums, then off. High up, somebody picks out bits of a tune that falls where the other one climbed.
- **The same room at night:** the same way in and the same tune, slower, and it is a harp doing the picking out.
- **The way across:** pipes at once, running, over one long low note. The drums hold back until you are ringing.
- **Third fight, first corner:** one guitar in the cold, no drums at all. They come in about halfway, when you have earned them.
- **Second corner:** the whole band from the first beat, and a choir falling where the others climbed.
- **Last corner:** the fastest. The bones are the title's tune back to front and upside down, over a bass that doesn't stop.
- **The way down:** a whistle falling in slow steps, the brightest chords in the game and one note missing from them, and the bass going down the stairs under it.

The second fight was the weakest: twenty seconds of accompaniment that could have belonged to anybody. So it now starts nearly empty, the guitar's shape is two bars long and goes over the top the second time, and the tune can be overheard before it is let in.

## Where to find it

`score.ts` has everything that is played. `7:4` is step 7 (one octave up) for four sixteenths, `-:4` is a breath, `^` a cut, `~` a roll, `/` a slide. The instruments are in `src/audio/instruments`, and who plays what on each sixteenth is in `arrangement.ts`.

The inside of the box begins at `inside.ts`. The places are in `through/places.ts`, each fight has a file beside it, and `through/ground.ts` is how their chords are written (`5a` is the chord on step 5 of the aeolian). `through/turning.ts` turns things over, who plays what is in `arrangementInside.ts`, and the two sides of the mixing desk are in `sides.ts`. A place has a `sides` with who is on each, and a section has a `back`, a line for the bass (`low`), `press` if it is only for when you are hard pressed, and `bare` for bars with nobody in them but the tune and you.

## Hearing it without playing

`npm run qa:listen` puts every place through the game's own band and mixing desk, faster than real time, with bells being rung and the tune let in part of the way through, and leaves an mp3 of each. It also says how loud each one is, whether anything clips, and how far each bell stands out over the band at its own pitch. `-- --only journey,ending` is a minute that goes through everywhere, and how it ends. `-- --only within,effects` is the same for the inside of the box, and every noise there is in it. `-- --only punch --side back` stays on one side; without `--side` it turns over every few seconds. `-- --only punch --brads` strikes brads on both sides and says how far they stand out over the band. `npm run qa:scales -- --tunes punch` writes its tunes out, front and back.

## Somebody else's tune?

_This was done before the tunes of the second to sixth fights were turned over. The new ones have not been compared with anything._

We compared every one of ours, note by note, with the openings of about thirty famous tunes, written down from memory. Six shared six or seven notes in a row with something and were changed: two of those were turning into the same well-known piece of film music about small people with hairy feet. What is left in common is five notes or fewer.

Aquatic Ambiance, Stickerbush Symphony and Tristram were compared too, with the rhythm as well as the notes. **Those three were also written down from memory**, as several guesses at each, because no transcription could be opened here. The guesses may be wrong. One bar of the way across matched one of the Stickerbush guesses for five notes, rhythm and all, and was changed. Nothing now shares more than four notes with them in the same rhythm, or five in another. That is a check against our memory and not against the records, so somebody who knows them well should still listen.
