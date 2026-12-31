import * as THREE from "three";
import { R } from "./planet";
import { RIVER } from "./land";
import { shoreShader } from "./shore";
import { wornShader } from "./worn";

/**
 * Every surface writes two images at once:
 *   oColor = lit colour, and a surface ID in alpha
 *   oInfo  = 1 / view depth, view normal xy, and how strongly to ink this surface
 * The ink pass (ink.ts) turns those into outlines.
 */

export const world = {
  uTime: { value: 0 },
  uShade: { value: new THREE.Color("#b19fc9") },
  uSun: { value: new THREE.Color("#fff0d2") },
  uFog: { value: new THREE.Color("#f3b98c") },
  uLamp: { value: new THREE.Vector3() },
  /** 0 while the camera is far out in space, so the whole planet stays visible. */
  uFogAmount: { value: 1 },
  /** Where the camera is looking (the player, in the world), and 1 if whatever comes between them should dissolve. */
  uFocus: { value: new THREE.Vector4() },
  uResolution: { value: new THREE.Vector2(1, 1) },
};

const f = (n: number) => n.toFixed(3);
const size = /* glsl */ `const float PLANET = ${R.toFixed(1)};`;

const noise3 = /* glsl */ `
float hash3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return noise(p) * 0.6 + noise(p * 2.1 + 7.0) * 0.27 + noise(p * 4.7 + 3.0) * 0.13; }
`;

const vertex = /* glsl */ `
attribute vec3 aColor;
attribute float aId;
attribute float aInk;
attribute float aGlow;

varying vec3 vColor;
varying vec3 vWorld;
varying vec3 vN;
varying vec3 vWorldN;
varying float vDepth;
varying vec3 vP;
varying vec2 vUv;
flat varying float vId;
flat varying float vInk;
flat varying float vGlow;

#include <common>
#include <shadowmap_pars_vertex>

uniform float uTime;
uniform float uSway;
${size}

void main() {
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #ifdef SWAY
    // Cloth hangs from uv.y = 1, so it moves most at the bottom.
    float hang = 1.0 - uv.y;
    transformed += normal * sin(uTime * 1.6 + position.x * 2.3 + position.y) * hang * uSway;
  #endif
  #ifdef LEAVES
    if (uv.x > -1.0) transformed += normal * sin(uTime * 1.3 + position.x * 1.9 + position.y * 1.3 + position.z * 1.7) * 0.022;
  #endif
  #ifdef GRASS
    // "position" is where the clump stands and "uv" is where we are on it, in metres. It turns to face the camera.
    vec3 up = normalize(position);
    mat3 toPlanet = transpose(mat3(modelMatrix));
    vec3 root = (modelMatrix * vec4(position, 1.0)).xyz;
    float gone = 1.0 - smoothstep(20.0, 30.0, distance(root, cameraPosition));
    transformed += (normalize(cross(up, toPlanet * (cameraPosition - root))) * uv.x + up * uv.y) * gone;
    // Wind goes over it in waves, and the player, who is always at the middle of the world, brushes it aside.
    float bend = uv.y * uv.y * gone;
    float gust = sin(uTime * 0.7 + position.x * 0.35 + position.z * 0.4) * 0.5 + 0.5;
    vec3 wind = normalize(cross(up, vec3(0.3, 1.0, 0.2)));
    transformed += wind * bend * (0.5 * gust + (0.25 + 0.5 * gust) * sin(uTime * 2.6 + position.x * 2.1 + position.y * 1.7 + position.z * 2.4));
    float near = 1.0 - smoothstep(0.15, 0.62, length(root.xz) + abs(root.y) * step(root.y, -1.0));
    transformed += (toPlanet * vec3(normalize(root.xz + 0.001), 0.0).xzy * 2.6 - up * 1.6) * near * bend;
  #endif
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>

  vColor = aColor;
  vId = aId;
  vInk = aInk;
  vGlow = aGlow;
  vUv = uv;
  vN = transformedNormal;
  vWorldN = inverseTransformDirection(transformedNormal, viewMatrix);
  vP = position;
  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
  mvPosition = viewMatrix * vec4(vWorld, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vDepth = -mvPosition.z;
}
`;

const fragment = /* glsl */ `
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oInfo;

varying vec3 vColor;
varying vec3 vWorld;
varying vec3 vN;
varying vec3 vWorldN;
varying float vDepth;
varying vec3 vP;
varying vec2 vUv;
flat varying float vId;
flat varying float vInk;
flat varying float vGlow;

uniform vec3 uShade;
uniform vec3 uSun;
uniform vec3 uFog;
uniform vec3 uLamp;

#ifdef SIGN
  uniform sampler2D uMap;
#endif
uniform vec2 uResolution;
uniform vec4 uFocus;
uniform float uFogAmount;
uniform float uTime;
${size}

#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

${noise3}
${shoreShader}
#ifdef EARTH
${wornShader}
#endif
/**
 * Breaks outlines into long pen strokes with a short, clean gap wherever one ends. The pattern is
 * fixed to the surface, so strokes stay put as you move, and it doubles in size with distance to
 * keep them a similar length on screen.
 */
float strokes(vec3 p, float depth) {
  float level = log2(max(depth, 1.0) / 5.0);
  float size = exp2(-floor(level));
  float n = mix(noise(p * 3.0 * size), noise(p * 1.5 * size), smoothstep(0.35, 0.65, fract(level)));
  // The pen lifts where the noise crosses the middle: a thin band, so gaps are short.
  return smoothstep(0.032, 0.04, abs(n - 0.5));
}

#ifdef DISSOLVE
/** 0 for most things; towards 1 for what is right in front of the camera, or in a narrow column between it and the player. */
float inTheWay() {
  vec3 off = vWorld - cameraPosition, to = uFocus.xyz - cameraPosition;
  float span = length(to), along = dot(off, to) / span, aside = length(off - to / span * along);
  float close = 1.0 - smoothstep(0.55, 1.1, length(off));
  float between = (1.0 - smoothstep(0.28, 0.6, aside)) * (1.0 - smoothstep(span - 1.3, span - 0.8, along));
  return max(close, between) * uFocus.w;
}
#endif

void main() {
  #ifdef DISSOLVE
    // Printed dots that shrink until hardly any are left
    float gone = inTheWay();
    if (gone > 0.0) {
      vec2 at = gl_FragCoord.xy / (uResolution.y / 130.0);
      at.x += 0.5 * mod(floor(at.y), 2.0);
      if (length(fract(at) - 0.5) > 0.72 * (1.0 - 0.75 * gone)) discard;
    }
  #endif
  vec3 base = vColor;
  #ifdef SIGN
    vec4 tex = texture(uMap, vUv);
    if (tex.a < 0.5) discard;
    base *= tex.rgb;
  #endif

  #ifdef LEAVES
    // The whole part of uv picks a shape, the rest is where we are on the card. Below zero is the dark core.
    if (vUv.x > -1.0) {
      vec2 on = fract(vUv) - 0.5;
      float seed = floor(vUv.x);
      if (vUv.y < 1.0) {
        // A rosette of five to seven pointed leaves, no two the same length
        float n = 5.0 + mod(seed, 3.0);
        float turn = (atan(on.y, on.x) / 6.2831853 + 0.5) * n;
        float off = abs(fract(turn) - 0.5) * 2.0;
        float reach = 0.3 + (0.11 + 0.09 * hash3(vec3(floor(turn) + 1.5, seed + 0.5, 2.5))) * (1.0 - pow(off, 0.75));
        if (length(on) > reach) discard;
      } else {
        // One or two loose leaves
        vec2 a = on + vec2(0.36, 0.1), b = mat2(0.5, -0.86, 0.86, 0.5) * (on + vec2(-0.02, 0.3));
        float la = a.x / 0.46, lb = b.x / 0.4;
        bool first = la > 0.0 && la < 1.0 && abs(a.y) < 0.13 * sin(3.1416 * pow(la, 0.75));
        bool second = mod(seed, 2.0) > 0.5 && lb > 0.0 && lb < 1.0 && abs(b.y) < 0.11 * sin(3.1416 * pow(lb, 0.75));
        if (vDepth > 13.0 || !(first || second)) discard;
      }
    } else base *= 0.62;
  #endif

  #ifdef EARTH
    // One calm green, and bare earth only where people walk.
    vec3 on = normalize(vP), stream;
    float land = shore(on, stream);
    vec3 far = abs(on);
    bool hillside = -on.x > max(far.y, far.z);
    if (!worn(on * PLANET)) base = vec3(0.255, 0.385, 0.165);
    float bayside = bay(on);
    if ((hillside && land < 2.2) || bayside < 15.0) {
      // Sand: a wide beach in front of the promenade, thinner round the bay and thinnest up the river, darker where the water has just been.
      float edge = (noise(vP * 1.3) - 0.5) * 0.9 + (noise(vP * 4.0) - 0.5) * 0.3;
      float beach = sandy(on), front = smoothstep(3.0, 3.8, beach), behind = concrete(on, bayside);
      // Along the promenade the edges are laid; everywhere else grass and sand creep over them.
      if (behind > 0.0 && land > 1.0 + edge && min(PLANET * abs(asin(on.x)) - 13.3, 1.0) < edge) {
        // Big concrete slabs, so the flats stand on something solid.
        vec2 slab = vec2(asin(on.x), asin(on.y)) * PLANET / vec2(2.6, 2.2);
        vec2 f = fract(slab), g = min(f, 1.0 - f) * vec2(2.6, 2.2);
        base = vec3(0.55, 0.48, 0.41) * (0.93 + 0.12 * noise(vec3(floor(slab) * 3.7 + 0.5, 1.5)));
        float joint = min(g.x, g.y), soft = length(fwidth(slab)) * 1.2 + 0.002;
        base *= 1.0 - 0.45 * (1.0 - smoothstep(0.014, 0.014 + soft, joint)) * (1.0 - smoothstep(12.0, 26.0, vDepth));
      } else if (bayside < beach + edge * (1.0 - front) || land < 0.55 + edge) {
        base = vec3(0.78, 0.54, 0.30);
        base *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.03, land - (bayside < beach + 0.5 ? 0.55 : 0.2) - edge * 0.3 - 0.15 * sin(uTime * 0.9)));
      }
    }
    if (land < 0.0) {
      // Open water: darker away from the bank, a line of foam along it, and slow glints.
      float wave = noise(vP * 1.6 + vec3(uTime * 0.25)) * 0.6 + noise(vP * 3.7 - vec3(uTime * 0.35)) * 0.4;
      base = mix(vec3(0.13, 0.36, 0.38), vec3(0.06, 0.24, 0.29), smoothstep(-0.9, -0.95, land + wave * 0.5));
      float foam = step(abs(land + 0.28 + 0.12 * sin(uTime * 0.9) + (wave - 0.5) * 0.5), 0.045);
      float glints = smoothstep(0.67, 0.68, wave) * 0.75;
      // In the river the glints are drawn out into streaks and carried along; in the pond, rings spread from the falls.
      float moving = smoothstep(0.6, -0.2, stream.x) * smoothstep(${f(RIVER[RIVER.length - 1][3] - 1)}, ${f(RIVER[RIVER.length - 1][3] - 6)}, stream.y);
      if (moving > 0.0) {
        float course = smoothstep(0.4, 2.2, stream.y);
        vec3 lanes = vec3(stream.z * 2.1, stream.y * 0.55 - uTime * 1.1, 3.0);
        float streak = noise(lanes) * 0.6 + noise(lanes * vec3(2.2, 1.8, 1.0) + 5.0) * 0.4;
        base = mix(base, mix(vec3(0.16, 0.43, 0.45), vec3(0.10, 0.31, 0.36), smoothstep(0.45, 0.46, noise(lanes * 0.6 + 2.0))), moving * course);
        // The foot of the falls, seen from the middle of the hill
        vec3 foot = normalize(vec3(-1.0, 0.0, -tan(7.3 / PLANET)));
        float away = distance(on, foot) * PLANET;
        float ring = step(0.8, sin(away * 5.0 - uTime * 3.0 + noise(vP * 2.0) * 3.0)) * step(0.42, noise(vP * 2.4 + 9.0)) * (1.0 - smoothstep(1.6, 3.4, away));
        ring = max(ring, 1.0 - smoothstep(0.02, 0.05, away - 1.5 - (noise(vP * 3.0 + uTime) - 0.5) * 0.9));
        glints = mix(glints, max(smoothstep(0.68, 0.69, streak) * course, ring), moving);
      }
      // The river is shallow: pebbles show through.
      vec3 bed = mix(vec3(0.20, 0.44, 0.42), vec3(0.15, 0.37, 0.37), smoothstep(0.6, 0.61, noise(vP * 5.5)));
      base = mix(base, bed, moving * 0.6);
      base = mix(base, vec3(0.95, 0.82, 0.62), max(foam, glints));
    }
  #endif

  #ifdef ROCK
    // Grass wherever it is flat enough to hold on, bare stone with a few cracks where it isn't.
    float level = dot(normalize(vWorldN), normalize(vWorld + vec3(0.0, PLANET, 0.0)));
    bool grassy = level + (noise(vP * 1.4) - 0.5) * 0.3 > 0.8;
    vec3 stone = mix(vec3(0.62, 0.43, 0.29), vec3(0.50, 0.33, 0.24), smoothstep(0.52, 0.53, fbm(vP * 0.32 + 9.0)));
    float crack = abs(noise(vP * 0.75 + 3.0) - 0.5);
    stone *= 1.0 - 0.5 * (1.0 - smoothstep(0.004, 0.012, crack)) * step(0.45, noise(vP * 1.9));
    base = grassy ? vec3(0.255, 0.385, 0.165) : stone;
  #endif

  #ifdef FLOW
    // Running water: uv.x goes from bank to bank, uv.y counts metres downstream. It runs faster where it falls.
    float steep = 1.0 - smoothstep(0.35, 0.8, dot(normalize(vWorldN), normalize(vWorld + vec3(0.0, PLANET, 0.0))));
    float run = uTime * mix(0.9, 1.15, steep);
    vec3 lanes = vec3(vUv.x * 4.0, vUv.y * mix(0.9, 0.45, steep) - run, 3.0);
    float streak = noise(lanes) * 0.6 + noise(lanes * vec3(2.3, 1.7, 1.0) + 5.0) * 0.4;
    base = mix(vec3(0.16, 0.43, 0.45), vec3(0.10, 0.31, 0.36), smoothstep(0.45, 0.46, noise(lanes * 0.6 + 2.0)));
    base = mix(base, vec3(0.93, 0.90, 0.84), smoothstep(mix(0.66, 0.55, steep), mix(0.67, 0.56, steep), streak));
    base = mix(base, vec3(0.93, 0.90, 0.84), step(mix(0.93, 0.84, steep) + (streak - 0.5) * 0.25, abs(vUv.x)));
  #endif

  #ifdef ROAD
    // Smooth tarmac, and a worn cream line just inside each edge.
    float soft = fwidth(vUv.y) + 0.004;
    float paintLine = 1.0 - smoothstep(0.04, 0.04 + soft, abs(abs(vUv.y) - 1.62));
    base = mix(base, vec3(0.88, 0.77, 0.58), paintLine * step(0.27, noise(vP * 1.9)));
  #endif

  #ifdef TILES
    // Stone slabs in a running bond, some of them lost to the grass.
    vec2 slab = vUv / vec2(1.15, 0.8);
    slab.x += 0.5 * mod(floor(slab.y), 2.0);
    vec2 cell = floor(slab), f = fract(slab);
    float pick = noise(vec3(cell * 3.7 + 0.5, 2.5));
    base *= 0.93 + 0.14 * pick;
    float joint = min(min(f.x, 1.0 - f.x) * 1.15, min(f.y, 1.0 - f.y) * 0.8);
    float width = length(fwidth(vUv)) + 0.002;
    float line = 1.0 - smoothstep(0.011, 0.011 + width, joint);
    base = mix(base, vec3(0.27, 0.39, 0.17), step(0.86, pick));
    base = mix(base, base * 0.42, line * strokes(vP + 7.0, vDepth) * (1.0 - smoothstep(9.0, 20.0, vDepth)));
  #endif

  vec3 n = normalize(vN);
  #ifndef LEAVES
    // A card is lit like the crown it belongs to, whichever side you see.
    if (!gl_FrontFacing) n = -n;
  #endif
  float ink = vInk * strokes(vP, vDepth);
  #ifdef DISSOLVE
    // No line round every dot
    if (gone > 0.05) ink = 0.0;
  #endif

  float light = dot(n, directionalLights[0].direction);
  light = smoothstep(0.02, 0.1, light) * smoothstep(0.44, 0.56, getShadowMask());

  // Shade goes violet rather than grey: that contrast with the sun is the mood.
  vec3 shade = uShade;
  #ifdef EARTH
    // Lawns stay green in the shade.
    shade *= land < 0.0 ? vec3(1.2, 1.4, 1.0) : vec3(1.0, 1.75, 0.95);
  #endif
  #ifdef GRASS
    shade *= vec3(1.0, 1.75, 0.95);
  #endif
  #ifdef LEAVES
    shade *= vec3(0.95, 1.4, 0.9);
  #endif
  #ifdef ROCK
    shade *= grassy ? vec3(1.0, 1.75, 0.95) : vec3(1.12, 1.2, 0.95);
  #endif
  #ifdef FLOW
    shade *= vec3(1.25, 1.4, 1.0);
  #endif
  #ifdef ROAD
    shade *= vec3(1.12, 1.45, 0.92);
  #endif
  vec3 lit = mix(base * shade, base * uSun, light);

  // The bulb adds a warm pool in two flat steps.
  float lampDist = distance(vWorld, uLamp);
  float lampFacing = step(-0.15, dot(normalize(vWorldN), normalize(uLamp - vWorld)));
  float lamp = (smoothstep(1.55, 1.45, lampDist) * 0.5 + smoothstep(0.85, 0.78, lampDist) * 0.35) * lampFacing;
  lit += base * vec3(1.0, 0.62, 0.28) * lamp * (1.0 - light * 0.7);

  #ifdef EARTH
    if (land < 0.0) {
      // The sky lies on the water more the flatter you look at it, and the sun leaves a broken golden path.
      vec3 up = normalize(vWorld + vec3(0.0, PLANET, 0.0));
      vec3 away = normalize(vWorld - cameraPosition);
      vec3 bounced = reflect(away, up);
      vec3 toSun = inverseTransformDirection(directionalLights[0].direction, viewMatrix);
      float ripple = noise(vP * vec3(2.6) + uTime * 0.4) * 0.6 + noise(vP * 6.0 - uTime * 0.5) * 0.4;
      float flatness = 1.0 - max(dot(-away, up), 0.0);
      lit = mix(lit, vec3(0.80, 0.42, 0.33), 0.5 * smoothstep(0.62, 0.95, flatness + (ripple - 0.5) * 0.12));
      float path = dot(normalize(bounced.xz), normalize(toSun.xz));
      lit = mix(lit, vec3(1.0, 0.83, 0.5), step(1.0 - (path - 0.95) * 6.0, ripple + 0.3) * smoothstep(0.35, 0.6, flatness) * step(land, -0.5));
    }
  #endif

  lit = mix(lit, base, vGlow);

  float fog = 1.0 - exp(-pow(max(vDepth - 9.0, 0.0) * 0.021, 1.25));
  lit = mix(lit, uFog, uFogAmount * fog * (1.0 - vGlow * 0.6));

  oColor = vec4(lit, vId);
  oInfo = vec4(1.0 / vDepth, n.xy, ink);
}
`;

const uniformsBase = () => ({
  ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
  receiveShadow: { value: true },
  uSway: { value: 0.05 },
  ...world,
});

type Options = {
  defines?: Record<string, string>;
  uniforms?: Record<string, THREE.IUniform>;
  side?: THREE.Side;
  /** Break up into dots when it gets between the camera and the player. */
  dissolve?: boolean;
};

export function toon({ defines = {}, uniforms = {}, side = THREE.DoubleSide, dissolve = false }: Options = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: vertex,
    fragmentShader: fragment,
    lights: true,
    defines: dissolve ? { ...defines, DISSOLVE: "" } : defines,
    uniforms: { ...uniformsBase(), ...uniforms },
    side,
  });
}

/** Evening sky: a gradient, a low sun and flat-edged clouds. */
export function skyMaterial(sunDirection: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: world.uTime, uSunDir: { value: sunDirection } },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = (modelMatrix * vec4(position, 0.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oColor;
      layout(location = 1) out vec4 oInfo;
      varying vec3 vDir;
      uniform float uTime;
      uniform vec3 uSunDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.0 + 5.) * .28 + noise(p * 4.1 + 9.) * .15 + noise(p * 8.3) * .07; }
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 low = vec3(0.95, 0.50, 0.25), mid = vec3(0.90, 0.40, 0.30), high = vec3(0.30, 0.22, 0.42);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.22, h));
        c = mix(c, high, smoothstep(0.15, 0.75, h));
        vec2 p = d.xz / (h + 0.22) * 1.5 + uTime * 0.006;
        float cloud = fbm(p + vec2(3.0, 0.0));
        float body = smoothstep(0.53, 0.545, cloud) * smoothstep(0.03, 0.10, h);
        float rim = smoothstep(0.62, 0.635, cloud);
        c = mix(c, mix(vec3(1.0, 0.62, 0.36), vec3(0.62, 0.30, 0.36), rim), body * 0.75);
        float sun = dot(d, normalize(uSunDir));
        c = mix(c, vec3(1.0, 0.86, 0.55), smoothstep(0.9955, 0.996, sun));
        oColor = vec4(c, 0.0);
        oInfo = vec4(0.0, 0.0, 0.0, 1.0);
      }`,
  });
}

/** Cartoon steam: noise with a hard edge, never inked. */
export function steamMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { uTime: world.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        // Always face the camera, but stay upright.
        vec4 mv = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
        mv.x += position.x;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 oColor;
      layout(location = 1) out vec4 oInfo;
      varying vec2 vUv;
      varying float vDepth;
      uniform float uTime;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        float bend = (noise(vec2(vUv.y * 2.5 - uTime * 0.7, 1.0)) - 0.5) * 0.7 * vUv.y;
        float x = abs(vUv.x - 0.5 + bend * 0.6);
        float width = mix(0.07, 0.2, vUv.y) * smoothstep(1.0, 0.45, vUv.y);
        float n = noise(vec2(vUv.x * 5.0, vUv.y * 5.0 - uTime * 1.3));
        if (x > width * (0.35 + n)) discard;
        oColor = vec4(vec3(1.0, 0.86, 0.72), 90.0);
        oInfo = vec4(1.0 / vDepth, 0.0, 0.0, 0.0);
      }`,
  });
}
