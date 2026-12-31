// Converts messenger.abeto.co's .drc files (Draco + JSON attribute header) to GLB.
// Setup (any folder outside the app): npm i draco3d three@0.180.0
// Usage: node convert-drc.mjs <assetsDir> <outDir> [--stats-only]
//   Node resolves the packages from this file's folder upward, or copy the file next to node_modules.
import fs from 'node:fs';
import path from 'node:path';
import draco3d from 'draco3d';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((r) => { this.result = r; this.onloadend?.(); });
  }
};

const [assets, out, flag] = process.argv.slice(2);
const root = path.join(assets, 'geometries');
const draco = await draco3d.createDecoderModule({});
// Index in this list = the type id stored in the header.
const TYPES = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];

export function decode(file) {
  const buf = fs.readFileSync(file);
  // Variant A (all shipped files seen so far): plain Draco, header JSON in metadata entry "info".
  // Variant B (also supported by the site's worker): [u32 length][header JSON][Draco payload].
  const plain = buf.subarray(0, 5).toString() === 'DRACO';
  const len = plain ? 0 : buf.readUInt32LE(0);
  let header = plain ? null : JSON.parse(buf.subarray(4, 4 + len).toString());
  const data = new Int8Array(plain ? buf : buf.subarray(4 + len));
  const dec = new draco.Decoder();
  const isMesh = dec.GetEncodedGeometryType(data) === draco.TRIANGULAR_MESH;
  const g = isMesh ? new draco.Mesh() : new draco.PointCloud();
  const st = isMesh ? dec.DecodeArrayToMesh(data, data.length, g) : dec.DecodeArrayToPointCloud(data, data.length, g);
  if (!st.ok()) throw new Error(st.error_msg());
  if (plain) {
    const q = new draco.MetadataQuerier(), m = dec.GetMetadata(g);
    header = JSON.parse(q.GetStringEntry(m, 'info'));
    draco.destroy(q);
  }
  const geo = new THREE.BufferGeometry();
  geo.userData = header.userData ?? {};
  header.attributes.forEach(([name, type], id) => {
    const T = TYPES[type];
    const attr = dec.GetAttributeByUniqueId(g, id);
    const n = g.num_points() * attr.num_components();
    const bytes = n * T.BYTES_PER_ELEMENT;
    const DT = { Int8Array: draco.DT_INT8, Uint8Array: draco.DT_UINT8, Int16Array: draco.DT_INT16, Uint16Array: draco.DT_UINT16, Int32Array: draco.DT_INT32, Uint32Array: draco.DT_UINT32, Float32Array: draco.DT_FLOAT32 }[T.name];
    const ptr = draco._malloc(bytes);
    dec.GetAttributeDataArrayForAllPoints(g, attr, DT, bytes, ptr);
    geo.setAttribute(name, new THREE.BufferAttribute(new T(draco.HEAPU8.buffer.slice(ptr, ptr + bytes)), attr.num_components()));
    draco._free(ptr);
  });
  if (isMesh) {
    const n = g.num_faces() * 3, ptr = draco._malloc(n * 4);
    dec.GetTrianglesUInt32Array(g, n * 4, ptr);
    geo.setIndex(new THREE.BufferAttribute(new Uint32Array(draco.HEAPU8.buffer.slice(ptr, ptr + n * 4)), 1));
    draco._free(ptr);
  }
  draco.destroy(g); draco.destroy(dec);
  return { geo, header, isMesh };
}

// glTF has no int32 vertex attributes and its V axis runs the other way.
function gltfReady(geo) {
  for (const [k, a] of Object.entries(geo.attributes)) {
    if (k === 'skinIndex') geo.setAttribute(k, new THREE.BufferAttribute(Uint16Array.from(a.array), a.itemSize));
    else if (!(a.array instanceof Float32Array)) geo.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(a.array), a.itemSize));
  }
  const uv = geo.attributes.uv;
  if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  return geo;
}

function skeleton(b) {
  const a = b.attributes, bones = [];
  for (let i = 0; i < a.position.count; i++) {
    const bone = new THREE.Bone(); bone.name = `bone_${i}`;
    bone.position.fromArray(a.position.array, i * 3);
    bone.quaternion.fromArray(a.quaternion.array, i * 4).normalize();
    bone.scale.fromArray(a.scale.array, i * 3);
    bones.push(bone);
  }
  const roots = [];
  bones.forEach((bone, i) => { const p = a.hierarchy.array[i] - 1; p < 0 ? roots.push(bone) : bones[p].add(bone); });
  return { bones, roots };
}

function clip(name, g) {
  const { frames, fps } = g.userData, n = g.attributes.position.count / frames;
  const times = Array.from({ length: frames }, (_, i) => (i * frames) / fps / (frames - 1));
  const tracks = [];
  for (const k of ['position', 'quaternion', 'scale']) {
    const { array, itemSize: s } = g.attributes[k];
    for (let b = 0; b < n; b++) {
      const v = [];
      for (let f = 0; f < frames; f++) {
        let e = Array.from(array.subarray((f * n + b) * s, (f * n + b + 1) * s));
        if (s === 4) { const l = Math.hypot(...e) || 1; e = e.map((x) => x / l); }
        v.push(...e);
      }
      tracks.push(new (s === 4 ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(`bone_${b}.${k}`, times, v));
    }
  }
  return new THREE.AnimationClip(name, undefined, tracks);
}

// Embed the 375-byte palette texture into the finished GLB (GLTFExporter needs a canvas for this).
const atlas = fs.readFileSync(path.join(assets, 'images/atlas.png'));
function withAtlas(glb) {
  const b = Buffer.from(glb), jl = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + jl).toString());
  let bin = b.subarray(28 + jl);
  const pad = (x, c) => Buffer.concat([x, Buffer.alloc((4 - (x.length % 4)) % 4, c)]);
  bin = pad(bin, 0);
  json.bufferViews.push({ buffer: 0, byteOffset: bin.length, byteLength: atlas.length });
  bin = pad(Buffer.concat([bin, atlas]), 0);
  json.buffers[0].byteLength = bin.length;
  json.images = [{ mimeType: 'image/png', bufferView: json.bufferViews.length - 1 }];
  json.samplers = [{ magFilter: 9728, minFilter: 9728 }];
  json.textures = [{ source: 0, sampler: 0 }];
  for (const m of json.materials) (m.pbrMetallicRoughness ??= {}).baseColorTexture = { index: 0 };
  const j = pad(Buffer.from(JSON.stringify(json)), 0x20), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8);
  h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, j, h2, bin]);
}

const mat = () => new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: THREE.DoubleSide });
async function write(rel, obj, animations = [], tex = true) {
  const scene = new THREE.Scene(); scene.add(obj); scene.updateMatrixWorld(true);
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true, animations });
  const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, tex ? withAtlas(glb) : Buffer.from(glb));
}

const files = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.drc')).sort();
const stats = [], skinned = new Map(); let written = 0;
for (const f of files) {
  const { geo, header, isMesh } = decode(path.join(root, f));
  stats.push({ file: f, kind: isMesh ? 'mesh' : 'points', points: Object.values(geo.attributes)[0]?.count ?? 0, triangles: isMesh ? geo.index.count / 3 : 0,
    attributes: Object.fromEntries(Object.entries(geo.attributes).map(([k, a]) => [k, `${a.array.constructor.name.replace('Array', '')}x${a.itemSize}`])), userData: header.userData });
  if (flag) continue;
  if (geo.attributes.skinIndex) { skinned.set(f, geo); continue; }
  // LOD copies are byte-for-byte derivable from the .drc files, so only the best level is converted.
  if (isMesh && geo.attributes.position && !/lod-|\/low\//.test(f)) { await write(f.replace('.drc', '.glb'), new THREE.Mesh(gltfReady(geo), mat()), [], !!geo.attributes.uv); written++; }
}
for (const [f, geo] of skinned) {
  const dir = path.dirname(f), avatar = f.startsWith('avatar');
  const base = avatar ? 'avatar/avatar' : path.join(dir, path.basename(dir));
  const { bones, roots } = skeleton(decode(path.join(root, base + '-bones.drc')).geo);
  // Avatar pieces share one rig; clips go only into base.glb to avoid 31 copies.
  const clips = avatar && !f.endsWith('base.drc') ? [] : files.filter((x) => x.startsWith(base + '-') && !x.endsWith('-bones.drc'))
    .map((x) => [x, decode(path.join(root, x)).geo]).filter(([, g]) => g.userData.frames).map(([x, g]) => clip(path.basename(x, '.drc').slice(path.basename(base).length + 1), g));
  const mesh = new THREE.SkinnedMesh(gltfReady(geo), mat());
  roots.forEach((b) => mesh.add(b)); mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones)); mesh.normalizeSkinWeights();
  await write(f.replace('.drc', '.glb'), mesh, clips); written++;
}
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'geometry-stats.json'), JSON.stringify(stats, null, 1));
console.log(`${files.length} decoded, ${written} GLBs written`);
