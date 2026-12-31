# Rendering

The style has three layers: flat palette colour, a hard two-tone shadow, and ink outlines added afterwards.

## The two render targets

The scene draws once into two half-float textures (`MultipleRenderPass`, source:41079):

| Target | R | G, B | A |
| --- | --- | --- | --- |
| `color` | red | green, blue | **surface ID** |
| `info` | `1 - depth` | normal, packed with a spheremap encoding | **outline contribution** |

The last value matters most artistically. `0` means "never outline here", so each material can erase or break up its own lines.

## The outline shader

Source: `custom_default`, near source:43340. For each pixel it samples the centre and four neighbours, then measures change in three signals:

- **Surface ID** catches edges between parts that share depth and angle, such as a painted stripe.
- **Normal** catches creases.
- **Depth** catches silhouettes. Its threshold rises as the surface turns away from the camera, which avoids false lines on ground seen at a shallow angle.

The three are added, clamped, and multiplied by the outline contribution. When a neighbour is nearer than the centre, the *nearer* object's contribution wins, so lines don't leak from things behind.

| Setting | Game | Title |
| --- | --- | --- |
| Line colour | `#363a3c` | `#373f42` |
| Fades out between | 5 and 80 units | 50 and 300 units |
| Thickness | 1 px | 1 px |

Line width scales with `min(1, height / 1300)`. After the lines, a 32x32x32 lookup table (`lut.ktx2`) grades the colour with tetrahedral sampling.

Lines look hand-drawn because materials multiply their contribution by thresholded noise, leaving gaps.

## Toon shading

One material factory, `baseMaterial` (source:59265), covers terrain, players and NPCs through `#define`s.

1. Look up the base colour in `atlas.png`.
2. Make the shadow colour in HSV: shift hue by -0.02 and halve the brightness.
3. Blend between them with a narrow `smoothstep` on light times shadow. World: `0.2 to 0.4`. Characters: `0.1 to 0.15`, so their shadows look sharper.
4. Add fog, which goes from `#93a2bf` to `#9ea7b8`.

```glsl
vec3 shadowColor = rgb2hsv(base);
shadowColor.r -= 0.02;
shadowColor.b *= 0.5;
shadowColor = hsv2rgb(shadowColor);
color = mix(shadowColor, base, smoothstep(0.2, 0.4, light * shadow));
```

There is one directional light. Its shadow camera covers 24 units each way and follows the player, rotating with them around the planet (`followCSM`, source:46497). Despite the name, the cascade option is switched off in the game.

### Terrain extras

- `elementId == 1` marks natural ground. Grass is painted wherever the surface faces outward from the planet's centre, with noisy edges.
- A band near the waterline gets a wet colour.
- Rock strata are a noise pattern added to the **surface ID**, so the outline pass draws them. No strata texture exists.

### Faces

Eyes are the part of the mesh with `uv.y > 1`, mouths `uv.y < 0`. Each samples a four-frame sprite strip. Blinks come from three overlapping timers. While an NPC talks, the mouth frame changes at random 8 times a second.

### Close and far objects

Things very near the camera, and characters fading in or out, dissolve through a pattern of `discard`. Nothing needs transparency sorting.

## Water

Water is not drawn in the main pass. `waterPass` (source:58673) reuses the main depth buffer and can read the finished scene (source:60940).

- Comparing scene depth with water depth gives shoreline foam and shallow colour.
- Waves are products of scrolling noise samples cut with `step`, giving flat cartoon shapes.
- Alpha stores water depth. The outline pass uses it to recolour lines that are under water.

Waterfalls, beach foam and smoke are separate meshes with animated shaders.

## Plants

- **Grass** (source:61990): only 660 instanced quads in 33 patches. They face the camera, sway with noise, and bend away from the player in proportion to speed. Patches beyond 25 units are hidden.
- **Leaves** (source:62512): cut-out cards. Every leaf in a tree writes the *same* depth and surface ID to the info target, so outlines trace the canopy and not each leaf.
- **Butterflies** (8 groups) and **birds** are GPU-driven.

## Sky

A 55-unit sphere drawn from the inside with thresholded cloud noise. It mostly follows the player's orientation, so the clouds drift slowly as you walk round the planet.

## Interface and text

The UI is its own scene with its own small outline pass (source:67875), which is why boxes and icons share the ink style. Negative colour values act as a flag for "don't outline this".

Text and icons use the **Slug** technique: Bezier curves are stored in textures and coverage is computed per pixel, so text stays sharp at any size. The `.font` and `.icon` files are in that format, not normal fonts or images.
