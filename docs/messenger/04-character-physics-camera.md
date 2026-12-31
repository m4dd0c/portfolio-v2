# Character, physics and camera

## Living on a sphere

The planet is centred on the origin, so for any object:

```js
up.copy(position).normalize();
```

This runs every frame for the player and NPCs. The player keeps a single `rotationHorizontal` angle around that `up`, and the full orientation is rebuilt from the two.

## Movement

Source: `collisionPhysics`, source:49322. It is a capsule against a triangle mesh, using `three-mesh-bvh`.

It runs on a **fixed step with interpolation**: a time accumulator runs whole physics steps, and the drawn position is blended between the last two. Movement therefore feels the same at 60 and 144 Hz.

Each step:

1. Turn input into a direction relative to the camera, on the plane perpendicular to `up`.
2. If on the ground, probe ahead with three downward rays; small ledges are climbed automatically.
3. If not on the ground, add gravity along `up`.
4. Apply damping and clamp speed so the capsule can't tunnel through walls.
5. Move in three substeps. In each, push the capsule out of any triangle it overlaps and remove the velocity going into it.
6. Treat contact as floor only if the triangle's normal is within a threshold of `up`.

| Setting | Value |
| --- | --- |
| Move force | 0.005 |
| Sprint multiplier | 1.3 |
| Jump force | 0.15 |
| Gravity | -0.00981 per step |
| Damping, moving / idle | 0.92 / 0.65 |
| Floor threshold (dot product) | 0.7 |
| Capsule radius | 20% of height |

A jump request stays valid for 75 ms, so pressing slightly early still works.

## Controls

| Input | Action |
| --- | --- |
| WASD or arrows | Move |
| Hold left mouse | Walk toward the pointer |
| Space or quick right click | Jump |
| Shift | Sprint |
| 0 to 9 | Emote |
| Touch drag / tap | Move / jump |
| Gamepad stick / button 0 | Move / jump |

## Players as one draw call

Every player lives in a single `BatchedMesh` (source:49710), limited to **15 characters**, 5,000 vertices and 32 bones each.

- A player is a list of parts: base, hair, top, bottom, shoes. There are 7 x 9 x 7 x 7 = **3,087** outfits.
- A worker merges the chosen parts into one mesh, which is written into that player's reserved slot.
- For other players, new geometry is uploaded 512 elements per frame, to avoid a hitch when someone joins. They scale up from zero once ready.
- Bones go into one texture with a row per player, so different poses still draw together.

## Animation blending

Weights come from speed, not a state machine: idle fades to run, run fades to sprint, and an "in air" clip overrides them. After 30 seconds without input, one of three idle animations plays.

Distant characters update their animation less often, stretching to one update every 0.3 seconds at 75 units, and stop beyond that.

## Camera

Source: `followCamera`, source:46663. The position is stored as spherical coordinates in the *player's* frame, so it works anywhere on the planet.

- It drifts behind the player while they move, and barely moves when they stand still.
- It looks slightly to one side of the player. A ray removes the offset when a wall is close.
- **Collision:** cast a ray to the desired position, then step inward up to 10 times while the closest surface is under 0.75 units away. It pulls in quickly and eases out slowly.
- Pointer movement adds a little parallax, and slow noise adds hand-held sway.
- **Conversations** blend a separate target and angle in with one `overwriteAmount` value from 0 to 1. The player is also nudged to a good standing distance, and the angle avoids lining both characters up.

All smoothing goes through a helper that corrects for frame time, `1 - exp2(log2(1 - t) * dt)`, never a bare `lerp(a, b, 0.1)`.
