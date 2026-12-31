import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { FXAAShader } from "three/examples/jsm/shaders/FXAAShader.js";

const screenVertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Draws ink lines wherever surface ID, normal or depth changes suddenly. */
const inkFragment = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tInfo;
uniform vec2 uPixel;
uniform float uThickness;
uniform vec3 uInk;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

void main() {
  vec2 px = uPixel * uThickness;
  // A tiny wobble in where we sample makes lines look drawn by hand.
  vec2 cell = vUv / uPixel / (uThickness * 14.0);
  vec2 uv = vUv + (vec2(noise(cell), noise(cell + 40.0)) - 0.5) * px * 1.3;

  vec4 color = texture2D(tColor, vUv);
  vec4 c = texture2D(tInfo, uv);
  float id = texture2D(tColor, uv).a;

  vec2 o[4];
  o[0] = vec2(px.x, 0.0); o[1] = vec2(-px.x, 0.0);
  o[2] = vec2(0.0, px.y); o[3] = vec2(0.0, -px.y);

  float idEdge = 0.0, normalEdge = 0.0;
  float nearest = c.r, ink = c.a;
  float d[4];
  for (int i = 0; i < 4; i++) {
    vec4 s = texture2D(tInfo, uv + o[i]);
    d[i] = s.r;
    idEdge = max(idEdge, step(0.5, abs(texture2D(tColor, uv + o[i]).a - id)));
    normalEdge = max(normalEdge, distance(s.gb, c.gb));
    // At an edge the nearer surface decides whether a line is allowed.
    if (s.r > nearest * 1.01) { nearest = s.r; ink = s.a; }
  }

  // 1/depth is a straight line across any flat surface, so a bend in it is a real
  // edge. That avoids false lines on ground seen at a shallow angle.
  float bend = max(abs(d[0] + d[1] - 2.0 * c.r), abs(d[2] + d[3] - 2.0 * c.r)) / max(nearest, 1e-4);

  float edge = max(idEdge, max(smoothstep(0.35, 0.6, normalEdge), smoothstep(0.03, 0.06, bend)));
  // Leaves overlap in hundreds of places. Only the outside of a crown is worth a line.
  if (id > 99.5 && idEdge < 0.5) edge = 0.0;
  edge *= ink * smoothstep(0.012, 0.05, nearest);

  vec3 result = mix(color.rgb, uInk, edge * 0.92);

  // Light paper grain and a soft vignette.
  result *= 0.985 + 0.03 * hash(floor(vUv / uPixel));
  vec2 v = vUv - 0.5;
  result *= 1.0 - dot(v, v) * 0.28;

  gl_FragColor = vec4(result, 1.0);
  #include <colorspace_fragment>
}
`;

export class InkPipeline {
  private readonly scene2: THREE.WebGLRenderTarget;
  private readonly flat: THREE.WebGLRenderTarget;
  private readonly ink: THREE.ShaderMaterial;
  private readonly fxaa: THREE.ShaderMaterial;
  private readonly quad = new FullScreenQuad();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.scene2 = new THREE.WebGLRenderTarget(1, 1, {
      count: 2,
      type: THREE.HalfFloatType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    this.flat = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    // Encode to sRGB here so FXAA compares colours the way eyes do.
    this.flat.texture.colorSpace = THREE.NoColorSpace;

    this.ink = new THREE.ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: inkFragment.replace(
        "#include <colorspace_fragment>",
        "gl_FragColor = sRGBTransferOETF(gl_FragColor);",
      ),
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tColor: { value: this.scene2.textures[0] },
        tInfo: { value: this.scene2.textures[1] },
        uPixel: { value: new THREE.Vector2() },
        uThickness: { value: 1 },
        uInk: { value: new THREE.Color("#3a1f33") },
      },
    });
    this.fxaa = new THREE.ShaderMaterial({
      vertexShader: FXAAShader.vertexShader,
      fragmentShader: FXAAShader.fragmentShader,
      uniforms: THREE.UniformsUtils.clone(FXAAShader.uniforms),
      depthTest: false,
      depthWrite: false,
    });
    this.fxaa.uniforms.tDiffuse.value = this.flat.texture;
  }

  setSize(width: number, height: number) {
    this.scene2.setSize(width, height);
    this.flat.setSize(width, height);
    this.ink.uniforms.uPixel.value.set(1 / width, 1 / height);
    this.ink.uniforms.uThickness.value = THREE.MathUtils.clamp(height / 760, 1, 2.3);
    this.fxaa.uniforms.resolution.value.set(1 / width, 1 / height);
  }

  render(scene: THREE.Scene, camera: THREE.Camera) {
    const { renderer, quad } = this;
    renderer.setRenderTarget(this.scene2);
    renderer.render(scene, camera);

    quad.material = this.ink;
    renderer.setRenderTarget(this.flat);
    quad.render(renderer);

    quad.material = this.fxaa;
    renderer.setRenderTarget(null);
    quad.render(renderer);
  }

  dispose() {
    this.scene2.dispose();
    this.flat.dispose();
    this.ink.dispose();
    this.fxaa.dispose();
    this.quad.dispose();
  }
}
