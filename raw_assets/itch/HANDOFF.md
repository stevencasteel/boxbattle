# Handoff for Astra: update the Box Battle page on itch.io

**Page:** https://stevencasteel.itch.io/boxbattle (Steven's account)
**Goal:** replace the old pictures, video and words with the ones in this folder, so the page matches the game as it is now.

Everything here was captured from the build that is live today (commit `8777acc`).
I could not open the page from where I work: itch.io refused me. So **look at what is there first**, and treat the names of itch.io's fields below as a guide rather than as fact.

## Before you start

1. Sign in as Steven, or ask Steven to. Never ask for a password in chat.
2. Save a copy of the page as it is now: screenshots of the public page and of the edit form, the full text of the description, and the existing images. That is the way back if something goes wrong.
3. List for Steven what is there now and what you will replace.

## What goes where

| On the edit page                       | Use                                                                      | Notes                                                                                                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cover image                            | `1-cover/cover_animated_630x500.gif`                                     | The square balances on a corner, 3.3 s loop, 0.4 MB. If itch.io refuses it or it looks poor, use `cover_630x500.png`. `cover_1260x1000.png` is a double-size spare.                                                             |
| Gameplay video or trailer              | A YouTube or Vimeo **link** to `2-trailer/boxbattle_trailer_1080p60.mp4` | 39 s, 1920×1080, 60 fps, the game's own sound. itch.io takes a link here, not a file. **Ask Steven** which channel, and public or unlisted, before uploading. If there is no answer, do the rest and leave the video for later. |
| Screenshots                            | `3-screenshots/1…8`, in that order                                       | 1080×1080 PNG, each about 2 MB.                                                                                                                                                                                                 |
| Screenshots, or inside the description | `4-loops/*.gif`                                                          | Optional. My pick is two in the description: `he_grinds_another_side.gif` after the first paragraph and `the_square_tossing_its_blade.gif` at the end.                                                                          |
| Short description / tagline            | Text below                                                               |                                                                                                                                                                                                                                 |
| Description                            | Text below                                                               |                                                                                                                                                                                                                                 |
| Theme: banner                          | `5-theme/banner_960x380.png` (or the 1920 one)                           | Optional. If you use it, check that the title isn't shown twice.                                                                                                                                                                |
| Theme: colours                         | Table below                                                              | Optional.                                                                                                                                                                                                                       |

## Words to paste

**Tagline**

> Ring the bells, and each is the next note. Touch the floor, and the music stops.

**Description**

> You are a square. He has more sides than you, and keeps growing them.
>
> Ring every bell in the room and his shield comes apart. Hit him while it is down, before it grows back. Every strike gives back your jump and your dash, so the thing to do is stay off the floor.
>
> Six fights, with roads between them. Every sheet of scenery and every sound is made as you play.

**Controls**

|              | Keyboard       | Gamepad      |
| ------------ | -------------- | ------------ |
| Move         | Arrows or WASD | Stick or pad |
| Jump (twice) | X, Space or .  | A            |
| Strike       | C, J or ,      | X            |
| Dash         | Z, Shift or /  | B            |
| Pause        | Esc            | Start        |

> Keys can be changed in Options.

If the editor has no tables, make each row a line: "**Jump** (twice): X, Space or ."

**Screenshot descriptions**, if there is anywhere to put them

1. The square rings a bell and a piece of the king's shield comes off.
2. Climbing the road up, with the king just ahead.
3. Bands of red cut down through the loft.
4. Bells on bowstrings above a purple town.
5. Giant shears on the road along, the king at his grindstone above.
6. The king swings on a cord in front of a round window.
7. His shield is down, and the square hits him.
8. The last room, with a star drawn between the bells.

## Colours, if you change the theme

| Part                    | Colour    |
| ----------------------- | --------- |
| Background              | `#e9dfc9` |
| Panel behind the text   | `#f4ead6` |
| Text, links and buttons | `#191a28` |
| Text on a button        | `#f4ead6` |

Don't use the game's green or red here. In the game they mean "you" and "this hurts".

## Take these off if you find them

They are from an old version and are now wrong:

- the neon covers and the old trailer (its last card has the wrong address, ending in `/box-battle`)
- the phrases "Mega Man meets Hollow Knight", "determination heal", "one arena", "synthetic combat simulator" and "No rules"

If you find other old text you aren't sure of, ask Steven rather than guess.

## Leave these alone

- **The uploaded game files.** The project uploads the game itself whenever Steven publishes. Don't upload, replace or delete a build.
- Price, visibility, the page address, comments, tags, genre, how the game is embedded, and any statement about how the game was made. If one looks wrong, tell Steven.
- **The ending.** Don't show it, quote it or hint at it.
- Don't add claims, quotes, awards, player numbers or features that aren't written here.
- Don't post a devlog or announce anything.

## Before saving

Show Steven the finished page (itch.io's preview, or a list of each change) and **wait for a yes**. Saving changes a public page.

## Check afterwards, in a signed-out window

- [ ] The cover moves, and nothing important is cut off in the small version
- [ ] Eight screenshots, in order, none of the old ones left
- [ ] The video plays with sound, if one was added
- [ ] The words match the text above, and the controls can be read
- [ ] The game still starts and plays on the page
- [ ] Text is easy to read on the background

Then tell Steven what changed, what was left, and where the copy of the old page is.

## These may need replacing soon

Steven has asked for changes to the king's workshop shelves on the road up. When that is done, these may be out of date: the trailer (the shot at about 5 to 8 s), `2-the-road-up.png` and `he_tries_one_on.gif`. They match the live game today.
