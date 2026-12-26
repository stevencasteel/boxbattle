# To do

What is left, what nobody has checked, and what comes next. Take a line out when it is done. Why the game is the way it is belongs in [DESIGN.md](DESIGN.md), not here.

## Nobody has checked

Everything so far has been tested by bots and measured in Chromium on a computer.

- [ ] **A real phone.** Are the buttons where your thumbs are? Can you feel the buzz when you press one? Does anything sit under a notch?
- [ ] **How it runs on a phone.** Each frame takes a little longer to draw since the king was rebuilt: about 2 to 4 ms on the test machine, up from 2 to 3.
- [ ] **Safari and Firefox.** The touch buttons take their colours from the wall with CSS relative colour, and older browsers get a plainer set that has never been looked at.
- [ ] **A real gamepad.** The menus can be worked with one now (Back goes to the links on the title), but only a pretend one has tried.
- [ ] **A screen reader** on the menus and the source viewer.
- [ ] **Coming back to it.** A run is kept at the start of every fight and road, and at every ledge, and `npm run qa:keep` tries it in Chromium. Does it survive a phone throwing the page away, and does the sound come back after a call?
- [ ] **His warning breath, by ear.** It is louder than it was, and has some air on top of it.
- [ ] **The music, by ear.** Is the wooden box counting four charming, or nagging? Is the last fight a groove, or too busy? `npm run qa:listen` makes recordings.
- [ ] **A few strangers playing it.** The first fight was twice too hard for a person when the bots said it was fine.

## To decide

- [ ] **The touch buttons during his last words.** From _So it ends_ until the results they stay up, though they do almost nothing. They could fade, with pause left where it is, but it is right beside the ending, so ask Steven first.

- [ ] **The bells on the way home.** They could keep climbing the whole way, on F, G, C and D only. It changes a tune, so listen before deciding.
- [ ] **Where it lives.** The picture for shared links points to stevencasteel.github.io/boxbattle, the source viewer to github.com/stevencasteel/boxbattle, and this repository is called something else. Which are right?

## Small things

- [ ] Once, in nine whole runs, `qa:play` found no way up the last stretch of the first road (skill 0.5, seed 3). The same run got through when it was tried again, and so did 123 more tries at that stretch. If it happens again, write down where the player stood.
- [ ] Dash is hidden on the title on some very short phone windows, such as 375 by 553, to leave room for the links. It is always there in play.
- [ ] At 320 wide, two of his road lines (_You can't follow me up here._ and _There is always farther._) find no room at the top and hang just above you.
- [ ] In the source viewer on a phone, _Files_ goes back to the list, not to the file you followed an import from.
- [ ] `npm audit` has warnings about the development tools. What ships with the game has none.

## Showing it to people

- [ ] Update the itch.io page. Astra has the pictures, trailer and words; they are also in `raw_assets/itch`, and `HANDOFF.md` there says what goes where. The ones in `raw_assets/branding` are of the game before it was rebuilt.
- [ ] When his planks and the last stretch of the first road are published, make the trailer, `2-the-road-up.png` and `he_tries_one_on.gif` again.

## Inside the box

The second half is being built on a branch, and none of it is published. [INSIDE.md](INSIDE.md) says what it is.

- [ ] The six faces: rooms, and somebody at the end of each. The Workbasket, the Board and the Spill are done, with THE SHEARS, COMPASS and BLOT. Corrugate and PUNCH are being made again, better. The Post Room is being made.
- [ ] The rooms of the Lid, with everything from the other five in them.
- [ ] Two offcuts in every face.
- [ ] Somebody who only mashes still beats COMPASS, though not quickly. One room of the Board can be done by bouncing on what is red.
- [ ] The music inside has been measured and never heard.
- [ ] A person has to play it. How hard it is has only been measured by bots.

## Steam, later

A suggestion, and nothing has been started but the second half.

1. What was there before is the free demo, and it ends where the box shuts. Don't stretch it.
2. Watch strangers play both halves.
3. A program to install, with a window of its own, and Steam's own saves, achievements and gamepad pictures. The game itself needs nothing new for any of that.
4. Time trials, and a harder second run.
5. A proper save file. Everything is kept in the browser now.
