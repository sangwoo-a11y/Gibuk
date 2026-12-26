// 공용 도구: 재질, 정적 지오메트리 빌더, 충돌 상자
import * as THREE from '../lib/three.module.min.js';
export { THREE };

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const manager = new THREE.LoadingManager();
export const loading = manager;
const loader = new THREE.TextureLoader(manager), texCache = {};
export function tex(name, repeat = false) {
  const k = name + repeat;
  if (!texCache[k]) {
    const t = texCache[k] = loader.load(`tex/${name}.jpg`);
    t.colorSpace = name.endsWith('_b') ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return texCache[k];
}

// [텍스처, 한 장이 덮는 가로(m), 세로(m), 색, 거칠기, 추가 옵션]
const DEF = {
  brick: ['brick', 1.05, 1.1, 0xffffff, .9, { bump: 'brick_b' }],
  block: ['block', .8, .8, 0xffffff, 1], cream: ['cream', 3, 3, 0xffffff, .95],
  yard: ['yard', 6.5, 6.5, 0xf2ece2, .97], roof: ['roof', 4, 4, 0xe6fff4, .85], stub: ['stubble', 3, 3, 0xffffff, 1],
  litter: ['litter', 2.2, 2.2, 0xffffff, 1], granite: ['granite', 1, 1, 0xffffff, .6], asphalt: ['asphalt', 4, 4, 0xffffff, .95],
  lane: ['yard', 6.5, 6.5, 0xffffff, .97], laminate: ['laminate', 1.6, 1.6, 0xfff2dc, .45], jangpan: ['jangpan', 2, 2, 0xffffff, .5],
  wallpaper: ['wallpaper', 1.6, 1.6, 0xf6f8ff, .95], paper: ['paper', 1.6, 1.6, 0xf8faff, .95], floral: ['floralceil', 1.6, 1.6, 0xffffff, .95, { emissive: 0x5c5e64 }],
  ceil: ['ceil', 1.2, 1.2, 0xffffff, .95, { emissive: 0x56585c }], bark: ['bark', .7, .7, 0xffffff, 1], barkDark: ['bark', .7, .7, 0x8d8279, 1],
  tile: ['bathtile', 1, .33, 0xffffff, .3], wood: ['wood', .9, 1.3, 0xffffff, .5], woodRed: ['wood', .9, 1.3, 0x9c4a35, .4],
  tableW: ['wood', .9, 1.3, 0xb98a63, .75], chairW: ['wood', .9, 1.3, 0x9a6442, .5], woodDark: ['wood', .9, 1.3, 0x7a5238, .55], plank: ['wood', .9, 1.3, 0xd8b98e, .9], tileFloor: ['bathtile', 1.2, .4, 0xd9b27e, .5],
  tilePink: ['bathtile', 1, .33, 0xe2aaa4, .5],
  green: [0, 1, 1, 0x1f9468, .8], greenDk: [0, 1, 1, 0x17724f, .85], white: [0, 1, 1, 0xf1f0ea, .6], capWhite: [0, 1, 1, 0xdedcd3, .85],
  ivory: [0, 1, 1, 0xe3e3d2, .6], steel: [0, 1, 1, 0x767b8c, .5, { metalness: .3 }], chrome: [0, 1, 1, 0xd5d8dc, .18, { metalness: .95 }],
  black: [0, 1, 1, 0x1b1b1d, .5], leather: [0, 1, 1, 0x3a3433, .42], rubber: [0, 1, 1, 0x202022, .9], grey: [0, 1, 1, 0x8b8f93, .7],
  soffit: ['wood', .15, 3, 0xa35a34, .5], conc: [0, 1, 1, 0xa29d91, 1], concDark: [0, 1, 1, 0x6d6a62, 1], ladder: [0, 1, 1, 0xb9bdc0, .4, { metalness: .6 }],
  rust: [0, 1, 1, 0x7c8078, .8], blueTin: [0, 1, 1, 0x3f7fc4, .55], blueRoof: [0, 1, 1, 0x3b73b4, .45], greyTin: [0, 1, 1, 0x9aa09b, .5], oliveTin: [0, 1, 1, 0x6e7550, .6],
  skyTin: [0, 1, 1, 0x7db4dd, .55], siding: [0, 1, 1, 0xeeebe0, .7], brownSide: [0, 1, 1, 0x3c2a24, .75], tanSide: [0, 1, 1, 0xb67a4c, .75], orangeTin: [0, 1, 1, 0xd9824f, .55], templeY: [0, 1, 1, 0xdcb95c, .85], mint2: [0, 1, 1, 0x5fae78, .6], thatch: [0, 1, 1, 0x8a7a62, .95], tileDark: [0, 1, 1, 0x55443f, .6], bump2: [0, 1, 1, 0xcdb690, .9], orangeWall: [0, 1, 1, 0xe9c193, .9],
  tileRoof: [0, 1, 1, 0x8a4a34, .5], tileRoofO: [0, 1, 1, 0xb25a37, .7], tealRoof: [0, 1, 1, 0x2b8f94, .5], blackTile: [0, 1, 1, 0x34363a, .6], stoneWall: ['litter', .9, .9, 0xe6e4de, 1], net: [0, 1, 1, 0x3c78c8, .9, { transparent: true, opacity: .42, side: 2, depthWrite: false }], shade: [0, 1, 1, 0x1f4a36, .95, { side: 2 }], bank: ['stubble', 5, 5, 0xc9c39a, 1], slate: [0, 1, 1, 0x5d5c5b, .9], greenTin: [0, 1, 1, 0x2d7a5a, .55],
  yellow: [0, 1, 1, 0xf0b41c, .55], orange: [0, 1, 1, 0xdd5a26, .55], red: [0, 1, 1, 0xb92e2a, .55], pink: [0, 1, 1, 0xe08ea4, .85], magenta: [0, 1, 1, 0xb5157f, .6], blue: [0, 1, 1, 0x1f55b8, .55], sky: [0, 1, 1, 0x9fd0e2, .85], purple: [0, 1, 1, 0x5a3364, .85],
  teal: [0, 1, 1, 0x1c7f66, .85], mint: [0, 1, 1, 0x7fb09c, .45], onggi: [0, 1, 1, 0x3c241d, .22], onggiLid: [0, 1, 1, 0x4a2f25, .3], navy: [0, 1, 1, 0x1f2f4c, .7], sack: [0, 1, 1, 0xdedbd2, .9], sackGreen: [0, 1, 1, 0xa9cfa0, .9],
  carton: [0, 1, 1, 0xb58c5f, .95], straw: [0, 1, 1, 0xb98f58, 1], stone: [0, 1, 1, 0x857d72, 1], leaf: [0, 1, 1, 0x2f6b2b, .8, { side: 2 }], leafDry: [0, 1, 1, 0x7a5a36, 1, { side: 2 }], mum: [0, 1, 1, 0xf2c616, .8], flower: [0, 1, 1, 0xdc3f36, .8],
  thuja: [0, 1, 1, 0x5a7038, 1, { side: 2 }], thujaY: [0, 1, 1, 0xb9962c, 1, { side: 2 }], herb: [0, 1, 1, 0x46502f, 1], crop: [0, 1, 1, 0x5f8a45, 1, { side: 2 }], soil: ['litter', 2.5, 2.5, 0xd0ac88, 1], pumpkin: [0, 1, 1, 0xc49a6c, .7],
  carpaint: [0, 1, 1, 0xb4c0cc, .28, { metalness: .55 }], carglass: [0, 1, 1, 0x1b2329, .1, { metalness: .4, transparent: true, opacity: .42, depthWrite: false }],
  cabDark: [0, 1, 1, 0x2a2b2e, .82], cabMid: [0, 1, 1, 0x55534f, .85], cabLiner: [0, 1, 1, 0xa9a69d, .95, { side: 2, emissive: 0x45443f }], cabLine: [0, 1, 1, 0x8894a1, .4], cabScreen: [0, 1, 1, 0x0a0f14, .12, { emissive: 0x0d2a40 }], cabMirror: [0, 1, 1, 0xdfe6ea, .04, { metalness: 1 }], cabTick: [0, 1, 1, 0xffffff, 1, { emissive: 0xdfe8f0 }], cabSkin: [0, 1, 1, 0xcf9f7e, .7], cabCoat: [0, 1, 1, 0xcdc7bb, .9],
  sealD: [0, 1, 1, 0x5f5a44, .8], glass: [0, 1, 1, 0x8fb0b2, .04, { transparent: true, opacity: .27, metalness: .35, envMapIntensity: 2.2, depthWrite: false }], frost: [0, 1, 1, 0xeef4f2, .8, { transparent: true, opacity: .72 }],
  darkGlass: [0, 1, 1, 0x26343a, .12, { metalness: .5 }], mirror: [0, 1, 1, 0xc9cfcf, .08, { metalness: .8 }],
  lamp: [0, 1, 1, 0xffffff, 1, { emissive: 0xfff1d0, emissiveIntensity: 1.2 }], tube: [0, 1, 1, 0xffffff, 1, { emissive: 0xf4f8ff, emissiveIntensity: 1.1 }], led: [0, 1, 1, 0x111111, 1, { emissive: 0x3a7bff, emissiveIntensity: 1 }],
  floralQuilt: [0, 1, 1, 0xa8cfe0, .95], quiltP: [0, 1, 1, 0xd9a3ae, .95], quiltG: [0, 1, 1, 0x7d8a45, .95], quiltW: [0, 1, 1, 0xe5e1dc, .95], bale: [0, 1, 1, 0xf3f4f4, .45],
};
// 단색 재질에 얼룩·결·천 무늬를 더한다 (정적 물체라 위치가 곧 세계 좌표)
const CLOTH = { quiltP: [0xb8475f, 0x6f8a4e, 13], floralQuilt: [0xe9edf0, 0x6d9cc0, 9], quiltW: [0xc9a4a4, 0x9fb3a0, 15], quiltG: [0xc8b56a, 0x59643a, 12], pink: 1, magenta: 1, navy: 1, purple: 1, sack: 1, sackGreen: 1, sky: 1, teal: 1, woodRed: 1, carton: 2, straw: 1 };
const GL = c => `vec3(${['r', 'g', 'b'].map(k => new THREE.Color(c)[k].toFixed(3))})`;
function aged(m, cloth) {
  const pat = Array.isArray(cloth) ? `vec3 q=vP*${cloth[2].toFixed(1)};vec3 qi=floor(q);vec3 qf=fract(q)-.5-(vec3(n3(qi*1.7+.3),n3(qi*2.3+5.1),n3(qi*1.1+9.2))-.5)*.7;float fl=1.-smoothstep(.2,.3,length(qf)*(1.+.25*sin(atan(qf.y+qf.z,qf.x)*5.)));diffuseColor.rgb=mix(diffuseColor.rgb,h3(qi)<.55?${GL(cloth[0])}:${GL(cloth[1])},fl*.75*step(h3(qi+4.),.62));` : '';
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `float dd=length(vViewPosition);float g1=n3(vP*2.3),g2=n3(vP*vec3(9.,3.5,9.));float k1=1.-smoothstep(4.,18.,dd);diffuseColor.rgb*=.86+.17*g1+.13*g2*k1;${cloth ? 'float wv=sin(vP.x*420.)*sin(vP.y*420.+vP.z*420.);diffuseColor.rgb*=1.+.07*wv*(1.-smoothstep(.5,2.2,dd));' : ''}${pat}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(g2-.5)*.22,.05,1.);');
  };
  m.customProgramCacheKey = () => 'aged' + (cloth ? JSON.stringify(cloth) : '');
}
// 같은 평면에 두 재질이 겹쳐도 지직거리지 않게 앞뒤를 정해 둔다: 벽·바닥 < 타일·몰딩 < 가구·문틀 < 사진
const RANK = [['ceil'], ['wallpaper', 'paper', 'jangpan', 'laminate'], ['tile', 'tilePink', 'tileFloor', 'floral', 'stone', 'concDark', 'green'], 0, ['ivory', 'woodRed', 'tileRoofO', 'capWhite', 'black']], BASE = new Set('brick block cream yard lane roof litter granite asphalt conc soil bank stub'.split(' '));
const rank = k => { if (BASE.has(k)) return 0; const i = RANK.findIndex(r => r && r.includes(k)); return i < 0 ? 4 : i + 1; };
export const mats = {};
export function mat(k) {
  if (mats[k]) return mats[k];
  if (k.includes('#')) return mats[k] = mat(k.split('#')[0]).clone(); // 방마다 따로 켜는 등: 'lamp#거실'
  if (k.startsWith('@')) { const m = mats[k] = new THREE.MeshStandardMaterial({ map: tex(k.slice(1)), roughness: .6, polygonOffset: true, polygonOffsetUnits: -9 }); if (k === '@door') m.color.setRGB(1.6, 1.5, 1.35); return m; }
  const d = DEF[k]; if (!d) throw new Error('재질 없음: ' + k);
  const o = { ...(d[5] || {}) }, bump = o.bump; delete o.bump;
  const m = mats[k] = new THREE.MeshStandardMaterial({ color: d[3], roughness: d[4], ...o });
  m.polygonOffset = true; m.polygonOffsetUnits = -1.5 * rank(k);
  if (d[0]) m.map = tex(d[0], true);
  if (!k.startsWith('cab') && !d[0] && !o.transparent && !o.emissive && !['mirror', 'chrome', 'carpaint', 'carglass', 'darkGlass'].includes(k)) aged(m, CLOTH[k]);
  if (bump) { m.bumpMap = tex(bump, true); m.bumpScale = 1.4; }
  return m;
}
// 상자를 재질 순위와 차례에 따라 0~3.5mm 부풀려 같은 자리의 두 면을 실제로 떼어 놓는다
let turn = 0; const grow = k => rank(k) * .0006 + (turn = (turn + 1) % 7) * .00008;
const uvs = k => { const d = DEF[k]; return d ? [d[1], d[2]] : [1, 1]; };

// 공간 끼워 넣기: [[자리, 간격]] 간격>0이면 자리 너머를 +쪽으로, <0이면 자리 앞을 -쪽으로 민다. 걸친 것은 늘어나고 나머지는 모양 그대로 옮겨진다
let CUT = {};
export function withCut(c, fn) { const o = CUT; CUT = c; try { return fn(); } finally { CUT = o; } }
// [시작, 끝, 새 길이, 1이면 끝 쪽 고정] 은 그 구간을 줄이거나 늘리고 바깥쪽을 따라 옮긴다
export function cutAt(a, v) { let d = 0; for (const c of CUT[a] || []) { if (c.length > 2) { const [p, q, l, end] = c, t = Math.max(0, Math.min(1, (v - p) / (q - p))); d += (l - q + p) * (end ? t - 1 : t); } else { const [b, g] = c; if (g > 0 ? v > b : v < b) d += g; } } return v + d; }
export const solids = [];
export function solid(x0, y0, z0, x1, y1, z1) {
  x0 = cutAt('x', x0); x1 = cutAt('x', x1); y0 = cutAt('y', y0); y1 = cutAt('y', y1); z0 = cutAt('z', z0); z1 = cutAt('z', z1);
  if (FR) return solidR((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(z1 - z0), 0, y0, y1);
  const s = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0, y1, z0: Math.min(z0, z1), z1: Math.max(z0, z1), on: true }; solids.push(s); return s; }
// 돌아간 좌표계(마을)와 돌아간 상자. r = 상자 중심·반폭·회전, x0…z1 은 바깥 네모
let FR = null;
export function inFrame(f, fn) { const o = FR; FR = f; try { return fn(); } finally { FR = o; } }
export function solidR(cx, cz, w, d, ry, y0, y1) {
  if (FR) { const c = Math.cos(FR.a), s = Math.sin(FR.a); [cx, cz] = [FR.x + cx * c + cz * s, FR.z - cx * s + cz * c]; ry += FR.a; }
  const c = Math.cos(ry), n = Math.sin(ry), hw = w / 2, hd = d / 2, X = Math.abs(hw * c) + Math.abs(hd * n), Z = Math.abs(hw * n) + Math.abs(hd * c);
  const s = { x0: cx - X, x1: cx + X, z0: cz - Z, z1: cz + Z, y0, y1, on: true, r: { cx, cz, c, s: n, hw, hd } }; solids.push(s); return s;
}
// 움직이는 상자: 목록에 넣지 않고 자리만 다시 잡는다
export function moveBox(s, cx, cz, w, d, ry, y0, y1) { const c = Math.cos(ry), n = Math.sin(ry), hw = w / 2, hd = d / 2, X = Math.abs(hw * c) + Math.abs(hd * n), Z = Math.abs(hw * n) + Math.abs(hd * c); return Object.assign(s, { x0: cx - X, x1: cx + X, z0: cz - Z, z1: cz + Z, y0, y1, r: { cx, cz, c, s: n, hw, hd } }); }
export function toBox(s, x, z) { const r = s.r, a = x - r.cx, b = z - r.cz; return [a * r.c - b * r.s, a * r.s + b * r.c]; } // 세계 → 상자
export function inBox(s, x, z, m) { if (x <= s.x0 - m || x >= s.x1 + m || z <= s.z0 - m || z >= s.z1 + m) return false; if (!s.r) return true; const [u, v] = toBox(s, x, z); return Math.abs(u) < s.r.hw + m && Math.abs(v) < s.r.hd + m; }

const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), M4 = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
// 늘어나는 숫자 통: 보통 배열보다 메모리를 절반쯤 쓴다
class Nums { constructor(T) { this.a = new T(256); this.length = 0; } push(...v) { const n = this.length + v.length; if (n > this.a.length) { const b = new this.a.constructor(Math.max(n, this.a.length * 2)); b.set(this.a); this.a = b; } this.a.set(v, this.length); this.length = n; } done() { return this.a.slice(0, this.length); } }
const drop = function () { this.array = null; }; // 그래픽으로 올린 뒤에는 원본을 버린다
export const prims = []; // 조각 목록: 재질, 그림 자료 속 구간, 바깥 상자. 누른 자리의 조각을 찾을 때 쓴다 (loose.js)
export class Builder {
  constructor(name, log = false) { this.name = name; this.b = {}; this.log = log ? [] : null; this.mute = this.fix = 0; }
  mark(k, o, i0) { const seg = this.seg; this.seg = null; if (!this.log || this.mute) return; const B = this.b[k], a = B.p.a, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = o * 3; i < B.p.length; i += 3) for (let j = 0; j < 3; j++) { const v = a[i + j]; if (v < b[j]) b[j] = v; if (v > b[j + 3]) b[j + 3] = v; } this.log.push({ k, i0, n: B.i.length - i0, b, seg, fix: this.fix > 0, m: null }); }
  buf(k) { return this.b[k] ||= { p: new Nums(Float32Array), n: new Nums(Float32Array), u: new Nums(Float32Array), i: new Nums(Uint32Array) }; }
  quad(k, a, b, c, d, uv) { // 반시계 방향 네 점
    [a, b, c, d] = [a, b, c, d].map(q => [cutAt('x', q[0]), cutAt('y', q[1]), cutAt('z', q[2])]);
    const B = this.buf(k), o = B.p.length / 3, i0 = B.i.length;
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    B.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) B.n.push(nx, ny, nz);
    if (uv) B.u.push(...uv); else { const [s, t] = uvs(k); for (const q of [a, b, c, d]) Math.abs(ny) > .7 ? B.u.push(q[0] / s, -q[2] / t) : Math.abs(nx) > Math.abs(nz) ? B.u.push(-Math.sign(nx) * q[2] / s, q[1] / t) : B.u.push(Math.sign(nz) * q[0] / s, q[1] / t); }
    B.i.push(o, o + 1, o + 2, o, o + 2, o + 3); this.mark(k, o, i0); return this;
  }
  // 축 정렬 상자 (기본: 충돌 있음)
  box(k, x0, y0, z0, x1, y1, z1, col = true) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
    if (col) solid(x0, y0, z0, x1, y1, z1);
    const e = grow(k); x0 -= e; y0 -= e; z0 -= e; x1 += e; y1 += e; z1 += e; const Q0 = this.buf(k), o0 = Q0.p.length / 3, i0 = Q0.i.length; this.mute++;
    this.quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]).quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
      .quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]).quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
      .quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]).quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); this.mute--; this.mark(k, o0, i0); return this;
  }
  geo(k, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sc = null, raw = false) {
    if (!raw) { x = cutAt('x', x); y = cutAt('y', y); z = cutAt('z', z); }
    const B = this.buf(k), o = B.p.length / 3, i0 = B.i.length, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv;
    M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), sc ? V.set(...sc).clone() : S1); N3.getNormalMatrix(M4);
    for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i).applyMatrix4(M4); B.p.push(V.x, V.y, V.z); V.fromBufferAttribute(na, i).applyMatrix3(N3).normalize(); B.n.push(V.x, V.y, V.z); B.u.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); }
    if (g.index) for (const i of g.index.array) B.i.push(o + i); else for (let i = 0; i < pa.count; i++) B.i.push(o + i);
    this.mark(k, o, i0); return this;
  }
  // 회전 가능한 상자 (중심 기준, 충돌 없음)
  obox(k, cx, cy, cz, w, h, d, ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d), [s, t] = uvs(k);
    if (s !== 1 || t !== 1) { const u = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const q = dims[i >> 2]; u.setXY(i, u.getX(i) * q[0] / s, u.getY(i) * q[1] / t); } }
    return this.geo(k, g, cx, cy, cz, ry, rx, rz);
  }
  // 모서리가 둥근 상자 (쿠션, 손잡이)
  pad(k, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, r = .05) {
    const n = 4, g = new THREE.BoxGeometry(w, h, d, n * 2 + 1, n * 2 + 1, n * 2 + 1), p = g.attributes.position, q = g.attributes.normal, H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
    const put = (v, a) => { const i = Math.round((v / (2 * H[a]) + .5) * (2 * n + 1)), e = H[a] - r; return i <= n ? [-e, -Math.tan(Math.PI / 4 * (1 - i / n))] : [e, Math.tan(Math.PI / 4 * ((i - n - 1) / n))]; };
    for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i)].map(put), o = c.map(t => t[1]), l = Math.hypot(...o) || 1; p.setXYZ(i, ...c.map((t, a) => t[0] + o[a] / l * r)); q.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); } return k ? this.geo(k, g, x, y, z, ry, rx, rz) : g;
  }
  cyl(k, x, y, z, r0, r1, h, seg = 16, open = false) { return this.geo(k, new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), x, y + h / 2, z); }
  ball(k, x, y, z, rx, ry = rx, rz = rx, seg = 12) { return this.geo(k, new THREE.SphereGeometry(1, seg, Math.ceil(seg * .7)), x, y, z, 0, 0, 0, [rx, ry, rz]); }
  // 구겨진 자루/이불 느낌
  lump(k, x, y, z, rx, ry, rz, seed = 1, seg = 14, amp = .16) {
    const g = new THREE.SphereGeometry(1, seg, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const f = 1 + amp * (Math.sin(V.x * 5 + seed) * Math.cos(V.z * 6 + seed * 2) + .5 * Math.sin(V.y * 11 + V.x * 9 + seed)); p.setXYZ(i, V.x * f, Math.max(V.y * f, -.7), V.z * f); } g.computeVertexNormals(); return this.geo(k, g, x, y, z, seed, 0, 0, [rx, ry, rz]);
  }
  tube(k, a, b, r0, r1 = r0, seg = 6) {
    [a, b] = [a, b].map(q => [cutAt('x', q[0]), cutAt('y', q[1]), cutAt('z', q[2])]);
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L))); this.seg = [a, b, Math.max(r0, r1)];
    return this.geo(k, g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0, 0, 0, null, true);
  }
  path(k, pts, r, seg = 6) { for (let i = 1; i < pts.length; i++) this.tube(k, pts[i - 1], pts[i], r, r, seg); return this; }
  ring(k, x, y, z, R, r, ry = 0, rx = 0, seg = 24) { return this.geo(k, new THREE.TorusGeometry(R, r, 6, seg), x, y, z, ry, rx); }
  lathe(k, prof, x, y, z, s = 1, seg = 20) { return this.geo(k, new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg), x, y, z, 0, 0, 0, [s, s, s]); }
  // 사진 재질 한 장: dir = n/s/e/w (바라보는 방향)
  pic(name, cx, cy, cz, w, h, dir) { const o = .0035; cx += dir === 'e' ? o : dir === 'w' ? -o : 0; cz += dir === 's' ? o : dir === 'n' ? -o : 0; return this.geo('@' + name, new THREE.PlaneGeometry(w, h), cx, cy, cz, { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 }[dir]); }
  // (z,y) 다각형을 x방향으로 밀어낸 덩어리
  extrudeX(k, x0, x1, pts) {
    x0 = cutAt('x', x0); x1 = cutAt('x', x1); pts = pts.map(q => [cutAt('z', q[0]), cutAt('y', q[1])]);
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); // shape x=z, y=y, depth→x
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i); p.setXYZ(i, x0 + c, b, a); }
    const id = g.index; if (id) for (let i = 0; i < id.count; i += 3) { const t = id.getX(i); id.setX(i, id.getX(i + 1)); id.setX(i + 1, t); } else for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a); }
    g.computeVertexNormals(); return this.geo(k, g, 0, 0, 0, 0, 0, 0, null, true);
  }
  // 구멍 뚫린 벽. axis 'x' = x방향으로 긴 벽(z가 고정). holes: [a,b,y0,y1]
  wall(k, axis, c0, c1, a0, a1, y0, y1, holes = []) { this.fix++; // 조각이 맞닿는 곳의 숨은 옆면은 그리지 않는다 (이음매로 새어 보인다)
    const e = grow(k), A = c0 - e, D = c1 + e, x = axis === 'x', P = (a, y, c) => x ? [a, y, c] : [c, y, a], q = (a, b, c, d) => x ? this.quad(k, a, b, c, d) : this.quad(k, d, c, b, a);
    const put = (a, b, p, t, l) => { if (b - a < .001 || t - p < .001) return; if (x) solid(a, p, c0, b, t, c1); else solid(c0, p, a, c1, t, b); const o = l ? .002 : 0; a -= o; b += o;
      q(P(a, p, D), P(b, p, D), P(b, t, D), P(a, t, D)); q(P(b, p, A), P(a, p, A), P(a, t, A), P(b, t, A)); q(P(a, p, A), P(b, p, A), P(b, p, D), P(a, p, D)); q(P(a, t, D), P(b, t, D), P(b, t, A), P(a, t, A)); };
    const end = (a, s, p, t) => { if (t - p > .001) s > 0 ? q(P(a, p, D), P(a, p, A), P(a, t, A), P(a, t, D)) : q(P(a, p, A), P(a, p, D), P(a, t, D), P(a, t, A)); };
    let c = a0 - e; end(c, -1, y0, y1); end(a1 + e, 1, y0, y1);
    for (const h of [...holes].sort((p, q) => p[0] - q[0])) { const [a, b, p, t] = h; put(c, a, y0, y1); put(a, b, y0, p, 1); put(a, b, t, y1, 1); for (const [u, s] of [[a, 1], [b, -1]]) end(u, s, Math.max(y0, p), Math.min(y1, t)); c = b; } put(c, a1 + e, y0, y1); this.fix--; return this;
  }
  // 미닫이창: axis 'x'/'z'
  win(axis, c, a0, a1, y0, y1, n = 2, frame = 'white', glass = 'glass', d = .08) {
    const bx = (k, a, b, p, q, t, col) => axis === 'x' ? this.box(k, a, p, c - t, b, q, c + t, col) : this.box(k, c - t, p, a, c + t, q, b, col), f = .055;
    bx(frame, a0, a1, y0, y0 + f, d, false); bx(frame, a0, a1, y1 - f, y1, d, false); for (const [p, q] of [[a0, a0 + f], [a1 - f, a1]]) bx(frame, p, q, y0 + .01, y1 - .01, d * .96, false);
    for (let i = 1; i < n; i++) { const m = a0 + (a1 - a0) * i / n; bx(frame, m - f * .7, m + f * .7, y0 + .01, y1 - .01, d * .7, false); }
    bx(glass, a0 + f, a1 - f, y0 + f, y1 - f, .008, true); return this;
  }
  // 원호 벽
  arc(k, cx, cz, r0, r1, a0, a1, y0, y1, seg = 14, col = true) { this.fix++;
    let len = 0; for (let i = 0; i < seg; i++) {
      const p = a0 + (a1 - a0) * i / seg, q = a0 + (a1 - a0) * (i + 1) / seg, c = [Math.cos(p), Math.cos(q)], s = [Math.sin(p), Math.sin(q)], [us, vs] = uvs(k);
      const A = r => [[cx + r * c[0], cz + r * s[0]], [cx + r * c[1], cz + r * s[1]]], [o0, o1] = A(r1), [i0, i1] = A(r0), l2 = len + r1 * Math.abs(q - p);
      const U = [len / us, l2 / us, y0 / vs, y1 / vs];
      this.quad(k, [o1[0], y0, o1[1]], [o0[0], y0, o0[1]], [o0[0], y1, o0[1]], [o1[0], y1, o1[1]], [-U[1], U[2], -U[0], U[2], -U[0], U[3], -U[1], U[3]]);
      if (r0 > .01) this.quad(k, [i0[0], y0, i0[1]], [i1[0], y0, i1[1]], [i1[0], y1, i1[1]], [i0[0], y1, i0[1]], [U[0], U[2], U[1], U[2], U[1], U[3], U[0], U[3]]);
      this.quad(k, [i0[0], y1, i0[1]], [i1[0], y1, i1[1]], [o1[0], y1, o1[1]], [o0[0], y1, o0[1]]).quad(k, [o0[0], y0, o0[1]], [o1[0], y0, o1[1]], [i1[0], y0, i1[1]], [i0[0], y0, i0[1]]);
      if (col) solid(Math.min(o0[0], o1[0], i0[0], i1[0]), y0, Math.min(o0[1], o1[1], i0[1], i1[1]), Math.max(o0[0], o1[0], i0[0], i1[0]), y1, Math.max(o0[1], o1[1], i0[1], i1[1]));
      len = l2;
    } this.fix--; return this;
  }
  build(parent, { cast = true, receive = true } = {}) {
    const G = new THREE.Group(); G.name = this.name;
    for (const k in this.b) {
      const B = this.b[k], g = new THREE.BufferGeometry(); for (const [n, q, z] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.u, 2]]) g.setAttribute(n, new THREE.BufferAttribute(q.done(), z));
      g.setIndex(new THREE.BufferAttribute(B.p.length < 196605 ? new Uint16Array(B.i.a.subarray(0, B.i.length)) : B.i.done(), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); for (const q of [g.index, ...Object.values(g.attributes)]) q.onUpload(drop); this.b[k] = null;
      const m = new THREE.Mesh(g, mat(k)); m.castShadow = cast && !['glass', 'frost'].includes(k); m.receiveShadow = receive; if (k === 'glass') m.renderOrder = 5; G.add(m); if (this.log) for (const p of this.log) if (p.k === k) p.m = m;
    }
    if (this.log) { for (const p of this.log) prims.push(p); this.log = null; }
    this.b = {}; parent.add(G); return G;
  }
}

// 나무 가지가 들어가면 안 되는 상자 (집 지붕·옥상·계단). 가지는 그 앞에서 끊는다
export const KEEP = [];
const kept = q => KEEP.some(b => q.x > b[0] && q.x < b[3] && q.y > b[1] && q.y < b[4] && q.z > b[2] && q.z < b[5]);
// 잎 없는 겨울나무
export function tree(B, k, x, y, z, { h = 4, r = .16, seed = 1, spread = .8, crook = .5, depth = 5, trunk = .4, seg = 6 } = {}) {
  const R = rng(seed); const up = new THREE.Vector3(0, 1, 0);
  const grow = (p, d, len, rad, lv) => {
    const n = lv === 0 ? 3 : 2; let q = p.clone(), dir = d.clone(), rr = rad;
    for (let i = 0; i < n; i++) { dir.add(new THREE.Vector3(R() - .5, (R() - .35) * .6, R() - .5).multiplyScalar(lv ? crook : crook * .25)).normalize(); const e = q.clone().addScaledVector(dir, len / n), r2 = rr * (lv === 0 ? .9 : .82); if (kept(e)) return; B.tube(k, q.toArray(), e.toArray(), rr, r2, lv < 2 ? seg + 2 : lv < 4 ? 5 : 3); q = e; rr = r2; }
    if (lv >= depth) return; const c = lv === 0 ? 4 : R() < .45 ? 3 : 2, a0 = R() * 6.28;
    for (let i = 0; i < c; i++) { const a = a0 + i * 6.283 / c + R() * .7, side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), nd = dir.clone().multiplyScalar(1 - spread * .55).addScaledVector(side, spread * (.6 + R() * .5)).addScaledVector(up, .12).normalize(); grow(q, nd, len * (lv === 0 ? 1.0 : .72 + R() * .16), rr * (.62 + R() * .14), lv + 1); }
  };
  x = cutAt('x', x); y = cutAt('y', y); z = cutAt('z', z); B.mute++; withCut({}, () => grow(new THREE.Vector3(x, y, z), up.clone(), h * trunk, r, 0)); B.mute--;
}
export function shrub(B, k, x, y, z, h, seed, n = 14) { x = cutAt('x', x); y = cutAt('y', y); z = cutAt('z', z); const R = rng(seed), Q0 = B.buf(k), o0 = Q0.p.length / 3, i0 = Q0.i.length; B.mute++; withCut({}, () => { for (let i = 0; i < n; i++) { const a = R() * 6.28, s = h * (.25 + R() * .3), m = [x + Math.cos(a) * s * .5, y + h * .5, z + Math.sin(a) * s * .5], e = [x + Math.cos(a) * s, y + h * (.75 + R() * .3), z + Math.sin(a) * s]; B.tube(k, [x, y, z], m, .013, .01, 4).tube(k, m, e, .01, .004, 3); if (R() < .6) B.tube(k, m, [m[0] + (R() - .5) * .4, m[1] + h * .35, m[2] + (R() - .5) * .4], .007, .003, 3); } }); B.mute--; B.fix++; B.mark(k, o0, i0); B.fix--; }
export function thuja(B, k, x, y, z, h, seed) { // 측백·향나무: 위로 뻗는 납작한 잎 다발 뭉치
  x = cutAt('x', x); y = cutAt('y', y); z = cutAt('z', z); const R = rng(seed), n = Math.round(150 + h * 90), Q0 = B.buf(k), o0 = Q0.p.length / 3, i0 = Q0.i.length; B.mute++; withCut({}, () => B.tube('bark', [x, y, z], [x, y + h * .5, z], .03, .01, 5)); B.mute--;
  for (let i = 0; i < n; i++) { const t = R(), a = R() * 6.283, r = h * .3 * Math.pow(1 - t, .75) * Math.min(1, t * 7 + .45) * (.55 + R() * .5), c = Math.cos(a), s = Math.sin(a), l = h * (.09 + R() * .09), w = l * .32, px = x + c * r, py = y + .05 + t * h * .93, pz = z + s * r, q = a + (R() - .5) * 1.6, cx = -Math.sin(q) * w, cz = Math.cos(q) * w, B2 = B.buf(k), o = B2.p.length / 3; B2.p.push(px - cx, py, pz - cz, px + cx, py, pz + cz, px + c * l * .35, py + l, pz + s * l * .35); for (let j = 0; j < 3; j++) { const v = .6 + R() * .4; B2.n.push(c * v, .75, s * v); } B2.u.push(0, 0, 1, 0, .5, 1); B2.i.push(o, o + 1, o + 2); }
  B.fix++; B.mark(k, o0, i0); B.fix--;
}
