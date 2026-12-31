# Mohalla

A portfolio you walk around in. Mohalla is a tiny round neighbourhood, part Mumbai and part Delhi, where it is always golden hour. It runs in the browser, drawn in flat colour with dashed ink lines.

![The title screen: the whole planet beside the word Mohalla](docs/images/title.jpg)

> **Work in progress.** The world is built and playable. The portfolio projects are not in it yet, and the home page (`/`) is still the Next.js starter page.

## Run it

You need Node.js 20.9 or newer and a browser with WebGL 2.

```bash
npm install
npm run dev
```

Then open [localhost:3000/tapri](http://localhost:3000/tapri).

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serves the production build |
| `npm run lint` | ESLint |

## Controls

| | Keyboard and mouse | Touch |
|---|---|---|
| Run, swim | WASD or arrow keys | Left thumb |
| Look around | Drag | Right thumb |
| Jump | Space | Jump button |
| Talk to someone, pet the cat | E, or click them | Tap them |
| Map | M | Map button |
| Drone | V, then drag or WASD to fly and scroll to zoom | Drone button, then drag and pinch |
| Settings: volumes, your name, start over | O | Settings button |
| Mute | N | In settings |

## What's in it

| | |
|---|---|
| ![Market](docs/images/market.jpg) | ![Old Town](docs/images/old-town.jpg) |
| ![Sea Side](docs/images/sea-side.jpg) | ![Hill Side](docs/images/hill-side.jpg) |

- **Six districts** on one small planet: Tapri, Market, Old Town, Hill Side, Sea Side and Park.
- **Eleven people to talk to**, and a crowd that gets on with its evening.
- **Neighbours who notice.** Follow someone too long and they lose their temper. Jump off something high and people talk about it, even days later.
- **Neighbours with lives of their own.** They chat, greet each other on the road and argue across the square. Stand too close and they step away. Listen in too closely and they notice.
- **Your name on the hoarding.** Type it on the title screen or in Settings.
- **Small stories and a small game.** Ask around about Raju, or about who was in the kitchen, or play चिड़िया उड़ with Pinky.
- **A cat** that follows you, once you have woken it, and misbehaves.
- **Sound and music made in code**, with no audio files.
- **A saved place.** Your position, your name, your sound settings, where the cat is and what people remember about you are kept in the browser's local storage, so you can carry on later.
- **Things hidden in plain sight.** Finding them is your job.

To skip the title and start in a district, add its name to the address: `/tapri#market`, `#oldtown`, `#hill`, `#seaside` or `#park`. This replaces your saved place.

## How it works

Next.js, React and Tailwind CSS handle the page and the interface. The world is plain [three.js](https://threejs.org), with no game engine or physics library. Its buildings, people, trees and signs are all built in code, so there are no model files.

- **Flat paper, round world.** Each district is designed on a flat plan (x east, z south, y up, in metres) and then wrapped onto a sphere with a radius of 24 m. Collision is worked out on the flat plan too.
- **The planet turns, not the player.** The player always stands at the top, and running rolls the world underneath.
- **Ink lines.** Every surface writes its colour, plus an ID, depth and normal. A second pass draws a line wherever those change suddenly.

Wrapping lifts the middle of anything long, so a wire or beam that is straight on paper ends up bowed. For long wires, use `hang()` in `power.ts`, which corrects for it.

### Where things are

```
app/tapri/        The page and its interface: title, chat, map, settings
lib/ink-line.ts   The hand-cut shape behind buttons and panels
lib/world/        The world itself
docs/writing-the-mohalla.md
                  How signs and people are written (spoilers)
docs/messenger/   Study notes on messenger.abeto.co
plan.md           The art direction plan, with its results
```

Good places to start in `lib/world/`:

| To change | Look in |
|---|---|
| Start-up, camera and the main loop | `start.ts` |
| How the planet and its districts fit together | `planet.ts`, `site.ts` |
| A district | `tapri.ts`, `maidan.ts`, `market.ts`, `oldtown.ts`, `hillside.ts`, `seaside.ts`, `park.ts` |
| District colours | `palette.ts` |
| Houses, shops and street objects | `parts.ts`, `fronts.ts`, `walls.ts`, `street.ts` |
| What people say | `dialogue.ts` |
| What they say to each other | `banter.ts` |
| Signs, posters and wall ads | `wordplay.ts`, `posters.ts`, `parts.ts` |
| The crowd, and how it moves | `crowd.ts`, `motion.ts` |
| Who they are and where they stand | `people.ts` |
| Movement and collision | `player.ts`, `physics.ts`, `swim.ts` |
| What people notice, remember and say about it | `notice.ts`, `memory.ts`, `gossip.ts` |
| The cat | `cat.ts` |
| Shaders and ink lines | `materials.ts`, `ink.ts` |
| Sound and music | `sound.ts`, `sound-beds.ts`, `music.ts` |
| What gets saved | `save.ts` |

Before adding a sign, a poster or a line of dialogue, read [Writing the mohalla](docs/writing-the-mohalla.md).

If you move buildings around, raise the number in `KEY` in `save.ts`, so nobody comes back to a spot inside a wall.

## Fonts

The title and district names use Trimen. The file is a personal-use demo, so it is left out of this repository and needs a paid licence for commercial use. Without it, that lettering falls back to Chewy. To use it, put the font at `public/fonts/trimen.ttf`.

Chewy and Yatra One come from Google Fonts.

## Credits

Inspired by [Messenger](https://messenger.abeto.co) by Abeto. None of its code or assets are used in the game.
