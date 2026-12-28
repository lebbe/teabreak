# Tea Break 720

A one-thumb snowboard halfpipe game for the phone. One minute, four riders, four pipes, and a granny with a cup of tea.

**Play the test version:** https://lebbe.github.io/teabreak/

- **Hold** to crouch and go faster, **let go** at the edge to jump, **swipe** for tricks.
- **Swipe sideways and hold** to spin on. **Hold, swipe up or down, and let go at the edge** for a flip.
- Tank can **hold his thumb still in the air** after a flip has started, for a double or a triple. Hold and swipe on for a grab or a spin at the same time.
- A run is one minute. Whoever falls gets up again, but has lost time, speed and the row of good landings.
- **Hold and swipe sideways before the jump**: towards the wall he stays on the edge, away from it he throws himself out. Every rider has his own version, and the game has a manual.
- The crowd asks for tricks. Doing them gives points.
- Pick a pipe. Missions there give stars, and stars open the next pipe and clothes. All stars together open the next rider, at 15, 35 and 55. They never give points.

Plain ES modules, no build step, no dependencies, client only.

```bash
npm start   # serve it
npm test
```

| File | What |
| --- | --- |
| `js/sim.js` | The rules. No drawing, no clock, no chance |
| `js/unlocks.js` | Missions, stars and the journey |
| `js/scene.js` | The four pipes: light and weather |
| `js/stamps.js` | A fixed number of small pictures that are drawn once and used again: people, trees |
| `js/crowd.js` | The people along the pipe, and how they react |
| `js/people.js` | Makes the people: chances for age, sex, hair, clothes and the rest. Every run has its own town |
| `js/figure.js`, `js/art.js` | The riders, drawn in code |
| `js/cover.js` | The picture on the title screen: the pipe from morning to night, riders from both sides, and one who sprays the camera with snow |
| `js/manual.js`, `js/signs.js` | The trick manual, and the signs for when and which way to swipe |
| `js/music.js` | One song for each pipe and a theme for the menus, all in one tempo and on one count: a new song waits for the phrase to end |
| `editor.html`, `js/editor.js` | The song editor: screen, mouse, touch and keys |
| `js/song.js` | What the editor does to notes, and how a song is opened and written out |
| `js/player.js` | Plays the song in the editor with the band from the game |
| `js/school.js` | The tutorial: what is taught in which order, and when the time stops |
| `js/menu.js` | What the menus are made of |
| `js/main.js` | Loop, touch, screens |

Fonts: Lilita One and Nunito, under the Open Font License (see `fonts/`).

## The song editor

**https://lebbe.github.io/teabreak/editor.html** is a piano roll for the four songs of the pipes, and for new ones. Mouse and keys work as in Ableton Live, and `?` shows them all. Changes are kept in the browser. **Export** gives the song as code, to put in `SONGS` in `js/music.js`, or as a MIDI file. The menu theme is not in the editor.

## Testing

GitHub Pages serves the branch `main`, folder `/ (root)`. Everything pushed to `main` reaches the testers within a few minutes. The version number is at the bottom of the first screen, and the game offers a button when a newer one is out.

Found something? [Open an issue](https://github.com/lebbe/teabreak/issues) with the version number, the phone and the browser.

## Moving to an address of its own

The address of the game is written in `index.html` (`og:url` and `og:image`) and in this file. Progress is stored per address and does not follow by itself.
