# Messenger (messenger.abeto.co): reverse-engineering notes

*Messenger* is a small browser game by [Abeto](https://abeto.co). You play a courier on a tiny spherical planet, delivering five packages, with other visitors walking around live. It is hand-built on **three.js r180** with a thin **Svelte 5** shell. There is no physics engine, no React and almost no DOM: even the UI is drawn in WebGL.

Captured 2026-12-31 from bundle `App3D-DwM1eiaC.js`.

![Gameplay](screenshots/03-gameplay.jpg)

## The six ideas worth stealing

1. **The look is one post-process.** Objects write flat colour plus a surface ID, depth, normal and an "outline allowed" value. A single full-screen shader draws ink lines from those. See [rendering](02-rendering.md).
2. **Almost everything shares one 375-byte palette texture.** Colour comes from UVs pointing at a swatch, so the world needs very few materials.
3. **"Up" is just `normalize(position)`.** Gravity, camera, NPCs and lighting all follow from that. See [character](04-character-physics-camera.md).
4. **`BatchedMesh` for the world and for the players.** The planet is split into 588 chunks, and all players are one skinned `BatchedMesh`.
5. **Heavy work goes to workers.** Draco decoding, glyphs, geometry splitting, character merging and the collision tree are all off the main thread.
6. **Multiplayer sends state, not inputs.** The server appears to be a simple relay; clients send changed fields up to 28 times a second and smooth the rest. See [multiplayer](05-multiplayer.md).

## Contents

| File | What it covers |
| --- | --- |
| [01-architecture.md](01-architecture.md) | Boot, scenes, frame loop, modules, workers |
| [02-rendering.md](02-rendering.md) | Render targets, outlines, toon shading, water, foliage, UI text |
| [03-world-and-assets.md](03-world-and-assets.md) | Planet chunks, LOD, file formats, asset inventory |
| [04-character-physics-camera.md](04-character-physics-camera.md) | Movement on a sphere, collision, animation, camera |
| [05-multiplayer.md](05-multiplayer.md) | WebSocket protocol and smoothing |
| [06-gameplay-ui-audio.md](06-gameplay-ui-audio.md) | Quests, NPCs, zones, events, sound, saves |
| [07-build-your-own.md](07-build-your-own.md) | A suggested order for learning this by rebuilding it |
| [asset-manifest.json](asset-manifest.json) | Every downloaded file with size and how it was found |
| [geometry-stats.json](geometry-stats.json), [texture-stats.json](texture-stats.json) | Vertex counts, attributes, texture sizes |

Local only (git-ignored):

| Folder | Contents |
| --- | --- |
| `assets/` | 360 original files, 29 MB, same paths as the site |
| `assets-converted/` | 104 GLB models (rigged and animated where relevant) and 19 PNG textures |
| `source/` | The site's JavaScript, formatted. Line numbers in these notes refer to it |
| `shaders/` | The GLSL that WebGL actually compiled, after three.js added its own code |

`source:N` in these notes means line N of `source/App3D-DwM1eiaC.js`.

## How this was done, and how sure it is

- **REA 6.9.0** ran static analysis on the 11 JavaScript files. Its source-recovery step needs a Linux-only binary, so Prettier did the formatting. Class names survived minification, which is why the names here are mostly the original ones.
- **Headless Chrome** played the title, the intro and a short walk while recording requests, WebSocket frames and shaders.
- **Models** were decoded and spot-checked by rendering the planet, the avatar and one NPC in ordinary three.js.

What is less certain:

- The **server** was only seen from the client side. Statements about it are inferences.
- Quests were **read from code**, not played to the end. Mobile behaviour was also only read.
- Private fields have scrambled names (`Rt`, `Qt`), so names for those are descriptions, not originals.

## Rights

The code, models, music, fonts and textures belong to Abeto, and no licence was found. Use them for private study; don't ship them or push them to a public repository. The site's `robots.txt` also declares `ai-train=no, use=reference`.
