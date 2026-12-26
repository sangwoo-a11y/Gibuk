// 지형·도로·물·마을. data/world.json 은 실제 표고, OpenStreetMap 도로, 위성사진에서 읽은 건물 배치로 만든 값.
// 이 파일은 '지도틀'(+x = 방위 110°, 원점은 대문에서 4.7 m)로 짓고 31° 돌려 집틀(+x = 방위 141°)에 맞춘다.
import { buildCab } from './cab.js';
import { THREE, Builder, solid, solidR, inFrame, rng, tex, mat, tree, thuja } from './kit.js';
import { ORCH, inPoly } from './fields.js';
import { crate } from './home.js';
let W, N, AX, HT;
const ax = u => W.R * (.05 * u + .95 * u ** 3);
export function initWorld(data) { W = data; N = 2 * W.M + 1; AX = new Float64Array(N); for (let i = 0; i < N; i++) AX[i] = ax(i / W.M - 1); HT = W.h.slice(); dig(); if (W.land) { LC = new Uint8Array(W.land[2] ** 2); let i = 0; for (const ch of W.land[4]) { const v = (ch === '~' ? 92 : ch.charCodeAt(0)) - 35, n = v % 12 + 1; LC.fill(v / 12 | 0, i, i + n); i += n; } } }
// 땅 종류(6 m 격자, 위성에서 읽음): 0·6 숲 1 마른 논 2 갈아엎은 밭 3 잎 진 과수원·풀밭 4 푸른 밭 5 모래·맨땅, 격자 밖은 -1
let LC; const landAt = (x, z) => { const [a, b, n, s] = W.land, i = (x - a) / s | 0, j = (z - b) / s | 0; return x < a || z < b || i >= n || j >= n ? -1 : LC[j * n + i]; };
export const wood = (x, z) => { const c = landAt(x, z); return c < 0 ? slope(x, z, 14) > .19 : c % 6 === 0; };
function landTexture() { const n = W.land[2], d = new Uint8Array(n * n * 4), P = [[100, 96, 68], [166, 144, 102], [112, 92, 66], [112, 104, 74], [88, 100, 62], [190, 172, 134], [100, 96, 68]]; for (let i = 0; i < n * n; i++) { d.set(P[LC[i]], i * 4); d[i * 4 + 3] = LC[i] % 6 ? 0 : 255; }
  for (const [x, z, w, e, ry, , t] of W.far) { if (t === 'a') continue; const c = Math.cos(ry), s = Math.sin(ry), S = W.land[3], r = Math.hypot(w, e) / 2 + 6; for (let a = x - r; a < x + r; a += S) for (let b = z - r; b < z + r; b += S) { const i = (a - W.land[0]) / S | 0, j = (b - W.land[1]) / S | 0, X = W.land[0] + (i + .5) * S - x, Z = W.land[1] + (j + .5) * S - z; if (i < 0 || j < 0 || i >= n || j >= n || Math.abs(X * c - Z * s) > w / 2 + 4 || Math.abs(X * s + Z * c) > e / 2 + 4) continue; const k = (j * n + i) * 4; d[k] = 146; d[k + 1] = 134; d[k + 2] = 110; d[k + 3] = 0; } } // 집 둘레 마당
  const t = new THREE.DataTexture(d, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
// 못과 저수지: 물 높이를 물가 높이의 가운데 값으로 잡고 바닥은 그 아래로, 물가는 그 위로 고른다 (둑 아래 내리막은 그대로)
const LEVEL = new Map(), DAMS = [-672, 1930, -551, 1955, -389, 1997];
export const pondLevel = n => LEVEL.get(W.water.find(w => w[1] === n)).y;
function polyDist(c, x, z, open) { let d = 1e9; for (let i = 0; i < c.length - (open ? 2 : 0); i += 2) { const j = (i + 2) % c.length, ux = c[j] - c[i], uz = c[j + 1] - c[i + 1], t = Math.max(0, Math.min(1, ((x - c[i]) * ux + (z - c[i + 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - c[i] - ux * t, z - c[i + 1] - uz * t)); } return d; }
function inside(c, x, z) { let k = false; for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) if ((c[i + 1] > z) !== (c[j + 1] > z) && x < (c[j] - c[i]) * (z - c[i + 1]) / (c[j + 1] - c[i + 1]) + c[i]) k = !k; return k; }
function dig() {
  for (const w of W.water) { if (!w[0]) continue; const c = w[2], h = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < c.length; i += 2) { h.push(Hm(c[i], c[i + 1])); x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); z0 = Math.min(z0, c[i + 1]); z1 = Math.max(z1, c[i + 1]); } h.sort((a, b) => a - b); LEVEL.set(w, { y: h[h.length >> 1] - .1, x0, x1, z0, z1 }); }
  for (const [w, L] of LEVEL) for (let j = 0; j < N; j++) { const z = AX[j], e = Math.max(20, (AX[Math.min(N - 1, j + 1)] - z) * 1.05); if (z < L.z0 - e || z > L.z1 + e) continue; for (let i = 0; i < N; i++) { const x = AX[i]; if (x < L.x0 - e || x > L.x1 + e) continue; const k = j * N + i; if (inside(w[2], x, z)) HT[k] = Math.min(HT[k], L.y * 10 - 5); else if (polyDist(w[2], x, z) < e && !(w[1] === '은천저수지' && polyDist(DAMS, x, z, true) < 90 && z > 1930)) HT[k] = Math.max(HT[k], L.y * 10 + 3); } }
}
const wet = (x, z) => inWater(...toHome(x, z), -1e9);
export function inWater(x, z, y) { const [a, b] = toMap(x, z); for (const [w, L] of LEVEL) if (a > L.x0 && a < L.x1 && b > L.z0 && b < L.z1 && y < L.y + .6 && inside(w[2], a, b)) return true; return false; }
const homeList = L => L.map(([k, n, c]) => { const o = []; for (let i = 0; i < c.length; i += 2) o.push(...toHome(c[i], c[i + 1])); return [k, n, o]; });
export const roads = () => homeList(W.roads), water = () => homeList(W.water);
export function worldGroup(scene) { const g = new THREE.Group(); g.rotation.y = FRAME.a; g.position.set(FRAME.x, 0, FRAME.z); scene.add(g); return g; }
export const mapFrame = fn => inFrame(FRAME, fn);
function cell(v) { let a = 0, b = N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (AX[m] <= v) a = m; else b = m; } return a; }
export const H = (x, z) => Hm(...toMap(x, z)); // 집틀 좌표의 땅 높이
export function Hm(x, z) { // 화면의 삼각형과 똑같이 보간
  const i = cell(x), j = cell(z), s = (x - AX[i]) / (AX[i + 1] - AX[i]), t = (z - AX[j]) / (AX[j + 1] - AX[j]);
  const a = HT[j * N + i], b = HT[j * N + i + 1], c = HT[(j + 1) * N + i], d = HT[(j + 1) * N + i + 1];
  return (s + t <= 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t)) / 10;
}
const FRAME = { a: 31 * Math.PI / 180, x: 4.695, z: -.301 }, FC = Math.cos(FRAME.a), FS = Math.sin(FRAME.a);
export const toHome = (x, z) => [FRAME.x + x * FC + z * FS, FRAME.z - x * FS + z * FC];
export const toMap = (x, z) => { x -= FRAME.x; z -= FRAME.z; return [x * FC - z * FS, x * FS + z * FC]; };
const slope = (x, z, e = 12) => Math.hypot(Hm(x + e, z) - Hm(x - e, z), Hm(x, z + e) - Hm(x, z - e)) / (2 * e);
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildTerrain(scene) {
  const p = new Float32Array(N * N * 3), f = new Float32Array(N * N), id = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    p[k * 3] = AX[i]; p[k * 3 + 1] = HT[k] / 10; p[k * 3 + 2] = AX[j];
    const e = Math.max(14, Math.abs(AX[i]) * .02, Math.abs(AX[j]) * .02); f[k] = sm(.13, .24, slope(AX[i], AX[j], e));
  }
  let q = 0; for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; id.set([a, a + N, a + 1, a + 1, a + N, a + N + 1], q); q += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('forest', new THREE.BufferAttribute(f, 1)); g.setIndex(new THREE.BufferAttribute(id, 1)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 6 });
  m.onBeforeCompile = s => {
    s.uniforms.tS = { value: tex('stubble', true) }; s.uniforms.tL = { value: tex('litter', true) }; s.uniforms.tF = { value: tex(matchMedia('(pointer: coarse)').matches ? 'field_m' : 'field') }; s.uniforms.tC = { value: landTexture() }; s.uniforms.uC = { value: new THREE.Vector3(W.land[0], W.land[1], W.land[2] * W.land[3]) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float forest; varying float vF; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=forest; vW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tS,tL,tF,tC; uniform vec3 uC; varying float vF; varying vec3 vW;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `
vec2 w=vW.xz; float dist=length(vViewPosition);
vec3 st=texture2D(tS,w/3.).rgb, li=texture2D(tL,w/2.6).rgb;
vec2 pw=w+vec2(vn(w/70.)*16.,vn(w/60.+9.)*14.); vec2 c=pw/vec2(47.,29.); c.x+=floor(c.y)*.37; vec2 ci=floor(c),cf=fract(c); float r=h1(ci);
vec3 dS=clamp(st/max(texture2D(tS,w/3.,12.).rgb,vec3(.04)),.25,2.2), dL=clamp(li/max(texture2D(tL,w/2.6,12.).rgb,vec3(.04)),.25,2.2); float r2=h1(ci+3.);
vec3 fld = r<.62 ? dS*mix(vec3(.36,.262,.13),vec3(.29,.222,.11),r2) : r<.8 ? dL*vec3(.15,.112,.066)*(.8+.3*smoothstep(-.2,.6,sin(pw.x*2.6))) : r<.9 ? dL*mix(vec3(.17,.135,.08),vec3(.09,.12,.045),r2)*(.75+.35*smoothstep(-.3,.5,sin(pw.x*1.6))) : dL*vec3(.2,.17,.085);
fld*=.86+.24*vn(w/14.);
vec2 ed=min(cf,1.-cf)*vec2(47.,29.); float lev=1.-smoothstep(.35,.9,min(ed.x,ed.y)); fld=mix(fld,dL*vec3(.24,.2,.1),lev*.7);
vec2 lu=(w-uC.xy)/uC.z; vec4 lc=texture2D(tC,lu+(vec2(vn(w/5.),vn(w/5.+7.))-.5)*.0011); float li0=smoothstep(0.,.02,min(min(lu.x,lu.y),min(1.-lu.x,1.-lu.y)));
vec2 pc=w/vec2(19.,96.)+vec2(vn(w/80.)*.25,0.); float pr=h1(floor(pc)), pe=min(fract(pc.x),1.-fract(pc.x))*19.;
vec3 lf=lc.rgb*mix(dL,dS,.55)*(.84+.3*pr)*(.9+.16*vn(w/14.))*(1.-.1*smoothstep(.1,.8,sin(w.x*3.1))*(1.-smoothstep(40.,140.,dist))); lf*=1.-.3*(1.-smoothstep(.3,1.1,pe));
fld=mix(fld,lf,li0); float vf=mix(vF,lc.a,li0);
float n=vn(w/9.)*.6+vn(w/31.)*.4, n2=vn(w/3.3);
vec3 oak=mix(vec3(.13,.095,.07),vec3(.225,.165,.12),n2); vec3 pine=mix(vec3(.03,.045,.025),vec3(.065,.08,.04),n2);
vec3 fo=mix(oak,pine,smoothstep(.5,.72,n+.16)); fo=mix(mix(li*.8,fo,.45),fo,smoothstep(25.,160.,dist));
vec3 col=mix(fld,fo,smoothstep(.3,.7,vf+(n-.5)*.4));
float bx=max(abs(w.x),abs(w.y)); if(bx<310.){ vec3 sp=texture2D(tF,vec2(w.x+310.,310.-w.y)/620.).rgb; float gs=smoothstep(.02,.14,sp.g-sp.b*.9-.02);
  vec3 ds=st/max(texture2D(tS,w/3.,12.).rgb,vec3(.04)), dl=li/max(texture2D(tL,w/2.6,12.).rgb,vec3(.04)); vec3 dt=mix(dl,ds,gs); dt=mix(vec3(1.),clamp(dt,.25,2.2),1.-smoothstep(30.,140.,dist)*.6);
  col=mix(sp*dt*(.88+.24*n),col,smoothstep(285.,309.,bx)); }
diffuseColor.rgb=col;`);
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
}

export function ribbon(pts, w, lift) { // 길을 지형에 붙인 띠
  const P = []; for (let i = 0; i < pts.length - 2; i += 2) { const [x0, z0, x1, z1] = pts.slice(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (Math.abs(x0) + Math.abs(z0) < 700 ? 2.5 : 14))); for (let k = 0; k < n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } P.push(pts.slice(-2));
  const p = [], uv = [], id = []; let d = 0; const M = [-1, -.5, 0, .5, 1];
  P.forEach(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (i) d += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); for (const s of M) { const X = x - tz * s * w / 2, Z = z + tx * s * w / 2; p.push(X, Hm(X, Z) + lift, Z); uv.push(s * w / 8, d / 4); } if (i) for (let k = 0; k < 4; k++) { const o = (i - 1) * 5 + k; id.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } });
  return { p, uv, id };
}
export function merge(list, m, scene) { const p = [], uv = [], id = []; for (const r of list) { const o = p.length / 3; for (const v of r.p) p.push(v); for (const v of r.uv) uv.push(v); for (const v of r.id) id.push(v + o); } if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.receiveShadow = true; scene.add(e); return e; }
export function buildRoads(scene) {
  const A = [], L = [], T = [], Y = [], S = [], G = [];
  const cc = mat('lane').clone(); cc.polygonOffset = true; cc.polygonOffsetFactor = -1; cc.polygonOffsetUnits = -4; const as = mat('asphalt').clone(); Object.assign(as, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const tr = cc.clone(); cc.color.set(0xe9eff6).multiplyScalar(1.45); tr.color.set(0xe6e6e0).multiplyScalar(1.3);
  const WL = [], side = (c, o) => { const q = []; for (let i = 0; i < c.length; i += 2) { const a = Math.max(0, i - 2), b = Math.min(c.length - 2, i + 2), dx = c[b] - c[a], dz = c[b + 1] - c[a + 1], l = Math.hypot(dx, dz) || 1; q.push(c[i] - dz / l * o, c[i + 1] + dx / l * o); } return q; };
  for (const [k, n, c, w, m, line] of W.roads) { (m ? k === 3 ? T : L : A).push(ribbon(c, w, [.07, .055, .045, .035][k])); if (k === 0) Y.push(ribbon(c, .14, .1)); if (k === 0 || line === 2) for (const o of [-1, 1]) WL.push(ribbon(side(c, o * (w / 2 - .35)), .12, .1));
    if (line === 1) for (let i = 0, d = 0; i < c.length - 2; i += 2) { const L = Math.hypot(c[i + 2] - c[i], c[i + 3] - c[i + 1]), P = t => [c[i] + (c[i + 2] - c[i]) * t / L, c[i + 1] + (c[i + 3] - c[i + 1]) * t / L]; for (let t = d; t < L; t += 6) WL.push(ribbon([...P(t), ...P(Math.min(L, t + 3))], .13, .1)); d = (6 - (L - d) % 6) % 6; } }
  merge(T, tr, scene); merge(L, cc, scene); merge(A, as, scene); const ym = new THREE.MeshStandardMaterial({ color: 0xe0b23a, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }); merge(Y, ym, scene); const wl = ym.clone(); wl.color.set(0xe8e6de); merge(WL, wl, scene);
  const wm = new THREE.MeshStandardMaterial({ color: 0x3f5f66, roughness: .12, metalness: .35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: 2 });
  for (const w of W.water) { const [pond, n, c] = w; if (!pond) { const big = c.some((v, i) => !(i % 2) && Math.abs(v + 412) < 60 && Math.abs(c[i + 1] - 96) < 120); S.push(ribbon(c, big ? 9 : n === '농수로' ? 1.4 : 5, .06)); if (n === '농수로') G.push(ribbon(c, 3.4, .03)); continue; } const pts = []; for (let i = 0; i < c.length; i += 2) { pts.push(new THREE.Vector2(c[i], -c[i + 1])); } const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wm); m.position.y = LEVEL.get(w).y; scene.add(m); }
  const bk = mat('bank').clone(); Object.assign(bk, { polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 }); merge(G, bk, scene); merge(S, wm, scene);
}

// ───────── 마을 집들 ─────────
// 길 가장자리까지 거리. 12 m 안쪽만 정확하고 그보다 멀면 큰 값을 준다 (20 m 칸에 가까운 길만 담아 둔다)
let SEG;
export function roadDist(x, z) {
  if (!SEG) { SEG = new Map(); for (const [, , c, w] of W.roads) for (let i = 0; i < c.length - 2; i += 2) if (Math.hypot(c[i], c[i + 1]) < 1500) { const [a, b, e, f] = c.slice(i, i + 4), k = w / 2, m = k + 12, s = [a, b, e, f, k]; for (let p = Math.floor((Math.min(a, e) - m) / 20); p <= (Math.max(a, e) + m) / 20; p++) for (let q = Math.floor((Math.min(b, f) - m) / 20); q <= (Math.max(b, f) + m) / 20; q++) { const h = p * 65536 + q; SEG.has(h) ? SEG.get(h).push(s) : SEG.set(h, [s]); } } }
  let d = 1e9; for (const [a, b, c, e, k] of SEG.get(Math.floor(x / 20) * 65536 + Math.floor(z / 20)) || []) { const ux = c - a, uz = e - b, t = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - a - ux * t, z - b - uz * t) - k); } return d;
}
export function gable(B, k, x, y, z, w, d, h, rise, ry, over = .5, wallK = null) { // 박공지붕
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c], hw = w / 2 + over, hd = d / 2 + over, e = h - rise * over / (d / 2), t = .1;
  B.quad(k, P(-hw, e + t, hd), P(hw, e + t, hd), P(hw, h + rise + t, 0), P(-hw, h + rise + t, 0)).quad(k, P(hw, e + t, -hd), P(-hw, e + t, -hd), P(-hw, h + rise + t, 0), P(hw, h + rise + t, 0));
  B.quad('capWhite', P(-hw, h + rise, 0), P(hw, h + rise, 0), P(hw, e, hd), P(-hw, e, hd)).quad('capWhite', P(hw, h + rise, 0), P(-hw, h + rise, 0), P(-hw, e, -hd), P(hw, e, -hd));
  if (wallK) for (const q of [-1, 1]) { const a = P(q * w / 2, h, -q * -d / 2), b = P(q * w / 2, h, q * -d / 2), o = P(q * w / 2, h + rise, 0); B.quad(wallK, a, b, o, o); }
}
// 건물 자리: 위성에서 읽은 [x, z, 폭, 깊이, 회전, 지붕, 형, 벽높이]
let GRID; const WALLS = [];
const cellK = (x, z) => Math.round(x / 40) * 1009 + Math.round(z / 40);
function inBld(x, z, m = 0, skip = null) {
  if (!GRID) { GRID = new Map(); for (const b of W.near.concat(W.far)) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = cellK(b[0] + i * 40, b[1] + j * 40); (GRID.get(k) || GRID.set(k, []).get(k)).push(b); } }
  for (const b of GRID.get(cellK(x, z)) || []) { if (b === skip) continue; const c = Math.cos(b[4]), s = Math.sin(b[4]), a = x - b[0], e = z - b[1]; if (Math.abs(a * c - e * s) < b[2] / 2 + m && Math.abs(a * s + e * c) < b[3] / 2 + m) return true; } return false;
}
const inLot = (x, z, m = 0) => { const [a, b] = toHome(x, z); return a > -36 - m && a < 1 + m && b > -11 - m && b < 12 + m; }; // 우리 집 터
function building(B, rec, R, full) {
  let [x, z, w, d, ry, roof, t, h] = rec; if (d > w) { [w, d] = [d, w]; ry += Math.PI / 2; }
  if (Math.sin(ry) * .342 + Math.cos(ry) * .94 < 0) ry += Math.PI; // 앞면은 남쪽
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; let y = 1e9, top = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const g = Hm(...P(a * w / 2, b * d / 2)); y = Math.min(y, g); top = Math.max(top, g); }
  const lx = (k, u, y0, v, a, b, e) => { const q = P(u, v); B.obox(k, q[0], y0 + b / 2, q[1], a, b, e, ry); };
  if (t === 'a') { // 비닐하우스·둥근 지붕
    const q = P(0, 0), r = d / 2, k = h / r; B.geo(roof, new THREE.CylinderGeometry(r, r, w, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), q[0], top - .05, q[1], ry, 0, 0, [1, k, 1]); solidR(x, z, w, d, ry, y - 1, top + h * .8); return; }
  if (t === 's') { // 낮은 창고·차양
    const wall = ['greyTin', 'ivory', 'cream', 'capWhite', 'block'][R() * 5 | 0]; lx('conc', 0, y - .5, 0, w + .1, top - y + .6, d + .1); lx(wall, 0, top + .1, 0, w, h, d); const e = P(0, 0); B.obox(roof, e[0], top + h + .22, e[1], w + .5, .1, d + .6, ry, .06);
    lx('grey', w > 4 ? -w * .2 : 0, top + .1, d / 2 + .01, Math.min(1.6, w * .5), Math.min(2, h - .3), .05); solidR(x, z, w, d, ry, y - 1, top + h); return; }
  const barn = w * d > 170 || h > 4, wall = roof === 'capWhite' || t === 'w' ? 'siding' : barn ? ['greyTin', 'capWhite', roof === 'blueRoof' ? 'skyTin' : 'greyTin'][R() * 3 | 0] : ['cream', 'cream', 'cream', 'brick', 'siding', 'orangeWall', 'ivory'][R() * 7 | 0], f = top + .3;
  lx('conc', 0, y - .6, 0, w + .3, f - y + .6, d + .3); lx(wall, 0, f, 0, w, h, d);
  if (t === 'w') for (let e = f + .2; e < f + h; e += .21) lx('capWhite', 0, e, 0, w + .03, .022, d + .03); // 비늘판
  if (t === 'f') { lx('capWhite', 0, f + h, 0, w + .9, .2, d + .9); for (const [u, v, a, b] of [[0, d / 2, w, .15], [0, -d / 2, w, .15], [w / 2, 0, .15, d], [-w / 2, 0, .15, d]]) lx(roof, u, f + h + .2, v, a, .75, b); lx(roof === 'green' ? 'roof' : roof, 0, f + h + .2, 0, w - .2, .04, d - .2); lx('blue', w * .28, f + h + .24, -d * .2, 1.1, 1.1, 1.1); }
  else if (t === 'h') hip4(B, roof, x, f + h, z, w + 1.2, d + 1.2, 2.6, ry);
  else gable(B, roof, x, f, z, w, d, h, barn ? d * .16 : 1.2 + d * .07, ry, .55, wall);
  if (barn) for (let u = -w / 2 + 3; u < w / 2 - 1; u += 6) { lx('grey', u, f, d / 2 + .01, 3.4, Math.min(3.4, h - .5), .06); lx('grey', u, f, -d / 2 - .01, 3.4, Math.min(3.4, h - .5), .06); }
  else for (let fl = 0; fl < (h > 5 ? 2 : 1); fl++) for (const q of [1, -1]) { const e = f + fl * 2.9, D = q * (d / 2 + .02); for (const [u, y0, a, b] of q > 0 ? [[-w * .28, .7, w * .25, 1.4], [w * .28, .8, w * .23, 1.2]] : [[-w * .25, 1.1, 1.3, .9], [w * .2, 1.1, 1.6, .9]]) { lx('white', u, e + y0, D, a, b, .05); lx('darkGlass', u, e + y0 + .06, D * 1.002, a - .12, b - .12, .05); } if (q > 0 && !fl) { lx('grey', 0, e, D, 1.6, 2.2, .05); lx('darkGlass', 0, e + .08, D * 1.002, 1.4, 2.05, .05); } }
  if (!barn) lx('granite', 0, y - .2, d / 2 + .6, 2.4, f - y + .15, 1.2); solidR(x, z, w, d, ry, y - 1, f + h + .4);
  if (!full || barn) return;
  // 담: 다른 건물이나 길과 겹치지 않는 곳에만
  const g = 2.6, wk = roof === 'slate' || roof === 'blackTile' || roof === 'thatch' ? 'stoneWall' : R() < .5 ? 'block' : 'cream', run = (u0, v0, u1, v1) => { const L = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(L / 1.6)); for (let i = 0; i < n; i++) { const a = (i + .5) / n, u = u0 + (u1 - u0) * a, v = v0 + (v1 - v0) * a, q = P(u, v); if (inBld(q[0], q[1], .5) || roadDist(q[0], q[1]) < .45 || inLot(q[0], q[1], .6) || WALLS.some(o => o[2] !== rec && Math.abs(o[0] - q[0]) < 1.5 && Math.abs(o[1] - q[1]) < 1.5)) continue; WALLS.push([q[0], q[1], rec]); const e = Hm(q[0], q[1]), al = u0 === u1; B.obox(wk, q[0], e + .5, q[1], al ? .16 : L / n + .02, 1.6, al ? L / n + .02 : .16, ry).obox('capWhite', q[0], e + 1.34, q[1], al ? .24 : L / n + .02, .08, al ? L / n + .02 : .24, ry); solidR(q[0], q[1], al ? .16 : L / n, al ? L / n : .16, ry, e - .5, e + 1.35); } };
  const X = w / 2 + g, F = d / 2 + 4.6, K = -d / 2 - 1.5; run(-X, K, X, K); run(-X, K, -X, F); run(X, K, X, F); run(-X, F, -1.6, F); run(1.6, F, X, F);
}
function hip4(B, k, x, y, z, w, d, h, ry) { const c = Math.cos(ry), s = Math.sin(ry), P = (u, v, e) => [x + u * c + v * s, y + e, z - u * s + v * c], a = w / 2, b = d / 2, r = Math.max(0, a - b); B.quad(k, P(-a, b, 0), P(a, b, 0), P(r, 0, h), P(-r, 0, h)).quad(k, P(a, -b, 0), P(-a, -b, 0), P(-r, 0, h), P(r, 0, h)).quad(k, P(a, b, 0), P(a, -b, 0), P(r, 0, h), P(r, 0, h)).quad(k, P(-a, -b, 0), P(-a, b, 0), P(-r, 0, h), P(-r, 0, h)).quad('capWhite', P(-a, -b, 0), P(a, -b, 0), P(a, b, 0), P(-a, b, 0)); }
function streamDist(x, z) { let d = 1e9; if (x > -250) return d; for (const [p, , c] of W.water) if (!p) for (let i = 0; i < c.length - 2; i += 2) { const ux = c[i + 2] - c[i], uz = c[i + 3] - c[i + 1], t = Math.max(0, Math.min(1, ((x - c[i]) * ux + (z - c[i + 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - c[i] - ux * t, z - c[i + 1] - uz * t)); } return d; }
export const lots = more => W.near.concat(W.far, more).map(([x, z, w, d, r]) => { const c = Math.cos(r), s = Math.sin(r); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toHome(x + a * w / 2 * c + b * d / 2 * s, z - a * w / 2 * s + b * d / 2 * c)); }); // 지도에 그릴 건물 바닥 모양
export const BRIDGE = [0, 0], HALL = [0, 0], ELD = [0, 0];
export function* buildVillage(g) { // yield 마다 화면이 숨을 돌린다
  const R = rng(333), ch = {}, at = (x, z) => ch[Math.round(x / 260) + ',' + Math.round(z / 260)] ||= new Builder('v');
  const hall = HALLI(); for (let i = 0; i < W.near.length; i++) { const b = W.near[i]; if (i !== hall) building(at(b[0], b[1]), b, R, true); if (i % 8 === 7) yield; }
  for (let i = 0; i < W.far.length; i++) { const b = W.far[i]; building(at(b[0], b[1]), b, R, false); if (i % 60 === 59) yield; }
  for (const k in ch) { ch[k].build(g, { cast: Math.hypot(...k.split(',')) < 1.2 }); delete ch[k]; yield; }
  return W.near.concat(W.far).map(b => toHome(b[0], b[1]));
}
const HALLI = () => W.near.findIndex(b => b[0] === -32 && b[1] === -107);
// 담 너머 바로 이웃: 사진에 보이는 것들. 집틀 좌표
export function buildNear(scene) {
  const B = new Builder('near'), PI = Math.PI, R = rng(6);
  B.box('yard', -.1, -.2, -2.9, 2.6, .035, 3.0, false); // 대문 앞 콘크리트
  const edge = z => z > -11 ? 1.7 + (-2 - z) * .33 : 4.6 + (-11 - z) * .62; // 앞길이 비스듬히 지나는 밭 가장자리
  for (let i = 0; i < 10; i++) { const z = -7.6 - i * 1.25, x1 = Math.min(7, edge(z)) - .3, x0 = -5.6; B.obox('soil', (x0 + x1) / 2, .08, z, x1 - x0, .16, .62); for (let k = 0; k < 26; k++) { const x = x0 + .3 + R() * (x1 - x0 - .6), q = z + (R() - .5) * .3; if (i % 2) B.tube('crop', [x, .15, q], [x + (R() - .5) * .14, .5 + R() * .2, q + (R() - .5) * .14], .012, .003, 3); else if (k < 9) B.ball(k % 3 ? 'crop' : 'thuja', x, .22, q, .16, .1, .16, 6); } }
  for (let i = 0; i < 6; i++) { const z = -4 - i * 1.15; thuja(B, i % 3 ? 'thujaY' : 'thuja', edge(z) - 1.1, 0, z, 1 + R() * .5, i + 60); } B.cyl('red', .9, .05, -5.4, .22, .28, .4, 16);
  tree(B, 'barkDark', 3.2, 0, -21, { h: 6.6, r: .24, seed: 91, spread: .95, crook: .65, depth: 6, trunk: .33 }); solid(2.9, 0, -21.3, 3.5, 3, -20.7);
  for (let i = 0; i < 4; i++) thuja(B, 'thuja', .55, 0, 4 + i * 1.3, .8 + R() * .4, i + 80);
  // 북쪽: 파란 골함석 헛간, 컨테이너, 큰 파란 호퍼, 고물 마당
  B.box('blueTin', -12.2, 0, -16.7, -7.2, 2.7, -9.7); gable(B, 'greyTin', -9.7, 0, -13.2, 7, 5, 2.7, .7, PI / 2, .3, 'blueTin'); for (let z = -16.6; z < -9.7; z += .28) B.box('blueTin', -7.2, .05, z, -7.14, 2.65, z + .1, false); B.box('greyTin', -11, 0, -9.7, -8.6, 2.3, -9.64, false);
  B.box('greyTin', -22, 0, -15.4, -13, 2.6, -12.2).box('ivory', -30, 0, -14.8, -23.5, 2.6, -12); B.quad('greenTin', [-22, 2.3, -10.4], [-13, 2.3, -10.4], [-13, 2.75, -12.3], [-22, 2.75, -12.3]).quad('greyTin', [-30, 2.35, -10.6], [-23.5, 2.35, -10.6], [-23.5, 2.75, -12.1], [-30, 2.75, -12.1]);
  B.cyl('blueTin', -19, 0, -19, 2.0, 2.0, 2.3, 28).geo('blueTin', new THREE.CylinderGeometry(.72, 2.0, 2.9, 28), -19, 3.75, -19).ring('blueRoof', -19, 2.3, -19, 2.0, .05, 0, Math.PI / 2).geo('black', new THREE.CylinderGeometry(.95, .8, .28, 24), -19, 5.35, -19, .16, 0, .2); for (let i = 0; i < 9; i++) { const a = i * Math.PI / 4.5; B.tube('skyTin', [-19 + Math.cos(a) * 2.02, 2.3, -19 + Math.sin(a) * 2.02], [-19 + Math.cos(a) * .75, 5.2, -19 + Math.sin(a) * .75], .02, .02, 4); } solid(-21, 0, -21, -17, 5, -17); // 파란 원뿔 통 (검은 뚜껑)
  for (let i = 0; i < 130; i++) { const k = ['rust', 'steel', 'blueTin', 'greyTin', 'woodRed', 'stone', 'ivory'][i % 7], x = -38 + R() * 20, z = -27 + R() * 11; if (inBld(...toMap(x, z), .5) || Math.hypot(x + 19, z + 19) < 2.4) continue; const a = .3 + R() * 1.5; B.obox(k, x, .15 + R() * .8, z, a, .05 + R() * .5, .2 + R() * .9, R() * 3, R() - .5, R() - .5); solid(x - .3, 0, z - .3, x + .3, .7, z + .3); }
  B.box('yard', -12.5, -.2, 13, -2.2, .03, 16.4, false);
  B.box('capWhite', -41, -.2, -29, -17.2, 0.02, -15.5, false);
  // 남쪽 흰 집 옆 초록 골함석 달개
  B.box('greenTin', -34, 0, 12.3, -29.9, 2.7, 16.5).quad('greenTin', [-34.2, 2.72, 16.7], [-29.7, 2.72, 16.7], [-29.7, 2.95, 12.1], [-34.2, 2.95, 12.1]); for (let x = -34; x < -29.9; x += .3) B.box('greenTin', x, .05, 12.24, x + .1, 2.65, 12.3, false);
  // 서쪽 논의 흰 곤포
  for (const [x, z] of [[-52, 8], [-53.6, 8.3], [-55.2, 8], [-52.8, 9.6], [-54.4, 9.7], [-61, -9], [-62.6, -8.7], [-48, 24], [-66, 16], [-67.5, 16.4]]) { const y = H(x, z); B.cyl('bale', x, y, z, .72, .72, 1.25, 20); solid(x - .6, y, z - .6, x + .6, y + 1.25, z + .6); }
  B.build(scene);
}
// 큰 시설. 지도틀 좌표
export function buildFacilities(g) {
  const B = new Builder('fac'), PI = Math.PI, R = rng(16);
  const facade = (x, y, z, w, d, fl) => { for (const q of [-1, 1]) for (let f = 0; f < fl; f++) for (let u = -w / 2 + 1.7; u < w / 2 - 1; u += 2.9) { const Z = z + q * (d / 2 + .03); B.obox('white', x + u, y + 1.75 + f * 3.3, Z, 2.0, 1.6, .06).obox('darkGlass', x + u, y + 1.75 + f * 3.3, Z, 1.8, 1.4, .1); } };
  // 북동 이웃 갈색 2층집: 초록 옥상, 태양광 차양, 흰 난간
  { const x = 19, z = -25, a = -.07, y = Hm(x, z), c = Math.cos(a), s = Math.sin(a), q = (k, u, y0, v, w, h, d, rx = 0, rz = 0) => B.obox(k, x + u * c + v * s, y + y0 + h / 2, z - u * s + v * c, w, h, d, a, rx, rz);
    q('conc', 0, -.4, 0, 14.4, 1.2, 9.6); q('brick', -4.6, .8, 0, 4.4, 6.5, 8.8); q('cream', 2.2, .8, -.3, 9.2, 6.5, 8.2); q('brownSide', -6.83, .85, -.1, .08, 6.4, 8.9); q('brownSide', 0, .85, -4.45, 13.7, 6.4, .06); q('capWhite', 0, 7.3, .1, 14.4, .3, 9.8); q('green', 0, 7.6, 0, 13.8, .05, 9); for (const [u, v, w, d] of [[0, 4.8, 14.4, .15], [0, -4.6, 14.4, .15], [7.1, .1, .15, 9.5], [-7.1, .1, .15, 9.5]]) q('capWhite', u, 7.6, v, w, .8, d);
    q('capWhite', 2.2, 3.95, 4.3, 9.4, .25, 1.6); q('glass', 2.2, 4.9, 4.95, 9.1, 2.1, .04); q('white', 2.2, 4.2, 4.95, 9.2, .72, .08); q('white', 2.2, 6.95, 4.95, 9.2, .3, .1); for (let u = -2.4; u < 7; u += 1.15) q('white', u, 4.9, 4.95, .07, 2.1, .1); q('darkGlass', 2.2, 4.4, 3.84, 8.4, 2.4, .04); // 2층 유리 베란다
    for (const [u, y0, w, h, v] of [[-4.6, 1.7, 2.4, 1.5, 4.42], [-4.6, 5.0, 2.2, 1.4, 4.42], [.2, 1.6, 2.6, 1.6, 3.83], [4.6, .85, 2.6, 2.3, 3.83], [-4.6, 1.7, 2, 1.3, -4.42], [1, 5, 2, 1.3, -4.42], [4.5, 1.7, 2, 1.3, -4.42]]) { q('white', u, y0, v, w + .16, h + .16, .06); q('darkGlass', u, y0 + .08, v * 1.004, w, h, .06); }
    q('blueRoof', 1.2, 3.3, 6.1, 9.6, .08, 2.6, .12); for (const u of [-3.4, 1.2, 5.8]) q('steel', u, 0, 7.2, .08, 3.2, .08); q('grey', 3, 7.6, -2, 2.6, 1.6, 2.4); solidR(x, z, 14, 9.2, a, y - 1, y + 8.4); }
  B.box('woodRed', 24.6, -.3, -30.4, 34.8, .1, -21, false).box('conc', 18, -.3, -20.8, 35.4, .07, -15.6, false); { const y = Hm(28, -25); for (const [a, b] of [[25.4, -29], [33.6, -29], [25.4, -22.5], [33.6, -22.5]]) { B.cyl('steel', a, y, b, .08, .08, b < -25 ? 4 : 2.8, 8); solid(a - .1, y, b - .1, a + .1, y + 3, b + .1); } for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) B.obox('navy', 25.6 + i * 1.75, y + 3.98 - j * .32, -28.8 + j * 2.0, 1.68, .05, 1.95, 0, .155); }
  for (let x = 18.4; x < 35; x += .32) if (Math.abs(x - 27) > 2.2) B.box('white', x, .05, -16, x + .12, 1.05, -15.95, false); B.box('white', 18.4, .4, -15.96, 24.8, .48, -15.9, false).box('white', 29.2, .4, -15.96, 35, .48, -15.9, false); solid(18.4, 0, -16.05, 24.8, 1, -15.9); solid(29.2, 0, -16.05, 35, 1, -15.9);
  // 풋살장: 초록 인조잔디와 그물 기둥
  { const x = -61, z = -78, y = Hm(x, z); B.box('crop', x - 11, y - .5, z - 8.4, x + 11, y + .09, z + 8.4); for (const [a, b, c, d] of [[-10.3, -7.7, 10.3, -7.6], [-10.3, 7.6, 10.3, 7.7], [-10.3, -7.7, -10.2, 7.7], [10.2, -7.7, 10.3, 7.7], [-.05, -7.7, .05, 7.7]]) B.box('white', x + a, y + .09, z + b, x + c, y + .1, z + d, false); for (const a of [-11.2, 0, 11.2]) for (const b of [-8.6, 8.6]) B.cyl('grey', x + a, y, z + b, .07, .06, 5, 10); for (const b of [-8.6, 8.6]) for (const h of [2.5, 5]) B.tube('grey', [x - 11.2, y + h, z + b], [x + 11.2, y + h, z + b], .025); for (const a of [-11.2, 11.2]) { for (const h of [2.5, 5]) B.tube('grey', [x + a, y + h, z - 8.6], [x + a, y + h, z + 8.6], .025); B.ring('white', x + a * .9, y + 1, z, .02, .02, 0).box('white', x + a * .9 - .04, y + .1, z - 1.6, x + a * .9 + .04, y + 2.1, z - 1.52, false).box('white', x + a * .9 - .04, y + .1, z + 1.52, x + a * .9 + .04, y + 2.1, z + 1.6, false).box('white', x + a * .9 - .04, y + 2.05, z - 1.6, x + a * .9 + .04, y + 2.13, z + 1.6, false); } }
  // 마을회관: 베이지 2층, 초록 옥상
  { const x = -32, z = -107, y = Hm(x, z); B.box('orangeWall', x - 6, y - 1, z - 4.5, x + 6, y + 6.9, z + 4.5).box('capWhite', x - 6.3, y + 6.9, z - 4.8, x + 6.3, y + 7.15, z + 4.8).box('green', x - 6.1, y + 7.15, z - 4.6, x + 6.1, y + 7.2, z + 4.6, false).box('orangeWall', x + 1, y + 7.15, z - 3, x + 5, y + 9.4, z + 1); facade(x, y, z, 12, 9, 2); B.box('glass', x - 1.3, y, z + 4.6, x + 1.3, y + 2.5, z + 4.7).box('capWhite', x - 2.1, y + 2.7, z + 4.5, x + 2.1, y + 2.9, z + 6.3, false); [HALL[0], HALL[1]] = toHome(x - 12, z + 10); [ELD[0], ELD[1]] = toHome(-150, 21); }
  // 관천교: 실제 길과 기계천이 만나는 곳
  for (const [k, , c] of W.roads) if (k < 3) for (const [p, , s] of W.water) if (!p) for (let i = 0; i < c.length - 2; i += 2) for (let j = 0; j < s.length - 2; j += 2) { const ax = c[i], az = c[i + 1], bx = c[i + 2] - ax, bz = c[i + 3] - az, ux = s[j + 2] - s[j], uz = s[j + 3] - s[j + 1], D = bx * uz - bz * ux; if (!D) continue; const t = ((s[j] - ax) * uz - (s[j + 1] - az) * ux) / D, v = ((s[j] - ax) * bz - (s[j + 1] - az) * bx) / D, x = ax + bx * t, z = az + bz * t; if (t < 0 || t > 1 || v < 0 || v > 1 || Math.hypot(x + 412, z - 96) > 90) continue; const ry = Math.atan2(bx, bz), y = Hm(x, z), C = Math.cos(ry), S = Math.sin(ry); [BRIDGE[0], BRIDGE[1]] = toHome(x, z); const LB = 62; B.obox('conc', x, y - .15, z, 4.6, .5, LB, ry); solidR(x, z, 4.6, LB, ry, y - 1, y + .1); for (const q of [-2.2, 2.2]) { for (const e of [.45, .72, 1.0]) B.obox('steel', x + q * C, y + .1 + e, z - q * S, .07, .06, LB, ry); solidR(x + q * C, z - q * S, .16, LB, ry, y, y + 1.1); for (let m = -30; m <= 30; m += 2) B.obox('steel', x + q * C + m * S, y + .6, z - q * S + m * C, .08, 1.05, .08, ry); for (const m of [-LB / 2, LB / 2]) B.obox('capWhite', x + q * C + m * S, y + .75, z - q * S + m * C, .5, 1.5, .5, ry); } }
  // 큰길의 베이지색 과속방지턱 세 곳 (위성 위치)
  for (let [x, z] of [[104.4, -138], [103, -98.5], [108.6, 155], [85.4, -116], [111.5, -111.3]]) { let ry = 0, bd = 1e9, rw = 8, px = x, pz = z; for (const [k, , c, w] of W.roads) if (k < 2) for (let i = 0; i < c.length - 2; i += 2) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], t = Math.min(1, Math.max(0, ((x - c[i]) * dx + (z - c[i + 1]) * dz) / (dx * dx + dz * dz))), a = c[i] + dx * t, b = c[i + 1] + dz * t, d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; ry = Math.atan2(dx, dz); rw = w - .8; px = a; pz = b; } } x = px; z = pz; const y = Hm(x, z); B.obox('bump2', x, y + .1, z, rw, .09, 3.8, ry); for (const e of [-1.5, -.5, .5, 1.5]) B.obox('white', x + e * Math.sin(ry), y + .148, z + e * Math.cos(ry), rw, .01, .35, ry); }
  // 논 북쪽 향나무 울타리, 비닐하우스 골조
  for (let x = -38; x > -74; x -= 1.05) thuja(B, 'thuja', x, Hm(x, -39), -39 + R() * .4, 1.7 + R() * .4, 400 - x);
  // 버스정류장, 정자, 불원사
  for (const [x, z, s] of [[97.2, 89.7, 1], [110.7, 109.8, -1], [-222, 58.3, 1], [-34, -117.8, 2]]) { const y = Hm(x, z); if (s === 2) B.box('conc', x - 2, y - .3, z - 1.2, x + 2, y + .14, z + 1.2).box('glass', x - 1.8, y + .2, z + 1.02, x + 1.8, y + 2.3, z + 1.08).box('green', x - 2.1, y + 2.4, z - 1.3, x + 2.1, y + 2.55, z + 1.3, false).box('woodRed', x - 1.5, y + .5, z + .7, x + 1.5, y + .56, z + 1.0); else B.box('conc', x - 1.2, y - .3, z - 2, x + 1.2, y + .14, z + 2).box('glass', x - s * 1.05 - .03, y + .2, z - 1.8, x - s * 1.05 + .03, y + 2.3, z + 1.8).box('green', x - 1.3, y + 2.4, z - 2.1, x + 1.3, y + 2.55, z + 2.1, false).box('woodRed', x - s * .9 - .2, y + .5, z - 1.5, x - s * .9 + .2, y + .56, z + 1.5); }
  { const x = 370, z = 12, y = Hm(x, z); B.box('conc', x - 2.8, y - .6, z - 2.2, x + 2.8, y + .35, z + 2.2).box('plank', x - 2.6, y + .35, z - 2, x + 2.6, y + .5, z + 2); for (const [a, b] of [[-2.4, -1.8], [0, -1.8], [2.4, -1.8], [-2.4, 1.8], [0, 1.8], [2.4, 1.8]]) { B.cyl('woodRed', x + a, y + .5, z + b, .13, .12, 2.5, 12); solid(x + a - .13, y, z + b - .13, x + a + .13, y + 3, z + b + .13); } hip(B, x, y + 3, z, 7.4, 6, 1.9); }
  { const x = 232, z = -132, y = Hm(x, z) + .2; B.box('granite', x - 6.6, y - 1.2, z - 4.6, x + 6.6, y + .5, z + 5).box('granite', x - 1.5, y - .5, z + 5, x + 1.5, y + .22, z + 5.8); // 불원사 법당: 노란 벽, 붉은 기둥, 2층
    for (const [e, w, d] of [[.5, 5.6, 3.5], [3.9, 5.2, 3.2]]) { B.box('templeY', x - w, y + e, z - d, x + w, y + e + 3.1, z + d - .5); const u = 2 * w / 5; for (let i = 0; i < 6; i++) for (const q of [d - .1, -d]) B.cyl('woodRed', x - w + i * u, y + e, z + q, .17, .16, 3.1, 12); for (let i = 0; i < 5; i++) B.box(i === 2 || e < 1 ? 'teal' : 'darkGlass', x - w + i * u + .4, y + e + .3, z + d - .5, x - w + (i + 1) * u - .4, y + e + 2.5, z + d - .42, false); B.box('teal', x - w - .3, y + e + 3.1, z - d - .3, x + w + .3, y + e + 3.4, z + d + .2, false); }
    B.box('white', x - 5.6, y + 3.75, z + 2.7, x + 5.6, y + 3.9, z + 4.1, false).box('woodRed', x - 5.6, y + 4.7, z + 4.02, x + 5.6, y + 4.8, z + 4.1, false); hip(B, x, y + 7.3, z, 15, 11, 3); }
  B.build(g);
}
function hip(B, x, y, z, w, d, h) { // 처마 끝이 들린 기와지붕
  const n = 8, k = 'slate', g = (s, t) => { const a = 1 - t; return y + h * Math.pow(t, 1.35) + Math.pow(Math.abs(s), 3) * .55 * a; }; for (const q of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const P = (a, t) => { const s = a / n * 2 - 1, hw = w / 2 * (1 - t * .32); return [x + s * hw * q, g(s, t), z + q * d / 2 * (1 - t)]; }; B.quad(k, P(i, j / 5), P(i + 1, j / 5), P(i + 1, (j + 1) / 5), P(i, (j + 1) / 5)); const Q = (a, t) => { const s = a / n * 2 - 1; return [x + q * w / 2 * (1 - t * .32), g(s, t), z - q * s * d / 2 * (1 - t)]; }; B.quad(k, Q(i, j / 5), Q(i + 1, j / 5), Q(i + 1, (j + 1) / 5), Q(i, (j + 1) / 5)); } B.box('teal', x - w * .47, y - .12, z - d * .47, x + w * .47, y, z + d * .47, false).tube(k, [x - w * .34, y + h + .1, z], [x + w * .34, y + h + .1, z], .22, .22, 8);
}

export function* buildNature(scene) {
  const R = rng(77), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const inst = (geo, m, list) => { const e = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, k, r, kx], i) => { M.compose(p.set(x, y, z), q.setFromAxisAngle(up, r), s.set(k * (kx || 1), k, k * (kx || 1))); e.setMatrixAt(i, M); }); e.frustumCulled = false; scene.add(e); };
  // 소나무: 울퉁불퉁한 층을 가진 수관
  const cr = new Builder('c'); const G = []; for (const [y, r, h] of [[2.2, 1.5, 2.2], [3.5, 1.25, 2], [4.8, .85, 1.9]]) { const g = new THREE.ConeGeometry(r, h, 9, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = .75 + R() * .5; a.setXYZ(i, a.getX(i) * f + (R() - .5) * .3, a.getY(i) + (R() - .5) * .35 + y, a.getZ(i) * f); } g.computeVertexNormals(); G.push(g); } for (const g of G) cr.geo('thuja', g); const tmp = new THREE.Group(); cr.geo('bark', new THREE.CylinderGeometry(.1, .17, 2.6, 6, 1, true), 0, 1.1, 0); cr.build(tmp); const parts = tmp.children[0].children.map(m => m.geometry);
  const P1 = []; for (let i = 0; i < 60000 && P1.length < 3600; i++) { const r = 60 + 1100 * Math.sqrt(R()), a = R() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!wood(x, z) || wet(x, z) || inBld(x, z, 3) || roadDist(x, z) < 3) continue; P1.push([x, Hm(x, z) - .2, z, 1 + R() * 1.1, R() * 6.28, .9 + R() * .4]); }
  yield; inst(parts[0], new THREE.MeshStandardMaterial({ color: 0x36452a, roughness: 1, flatShading: true }), P1); inst(parts[1], mat('bark'), P1);
  // 과수원 줄과 마을의 잎 진 나무
  const spots = [[], [], []]; for (const [poly, ang, dr, dt] of ORCH) { const c = Math.cos(ang), s = Math.sin(ang), xs = poly.map(p => p[0]), zs = poly.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, r = 110; for (let a = -r; a <= r; a += dr) for (let b = -r; b <= r; b += dt) { const x = cx + a * c - b * s + (R() - .5) * .4, z = cz + a * s + b * c + (R() - .5) * .4; if (!inPoly(poly, x, z) || roadDist(x, z) < 1.4 || inBld(x, z, 2) || R() < .05) continue; spots[R() * 2 | 0].push([x, Hm(x, z), z, .62 + R() * .22, R() * 6.28]); } }
  for (let i = 0; i < 520; i++) { const r = 30 + R() * 800, a = R() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r, dd = roadDist(x, z); if (dd < 1 || wet(x, z) || inLot(x, z, 2) || inBld(x, z, 1.5) || streamDist(x, z) < 10) continue; let nr = false; for (let q = 0; q < 6.3; q += .8) if (inBld(x + Math.cos(q) * 9, z + Math.sin(q) * 9)) nr = true; if (!nr && dd > 6) continue; spots[2].push([x, Hm(x, z), z, .8 + R() * .7, R() * 6.28]); }
  yield; for (let v = 0; v < 3; v++) { const b = new Builder('t'), o = { h: 4 + v, r: .13 + v * .03, seed: 100 + v, spread: 1, crook: .7, depth: 4, trunk: .3, seg: 3 }, g = new THREE.Group(); tree(b, 'barkDark', 0, 0, 0, o); b.build(g); tree(b, 'barkDark', 0, 0, 0, { ...o, depth: 2, seg: 2 }); b.build(g); tree(b, 'barkDark', 0, 0, 0, { ...o, depth: 1, seg: 2 }); b.build(g); const D = q => Math.hypot(q[0], q[2]), nr = q => D(q) < 105, geo = i => g.children[i].children[0].geometry; inst(geo(0), mat('barkDark'), spots[v].filter(nr)); inst(geo(1), mat('barkDark'), spots[v].filter(q => !nr(q) && D(q) < 210)); inst(geo(2), mat('barkDark'), spots[v].filter(q => D(q) >= 210)); }
  // 큰길 전봇대와 전선
  yield; const B = new Builder('poles'); const line = (c, off, st) => { let last = null; for (let i = 0; i < c.length - 2; i += 2) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], L = Math.hypot(dx, dz) || 1; if (Math.hypot(c[i], c[i + 1]) > 700) { last = null; continue; } for (let t = last ? Math.max(0, st - Math.hypot(c[i] - last[3], c[i + 1] - last[4])) : 0; t < L; t += st) { const rx = c[i] + dx * t / L, rz = c[i + 1] + dz * t / L, x = rx - dz / L * off, z = rz + dx / L * off, y = Hm(x, z); if (inBld(x, z, .6) || inLot(x, z) || roadDist(x, z) < .25) continue; B.cyl('conc', x, y - .3, z, .17, .1, 10, 8).obox('grey', x, y + 9.2, z, 1.6, .09, .09, Math.atan2(dx, dz)); solid(x - .15, y, z - .15, x + .15, y + 8, z + .15); if (last && Math.hypot(last[0] - x, last[2] - z) < 90) for (const o of [-.65, 0, .65]) { let a = [last[0] - dz / L * o, last[1] + 9.3, last[2] + dx / L * o]; for (let k = 1; k <= 6; k++) { const f = k / 6, e = [last[0] + (x - last[0]) * f - dz / L * o, last[1] + (y - last[1]) * f + 9.3 - Math.sin(f * Math.PI) * .7, last[2] + (z - last[2]) * f + dx / L * o]; B.tube('black', a, e, .016, .016, 3); a = e; } } last = [x, y, z, rx, rz]; } } };
  for (const [k, n, c] of W.roads) if (k === 0) line(c, 5.6, 44); else if (n.includes('333') || n === '구관길') line(c, 3.1, 38); B.build(scene, { cast: false });
}

// 은색 준중형 세단 (번호판은 비워 둠)
const PI2 = Math.PI / 2;
// 몸체와 바퀴를 따로 만들어 움직이게 한다. 앞은 -x
export function buildCar(parent) {
  const x = 0, z = 0, B = new Builder('car'), wheels = [];
  const S = (pts, half, k, taper = 0, bev = .05, at = z) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: half * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 4 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getZ(i) - half) * (1 - taper * Math.max(0, p.getY(i) - .9))); g.computeVertexNormals(); B.geo(k, g, x, 0, at); };
  for (const s of [-1, 1]) S([[-1.06, .35], [-1.06, .951], [-1.0, .96], [1.5, 1.0], [1.56, 1.0], [1.56, .35]], .005, 'carpaint', 0, .05, s * .815); // 문. 안은 비워 두고 의자와 사람이 창으로 보인다
  S([[-2.18, .3], [-2.22, .55], [-2.15, .74], [-1.9, .83], [-1.06, .951], [-1.04, .3], [1.62, .3], [1.62, .99], [2.05, .97], [2.2, .8], [2.2, .4], [2.1, .28]], .82, 'carpaint'); S([[-1.02, .96], [-.28, 1.38], [.2, 1.44], [.75, 1.41], [1.6, 1.0]], .74, 'carglass', .32, .03); S([[-.32, 1.4], [.2, 1.45], [.75, 1.42], [.68, 1.45], [.2, 1.48], [-.25, 1.43]], .6, 'carpaint', .1, .03);
  for (const a of [-1.36, 1.3]) for (const s of [-1, 1]) { const w = s * .8; B.geo('black', new THREE.CylinderGeometry(.37, .37, .16, 28), a, .34, w - s * .03, 0, PI2); const W = new Builder('wheel'); W.geo('rubber', new THREE.CylinderGeometry(.32, .32, .2, 28), 0, 0, 0, 0, PI2).geo('chrome', new THREE.CylinderGeometry(.2, .2, .21, 20), 0, 0, 0, 0, PI2); for (let i = 0; i < 5; i++) W.obox('grey', 0, 0, s * .105, .03, .38, .01, 0, 0, i * Math.PI / 5); wheels.push({ W, a, w }); }
  for (const s of [-1, 1]) { const w = z + s; B.obox('carpaint', x - .75, 1.02, z + s * .93, .12, .13, .18).box('chrome', x - .9, .955, z + s * .865, x + 1.4, .975, z + s * .875, false).obox('white', x - 2.1, .7, z + s * .62, .2, .14, .36, s * .3).obox('red', x + 2.16, .82, z + s * .62, .14, .15, .36); for (const d of [-.05, .85]) B.box('chrome', x + d, .84, z + s * .872, x + d + .16, .865, z + s * .895, false); for (const d of [-.72, .2, 1.05]) B.box('grey', x + d, .4, z + s * .871, x + d + .008, .95, z + s * .874, false); B.obox('carpaint', x + .22, 1.2, z + s * .725, .07, .42, .03, 0, s * .2); void w; }
  B.box('black', x - 2.285, .36, z - .5, x - 2.26, .52, z + .5, false).box('chrome', x - 2.28, .6, z - .3, x - 2.25, .68, z + .3, false).box('sack', x - 2.3, .42, z - .26, x - 2.28, .53, z + .26, false).box('sack', x + 2.25, .6, z - .26, x + 2.265, .71, z + .26, false); 
  const g = B.build(parent); g.rotation.order = 'YXZ'; g.userData.wheels = wheels.map(({ W, a, w }) => { const q = W.build(g); q.position.set(a, .32, w); q.rotation.order = 'YXZ'; return q; }); g.userData.cab = buildCab(g); return g;
}
