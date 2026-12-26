// 지형·도로·물·마을. data/world.json 은 실제 표고와 OpenStreetMap 도로에서 만든 값
import { THREE, Builder, solid, rng, tex, mat, tree, thuja } from './kit.js';
import { crate } from './home.js';
let W, N, AX, HT;
const ax = u => W.R * (.05 * u + .95 * u ** 3);
export function initWorld(data) { W = data; N = 2 * W.M + 1; AX = new Float64Array(N); for (let i = 0; i < N; i++) AX[i] = ax(i / W.M - 1); HT = W.h; }
export const roads = () => W.roads, water = () => W.water;
function cell(v) { const t = Math.max(-.9999, Math.min(.9999, v / W.R)); let u = Math.cbrt(t); for (let i = 0; i < 9; i++) u -= (.05 * u + .95 * u ** 3 - t) / (.05 + 2.85 * u * u); let i = Math.max(0, Math.min(N - 2, Math.floor((u + 1) * W.M))); if (v < AX[i] && i) i--; else if (v > AX[i + 1] && i < N - 2) i++; return i; }
export function H(x, z) { // 화면의 삼각형과 똑같이 보간
  const i = cell(x), j = cell(z), s = (x - AX[i]) / (AX[i + 1] - AX[i]), t = (z - AX[j]) / (AX[j + 1] - AX[j]);
  const a = HT[j * N + i], b = HT[j * N + i + 1], c = HT[(j + 1) * N + i], d = HT[(j + 1) * N + i + 1];
  return (s + t <= 1 ? a + (b - a) * s + (c - a) * t : d + (c - d) * (1 - s) + (b - d) * (1 - t)) / 10;
}
const slope = (x, z, e = 12) => Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e);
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
    s.uniforms.tS = { value: tex('stubble', true) }; s.uniforms.tL = { value: tex('litter', true) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float forest; varying float vF; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=forest; vW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tS,tL; varying float vF; varying vec3 vW;
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `
vec2 w=vW.xz; float dist=length(vViewPosition);
vec3 st=texture2D(tS,w/3.).rgb, li=texture2D(tL,w/2.6).rgb;
vec2 pw=w+vec2(vn(w/70.)*16.,vn(w/60.+9.)*14.); vec2 c=pw/vec2(47.,29.); c.x+=floor(c.y)*.37; vec2 ci=floor(c),cf=fract(c); float r=h1(ci);
vec3 fld = r<.62 ? st*mix(vec3(1.0,.95,.86),vec3(.9,.87,.8),h1(ci+3.)) : r<.82 ? li*vec3(1.0,.86,.72)*(.86+.2*smoothstep(-.2,.6,sin(pw.x*7.))) : r<.92 ? mix(li,vec3(.2,.29,.1),.55*smoothstep(-.3,.5,sin(pw.x*9.))) : li*vec3(.95,.93,.75);
vec2 ed=min(cf,1.-cf)*vec2(47.,29.); float lev=1.-smoothstep(.35,.9,min(ed.x,ed.y)); fld=mix(fld,li*vec3(.95,.95,.7),lev*.75);
float n=vn(w/9.)*.6+vn(w/31.)*.4, n2=vn(w/3.3);
vec3 oak=mix(vec3(.13,.095,.07),vec3(.225,.165,.12),n2); vec3 pine=mix(vec3(.03,.045,.025),vec3(.065,.08,.04),n2);
vec3 fo=mix(oak,pine,smoothstep(.5,.72,n)); fo=mix(mix(li*.8,fo,.45),fo,smoothstep(25.,160.,dist));
vec3 col=mix(fld,fo,smoothstep(.3,.7,vF+(n-.5)*.4));
diffuseColor.rgb=col;`);
  };
  const t = new THREE.Mesh(g, m); t.receiveShadow = true; t.frustumCulled = false; scene.add(t);
}

function ribbon(pts, w, lift) { // 길을 지형에 붙인 띠
  const P = []; for (let i = 0; i < pts.length - 2; i += 2) { const [x0, z0, x1, z1] = pts.slice(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (Math.abs(x0) + Math.abs(z0) < 700 ? 2.5 : 14))); for (let k = 0; k < n; k++) P.push([x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]); } P.push(pts.slice(-2));
  const p = [], uv = [], id = []; let d = 0; const M = [-1, -.5, 0, .5, 1];
  P.forEach(([x, z], i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (i) d += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); for (const s of M) { const X = x - tz * s * w / 2, Z = z + tx * s * w / 2; p.push(X, H(X, Z) + lift, Z); uv.push(s * w / 8, d / 4); } if (i) for (let k = 0; k < 4; k++) { const o = (i - 1) * 5 + k; id.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); } });
  return { p, uv, id };
}
function merge(list, m, scene) { const p = [], uv = [], id = []; for (const r of list) { const o = p.length / 3; for (const v of r.p) p.push(v); for (const v of r.uv) uv.push(v); for (const v of r.id) id.push(v + o); } if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const e = new THREE.Mesh(g, m); e.receiveShadow = true; scene.add(e); return e; }
export function buildRoads(scene) {
  const A = [], L = [], T = [], Y = [], S = [], G = [], wd = [8, 4.2, 3.4, 2.6];
  const cc = mat('lane').clone(); cc.polygonOffset = true; cc.polygonOffsetFactor = -1; cc.polygonOffsetUnits = -4; const as = mat('asphalt').clone(); Object.assign(as, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const tr = cc.clone(); tr.color.set(0xb7a78f);
  for (const [k, n, c] of W.roads) { (k === 0 ? A : k === 3 ? T : n && !n.includes('333') && k === 1 ? A : L).push(ribbon(c, wd[k], [.07, .05, .04, .03][k])); if (k === 0) Y.push(ribbon(c, .14, .1)); }
  merge(T, tr, scene); merge(L, cc, scene); merge(A, as, scene); const ym = new THREE.MeshStandardMaterial({ color: 0xe0b23a, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -10 }); merge(Y, ym, scene);
  const wm = new THREE.MeshStandardMaterial({ color: 0x3f5f66, roughness: .12, metalness: .35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: 2 });
  for (const [pond, , c] of W.water) { if (!pond) { const big = c.some((v, i) => !(i % 2) && Math.abs(v + 412) < 60 && Math.abs(c[i + 1] - 96) < 120); if (big) G.push(ribbon(c, 46, .02)); S.push(ribbon(c, big ? 13 : 5, .06)); continue; } const pts = []; let y = 1e9; for (let i = 0; i < c.length; i += 2) { pts.push(new THREE.Vector2(c[i], -c[i + 1])); y = Math.min(y, H(c[i], c[i + 1])); } const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wm); m.position.y = y + .5; scene.add(m); }
  const bk = mat('bank').clone(); Object.assign(bk, { polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -2 }); merge(G, bk, scene); merge(S, wm, scene);
}

// ───────── 마을 집들 ─────────
let SEG;
function roadDist(x, z) { if (!SEG) { SEG = []; for (const [k, , c] of W.roads) for (let i = 0; i < c.length - 2; i += 2) if (Math.hypot(c[i], c[i + 1]) < 1500) SEG.push([c[i], c[i + 1], c[i + 2], c[i + 3], k]); } let d = 1e9; for (const [a, b, c, e, k] of SEG) { const ux = c - a, uz = e - b, t = Math.max(0, Math.min(1, ((x - a) * ux + (z - b) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - a - ux * t, z - b - uz * t) - (k ? 2 : 4)); } return d; }
export function gable(B, k, x, y, z, w, d, h, rise, ry, over = .5, wallK = null) { // 박공지붕
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c], hw = w / 2 + over, hd = d / 2 + over, e = h - rise * over / (d / 2), t = .1;
  B.quad(k, P(-hw, e + t, hd), P(hw, e + t, hd), P(hw, h + rise + t, 0), P(-hw, h + rise + t, 0)).quad(k, P(hw, e + t, -hd), P(-hw, e + t, -hd), P(-hw, h + rise + t, 0), P(hw, h + rise + t, 0));
  B.quad('capWhite', P(-hw, h + rise, 0), P(hw, h + rise, 0), P(hw, e, hd), P(-hw, e, hd)).quad('capWhite', P(hw, h + rise, 0), P(-hw, h + rise, 0), P(-hw, e, -hd), P(hw, e, -hd));
  if (wallK) for (const q of [-1, 1]) { const a = P(q * w / 2, h, -q * -d / 2), b = P(q * w / 2, h, q * -d / 2), o = P(q * w / 2, h + rise, 0); B.quad(wallK, a, b, o, o); }
}
function dwelling(B, x, z, w, d, ry, R, old = false, roof = null) {
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; let y = 1e9, yt = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const h = H(...P(a * w / 2, b * d / 2)); y = Math.min(y, h); yt = Math.max(yt, h); } y = yt; const t = R(), wall = t < .4 ? 'cream' : t < .62 ? 'brick' : t < .8 ? 'siding' : t < .9 ? 'orangeWall' : 'tanSide', h = 2.9;
  B.obox('conc', x, y - .8, z, w + .3, 2.2, d + .3, ry); B.obox(wall, x, y + .3 + h / 2, z, w, h, d, ry); const top = y + .3;
  if (!roof && !old && R() < .22) { B.obox('capWhite', x, top + h + .12, z, w + .9, .24, d + .9, ry); for (const [u, v, a, b] of [[0, d / 2, w, .15], [0, -d / 2, w, .15], [w / 2, 0, .15, d], [-w / 2, 0, .15, d]]) { const q = P(u, v); B.obox('green', q[0], top + h + .55, q[1], a, .7, b, ry); } B.obox('green', x, top + h + .25, z, w, .03, d, ry); if (R() < .5) { const q = P(w * .2, 0); B.cyl(R() < .5 ? 'blue' : 'yellow', q[0], top + h + .25, q[1], .6, .55, 1.2, 14); } }
  else gable(B, roof || (old ? ['blueRoof', 'tealRoof', 'blackTile', 'blackTile', 'slate', 'slate', 'skyTin'] : ['blueRoof', 'blueRoof', 'tealRoof', 'tealRoof', 'blackTile', 'slate', 'tileRoof'])[R() * 7 | 0], x, top, z, w, d, h, 1.3 + R() * .7, ry, .55, wall);
  const F = (u, y0, ww, hh, k) => { const q = P(u, d / 2 + .02); B.obox(k, q[0], top + y0 + hh / 2, q[1], ww, hh, .05, ry); }; F(-w * .28, .7, w * .26, 1.4, 'white'); F(-w * .28, .76, w * .23, 1.28, 'darkGlass'); F(w * .28, .8, w * .24, 1.2, 'white'); F(w * .28, .86, w * .21, 1.08, 'darkGlass'); F(0, 0, 1.6, 2.2, 'grey'); F(0, .08, 1.4, 2.05, 'darkGlass'); const q = P(0, d / 2 + .6); B.obox('granite', q[0], top - .15, q[1], 2.4, .3, 1.2, ry);
  const r = Math.max(Math.abs(w / 2 * c), Math.abs(d / 2 * s)) , r2 = Math.max(Math.abs(w / 2 * s), Math.abs(d / 2 * c)); solid(x - r, y - 1, z - r2, x + r, y + h + .3, z + r2);
  // 담
  const g = 3.2; for (const [u, v, a, b] of [[0, -d / 2 - 2, w + 2 * g, .16], [-w / 2 - g, 1, .16, d + 6], [w / 2 + g, 1, .16, d + 6]]) { const p = P(u, v); B.obox(old ? 'stoneWall' : R() < .5 ? 'block' : 'conc', p[0], H(...p) + .35, p[1], a, 1.7, b, ry); }
  for (const q of [-1.1, 1.1]) { const p = P(q * 1.05, d / 2 + 4); B.obox('white', p[0], H(...p) + .85, p[1], 2.1, 1.6, .06, ry); } // 흰 철문
  if (R() < .6) { const p = P(w / 2 + 1.2, d / 2 + 3); B.obox(R() < .5 ? 'greenTin' : 'greyTin', p[0], H(...p) + 1, p[1], 3, 2.4, 3.4, ry); }
}
// 자료 좌표(집 중심 기준 동·북 m) → 게임 좌표
export const EN = (e, n) => [.9397 * e - .342 * n - 26.5, -(.342 * e + .9397 * n) + 1.5];
const FIX = [];
function streamDist(x, z) { let d = 1e9; if (x > -250) return d; for (const [p, , c] of W.water) if (!p) for (let i = 0; i < c.length - 2; i += 2) { const ux = c[i + 2] - c[i], uz = c[i + 3] - c[i + 1], t = Math.max(0, Math.min(1, ((x - c[i]) * ux + (z - c[i + 1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - c[i] - ux * t, z - c[i + 1] - uz * t)); } return d; }
function site(e, n, clear) { let [x, z] = EN(e, n); for (let i = 0; i < 90 && roadDist(x, z) < clear; i++) { const a = i * 2.4, r = i * .35, [p, q] = EN(e, n); x = p + Math.cos(a) * r; z = q + Math.sin(a) * r; } FIX.push([x, z]); return [x, z, H(x, z)]; }
export let BRIDGE = [-412, 96];
export function buildVillage(scene) {
  const R = rng(333), done = [], ch = {}, at = (x, z) => ch[Math.round(x / 260) + ',' + Math.round(z / 260)] ||= new Builder('v');
  for (const [k, , c] of W.roads) { if (k === 3) continue; let acc = R() * 20; for (let i = 0; i < c.length - 2; i += 2) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], L = Math.hypot(dx, dz); for (let s = acc; s < L; s += 23) for (const q of [-1, 1]) {
    const off = 10 + R() * 5 + (k ? 0 : 5), x = c[i] + dx * s / L - dz / L * q * off, z = c[i + 1] + dz * s / L + dx / L * q * off; if (Math.hypot(x, z) > 950 || R() > (k === 0 ? .3 : .62)) continue;
    if (Math.hypot(x + 26, z) < 300 && !(x > 118 && R() < .5)) continue; if (roadDist(x, z) < 6.2 || streamDist(x, z) < 34 || slope(x, z) > .12 || done.some(d => Math.hypot(d[0] - x, d[1] - z) < 20)) continue;
    done.push([x, z]); let ry = Math.atan2(dx, dz) + Math.PI / 2; ry = Math.round(ry / (Math.PI / 2)) * Math.PI / 2 * .85 + ry * .15; if (Math.cos(ry) < -.2) ry += Math.PI; dwelling(at(x, z), x, z, 9 + R() * 4, 6.5 + R() * 2, ry, R); } acc = L > acc ? 23 - ((L - acc) % 23) : acc - L; } }
  // 옛 마을: 서쪽 구관길과 도랑 사이의 돌담 골목 (배치는 추정)
  let n = 0; for (let e = -226; e <= -92; e += 21) for (let m = -76; m <= 138; m += 21) { if (n >= 28) break; const [x, z] = EN(e + (R() - .5) * 7, m + (R() - .5) * 7), w = 8 + R() * 3; if (roadDist(x, z) < 5.8 || Math.hypot(x + 154, z - 26) < 17 || R() < .22) continue; done.push([x, z]); n++; dwelling(at(x, z), x, z, w, 5.8 + R() * 1.4, .35 + (R() - .5) * .3, R, true); }
  for (const k in ch) ch[k].build(scene, { cast: false });
  return done.concat(FIX);
}

export const HALL = [0, 0], ELD = [0, 0];
const BUS2 = () => { const [x, z] = site(33, 121, 1.6); return [x, z, 1]; };
// 사진에 보이는 이웃과 배경
export function buildNear(scene) {
  const B = new Builder('near'), PI = Math.PI;
  // 텃밭
  B.box('soil', .5, -.1, -20, 13.5, .06, -4.9, false); const R = rng(6);
  for (let i = 0; i < 11; i++) B.obox('soil', 7, .08, -6 - i * 1.25, 12, .16, .62); for (let i = 0; i < 260; i++) { const x = 1.6 + R() * 5, z = -6 - (i % 3) * 1.25 + (R() - .5) * .3; B.tube('crop', [x, .15, z], [x + (R() - .5) * .14, .5 + R() * .2, z + (R() - .5) * .14], .012, .003, 3); }
  for (let i = 0; i < 60; i++) { const x = 1.6 + R() * 10, z = -11 - (i % 3) * 1.25 + (R() - .5) * .25; B.ball(i % 3 ? 'crop' : 'thuja', x, .22, z, .16, .1, .16, 6); }
  for (let i = 0; i < 9; i++) thuja(B, i % 3 ? 'thujaY' : 'thuja', 4 + i * 1.15, 0, -4.1 - i * .12, 1 + R() * .5, i + 60); B.cyl('red', 2.6, .05, -5.4, .22, .28, .4, 16);
  tree(B, 'barkDark', 13.2, 0, -11, { h: 6.6, r: .24, seed: 91, spread: .95, crook: .65, depth: 6, trunk: .33 }); solid(12.9, 0, -11.3, 13.5, 3, -10.7);
  for (let i = 0; i < 4; i++) thuja(B, 'thuja', .75, 0, 4 + i * 1.3, .9 + R() * .4, i + 80);
  // 갈색 2층 이웃집
  B.box('conc', 5.5, 0, -32.5, 18.5, .5, -21.5).box('brownSide', 6, .5, -32, 15.5, 3.4, -22.6).box('brownSide', 6, 3.4, -32, 12, 6.3, -23.6).box('white', 12, 3.4, -32, 15.5, 3.55, -22.6, false).box('white', 12, 3.55, -22.8, 15.6, 4.5, -22.6).box('white', 15.4, 3.55, -32, 15.6, 4.5, -22.6);
  B.box('white', 5.6, 6.3, -32.4, 12.4, 6.5, -23.1, false).box('white', 5.7, 3.35, -32.3, 15.8, 3.5, -22.2, false); for (const [a, b, y, k] of [[6.8, 9.2, 1.3, 1.5], [10.6, 13.6, .7, 2.1], [6.8, 8.6, 4.2, 1.4], [9.4, 11.4, 4.2, 1.4]]) { const z = y < 3 ? -22.56 : -23.56; B.box('white', a - .08, y - .08, z - .02, b + .08, y + k + .08, z + .03, false).box('darkGlass', a, y, z, b, y + k, z + .05, false); }
  B.obox('navy', 9, 6.95, -27.5, 5, .08, 3, 0, .5).obox('skyTin', 14, 3.0, -21.8, 4, .06, 1.8, 0, .16); for (let x = 5; x < 19; x += .32) B.box('white', x, .1, -20.6, x + .12, 1.05, -20.55, false); B.box('white', 5, .4, -20.56, 19, .48, -20.5, false).box('white', 5, .85, -20.56, 19, .93, -20.5, false); solid(5, 0, -20.7, 16, 1, -20.5);
  // 북쪽: 파란 골함석 헛간, 컨테이너, 큰 파란 호퍼
  B.box('blueTin', -8.5, 0, -16.5, .2, 2.7, -10.5); gable(B, 'greyTin', -4.15, 0, -13.5, 8.7, 6, 2.7, .8, 0, .3, 'blueTin'); for (let x = -8.4; x < .2; x += .28) B.box('blueTin', x, .05, -10.52, x + .1, 2.65, -10.46, false); B.box('greyTin', -6, 0, -10.48, -3.4, 2.3, -10.42, false);
  B.box('greyTin', -22, 0, -15.4, -13, 2.6, -12.2).box('ivory', -30, 0, -14.8, -23.5, 2.6, -12); B.quad('greenTin', [-22, 2.3, -10.4], [-13, 2.3, -10.4], [-13, 2.75, -12.3], [-22, 2.75, -12.3]).quad('greyTin', [-30, 2.35, -10.6], [-23.5, 2.35, -10.6], [-23.5, 2.75, -12.1], [-30, 2.75, -12.1]);
  B.geo('blueTin', new THREE.CylinderGeometry(1.7, .3, 2.6, 28), -19, 4.6, -19).cyl('blueTin', -19, 5.9, -19, 1.7, 1.7, 2.2, 28).geo('blueTin', new THREE.ConeGeometry(1.75, .8, 28), -19, 8.5, -19); for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) B.tube('steel', [-19 + a, 0, -19 + b], [-19 + a, 6.2, -19 + b], .07); solid(-20.5, 0, -20.5, -17.5, 6, -17.5);
  for (const [x, z, w, d, r, k] of [[-31, -25, 11, 7, 0, 'blueRoof'], [-46, -23, 10, 7, .1, 'tealRoof'], [-8, -33, 10, 7, 0, 'blueRoof'], [-46, -40, 11, 7, .05, 'blueRoof'], [-28, -42, 10, 7, 0, 'blueRoof'], [-9, -49, 10, 6.5, 0, 'tealRoof']]) { B.obox('cream', x, 1.4, z, w, 3, d, r); gable(B, k, x, 0, z, w, d, 2.9, 1.5, r, .5, 'cream'); solid(x - w / 2, 0, z - d / 2, x + w / 2, 3, z + d / 2); B.obox('darkGlass', x - 2, 1.6, z + d / 2 + .02, 2.6, 1.3, .06, r).obox('darkGlass', x + 2.4, 1.6, z + d / 2 + .02, 1.8, 1.2, .06, r); }
  // 남쪽: 흰 사이딩 박공집, 초록 골함석 헛간
  B.box('siding', -37, 0, 13.2, -24.6, 3.2, 27.5); gable(B, 'tileRoof', -30.8, 0, 20.35, 14.3, 12.4, 3.2, 2.5, PI / 2, .45, 'siding'); for (let y = .3; y < 3.2; y += .22) B.box('capWhite', -37, y, 13.17, -24.6, y + .02, 13.2, false);
  B.box('siding', -37, 0, 32, -12, 3, 40); gable(B, 'tealRoof', -24.5, 0, 36, 25, 8, 3, 1.3, 0, .4, 'siding'); for (const x of [-32, -24, -16]) B.box('greyTin', x - 1.6, 0, 31.94, x + 1.6, 2.7, 32, false); B.box('white', -29.2, 1.2, 13.14, -27.2, 2.5, 13.19, false).box('darkGlass', -29.1, 1.3, 13.12, -27.3, 2.4, 13.17, false);
  B.box('greenTin', -20.5, 0, 12.6, -9.8, 2.9, 19); gable(B, 'greenTin', -15.15, 0, 15.8, 10.7, 6.4, 2.9, 1, 0, .35, 'greenTin'); for (let x = -20.4; x < -9.8; x += .3) B.box('greenTin', x, .05, 12.55, x + .1, 2.85, 12.62, false);
  // 서쪽 논: 흰 곤포, 운동장, 큰 건물들
  for (const [x, z] of [[-52, 8], [-53.6, 8.3], [-55.2, 8], [-52.8, 9.6], [-54.4, 9.7], [-61, -9], [-62.6, -8.7], [-48, 24], [-66, 16], [-67.5, 16.4]]) { B.cyl('bale', x, 0, z, .72, .72, 1.25, 20); solid(x - .6, 0, z - .6, x + .6, 1.25, z + .6); }
  const gy = (x, z) => H(x, z); // 고철 마당
  for (let i = 0; i < 46; i++) { const k = ['rust', 'steel', 'blueTin', 'greyTin', 'woodRed', 'stone'][i % 6], x = -1.5 + R() * 6, z = -30 + R() * 7; B.obox(k, x, .15 + R() * .7, z, .3 + R() * 1.4, .05 + R() * .4, .2 + R() * .8, R() * 3, R() - .5, R() - .5); } solid(-1, 0, -29.5, 4, .9, -23.5);
  // 태양광 차양 (10-11 동쪽), 초록 차광막 주차장
  for (const [a, b] of [[24, -29], [33, -29], [24, -21.5], [33, -21.5]]) { B.cyl('steel', a, 0, b, .08, .08, b < -25 ? 4 : 2.8, 8); solid(a - .1, 0, b - .1, a + .1, 3, b + .1); } for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) B.obox('navy', 24.2 + i * 1.75, 3.98 - j * .32, -28.6 + j * 2.1, 1.68, .05, 2.0, 0, .155);
  for (const [a, b] of [[26, 14], [31.5, 14], [26, 19.5], [31.5, 19.5]]) { B.cyl('steel', a, 0, b, .04, .04, 2.4, 6); solid(a - .06, 0, b - .06, a + .06, 2.4, b + .06); } B.quad('shade', [25.7, 2.4, 19.8], [31.8, 2.4, 19.8], [31.8, 2.55, 13.7], [25.7, 2.55, 13.7]);
  // 논 북쪽 향나무 울타리
  for (let x = -39; x > -86; x -= 1.05) if (roadDist(x, -14.8) > .8) thuja(B, 'thuja', x, H(x, -14.8), -14.8 + R() * .4, 1.7 + R() * .4, 300 - x);
  const facade = (x, y, z, w, d, fl, k, ry = 0) => { const c = Math.cos(ry), t = Math.sin(ry); for (const q of [-1, 1]) for (let f = 0; f < fl; f++) for (let u = -w / 2 + 2; u < w / 2 - 1; u += 3.1) { const X = x + u * c + q * (d / 2 + .03) * t, Z = z - u * t + q * (d / 2 + .03) * c; B.obox('white', X, y + 1.75 + f * 3.4, Z, 2.1, 1.6, .06, ry).obox('darkGlass', X, y + 1.75 + f * 3.4, Z, 1.9, 1.4, .1, ry); } };
  // 마을회관: 베이지 2층 평지붕. 옥상 사진의 초록 둥근지붕 창고와 파란 박공 창고가 옆에 있음
  { const [x, z, y] = site(26, 92, 9); B.box('orangeWall', x - 8, y - 1, z - 5, x + 8, y + 7, z + 5).box('capWhite', x - 8.3, y + 7, z - 5.3, x + 8.3, y + 7.4, z + 5.3).box('orangeWall', x - 3, y + 7.4, z - 3, x + 3, y + 9.4, z + 3).box('conc', x - 9, y - 1, z + 5, x + 9, y + .12, z + 10); facade(x, y, z, 16, 10, 2); B.box('glass', x - 1.5, y, z + 5.1, x + 1.5, y + 2.6, z + 5.25).box('capWhite', x - 2.4, y + 2.8, z + 5, x + 2.4, y + 3, z + 7, false); HALL[0] = x; HALL[1] = z + 13; }
  { const [x, z, y] = site(1, 98, 8.5); B.geo('greenTin', new THREE.CylinderGeometry(6.4, 6.4, 20, 24, 1, false, 0, PI), x, y + 1.6, z, 0, 0, PI / 2, [1, 1, 1]).box('greenTin', x - 10, y - .5, z - 6.4, x + 10, y + 1.7, z + 6.4).box('white', x - 7, y, z + 6.41, x - 3, y + 3, z + 6.5, false); solid(x - 10, y, z - 6.4, x + 10, y + 7, z + 6.4); const [a, c, h] = site(-24, 108, 9); B.box('skyTin', a - 9, h - .5, c - 6, a + 9, h + 4, c + 6); gable(B, 'blueRoof', a, h, c, 18, 12, 4, 1.8, 0, .4, 'skyTin'); }
  { const [x, z] = EN(-12, 75), y = gy(x, z); B.box('crop', x - 12.5, y - .5, z - 10, x + 12.5, y + .09, z + 10); for (const [a, b, c, d] of [[-11.5, -9, 11.5, -8.9], [-11.5, 8.9, 11.5, 9], [-11.5, -9, -11.4, 9], [11.4, -9, 11.5, 9], [-.05, -9, .05, 9]]) B.box('white', x + a, y + .09, z + b, x + c, y + .1, z + d, false); for (const a of [-12.5, 12.5]) for (const b of [-10, 10]) B.cyl('grey', x + a, y, z + b, .1, .07, 8.5, 10).obox('white', x + a, y + 8.5, z + b, 1.3, .45, .3); FIX.push([x - 6, z], [x + 6, z]); }
  // 경로당: 하늘색 강판 지붕
  { const [x, z, y] = site(-128, 21, 6.5); B.box('cream', x - 6.5, y - .8, z - 4, x + 6.5, y + 3.1, z + 4); gable(B, 'skyTin', x, y, z, 13, 8, 3.1, 1.3, 0, .6, 'cream'); facade(x, y - .1, z, 13, 8, 1); B.box('plank', x - 4, y, z + 4.2, x + 1, y + .45, z + 5.6); ELD[0] = x; ELD[1] = z + 9; }
  // 공방
  { const [x, z, y] = site(2, -82, 7); B.box('tanSide', x - 5.5, y - .5, z - 4.5, x + 5.5, y + 3.4, z + 4.5); gable(B, 'blackTile', x, y, z, 11, 9, 3.4, 1.5, 0, .5, 'tanSide'); facade(x, y - .1, z, 11, 9, 1); }
  // 도랑 (서쪽 농로 옆)
  for (const [k, , c] of W.roads) if (k === 3) for (let i = 0; i < c.length - 2; i += 2) { const mx = (c[i] + c[i + 2]) / 2, mz = (c[i + 1] + c[i + 3]) / 2; if (mx > -128 && mx < -84 && mz > -110 && mz < 62) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], L = Math.hypot(dx, dz), n = Math.ceil(L / 5); for (let q = 0; q < n; q++) for (const [o, w, kk, h] of [[2.6, .18, 'conc', .22], [4.0, .18, 'conc', .22], [3.3, 1.2, 'darkGlass', .05]]) { const f = (q + .5) / n, X = c[i] + dx * f - dz / L * o, Z = c[i + 1] + dz * f + dx / L * o; if (kk !== 'conc' || roadDist(X, Z) > .1) B.obox(kk, X, H(X, Z) + h - .2, Z, w, .4, L / n + .1, Math.atan2(dx, dz)); } } }
  // 관천교: 실제 길과 기계천이 만나는 곳
  for (const [k, , c] of W.roads) if (k < 3) for (const [p, , s] of W.water) if (!p) for (let i = 0; i < c.length - 2; i += 2) for (let j = 0; j < s.length - 2; j += 2) { const ax = c[i], az = c[i + 1], bx = c[i + 2] - ax, bz = c[i + 3] - az, ux = s[j + 2] - s[j], uz = s[j + 3] - s[j + 1], D = bx * uz - bz * ux; if (!D) continue; const t = ((s[j] - ax) * uz - (s[j + 1] - az) * ux) / D, v = ((s[j] - ax) * bz - (s[j + 1] - az) * bx) / D, x = ax + bx * t, z = az + bz * t; if (t < 0 || t > 1 || v < 0 || v > 1 || Math.hypot(x + 412, z - 96) > 90) continue; const ry = Math.atan2(bx, bz), y = H(x, z); BRIDGE = [x, z]; const C = Math.cos(ry), S = Math.sin(ry); B.obox('conc', x, y - .15, z, 4.4, .5, 44, ry); for (const q of [-2.1, 2.1]) { B.obox('conc', x + q * C, y + .95, z - q * S, .16, .12, 44, ry); for (let m = -22; m <= 22; m += 2) B.obox('conc', x + q * C + m * S, y + .5, z - q * S + m * C, .18, .9, .18, ry); } }
  // 과속방지턱, 과수원 파란 그물
  for (const [k, , c] of W.roads) if (k === 0) for (let i = 0; i < c.length - 2; i += 2) for (const tz of [-40, 60]) if ((c[i + 1] - tz) * (c[i + 3] - tz) < 0 && Math.abs(c[i]) < 160) { const t = (tz - c[i + 1]) / (c[i + 3] - c[i + 1]), x = c[i] + (c[i + 2] - c[i]) * t, ry = Math.atan2(c[i + 2] - c[i], c[i + 3] - c[i + 1]); for (let q = 0; q < 6; q++) B.obox(q % 2 ? 'white' : 'yellow', x + (q - 2.5) * 1.15 * Math.cos(ry), H(x, tz) + .11, tz - (q - 2.5) * 1.15 * Math.sin(ry), 1.1, .06, 1.6, ry); }
  for (let i = 0; i < 4; i++) { const x = 50 + i * 10.4, z = 24, y = H(x, z); B.quad('net', [x, y + 3.4, z + 14], [x + 9.6, y + 3.4, z + 14], [x + 9.6, y + 3.4, z - 8], [x, y + 3.4, z - 8]); for (const [a, b] of [[0, 14], [9.6, 14], [0, 3], [9.6, 3], [0, -8], [9.6, -8]]) B.cyl('steel', x + a, y, z + b, .035, .035, 3.4, 5); }
  // 버스정류장, 정자, 불원사
  for (const [x, z, s] of [[96.6, 90, 1], [116.5, 94, -1], BUS2()]) { const y = gy(x, z); B.box('conc', x - 1.2, y - .3, z - 2, x + 1.2, y + .14, z + 2).box('glass', x - s * 1.05 - .03, y + .2, z - 1.8, x - s * 1.05 + .03, y + 2.3, z + 1.8).box('green', x - 1.3, y + 2.4, z - 2.1, x + 1.3, y + 2.55, z + 2.1, false).box('woodRed', x - s * .9 - .2, y + .5, z - 1.5, x - s * .9 + .2, y + .56, z + 1.5); for (const [a, b] of [[-1.1, -1.9], [1.1, -1.9], [-1.1, 1.9], [1.1, 1.9]]) B.cyl('steel', x + a, y, z + b, .04, .04, 2.4, 8); }
  { const x = 370, z = 12, y = gy(x, z); B.box('conc', x - 2.8, y - .6, z - 2.2, x + 2.8, y + .35, z + 2.2).box('plank', x - 2.6, y + .35, z - 2, x + 2.6, y + .5, z + 2); for (const [a, b] of [[-2.4, -1.8], [0, -1.8], [2.4, -1.8], [-2.4, 1.8], [0, 1.8], [2.4, 1.8]]) { B.cyl('woodRed', x + a, y + .5, z + b, .13, .12, 2.5, 12); solid(x + a - .13, y, z + b - .13, x + a + .13, y + 3, z + b + .13); } hip(B, x, y + 3, z, 7.4, 6, 1.9); }
  { const x = 248, z = -112, y = gy(x, z); B.box('granite', x - 7, y - 1, z - 5, x + 7, y + .8, z + 5).box('granite', x - 1.5, y, z + 5, x + 1.5, y + .5, z + 5.8).box('orangeWall', x - 5.5, y + .8, z - 3.6, x + 5.5, y + 4, z + 3.4); for (let i = 0; i < 6; i++) B.cyl('woodRed', x - 5.6 + i * 2.24, y + .8, z + 3.7, .18, .17, 3.3, 14); for (let i = 0; i < 5; i++) B.box('teal', x - 5.3 + i * 2.24, y + .9, z + 3.4, x - 3.55 + i * 2.24, y + 3.4, z + 3.48, false); B.box('teal', x - 6, y + 4, z - 4, x + 6, y + 4.45, z + 4.1, false); hip(B, x, y + 4.4, z, 17, 12.5, 3.3); }
  B.build(scene);
}
function hip(B, x, y, z, w, d, h) { // 처마 끝이 들린 기와지붕
  const n = 8, k = 'slate', g = (s, t) => { const a = 1 - t; return y + h * Math.pow(t, 1.35) + Math.pow(Math.abs(s), 3) * .55 * a; }; for (const q of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const P = (a, t) => { const s = a / n * 2 - 1, hw = w / 2 * (1 - t * .32); return [x + s * hw * q, g(s, t), z + q * d / 2 * (1 - t)]; }; B.quad(k, P(i, j / 5), P(i + 1, j / 5), P(i + 1, (j + 1) / 5), P(i, (j + 1) / 5)); const Q = (a, t) => { const s = a / n * 2 - 1; return [x + q * w / 2 * (1 - t * .32), g(s, t), z - q * s * d / 2 * (1 - t)]; }; B.quad(k, Q(i, j / 5), Q(i + 1, j / 5), Q(i + 1, (j + 1) / 5), Q(i, (j + 1) / 5)); } B.box('teal', x - w * .47, y - .12, z - d * .47, x + w * .47, y, z + d * .47, false).tube(k, [x - w * .34, y + h + .1, z], [x + w * .34, y + h + .1, z], .22, .22, 8);
}

export function buildNature(scene, houses) {
  const R = rng(77), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  const inst = (geo, m, list) => { const e = new THREE.InstancedMesh(geo, m, list.length); list.forEach(([x, y, z, k, r, kx], i) => { M.compose(p.set(x, y, z), q.setFromAxisAngle(up, r), s.set(k * (kx || 1), k, k * (kx || 1))); e.setMatrixAt(i, M); }); e.frustumCulled = false; scene.add(e); };
  // 소나무: 울퉁불퉁한 층을 가진 수관
  const cr = new Builder('c'); const G = []; for (const [y, r, h] of [[2.2, 1.5, 2.2], [3.5, 1.25, 2], [4.8, .85, 1.9]]) { const g = new THREE.ConeGeometry(r, h, 9, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const f = .75 + R() * .5; a.setXYZ(i, a.getX(i) * f + (R() - .5) * .3, a.getY(i) + (R() - .5) * .35 + y, a.getZ(i) * f); } g.computeVertexNormals(); G.push(g); } for (const g of G) cr.geo('thuja', g); const tmp = new THREE.Group(); cr.geo('bark', new THREE.CylinderGeometry(.1, .17, 2.6, 6, 1, true), 0, 1.1, 0); cr.build(tmp); const parts = tmp.children[0].children.map(m => m.geometry);
  const P1 = []; for (let i = 0; i < 60000 && P1.length < 3600; i++) { const r = 60 + 1100 * Math.sqrt(R()), a = R() * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r; if (slope(x, z, 14) < .19) continue; if (r < 600 && roadDist(x, z) < 3) continue; P1.push([x, H(x, z) - .2, z, 1 + R() * 1.1, R() * 6.28, .9 + R() * .4]); }
  inst(parts[0], new THREE.MeshStandardMaterial({ color: 0x36452a, roughness: 1, flatShading: true }), P1); inst(parts[1], mat('bark'), P1);
  // 과수원과 마을의 잎 진 나무
  for (let v = 0; v < 3; v++) { const b = new Builder('t'); const o = { h: 4 + v, r: .13 + v * .03, seed: 100 + v, spread: 1, crook: .7, depth: 4, trunk: .3, seg: 3 }; tree(b, 'barkDark', 0, 0, 0, o); const g = new THREE.Group(); b.build(g); tree(b, 'barkDark', 0, 0, 0, { ...o, depth: 2, seg: 2 }); b.build(g); const L = []; if (v < 2) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { if ((i + j) % 2 !== v) continue; const x = 48 + i * 5.2, z = -8 + j * 5.4; if (x < 97 && roadDist(x, z) > 1.5 && !houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 9)) L.push([x, H(x, z), z, .75 + R() * .25, R() * 6]); } for (let i = 0; i < 260; i++) { const r = 40 + R() * 800, a = R() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r, dd = roadDist(x, z); if (dd < 1 || dd > 30 || (x > -36 && x < 20 && z > -48 && z < 23) || houses.some(h => Math.hypot(h[0] - x, h[1] - z) < 11)) continue; L.push([x, H(x, z), z, .8 + R() * .7, R() * 6]); } const nr = q => Math.hypot(q[0], q[2]) < 110; inst(g.children[0].children[0].geometry, mat('barkDark'), L.filter(nr)); inst(g.children[1].children[0].geometry, mat('barkDark'), L.filter(q => !nr(q))); }
  // 큰길 전봇대와 전선
  const B = new Builder('poles'); const line = (c, off, st) => { let last = null; for (let i = 0; i < c.length - 2; i += 2) { const dx = c[i + 2] - c[i], dz = c[i + 3] - c[i + 1], L = Math.hypot(dx, dz) || 1; if (Math.hypot(c[i], c[i + 1]) > 700) { last = null; continue; } for (let t = last ? Math.max(0, st - Math.hypot(c[i] - last[3], c[i + 1] - last[4])) : 0; t < L; t += st) { const rx = c[i] + dx * t / L, rz = c[i + 1] + dz * t / L, x = rx - dz / L * off, z = rz + dx / L * off, y = H(x, z); if (x > -36 && x < .5 && z > -10 && z < 11) continue; B.cyl('conc', x, y - .3, z, .17, .1, 10, 8).obox('grey', x, y + 9.2, z, 1.6, .09, .09, Math.atan2(dx, dz)); solid(x - .15, y, z - .15, x + .15, y + 8, z + .15); if (last && Math.hypot(last[0] - x, last[2] - z) < 90) for (const o of [-.65, 0, .65]) { let a = [last[0] - dz / L * o, last[1] + 9.3, last[2] + dx / L * o]; for (let k = 1; k <= 6; k++) { const f = k / 6, e = [last[0] + (x - last[0]) * f - dz / L * o, last[1] + (y - last[1]) * f + 9.3 - Math.sin(f * Math.PI) * .7, last[2] + (z - last[2]) * f + dx / L * o]; B.tube('black', a, e, .016, .016, 3); a = e; } } last = [x, y, z, rx, rz]; } } };
  for (const [k, n, c] of W.roads) if (k === 0) line(c, 5.2, 42); else if (n === '기북로333번길') line(c, 2.8, 36); B.build(scene, { cast: false });
}

// 은색 준중형 세단 (번호판은 비워 둠)
export function buildCar(B, x, z) {
  const S = (pts, half, k, taper = 0, bev = .05) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: half * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 4 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getZ(i) - half) * (1 - taper * Math.max(0, p.getY(i) - .9))); g.computeVertexNormals(); B.geo(k, g, x, 0, z); };
  S([[-2.18, .3], [-2.22, .55], [-2.15, .74], [-1.9, .83], [-1.0, .96], [1.5, 1.0], [2.05, .97], [2.2, .8], [2.2, .4], [2.1, .28]], .82, 'carpaint'); S([[-1.02, .96], [-.28, 1.38], [.2, 1.44], [.75, 1.41], [1.6, 1.0]], .74, 'carglass', .32, .03); S([[-.32, 1.4], [.2, 1.45], [.75, 1.42], [.68, 1.45], [.2, 1.48], [-.25, 1.43]], .6, 'carpaint', .1, .03);
  for (const a of [-1.36, 1.3]) for (const s of [-1, 1]) { const w = z + s * .8; B.geo('rubber', new THREE.CylinderGeometry(.32, .32, .2, 28), x + a, .32, w, 0, Math.PI / 2).geo('chrome', new THREE.CylinderGeometry(.2, .2, .21, 20), x + a, .32, w, 0, Math.PI / 2).geo('black', new THREE.CylinderGeometry(.37, .37, .16, 28), x + a, .34, w - s * .03, 0, Math.PI / 2); for (let i = 0; i < 5; i++) B.obox('grey', x + a, .32, w + s * .105, .03, .38, .01, 0, 0, i * Math.PI / 5); }
  for (const s of [-1, 1]) { const w = z + s; B.obox('carpaint', x - .75, 1.02, z + s * .93, .12, .13, .18).box('chrome', x - .9, .955, z + s * .865, x + 1.4, .975, z + s * .875, false).obox('white', x - 2.1, .7, z + s * .62, .2, .14, .36, s * .3).obox('red', x + 2.16, .82, z + s * .62, .14, .15, .36); for (const d of [-.05, .85]) B.box('chrome', x + d, .84, z + s * .872, x + d + .16, .865, z + s * .895, false); for (const d of [-.72, .2, 1.05]) B.box('grey', x + d, .4, z + s * .871, x + d + .008, .95, z + s * .874, false); B.obox('carpaint', x + .22, 1.2, z + s * .725, .07, .42, .03, 0, s * .2); void w; }
  B.box('black', x - 2.285, .36, z - .5, x - 2.26, .52, z + .5, false).box('chrome', x - 2.28, .6, z - .3, x - 2.25, .68, z + .3, false).box('sack', x - 2.3, .42, z - .26, x - 2.28, .53, z + .26, false).box('sack', x + 2.25, .6, z - .26, x + 2.265, .71, z + .26, false); solid(x - 2.25, 0, z - .88, x + 2.25, 1.0, z + .88); solid(x - .8, 1, z - .7, x + 1.2, 1.45, z + .7);
}
