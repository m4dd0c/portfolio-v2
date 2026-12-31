# Build your own

A suggested order for learning these techniques. Each step gives something visible, and the first three carry most of the look. Use your own or CC0 models if you plan to publish.

1. **Palette material.** One tiny colour texture with `NearestFilter`; UVs pick the swatch. Add the two-tone HSV shadow from [rendering](02-rendering.md).
2. **Two render targets.** `new WebGLRenderTarget(w, h, { count: 2, type: HalfFloatType })`. In the material, declare `layout(location = 1) out highp vec4 gInfo;` and write depth, normal and an outline mask.
3. **Outline pass.** Start with depth only, then normals, then surface IDs. Multiply by noise last to get the hand-drawn gaps.
4. **Walk on a sphere.** Set `up = normalize(position)` and rebuild orientation from it. Get this working on a bare sphere before adding collision.
5. **Collision.** Use a simplified, invisible mesh with `three-mesh-bvh`; its character-movement example is close to what this game does. Add the fixed time step here.
6. **Follow camera.** Spherical offset in the player's frame, frame-rate-independent smoothing, then wall avoidance.
7. **Chunks and culling.** Split the world, put it in a `BatchedMesh`, and hide chunks with the dot-product test.
8. **Water and grass.** Water needs the depth from step 2. For grass, begin with one instanced patch.
9. **Multiplayer.** A WebSocket relay sending JSON is enough to start. Interpolate first; optimise the format later.

## Minimal outline pass

A cut-down version of the idea, written for these notes. It expects `tColor.a` to hold a surface ID, `tInfo.r` linear depth, `tInfo.gb` two normal components and `tInfo.a` the outline mask.

```glsl
uniform sampler2D tColor, tInfo;
varying vec2 vUv;

void main() {
  vec2 px = 1.0 / vec2(textureSize(tInfo, 0));
  vec4 c = texture2D(tColor, vUv), i = texture2D(tInfo, vUv);
  vec2 dirs[4] = vec2[4](vec2(1, 0), vec2(-1, 0), vec2(0, 1), vec2(0, -1));

  float edge = 0.0, mask = i.a, nearest = i.r;
  for (int k = 0; k < 4; k++) {
    vec4 ci = texture2D(tColor, vUv + dirs[k] * px);
    vec4 ii = texture2D(tInfo, vUv + dirs[k] * px);
    edge = max(edge, step(0.001, abs(ci.a - c.a)));          // surface ID
    edge = max(edge, step(0.4, distance(ii.gb, i.gb)));      // crease
    edge = max(edge, step(0.01, abs(ii.r - i.r)));           // silhouette
    if (ii.r < nearest) { nearest = ii.r; mask = ii.a; }     // nearer surface decides
  }
  gl_FragColor = vec4(mix(c.rgb, vec3(0.21, 0.23, 0.235), edge * mask), 1.0);
}
```

This snippet has not been run. Expect to tune the thresholds to your scene's scale.

## Why it runs well

- Few materials and few draw calls, thanks to the shared palette and `BatchedMesh`.
- A low pixel ratio, with SMAA to hide it.
- Shaders and textures are warmed up before the scene appears.
- Only nearby grass, detailed terrain and character animation get full effort.
- Decoding and tree-building never block the main thread.
