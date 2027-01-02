# Tea Break 720

A one-thumb snowboard halfpipe game for the phone. One minute, four riders, four pipes, and a granny with a cup of tea.

**Play:** https://teabreak.blurt.trade/

- **Hold** to crouch and go faster, **let go** at the edge to jump, **swipe** for tricks.
- **Swipe sideways and hold** to spin on. **Hold, swipe up or down, and let go at the edge** for a flip.
- Tank can **hold his thumb still in the air** after a flip has started, for a double or a triple. Hold and swipe on for a grab or a spin at the same time.
- On a computer the mouse works like the thumb, and so does the keyboard: **hold Space** and let go at the edge, and use the **arrow keys** as swipes.
- A run is one minute. Whoever falls gets up again, but has lost time, speed and the row of good landings.
- **Hold and swipe sideways before the jump**: towards the wall he stays on the edge, away from it he throws himself out. Every rider has his own version, and the game has a manual.
- The crowd asks for tricks. Doing them gives points.
- Pick a pipe. Missions there give stars, and stars open the next pipe and clothes. All stars together open the next rider, at 15, 35 and 55. They never give points.

Plain ES modules, no build step, no dependencies, client only. Accounts and high scores are kept by [blurt.trade](https://blurt.trade), and the game works without them.

```bash
npm start   # serve it
npm test
```

| File | What |
| --- | --- |
| `js/sim.js` | The rules. No drawing, no clock, no chance |
| `js/tape.js` | Records a run and plays it again |
| `js/exact.js` | Sines and the like that are the same in every browser |
| `js/unlocks.js` | Missions, stars and the journey |
| `js/scene.js` | The four pipes: light and weather |
| `js/stamps.js` | A fixed number of small pictures that are drawn once and used again: people, trees |
| `js/crowd.js` | The people along the pipe, and how they react |
| `js/people.js` | Makes the people: chances for age, sex, hair, clothes and the rest. Every run has its own town |
| `js/figure.js`, `js/art.js` | The riders, drawn in code |
| `js/cover.js` | The picture on the title screen: the pipe from morning to night, riders from both sides, and one who sprays the camera with snow |
| `js/manual.js`, `js/signs.js` | The trick manual, and the signs for when and which way to swipe |
| `songs/` | The songs: one file for each pipe and one for the menus, all in one tempo. Made with the song editor |
| `js/score.js` | What a song is: pieces of music, and blocks that say which instrument plays them and when |
| `js/music.js` | The band that plays the songs. They share one count: a new song waits for the phrase to end |
| `editor.html`, `js/editor.js` | The song editor: memory, undo, files and keys |
| `js/arrange.js`, `js/roll.js` | Its two windows: the song with its tracks, and the piano roll for one piece |
| `js/song.js`, `js/player.js` | What the editor does to notes and blocks, and how it plays them |
| `js/hands.js`, `js/old.js` | Dragging and keys for both windows, and songs from the first editor |
| `js/school.js` | The tutorial: what is taught in which order, and when the time stops |
| `js/blurt.js` | Loads accounts and high scores from blurt.trade, where they are kept |
| `js/move.js` | Hands over stars and best scores from the old address to the new one |
| `js/menu.js` | What the menus are made of |
| `js/keys.js` | Turns Space and the arrow keys into what a thumb would have done |
| `js/device.js` | Phone or computer, and the words for a keyboard. In doubt it is a phone |
| `js/main.js` | Loop, touch, screens |

Fonts: Lilita One and Nunito, under the Open Font License (see `fonts/`).

## The song editor

**https://teabreak.blurt.trade/editor.html** can change every song in the game, the menu song too, and make new ones. Mouse and keys work as in Ableton Live, and `?` shows them all. Changes are kept in the browser.

- **Pieces** are made in a piano roll, and are 1 to 32 bars long.
- **The song** is made of blocks that play the pieces. The track decides the instrument, so a guitar piece on the bass track is played by the bass. Each block can be moved up or down in half notes, made louder or softer, and have its start or end muted.
- **Export** saves the whole song as one file. Put it in `songs/` under the same name as the old one, and the game plays it. The editor can open the file again. The pieces can also be saved as MIDI files.

## Recordings

`js/tape.js` takes down what the thumb does. The recording goes to blurt.trade with the score, where the run is played again with a copy of the rules to see that the score is real. Luck is drawn there too: a run is played on a ticket with the seed for the crowd and the wind, fetched ahead. Without one (offline) the run works, but may not count on the lists.

**After any change to `sim.js`, `exact.js` or `tape.js`:** raise `RULES` in `js/store.js`, put the new fingerprint in `test/rules.test.js`, run `npm run game-rules` in blurt.trade, and deploy blurt.trade before this is pushed.

## Testing

The blurt.trade server fetches the branch `main` every five minutes, so everything pushed to `main` reaches the testers within a few minutes. The version number is at the bottom of the first screen, and the game offers a button when a newer one is out.

Found something? [Open an issue](https://github.com/lebbe/teabreak/issues) with the version number, the phone and the browser.

## The address

The game lives at https://teabreak.blurt.trade/, set up with `deploy/setup.sh` from [Skiparazzi](https://github.com/lebbe/skiparazzi). The address is written in `js/move.js` (`HOME`), in `index.html` (`og:url` and `og:image`) and in this file.

Keep GitHub Pages on, without a custom domain. The old address sends its players to the new one with their stars and best scores (`js/move.js`). With a custom domain, GitHub redirects before the game can hand over anything. Anything new that is kept in the store must be added to `merge` in `js/move.js`, or it stays behind.

Songs made in the editor do not follow. Export them from https://lebbe.github.io/teabreak/editor.html and open the files at the new address.
