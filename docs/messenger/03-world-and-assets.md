# World and assets

![The planet, decoded and rendered in plain three.js](screenshots/04-planet-glb-in-stock-threejs.jpg)

## The planet

Each detail level is ten `.drc` files. A `batchId` attribute splits them into chunks, **588** at full detail, and each level becomes one `BatchedMesh` (source:59942).

| Level | Files | Triangles | Used up to this distance from the player |
| --- | --- | --- | --- |
| 0 | `full_N` | 381,419 | 6 |
| 1 | `full-lod-1_N` | 324,205 | 12 |
| 2 | `full-lod-2_N` | 243,152 | 20 |
| 3 | `full-lod-3_N` | 158,048 | beyond |

Every frame, each chunk is hidden if it is outside the view, or if the dot product between its direction and the player's is below **0.45**. That is the sphere-world trick: the planet itself hides whatever is round the bend, so a dot product replaces occlusion culling. Water uses 0.4.

Distance is measured from the *player*, not the camera, so detail doesn't flicker as the camera swings.

| Other geometry | Size |
| --- | --- |
| Tree leaves | 75,632 triangles, 71 chunks |
| Collision mesh (`hitmesh_0` to `4`) | 147,990 triangles |
| Water | 1,499 triangles, 20 chunks |
| Title-screen planet | 59,399 triangles |

The collision mesh is separate from the visible one. Its `skipcollision` attribute marks surfaces the *camera* may pass through.

## File formats

### `.drc`

Standard Draco with extra JSON in the metadata entry `info`:

```json
{ "attributes": [["position", 7], ["surfaceId", 5]], "userData": { "fps": 24, "frames": 90 } }
```

The number is the array type: 0 Int8, 1 Uint8, 2 Uint8Clamped, 3 Int16, 4 Uint16, 5 Int32, 6 Uint32, 7 Float32, 8 Float64. The array position is the Draco attribute ID. The loader also accepts a second layout, `[u32 length][JSON][Draco data]`, but no downloaded file uses it.

The same container holds more than meshes:

| Kind | How it is stored |
| --- | --- |
| Mesh | Position, normal, UV, plus IDs such as `surfaceId`, `elementId`, `batchId` |
| Skeleton (`*-bones`) | One point per bone with position, quaternion, scale and `hierarchy` (parent index + 1, 0 for root) |
| Animation | One point per bone per frame at 24 fps; frame count in `userData` |
| Path (`curve-*`) | `position_1`, `position_2`... each a separate line |
| Scatter (`grass`, `butterflies`) | One point per instance; `instanceId` groups them into patches |

### `.ktx2`

Basis-compressed textures. Most are small noise or sprite masks:

![Textures](screenshots/07-textures.jpg)

### `.icon` and `.font`

Binary Slug data starting with the bytes `guls`. These were kept as they are, not converted.

## Inventory

360 files, 29.4 MB. A normal desktop visit to the title and game loads about 20 MB of them.

| Group | Files | Size |
| --- | --- | --- |
| Planet geometry, including `low/` | 104 | 17.8 MB |
| Music | 3 | 3.6 MB |
| Code, workers, decoders | 17 | 3.4 MB |
| NPCs | 70 | 1.2 MB |
| Other sound | 51 | 1.3 MB |
| Images and icons | 51 | 1.6 MB |
| Avatar | 39 | 0.4 MB |
| Fonts | 3 | 0.3 MB |
| Birds, deliveries, emotes, favicons | 22 | under 0.1 MB |

Exact figures are in [asset-manifest.json](asset-manifest.json). Two oddities:

- `REM-Medium.font` is named in the code but not hosted; the server returns the home page instead.
- `intro/points.drc` is requested with a double slash and costs one redirect.

## Using the converted models

```js
const gltf = await new GLTFLoader().loadAsync('avatar/accessories/base.glb');
gltf.animations.map((a) => a.name); // afk1, afk2, afk3, air, idle, run, sprint
```

- `base.glb` holds only the exposed skin, so it looks like floating limbs until clothes are added. All avatar parts share one skeleton; clips are only in `base.glb`.
- Eyes and mouths look blank because the game draws them in the shader.
- Leaves show as solid cards; add `tree-leaves.png` as a cut-out mask.
- Lower detail levels were not converted. To rerun or extend the conversion, see `tools/convert-drc.mjs`.
