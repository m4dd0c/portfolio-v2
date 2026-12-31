# Architecture

## Stack

| Part | Used for |
| --- | --- |
| three.js r180 (WebGL2) | Rendering |
| Svelte 5 | Mounting one `<div>` and the loading spinner |
| `three-mesh-bvh` | Collision and raycasts |
| pmndrs `postprocessing` | SMAA anti-aliasing |
| `protobufjs` | Multiplayer messages |
| Draco, Basis Universal, a custom `glyph` WASM | Models, textures, vector text |

The bundle is about 1.9 MB before transfer compression. Tweens, timeline, events, input, audio and camera are the studio's own code.

## Boot

```
index.html
└─ webgl-*.js          mounts the Svelte app; exposes window.__webgl.start()
   └─ App3D            checks WebGL2, picks pixel ratio, creates the renderer   source:68216
      └─ mainController  owns the scenes and the final screen pass              source:68026
         ├─ introScene    title screen with a simplified planet                 source:58473
         ├─ presentScene  the game world (extends `planet`)                     source:62804
         └─ uiScene       2D and 3D interface, drawn on top                     source:67875
```

Pixel ratio is capped hard: at most **1.15** on screens up to 2x, and at most **1.5** above that. SMAA covers the lost sharpness.

## Moving from title to game

`switchToPresent` waits for the out-animation and a white wipe, **disposes the intro scene completely**, builds the game scene, waits until it is uploaded to the GPU, then wipes back in. Only one world is in memory at a time.

A scene is not shown until its `uploaded` promise resolves. `_upload()` (source:35902) temporarily makes every object visible, compiles all materials, uploads all textures and renders once into a 1x1 target. That avoids stutter when something first comes into view.

## One frame

The ticker emits five events in order: `internal_prerender`, `prerender`, `render`, `postrender`, `internal_postrender`. During `render`:

1. The game scene draws into its colour and info targets.
2. Water draws into its own target.
3. The outline pass combines them.
4. A full-screen triangle shows the result, with wipes and overlays.
5. The UI scene draws on top.
6. SMAA and colour encoding write to the screen.

Per-object logic hooks in through `scene.beforeRenderCbs`.

## Adaptive resolution

`adaptiveDPR` (source:35177) starts 2 seconds in and evaluates average FPS over 4-second windows:

- Below 30 FPS: drop resolution by 0.1, to a floor of 0.6.
- At 60 FPS or more: raise it by 0.1, back up to 1.
- After changing direction four times it stops, so it can't oscillate forever.

When the multiplier falls below 0.9, the shadow map is also halved.

## Shared uniforms

Resolution, UI resolution, aspect, time and delta live in one uniform buffer called `Global` (source:36011), so custom materials don't each need their own copies updated.

## Workers

| Worker | Job |
| --- | --- |
| `dracoworker` | Decode `.drc` models |
| `geometryworker` | Split merged meshes by `batchId`; build instance matrices |
| `glyphworker` | Lay out text, build glyph textures |
| `charactergeoworker` | Merge body, hair and clothes into one mesh |
| `collisionworker` | Build the collision tree |
| `bitmapworker`, `exrworker`, `msdfworker` | Images, EXR, MSDF text. Only `bitmapworker` was seen running |

Array buffers are transferred, not copied.

## Low-memory mode

Any iPhone is treated as low-memory (source:29580). It loads `low/` geometry with three detail levels, a 1024 shadow map in place of 2400, smaller music, and skips nearly all sound effects.
