import { buildAround, PLACES, LOTS } from './around.js';
import { initBigMap, mapOpen } from './bigmap.js';
import { THREE, Builder, solids, solid, mat, loading, tex, withCut, cutAt, inBox, toBox, moveBox } from './kit.js';
import { buildHome, F, bike, HT, NORTH, SOUTH } from './home.js';
import { Reflector } from '../lib/Reflector.js';
import { buildInterior } from './interior.js';
import { SEATS } from './cab.js';
import * as GB from './guestbook.js';
import * as TH from './things.js';
import { play, wake } from './sound.js';
import * as NET from './net.js';
import * as PT from './party.js';
import * as LS from './loose.js';
import * as WD from './world.js';
import * as LK from './look.js';
const $ = id => document.getElementById(id), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const touch = matchMedia('(pointer: coarse)').matches, Q = new URLSearchParams(location.search);

const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, .1, 14000); cam.rotation.order = 'YXZ';
const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 2048 : 4096, touch ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0xbcd4f2, 0x8c7c66, 1.1), room = new THREE.PointLight(0xffe2b8, 0, 9, 1.4); const win = new THREE.PointLight(0xffc987, 0, 13, 1.3); win.position.set(-20.4, 2.3, .9); scene.add(hemi, room, win); scene.fog = new THREE.Fog(0xb8cde0, 600, 9000);
const skyM = new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sd: { value: new THREE.Vector3() }, sc: { value: new THREE.Color() }, st: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float st;float h(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.7)))*43758.5);}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.42));float s=max(dot(v,sd),0.);c+=sc*(pow(s,900.)*6.+pow(s,24.)*.16+pow(s,4.)*.08);vec3 g=floor(v*160.);if(st>0.&&h(g)>.9975&&y>.03)c+=st*smoothstep(.5,.1,length(fract(v*160.)-.5));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyM); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

// 하늘빛 반사 (금속·유리·그늘에 자연스러운 빛)
const pm = new THREE.PMREMGenerator(renderer), envS = new THREE.Scene(); { const g = new THREE.Mesh(new THREE.SphereGeometry(9.5, 24, 12, 0, 6.3, PI / 2, PI / 2), new THREE.MeshBasicMaterial({ color: 0x6b6252, side: 1 })); envS.add(g); envS.userData.g = g; } let envRT;
function envUpdate(T) { envS.add(sky); envS.userData.g.material.color.set(T.g).multiplyScalar(.8); skyM.uniforms.st.value = 0; const n = pm.fromScene(envS, .03, .1, 50); scene.add(sky); skyM.uniforms.st.value = T.star || 0; scene.environment = n.texture; scene.environmentIntensity = T.ei; envRT?.dispose(); envRT = n; }
// ── 시간대 ──
// 시각(0~24)마다의 빛. 사이는 부드럽게 섞는다. 하루는 약 18분, 밤은 조금 빨리 지나간다
const NT = { s: 0x9db8ff, si: .9, h: 0x6d82b5, g: 0x35323a, hi: 1.0, top: 0x050a18, hor: 0x18233c, lamp: 1, ei: 1, ex: 1.4, star: 1, fg: 1 }, DAY = { s: 0xfff3e0, si: 4.3, h: 0xd5dfee, g: 0x94836c, hi: 1.25, top: 0x052a74, hor: 0x74a8de, lamp: 0, ei: .5, ex: 1.05, star: 0, fg: .8 };
const KEYS = [[0, NT], [5.7, NT], [6.9, { s: 0xffb27a, si: 1.6, h: 0x8b9fcb, g: 0x584c48, hi: .85, top: 0x274680, hor: 0xd9a184, lamp: .9, ei: .75, ex: 1.2, star: .15, fg: 1 }], [8.17, { s: 0xffd9a8, si: 2.9, h: 0xaec6e6, g: 0x7a6a58, hi: .95, top: 0x3f78c0, hor: 0xe6d2bd, lamp: .3, ei: .7, ex: 1.05, star: 0, fg: 1 }], [10.4, DAY], [15.2, DAY], [17.08, { s: 0xff9a55, si: 2.5, h: 0x9da5cc, g: 0x6d5648, hi: .75, top: 0x34508f, hor: 0xf2a56e, lamp: 1, ei: .6, ex: 1.15, star: 0, fg: 1 }], [18, { s: 0xff8a5a, si: 1, h: 0x7f8cba, g: 0x4b4144, hi: .85, top: 0x182650, hor: 0x96616a, lamp: 1, ei: .85, ex: 1.3, star: .35, fg: 1 }], [19.2, NT], [24, NT]];
const STOPS = [8.17, 13.83, 17.08, 21.5]; // T 로 건너뛰는 때: 아침 낮 노을 밤
const CK = ['s', 'h', 'g', 'top', 'hor'], T = { name: '', ...Object.fromEntries(CK.map(k => [k, new THREE.Color()])) }, tmpC = new THREE.Color();
const mixAt = (L, v) => { let i = 0; while (i < L.length - 2 && L[i + 1][0] <= v) i++; return [L[i][1], L[i + 1][1], clamp((v - L[i][0]) / (L[i + 1][0] - L[i][0]), 0, 1)]; }, smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let hour = 13.83, rush = null, envAt = -9, sunAt = -9, lampAt = -1, sunDir = new THREE.Vector3(), indoorK = 0;
function light(force) { // 지금 시각에 맞춰 하늘과 빛을 바꾼다
  const [A, B, f] = mixAt(KEYS, hour); for (const k of CK) T[k].set(A[k]).lerp(tmpC.set(B[k]), f); for (const k of ['si', 'hi', 'lamp', 'ei', 'ex', 'star', 'fg']) T[k] = A[k] + (B[k] - A[k]) * f;
  const day = hour > 7.1 && hour < 17.75, m = (hour + 24 - 18.2) % 24, [p, q, u] = mixAt([[7.1, 114], [8.17, 128], [13.83, 207], [17.08, 238], [17.75, 245]], hour), el = day ? 33 * Math.sin(PI * (hour - 7.1) / 10.65) : 52 * Math.sin(PI * clamp(m / 12.4, 0, 1)), az = day ? p + (q - p) * u : 95 + 170 * clamp(m / 12.4, 0, 1), k = smooth(el, 0, day ? 4 : 12);
  sun.color.copy(T.s); if (!day) sun.color.set(NT.s); sun.intensity = (day ? T.si : NT.si) * k; hemi.color.copy(T.h); hemi.groundColor.copy(T.g); hemi.intensity = T.hi; const U = skyM.uniforms; U.top.value.copy(T.top); U.hor.value.copy(T.hor); U.sc.value.copy(sun.color).multiplyScalar(k * (day ? 1 : .25)); U.st.value = T.star; scene.fog.color.copy(T.hor).multiplyScalar(T.fg);
  if (force || Math.abs(hour - sunAt) > (indoor ? .3 : .08)) { sunAt = hour; const a = az * PI / 180, e = Math.max(2.5, el) * PI / 180; sunDir.set(Math.cos(a - 141 * PI / 180) * Math.cos(e), Math.sin(e), -Math.cos(a - 51 * PI / 180) * Math.cos(e)); U.sd.value.copy(sunDir); shadowAt.set(1e9, 0, 0); }
  if (force || Math.abs(T.lamp - lampAt) > .02) { lampAt = T.lamp; mat('lamp').emissiveIntensity = .25 + T.lamp * 1.8; mat('tube').emissiveIntensity = .5 + T.lamp; TH.lamps(T.lamp); }
  if (force || Math.abs(hour - envAt) > .4) { envAt = hour; envUpdate(T); } const n = hour < 5.5 || hour >= 18.4 ? '밤' : hour < 7.4 ? '새벽' : hour < 11 ? '아침' : hour < 16 ? '낮' : '노을', t10 = Math.floor(hour * 6 + .001), l = `${n} ${String((t10 / 6 | 0) % 24).padStart(2, '0')}:${t10 % 6}0`; if (l !== T.name) $('time').lastChild.textContent = T.name = l;
}
function setTime(i) { hour = STOPS[i]; rush = null; light(true); }
function setHour(h, soft) { if (!Number.isFinite(h) || h < 0 || h > 24) return; if (soft) { rush = { to: h % 24, v: ((h - hour + 24) % 24) / 2.5 }; } else { hour = h % 24; rush = null; light(true); } }
function nextTime() { const h = rush ? rush.to : hour, n = STOPS.find(v => v > h + .3) ?? STOPS[0]; setHour(n, true); TH.onChange('time', n); }
let flowAt = 0; function flow(now) { // 실제 흐른 시간만큼 나아간다. 화면을 껐다 켜도 함께 있는 사람과 어긋나지 않는다
  let d = Math.min(3600, (now - flowAt) / 1000); flowAt = now; if (Q.has('shot') || !(d > 0)) return; if (rush) { const left = (rush.to - hour + 24) % 24, s = rush.v * Math.min(d, .1); if (s >= left || left > 23.9) { hour = rush.to; rush = null; light(true); } else { hour = (hour + s) % 24; light(); } return; }
  while (d > 0) { const s = Math.min(d, 5); hour = (hour + s * (hour > 19.5 || hour < 5.5 ? .036 : .018)) % 24; d -= s; } light();
}
const shadowAt = new THREE.Vector3(1e9, 0, 0);

// ── 문 ──
const doorList = [], doors = {
  add({ x, z, w, h, y, dir, side, kind, label, open = 0, hinge = 0 }) {
    x = cutAt('x', x); z = cutAt('z', z); withCut({}, () => {
    const g = new THREE.Group(), hs = hinge ? -1 : 1; g.position.set(x + (hinge && dir === 'x' ? w : 0), y, z + (hinge && dir === 'z' ? w : 0)); if (dir === 'z') g.rotation.y = -PI / 2; // 로컬 +x가 문 폭 방향
    const face = { door: 'door', edoor: 'edoor', vdoor: 'vdoor', wdoor: 'wdoor', alu: null }[kind], side0 = mat(kind === 'edoor' ? 'grey' : kind === 'alu' ? 'brownSide' : 'wood'), fm = face ? mat('@' + face) : side0, leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, .045), [side0, side0, side0, side0, fm, fm]);
    if (face) { const uv = leaf.geometry.attributes.uv, kn = kind === 'door' ? 0 : 1; for (const f of [0, 1]) if ((f ? 1 - hinge : hinge) === kn) for (let i = 16 + f * 4; i < 20 + f * 4; i++) uv.setX(i, 1 - uv.getX(i)); } // 손잡이는 늘 경첩 반대쪽
    leaf.position.set(hs * w / 2, h / 2, 0); leaf.castShadow = leaf.receiveShadow = true; g.add(leaf); if (kind === 'alu') { const gl = new THREE.Mesh(new THREE.BoxGeometry(w - .16, h * .5, .05), mat('frost')); gl.position.set(hs * w / 2, h * .68, 0); g.add(gl); }
    const pivot = new THREE.Group(); pivot.add(g); scene.add(pivot); const base = g.rotation.y;
    const s = dir === 'x' ? solid(x, y, z - .04, x + w, y + h, z + .04) : solid(x - .04, y, z, x + .04, y + h, z + w);
    doorList.push({ g, base, side, s, label, k: open, t: open ? 1 : 0, first: open, cx: dir === 'x' ? x + w / 2 : x, cz: dir === 'z' ? z + w / 2 : z, y, set() { g.rotation.y = base + this.side * this.k * 1.55; s.on = this.k < .3; } }); doorList.at(-1).set(); if (open) doorList.at(-1).t = open; });
  },
  // 옆으로 밀어 여는 문 한 짝. make 가 집 좌표로 문짝을 그린다
  slide({ x0, x1, z0, z1, y0, y1, dx = 0, dz = 0, label, make }) {
    const B = new Builder('slide'), n = solids.length; make(B); solids.length = n; const g = B.build(scene), s = solid(x0, y0, z0, x1, y1, z1);
    doorList.push({ label, k: 0, t: 0, cx: cutAt('x', (x0 + x1) / 2), cz: cutAt('z', (z0 + z1) / 2), y: y0, set() { g.position.set(dx * this.k, 0, dz * this.k); s.on = this.k < .4; } });
  },
  // 거실-부엌 유리 미닫이 네 짝: 바깥 두 짝은 붙박이, 가운데 두 짝이 양쪽으로 갈라져 열림
  glass() {
    const z0 = .13, z1 = 2.55, y1 = F + 2.05, h = y1 - F, w = z1 - z0; const mk = (u0, u1, x) => { const n = u1 - u0, e = new THREE.Group(); for (const r of [1, -1]) { const g = new THREE.PlaneGeometry(w * n, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, u0 + uv.getX(i) * n); const m = new THREE.Mesh(g, mat('@glassdoor')); m.rotation.y = r * PI / 2; m.position.x = r * .02; e.add(m); } e.position.set(x, F + h / 2, z1 - w * (u0 + u1) / 2); scene.add(e); return e; };
    const q = w / 4; mk(0, .25, -25.315); mk(.75, 1, -25.315); solid(-25.34, F, z1 - q, -25.29, y1, z1); solid(-25.34, F, z0, -25.29, y1, z0 + q);
    const L = [[mk(.25, .5, -25.265), 1, z1 - 2 * q], [mk(.5, .75, -25.265), -1, z0 + q]].map(([g, d, a]) => ({ g, d, oz: g.position.z, s: solid(-25.29, F, a, -25.24, y1, a + q) }));
    doorList.push({ label: '부엌 미닫이문', k: 0, t: 0, cx: -25.29, cz: (z0 + z1) / 2, y: F, set() { for (const e of L) { e.g.position.z = e.oz + e.d * this.k * q * .94; e.s.on = this.k < .4; } } }); doorList.at(-1).set();
  } };

// ── 충돌 ──
const hash = new Map(), CS = 4;
function indexSolids() { hash.clear(); for (const s of solids) for (let i = Math.floor(s.x0 / CS); i <= Math.floor(s.x1 / CS); i++) for (let j = Math.floor(s.z0 / CS); j <= Math.floor(s.z1 / CS); j++) { const k = i * 100003 + j; (hash.get(k) || hash.set(k, []).get(k)).push(s); } }
function near(x, z, r, out = new Set()) { for (let i = Math.floor((x - r) / CS); i <= Math.floor((x + r) / CS); i++) for (let j = Math.floor((z - r) / CS); j <= Math.floor((z + r) / CS); j++) for (const s of hash.get(i * 100003 + j) || []) if (s.on) out.add(s); if (Math.hypot(x - carAt.x, z - carAt.z) < r + 3) for (const s of carBox) if (s.on) out.add(s); return out; }
const RAD = .24, STEP = .37, TALL = 1.68;
const CAR0 = { x: -14.6, z: 1, yaw: PI / 2, y: 0, v: 0, st: 0, rx: 0, rz: 0, roll: 0 }, carAt = { ...CAR0 }, carBox = [{ on: true }, { on: true }]; let carG;
function parkCar() { const { x, z, y, yaw } = carAt, a = yaw - PI / 2; moveBox(carBox[0], x, z, 4.5, 1.76, a, y - .2, y + 1); moveBox(carBox[1], x + .2 * Math.cos(a), z - .2 * Math.sin(a), 2, 1.4, a, y + 1, y + 1.45); }
function headroom(x, z, y) { let c = 1e9; for (const s of near(x, z, .2)) if (s.y0 > y + 1.2 && s.y0 < c && inBox(s, x, z, .2)) c = s.y0; return c - TALL - .04; } // 머리 위 천장
function ground(x, z, y) { let g = WD.H(x, z); for (const s of near(x, z, .12)) if (s.y1 <= y + STEP && s.y1 > g && inBox(s, x, z, .12)) g = s.y1; return g; }
function pushR(p, s, RAD) { // 돌아간 상자에서 밀어내기
  const { hw, hd, c, s: n, cx, cz } = s.r; let [u, v] = toBox(s, p.x, p.z); const a = clamp(u, -hw, hw), b = clamp(v, -hd, hd), dx = u - a, dz = v - b, d = Math.hypot(dx, dz); if (d >= RAD) return false;
  if (d > 1e-5) { u = a + dx / d * RAD; v = b + dz / d * RAD; } else { const o = [u + hw, hw - u, v + hd, hd - v], i = o.indexOf(Math.min(...o)); if (i === 0) u = -hw - RAD; else if (i === 1) u = hw + RAD; else if (i === 2) v = -hd - RAD; else v = hd + RAD; }
  p.x = cx + u * c + v * n; p.z = cz - u * n + v * c; return true;
}
function push(p, RAD = .24, STEP = .37, TALL = 1.68) { for (let n = 0; n < 3; n++) { let hit = false; for (const s of near(p.x, p.z, RAD)) { if (s.y1 <= p.y + STEP || s.y0 >= p.y + TALL) continue; if (s.r) { if (pushR(p, s, RAD)) hit = true; continue; } const cx = clamp(p.x, s.x0, s.x1), cz = clamp(p.z, s.z0, s.z1); let dx = p.x - cx, dz = p.z - cz; const d = Math.hypot(dx, dz); if (d >= RAD) continue; hit = true; if (d > 1e-5) { p.x = cx + dx / d * RAD; p.z = cz + dz / d * RAD; } else { const o = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z], m = Math.min(...o), i = o.indexOf(m); if (i === 0) p.x = s.x0 - RAD; else if (i === 1) p.x = s.x1 + RAD; else if (i === 2) p.z = s.z0 - RAD; else p.z = s.z1 + RAD; } } if (!hit) break; } }

// ── 장소 ──
const SPOTS = [['대문 앞', 8.5, .4, PI / 2], ['마당', -9.5, -.6, PI / 2], ['거실', -21.9, 1.6, PI / 2, F], ['부엌', -26.1, 1.4, PI / 2 - .25, F], ['복도 거울', -25.0, -2.3, 2.45, F], ['동쪽 방', -24.8, -3.5, -.75, F], ['북쪽 방', -26.1, -3.45, .75, F], ['큰방', -24.7, 3.6, 2.75, F], ['옥상', -27.8, 2.6, -1.9, HT], ['장독대', -25.5, -7.75, 0], ['바깥 변소', -5.9, 5.6, -2.3], ['뒤란·논', -30.6, 5.2, PI / 2], ...[['버스정류장', 100.5, 84, PI], ['불원사', 232, -118.5, 0], ['모송정', 370, 22, 0]].map(([n, x, z, a]) => [n, ...WD.toHome(x, z), a + 31 * PI / 180])];
const P = { x: 8.5, y: 0, z: .4, vy: 0, yaw: PI / 2, pitch: -.02, third: false, bike: false, car: false, seat: 0, walk: 0, sp: 0 };
function go(i) { if (P.car) leaveCar(); P.sit = null; const [, x, z, yaw, y] = SPOTS[i]; av.rotation.y = yaw; Object.assign(P, { x, z, yaw, pitch: -.03, vy: 0, bike: false }); P.y = y ?? ground(x, z, WD.H(x, z) + .1); push(P); shadowAt.set(1e9, 0, 0); }

// ── 3인칭 아바타 ──
const av = LK.dress(LK.body(), LK.look), legs = [av.children[0], av.children[2]], arms = [av.children[1], av.children[3]]; scene.add(av);
const BIKE0 = { x: 1.9, z: 2.2, yaw: .2 }; let bikeG, bikeAt = { ...BIKE0 };

// ── 입력 ──
const keys = {}; let joy = null, look = null, drag = false, jv = [0, 0], push2 = false, started = false, menu = false;
addEventListener('keydown', e => { if (e.repeat) return; if (mapOpen) { if (e.code === 'KeyN' || e.code === 'Escape') bigMap.close(); return; } if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.code === 'Escape') { netPanel(false); NET.chat(false); GB.panel(false); } return; } if (piano.open) { if (e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.code === 'Escape') piano(false); else pianoKey(e.code); return; } keys[e.code] = 1; if (!started) return; if (GB.isOpen()) { keys[e.code] = 0; if (e.code === 'Escape' || e.code === 'KeyB') { e.preventDefault(); GB.panel(false); } return; } if (e.code === 'KeyB') { e.preventDefault(); return GB.panel(true); } if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey && NET.voice && !$('voice').hidden) return NET.voice.toggle(); if (e.code === 'KeyG') { e.preventDefault(); return netPanel(); } if (e.code === 'Escape') netPanel(false); if (PT.yutOpen()) { keys[e.code] = 0; if (e.code === 'Space') e.preventDefault(); return PT.yutKey(e.code); } if (e.code === 'Enter' && !/^(BUTTON|A)$/.test(e.target.tagName)) { e.preventDefault(); return chat(); } if (e.code === 'KeyE') act(); if (e.code === 'KeyF') act2(); if (e.code === 'KeyQ') swapSeat(); if (e.code === 'KeyV') view(); if (e.code === 'KeyN') openMap(); if (e.code === 'KeyH') restart(); if (e.code === 'KeyK') keyHelp(); if (e.code === 'Escape') keyHelp(false); if (e.code === 'KeyT') nextTime(); if (e.code === 'KeyM') places(); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const cv = $('c'), turn = (dx, dy, k) => { P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.45, 1.45); };
for (const [t, f] of [['pointerdown', e => { if (!started) spinD = e.clientX; }], ['pointermove', e => { if (spinD != null) { spin += (e.clientX - spinD) * (touch ? .02 : .012); spinD = e.clientX; } }], ['pointerup', () => { spinD = null; }], ['pointercancel', () => { spinD = null; }]]) addEventListener(t, e => { if (t !== 'pointerdown' || e.target.id === 'intro' || e.target.id === 'c') f(e); });
cv.addEventListener('pointerdown', e => { if (!started) return; if (PT.yutOpen() || piano.open) { try { cv.setPointerCapture(e.pointerId); } catch { } look ||= { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } if (e.pointerType === 'mouse') { if (document.pointerLockElement === cv) { if (e.button === 2) act2(); else act(); return; } drag = [e.clientX, e.clientY]; if (nolock) taps.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); try { const r = cv.requestPointerLock?.(); r?.catch?.(() => {}); } catch { } } else { taps.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); try { cv.setPointerCapture(e.pointerId); } catch { } if (e.clientX < innerWidth * .5 && !joy) { joy = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('joy').style.cssText = `display:block;left:${e.clientX - 56}px;top:${e.clientY - 56}px`; } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; } });
addEventListener('pointermove', e => { if (document.pointerLockElement === cv) return turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0022); if (drag && e.pointerType === 'mouse') { turn(e.clientX - drag[0], e.clientY - drag[1], .0045); drag = [e.clientX, e.clientY]; } if (joy?.id === e.pointerId) { let x = (e.clientX - joy.x) / 48, y = (e.clientY - joy.y) / 48; const r = Math.hypot(x, y), l = Math.max(1, r); push2 = r > (push2 ? 1.25 : 1.6); $('joy').classList.toggle('fast', push2); jv = [x / l, y / l]; $('nub').style.transform = `translate(${jv[0] * 40}px,${jv[1] * 40}px)`; } if (look?.id === e.pointerId) { turn(e.clientX - look.x, e.clientY - look.y, .0105); look.x = e.clientX; look.y = e.clientY; } });
const taps = new Map(); let nolock = false; document.addEventListener('pointerlockerror', () => { nolock = true; }); cv.addEventListener('contextmenu', e => e.preventDefault());
const up = e => { const q = taps.get(e.pointerId); taps.delete(e.pointerId); if (q && e.type === 'pointerup' && Math.hypot(e.clientX - q[0], e.clientY - q[1]) < 12 && performance.now() - q[2] < 400) tapAct(e.clientX, e.clientY); drag = false; if (joy?.id === e.pointerId) { joy = null; jv = [0, 0]; push2 = false; $('joy').classList.remove('fast'); $('joy').style.display = 'none'; $('nub').style.transform = ''; } if (look?.id === e.pointerId) look = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
const view = () => { P.third = !P.third; $('view').lastChild.textContent = P.third ? '3인칭' : '1인칭'; };
const rayC = { o: new THREE.Vector3(), d: new THREE.Vector3() }; // 화면 가운데나 손가락이 누른 자리로 뻗는 광선
function rayAt(x = innerWidth / 2, y = innerHeight / 2) { cam.updateMatrixWorld(); rayC.o.copy(cam.position); rayC.d.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(); return rayC; }
const toward = (r, x, y, z) => { const dx = x - r.o.x, dy = y - r.o.y, dz = z - r.o.z, l = Math.hypot(dx, dy, dz) || 1; return { l, a: Math.acos(clamp((dx * r.d.x + dy * r.d.y + dz * r.d.z) / l, -1, 1)) }; };
const riding = () => P.car ? { label: '자동차에서 내리기', car: 1 } : P.bike ? { label: '자전거에서 내리기', bike: 1 } : null;
const canBike = () => Math.hypot(bikeAt.x - P.x, bikeAt.z - P.z) < 1.9 && Math.abs(WD.H(bikeAt.x, bikeAt.z) - P.y) < 1 && !NET.user(1), canCar = () => carDist() < 1.5 && Math.abs(carAt.y - P.y) < 1.2 && freeSeat() >= 0 && Math.abs(NET.user(2)?.T?.v || 0) < 2;
const freeSeat = (from = 0) => { const T = NET.riders().map(q => q.seat); for (let i = 0; i < 5; i++) { const s = (from + i) % 5; if (!T.includes(s)) return s; } return -1; }, carBtn = () => ({ label: freeSeat() ? '같이 타기' : '자동차 타기', car: 1 });
// 물건이 아니라 몸으로 하는 일: 아래 큰 단추에 나온다
function button() { return riding() || (P.sit ? { stand: 1, label: '일어나기' } : canBike() ? { label: '자전거 타기', bike: 1 } : canCar() ? carBtn() : null); }
function thing(t) { return { th: t, label: TH.label(t), at: [t.x, t.y, t.z] }; }
function doorAt(ray) {
  let b = null, bd = ray ? 2.4 : 1.9; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), cone = .35;
  for (const d of doorList) { if (Math.abs(d.y - P.y) > 1) continue; const dx = d.cx - P.x, dz = d.cz - P.z, l = Math.hypot(dx, dz); if (l >= bd) continue; if (ray) { const ex = d.cx - ray.o.x, ez = d.cz - ray.o.z, f = Math.hypot(ray.d.x, ray.d.z) || 1e-6, m = Math.hypot(ex, ez), s = (ex * ray.d.x + ez * ray.d.z) / f, h = ray.o.y + ray.d.y / f * m - d.y; if (s <= 0 || Math.sqrt(Math.max(0, m * m - s * s)) > .55 || h < -.1 || h > 2.15) continue; } else if (!(l < .8 || (dx * fx + dz * fz) / l > cone)) continue; bd = l; b = d; }
  return b && { door: b, l: bd, label: `${b.label} ${b.t > .3 ? '닫기' : '열기'}`, at: [b.cx, b.y + 1.1, b.cz] };
}
function target(tap) { // tap: 손가락이 누른 자리의 광선. 없으면 화면 가운데
  const on = riding(); if (on) return on; const r = tap || rayAt(), aim = tap || P.third, q = TH.pick(aim ? .1 : .38, aim ? r : undefined); if (q && q.s < (aim ? .03 : .06)) return thing(q.t);
  const far = P.third ? 7 : 2.6 + (P.sit ? .8 : 0), h = LS.ray(r.o, r.d, far); let L = null, d = null;
  if (h) { const at = [r.o.x + r.d.x * h.d, r.o.y + r.d.y * h.d, r.o.z + r.d.z * h.d]; if (TH.reach(...at) < 2.1 && TH.clear(r.o, r.d, h.d)) { const t = LS.owner(h.p); L = t && !t.off?.() ? thing(t) : { knock: h.p.k, at }; } }
  d = doorAt(tap); if (L?.th) return L; if (d) return d; if (q) return thing(q.t); if (P.third && !tap) { const f = TH.pick(.38); if (f) return thing(f.t); }
  if (tap) { if (canBike() && toward(tap, bikeAt.x, P.y + .6, bikeAt.z).a < .5) return { label: '자전거 타기', bike: 1 }; const c = toward(tap, carAt.x, carAt.y + .8, carAt.z); if (canCar() && c.a < Math.atan(2 / c.l)) return carBtn(); } else { const b = button(); if (b && !b.stand) return b; }
  return L || (tap ? null : button());
}
function sit(s) { // 불가의 상자에 앉기. 걷거나 뛰면 일어난다
  if ([...NET.peers.values()].some(q => q.mode === 3 && Math.hypot(q.x - s.x, q.z - s.z) < .3)) return NET.say('다른 사람이 앉아 있어요'); P.sit = s; Object.assign(P, { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: -.32, vx: 0, vz: 0, vy: 0, sp: 0, on: true }); av.rotation.y = s.yaw; play('knock', s, 'soft'); renderer.shadowMap.needsUpdate = true;
}
let was3 = null; // 윷놀이 자리: 방석에 앉고, 창이 열려 있는 동안 내 모습을 앞에서 본다
function seatView(s, yaw, pitch) { if (was3 == null) was3 = P.third; if (!P.third) view(); P.sit = s; Object.assign(P, { x: s.x, y: s.y, z: s.z, yaw, pitch, vx: 0, vz: 0, vy: 0, sp: 0, on: true }); av.rotation.y = s.yaw; eye = P.y + .82; camD = null; }
function seatDone() { if (was3 != null && P.third !== was3) view(); was3 = null; P.yaw = P.sit.yaw; P.pitch = -.3; }
function yutSit(s) {
  if (s) { const o = P.sit; if (o && o.i === 'yut' && was3 != null && Math.hypot(o.x - s.x, o.z - s.z) < .01) return; seatView(s, s.yaw + PI - .62, -.4); }
  else if (P.sit?.i === 'yut') { seatDone(); if (!PT.yutSeated()) stand(); }
}
const posed = () => P.sit && (PT.yutOpen() || piano.open);
function stand() { const s = P.sit; if (!s) return; P.sit = null; const k = s.floor ? -.4 : s.back ? -.5 : .42; P.x -= Math.sin(s.yaw) * k; P.z -= Math.cos(s.yaw) * k; push(P); P.y = ground(P.x, P.z, s.y - .05); hop = 0; }
function carDist() { const a = carAt.yaw - PI / 2, c = Math.cos(a), n = Math.sin(a), x = P.x - carAt.x, z = P.z - carAt.z; return Math.hypot(Math.max(0, Math.abs(x * c - z * n) - 2.25), Math.max(0, Math.abs(x * n + z * c) - .88)); } // 차체까지 거리
let tgt = null; function act(t = target()) { wake(); if (!t) return false; if (t.th) return TH.use(t.th); if (t.knock) return play('knock', { x: t.at[0], y: t.at[1], z: t.at[2] }, LS.sound(t.knock)); if (t.stand) return stand(); if (P.sit) stand(); if (t.car) return P.car ? P.seat && Math.abs(carAt.v) > 2 ? NET.say('차가 멈추면 내릴 수 있어요') : leaveCar() : enterCar(); if (t.bike) { if (P.bike) { bikeAt = { x: P.x, z: P.z, yaw: P.yaw + PI / 2 }; P.bike = false; NET.vehicles(); const q = { x: P.x + Math.cos(P.yaw) * .7, y: P.y, z: P.z - Math.sin(P.yaw) * .7 }; push(q); P.x = q.x; P.z = q.z; } else { P.bike = true; P.x = bikeAt.x; P.z = bikeAt.z; } } else { const d = t.door; d.t = d.t > .3 ? 0 : 1; play(d.t ? 'door' : 'close', { x: d.cx, y: d.y + 1, z: d.cz }); TH.onChange('door', doorList.indexOf(d), d.t); } }
function tapAct(x, y) { const t = target(rayAt(x, y)); act(t); if (t) { const e = $('tapped'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } } // 물건을 바로 누르기
const mv = new THREE.Vector3(); function mark() { // 지금 고른 물건 위의 작은 이름표
  const e = $('mark'), t = tgt; if (!t?.at || t.knock || PT.yutOpen() || piano.open) { e.hidden = true; return; } mv.set(...t.at).project(cam); const w = innerWidth, h = innerHeight; e.hidden = mv.z > 1; if (e.textContent !== t.label) e.textContent = t.label; e.classList.toggle('no', !t.label); e.style.transform = `translate(${clamp((mv.x + 1) / 2 * w, 70, w - 70).toFixed(1)}px,${clamp((1 - mv.y) / 2 * h, 130, h - 150).toFixed(1)}px)`; }
function act2() { if (!P.car || P.seat) return; wake(); play('horn', { x: P.x, y: P.y + 1.5, z: P.z }); TH.onChange('horn'); } // 경적
function takeSeat(s) { P.seat = s; rideYaw = null; if (!s) { carAt.v = carAt.st = 0; NET.vehicles(); } hop = 0; renderer.shadowMap.needsUpdate = true; }
function swapSeat() { // 다음 빈자리로. 운전자는 차가 섰을 때만
  if (!P.car) return; wake(); if (!P.seat && Math.abs(carAt.v) > .5) return NET.say('차를 세우면 자리를 바꿀 수 있어요'); const s = freeSeat(P.seat + 1), was = P.seat; if (s < 0 || s === was) return; if (!was) NET.vehicles(); takeSeat(s); NET.say(SEATN[s] + '에 앉았어요');
}
const SEATN = ['운전석', '조수석', '뒷자리 왼쪽', '뒷자리 오른쪽', '뒷자리 가운데']; let rideYaw = null;
function bump() { const s = freeSeat(P.seat + 1); if (s < 0) leaveCar(); else { takeSeat(s); NET.say('다른 사람이 먼저 앉아서 ' + SEATN[s] + '에 앉았어요'); } } // 같은 자리에 둘이 앉으면 한 사람이 옆으로
function ride() { // 다른 사람이 모는 차를 따라간다
  const D = NET.user(2), C = carAt; C.v = D?.T?.v || 0; if (rideYaw != null) P.yaw += Math.atan2(Math.sin(C.yaw - rideYaw), Math.cos(C.yaw - rideYaw)); rideYaw = C.yaw; Object.assign(P, { x: C.x, y: C.y, z: C.z, vx: 0, vz: 0, vy: 0, on: true, sp: Math.abs(C.v) });
}
const seatV = new THREE.Vector3(); function seatBody(b, i) { const s = SEATS[i]; b.userData.car = true; b.scale.setScalar(s.s); b.position.copy(seatV.set(...s.at).applyMatrix4(carG.matrix)); b.quaternion.copy(carG.quaternion).multiply(cabQ); }
function unseat(b) { if (!b.userData.car) return; b.userData.car = false; b.scale.setScalar(.95); b.rotation.set(0, P.yaw, 0); }
function enterCar() { const seat = freeSeat(); if (seat < 0) return; P.car = true; P.bike = false; carBox.forEach(b => b.on = false); takeSeat(seat); Object.assign(P, { x: carAt.x, z: carAt.z, y: carAt.y, yaw: carAt.yaw, pitch: -.1, vx: 0, vz: 0, vy: 0, was: P.third }); if (!P.third) view(); $('jump').textContent = '브레이크'; }
function leaveCar() { // 왼쪽 → 오른쪽 → 뒤 → 앞 가운데 막히지 않은 쪽으로 내린다
  const seat = P.seat, side = seat === 1 || seat === 3 ? -1.35 : 1.35, a0 = seat > 1 ? -.7 : .3; P.car = false; P.seat = 0; carAt.v = 0; carBox.forEach(b => b.on = true); parkCar(); if (!seat) NET.vehicles(); const f = [-Math.sin(carAt.yaw), -Math.cos(carAt.yaw)], l = [f[1], -f[0]]; let best = null;
  for (const [a, b] of [[a0, side], [a0, -side], [-2.8, 0], [2.8, 0]]) { const q = { x: carAt.x + f[0] * a + l[0] * b, z: carAt.z + f[1] * a + l[1] * b, y: carAt.y }, o = [q.x, q.z]; push(q); const m = Math.hypot(q.x - o[0], q.z - o[1]) + (WD.inWater(q.x, q.z, q.y) ? 9 : 0) + Math.abs(ground(q.x, q.z, q.y) - q.y); if (!best || m < best.m) best = { q, m }; if (m < .3) break; }
  P.x = best.q.x; P.z = best.q.z; P.y = ground(P.x, P.z, carAt.y); P.vx = P.vz = P.vy = 0; P.pitch = -.03; if (P.third !== P.was) view(); $('jump').textContent = '점프'; $('spd').hidden = true;
}
// 처음부터: 자동차와 자전거를 제자리에 두고 우리 집 대문 앞으로
function restart() { if (P.car) leaveCar(); if (!NET.riders().length) { Object.assign(carAt, CAR0); carAt.y = carY0; parkCar(); } if (!NET.user(1)) bikeAt = { ...BIKE0 }; if (menu) places(); if (running) { running = false; $('run').setAttribute('aria-pressed', false); } P.vx = P.vz = P.sp = 0; go(0); NET.vehicles(); }
let carY0 = 0;
function modal(on) { for (const k in keys) keys[k] = 0; if (!on) return; more(false); joy = look = null; jv = [0, 0]; $('joy').style.display = 'none'; document.exitPointerLock?.(); if (menu) places(); keyHelp(false); netPanel(false); }
function netPanel(on = $('netbox').hidden) { $('netbox').hidden = !on; $('net').setAttribute('aria-expanded', on); for (const k in keys) keys[k] = 0; if (on) { GB.panel(false); if (menu) places(); keyHelp(false); more(false); NET.chat(false); document.exitPointerLock?.(); if (!touch && !NET.online() && !$('nick').value) $('nick').focus(); } }
function chat() { for (const k in keys) keys[k] = 0; if (!NET.chat(true)) { NET.say('같이하기에 들어가면 대화할 수 있어요'); return netPanel(true); } if (menu) places(); more(false); keyHelp(false); netPanel(false); document.exitPointerLock?.(); }
function more(on = !$('info').classList.contains('open')) { $('info').classList.toggle('open', on); $('chat').classList.toggle('off', on); $('more').setAttribute('aria-expanded', on); if (on) { if (menu) places(); netPanel(false); NET.chat(false); } } // 핸드폰의 메뉴
function keyHelp(on = $('keys').hidden) { $('keys').hidden = !on; $('keyb').setAttribute('aria-expanded', on); if (on) { if (menu) places(); document.exitPointerLock?.(); } }
// 피아노: 흰 건반 열, 검은 건반 일곱. 자판은 A~; 줄이 흰 건반, 윗줄이 검은 건반
const PK = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76 };
const press = [0, 0]; function pianoNote(n) { press[n < 66 ? 0 : 1] = 1; play('note', TH.PIANO, n); TH.onChange('note', n); const b = document.querySelector(`#pk [data-n="${n}"]`); b?.classList.add('on'); setTimeout(() => b?.classList.remove('on'), 160); }
const pianoKey = c => { if (PK[c]) pianoNote(PK[c]); };
function piano(on) {
  if (!!piano.open === on) return; piano.open = on; $('piano').hidden = !on; $('hud').classList.toggle('play', on); if (on) { const s = TH.STOOL; if (![...NET.peers.values()].some(q => q.mode === 3 && Math.hypot(q.x - s.x, q.z - s.z) < .3)) seatView(s, s.yaw - .85, -.24); } else if (P.sit?.i === 'piano') { seatDone(); stand(); } for (const k in keys) keys[k] = 0; if (!on) return; joy = look = null; jv = [0, 0]; $('joy').style.display = 'none'; document.exitPointerLock?.(); if (menu) places(); keyHelp(false);
  if (!$('pk').firstChild) { let w = 0; for (let n = 60; n <= 76; n++) { const bl = [1, 3, 6, 8, 10].includes(n % 12), b = document.createElement('button'); b.dataset.n = n; b.className = bl ? 'b' : 'w'; b.style.left = (bl ? w * 10 - 3 : w * 10) + '%'; if (!bl) { b.textContent = '도레미파솔라시도레미'[w]; w++; } b.setAttribute('aria-label', '건반 ' + '도 도# 레 레# 미 파 파# 솔 솔# 라 라# 시'.split(' ')[n % 12]); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); wake(); pianoNote(n); }); b.addEventListener('click', e => { if (e.detail === 0) pianoNote(n); }); $('pk').append(b); } }
}
TH.setPiano(() => piano(true));
function places() { menu = !menu; if (menu) { GB.panel(false); keyHelp(false); netPanel(false); more(false); NET.chat(false); } $('places').hidden = !menu; $('go').setAttribute('aria-expanded', menu); if (menu) document.exitPointerLock?.(); }
const MENU = ['대문 앞', '거실', '옥상', '마을회관', '기북사람들', '기북초등학교', '기북교회', '은천저수지 둑'], spotButtons = () => SPOTS.forEach(([n], i) => { if (!MENU.includes(n)) return; const b = document.createElement('button'); b.textContent = n; b.onclick = () => { go(i); if (menu) places(); }; $('places').append(b); });
// 다른 손가락이 조이스틱을 잡고 있으면 click 이 오지 않으므로 손이 닿는 순간에 반응한다. click 은 키보드용
// 누르는 순간 열린 창이 손가락 밑에 오면, 손을 뗄 때 생기는 클릭이 그 창의 단추를 누른다. 그런 클릭은 버린다
let pressed = null; addEventListener('pointerdown', () => { pressed = null; }, true); addEventListener('click', e => { if (pressed && e.detail && !pressed.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
const tap = (id, fn, off) => { const e = $(id); e.addEventListener('pointerdown', q => { pressed = e; q.preventDefault(); q.stopPropagation(); if (off) try { e.setPointerCapture(q.pointerId); } catch { } fn(); }); if (off) for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) e.addEventListener(n, off); e.addEventListener('click', q => { if (q.detail === 0) { fn(); if (off) setTimeout(off, 120); } }); e.addEventListener('contextmenu', q => q.preventDefault()); };
let running = false, hop = 0; tap('map', () => openMap()); tap('home', () => { more(false); restart(); }); tap('more', () => more()); $('say').addEventListener('click', () => $('chatform').hidden ? chat() : NET.chat(false)); /* 아이폰 자판은 클릭에서만 뜬다 */ tap('keyb', () => keyHelp()); tap('keyx', () => keyHelp(false)); tap('go', places); tap('bookb', () => GB.panel(true)); tap('net', () => netPanel()); tap('netx', () => netPanel(false)); tap('time', () => nextTime()); tap('view', view); tap('act', () => act()); tap('mark', () => act()); tap('act2', () => act2()); tap('seat', swapSeat); tap('pianox', () => piano(false)); tap('run', () => { running = !running; $('run').setAttribute('aria-pressed', running); }); tap('jump', () => { hop = 2; $('jump').classList.add('on'); }, () => { if (hop === 2) hop = P.car ? 0 : 1; $('jump').classList.remove('on'); });

// ── 지도 (북쪽이 위) ──
let bigMap; const openMap = () => { for (const q in keys) keys[q] = 0; joy = look = null; jv = [0, 0]; push2 = false; $('joy').style.display = 'none'; bigMap.toggle(); };
const HOUSE = [[-29, -6.3], [-21.8, -6.3], [-21.8, -1.5], [-20, -1.5], [-18.85, .2], [-18.85, 1.5], [-20, 3.2], [-20.6, 3.2], [-20.6, 7.5], [-26.45, 7.5], [-26.45, 5.7], [-29, 5.7]];
const mc = $('map'), mx = mc.getContext('2d'); let mapC; const NX = -.7771, NZ = -.6293, EX = .6293, EZ = -.7771, MS = .62, MH = 900; const toM = (x, z) => [(x * EX + z * EZ + MH) * MS, (MH - (x * NX + z * NZ)) * MS];
function drawMap() { mapC = document.createElement('canvas'); mapC.width = mapC.height = MH * 2 * MS; const c = mapC.getContext('2d'); c.fillStyle = '#e7e0cf'; c.fillRect(0, 0, 2e3, 2e3); { const q = document.createElement('canvas'), w = q.width = q.height = Math.ceil(mapC.width / 8), g = q.getContext('2d'), d = g.createImageData(w, w); for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) { const e = i * 8 / MS - MH, n = MH - j * 8 / MS; if (WD.wood(...WD.toMap(e * EX + n * NX, e * EZ + n * NZ))) d.data.set([185, 197, 160, 255], (j * w + i) * 4); } g.putImageData(d, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(q, 0, 0, w * 8, w * 8); }
  const path = (p, f) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](...toM(p[i], p[i + 1])); f ? c.fill() : c.stroke(); }; c.lineJoin = c.lineCap = 'round'; c.fillStyle = c.strokeStyle = '#7fb0c4'; c.lineWidth = 3; for (const [k, , p] of WD.water()) path(p, k); for (const [k, , p] of WD.roads()) { c.strokeStyle = k ? '#fff' : '#e9a94b'; c.lineWidth = [6, 4, 3, 2][k]; path(p); } c.fillStyle = '#a5522f'; c.beginPath(); for (const [a, b] of HOUSE) c.lineTo(...toM(a, b)); c.fill(); for (const h of houses) { c.fillStyle = '#b3a894'; const [a, b] = toM(...h); c.fillRect(a - 2.5, b - 2.5, 5, 5); } }
function mini() { const s = mc.width, [a, b] = toM(P.x, P.z), z = P.car ? .8 : P.bike ? 1 : 1.7; mx.fillStyle = '#b9c5a0'; mx.fillRect(0, 0, s, s); mx.save(); mx.translate(s / 2, s / 2); mx.scale(z, z); mx.drawImage(mapC, -a, -b); mx.restore(); for (const q of NET.peers.values()) if (q.T) { const [c, d] = toM(q.x, q.z), h = Math.min(1, (s / 2 - 12) / (Math.hypot(c - a, d - b) * z || 1)); mx.fillStyle = '#' + q.color.toString(16).padStart(6, '0'); mx.strokeStyle = '#fff'; mx.lineWidth = 2.5; mx.beginPath(); mx.arc(s / 2 + (c - a) * z * h, s / 2 + (d - b) * z * h, 7, 0, 7); mx.fill(); mx.stroke(); } mx.save(); mx.translate(s / 2, s / 2); mx.rotate(Math.atan2(-Math.sin(P.yaw) * EX - Math.cos(P.yaw) * EZ, -Math.sin(P.yaw) * NX - Math.cos(P.yaw) * NZ)); mx.fillStyle = '#1d4f8f'; mx.strokeStyle = '#fff'; mx.lineWidth = 2.5; mx.beginPath(); mx.moveTo(0, -13); mx.lineTo(9, 10); mx.lineTo(0, 5); mx.lineTo(-9, 10); mx.closePath(); mx.fill(); mx.stroke(); mx.restore(); mx.fillStyle = '#26323a'; mx.font = '700 18px sans-serif'; mx.textAlign = 'center'; mx.fillText('N', s / 2, 20); }
function where() { const { x, y, z } = P; if (y > 3 && x < -18.4 && x > -30.2 && z > -7 && z < 8) return '옥상'; if (y > .5 && x > -28.9 && x < -18.8 && z > -6.4 && z < 7.4) { if (z < -1.4 && x > -21.9) return '현관 앞'; if (z < -2.95) return x > -25.5 ? '동쪽 방' : '북쪽 방'; if (z < -.9 && x < -23.4) return x < -26.65 ? '욕실' : '복도'; if (z < -1.3) return '현관'; if (z > 3.02) return x < -26.6 ? '다용도실' : '큰방'; return x > -20.14 ? '온실' : x < -25.29 ? '부엌' : '거실'; } if (x > -32 && x < 0 && z > -10.2 && z < 11.6) { if (z > 6 && x > -3.7 && x < -1) return '바깥 변소'; if (z > 6 && x > -17.2 && x < -9.2) return x > -12.7 ? '사랑방' : '사과창고'; if (x < -28.8 || x < -26.3 && z > 5.6 && z < 9.9) return '뒤란'; return '마당'; } if (Math.hypot(x, z) < 45) return '집 앞'; const [mx, mz] = WD.toMap(x, z); if (Math.hypot(mx - 232, mz + 132) < 35) return '불원사'; if (Math.hypot(mx - 103, mz - 95) < 25) return '버스정류장'; if (Math.hypot(x - WD.HALL[0], z - WD.HALL[1] + 8) < 24) return '마을회관'; if (Math.hypot(x - WD.ELD[0], z - WD.ELD[1] + 6) < 16) return '경로당'; if (Math.hypot(x - WD.BRIDGE[0], z - WD.BRIDGE[1]) < 40) return '관천교'; if (mx > -262 && mx < -80 && mz > -100 && mz < 160) return '옛 마을'; if (Math.hypot(mx - 370, mz - 10) < 30) return '모송정'; for (const [n, x, z] of PLACES) if (Math.hypot(mx - x, mz - z) < 45) return n; return '기북면'; }

// ── 루프 ──
let homeG, inG, houses = [], T0 = 0, fc = 0, ft = 0, pr = 1; const camP = new THREE.Vector3(); let eye = 1.6;
function size() { pr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 1.75, pr || 9); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 86 : 74; cam.updateProjectionMatrix(); mirrorSize(); }
addEventListener('resize', size);
function drive(dt, f, r) { // 앞바퀴로 도는 차. 앞·가운데·뒤 원 세 개로 부딪힘을 본다
  const C = carAt, fast = keys.ShiftLeft || keys.ShiftRight || running, top = fast ? 25 : 13, brake = keys.Space || hop === 2; let a = 0;
  if (brake) a = -Math.sign(C.v) * 13; else if (f > .08) a = C.v < -.3 ? 12 : f * (fast ? 6.5 : 4.6) * Math.max(0, 1 - C.v / (top * f)); else if (f < -.08) a = C.v > .3 ? -11 : f * 3.6 * Math.max(0, 1 + C.v / 5); else a = -C.v * .55 - Math.sign(C.v) * .5;
  const v0 = C.v; C.v += a * dt; if ((brake || Math.abs(f) <= .08) && v0 * C.v <= 0) C.v = 0; if (C.v > top) C.v += (top - C.v) * Math.min(1, dt * 1.5);
  C.st += (-r * .58 / (1 + Math.abs(C.v) * .085) - C.st) * Math.min(1, dt * 7); const n = Math.max(1, Math.ceil(Math.abs(C.v) * dt / .15)), h = dt / n, yaw0 = C.yaw;
  for (let i = 0; i < n; i++) {
    const x = C.x, z = C.z, y = C.yaw; C.yaw += C.v * Math.tan(C.st) / 2.66 * h; const s = Math.sin(C.yaw), c = Math.cos(C.yaw); C.x = clamp(C.x - s * C.v * h, -8000, 8000); C.z = clamp(C.z - c * C.v * h, -8000, 8000); let hit = 0;
    for (const o of [1.38, -1.38, 0]) { const q = { x: C.x - s * o, z: C.z - c * o, y: C.y }, ox = q.x, oz = q.z; push(q, .9, .28, 1.45); const dx = q.x - ox, dz = q.z - oz; if (dx || dz) { hit = Math.max(hit, Math.hypot(dx, dz)); C.x += dx; C.z += dz; C.yaw += clamp((dx * -c + dz * s) * Math.sign(o) * .22, -.02, .02); } }
    const at = o => [C.x - Math.sin(C.yaw) * o, C.z - Math.cos(C.yaw) * o], y1 = ground(...at(1.33), C.y + .1), y2 = ground(...at(-1.33), C.y + .1), rise = Math.max(y1, y2) - C.y;
    if ([2, 0, -2].some(o => WD.inWater(...at(o), C.y)) || rise > .55) { C.x = x; C.z = z; C.yaw = y; C.v *= -.15; break; }
    if (hit > .002) { const dx = C.x - x, dz = C.z - z, w = (-dx * s - dz * c) / h; if (Math.abs(w) < Math.abs(C.v)) C.v += (w - C.v) * .5; }
  }
  { const s = Math.sin(C.yaw), c = Math.cos(C.yaw), g = (o, u) => ground(C.x - s * o + c * u, C.z - c * o - s * u, C.y + .1), F1 = (g(1.33, .7) + g(1.33, -.7)) / 2, R1 = (g(-1.33, .7) + g(-1.33, -.7)) / 2, L1 = (g(1.33, -.7) + g(-1.33, -.7)) / 2, Q1 = (g(1.33, .7) + g(-1.33, .7)) / 2, k = Math.min(1, dt * 12); C.y += ((F1 + R1) / 2 - C.y) * k; C.rx += (Math.atan2(F1 - R1, 2.66) - C.rx) * k; C.rz += (Math.atan2(Q1 - L1, 1.4) - C.rz) * k; C.v -= Math.sin(C.rx) * 5 * dt * (Math.abs(C.v) > .3 || Math.abs(f) > .08 ? 1 : 0); }
  C.roll += C.v * dt / .32; P.yaw += C.yaw - yaw0; if (!look && !drag && Math.abs(C.v) > 1.5) { const d = Math.atan2(Math.sin(C.yaw - P.yaw), Math.cos(C.yaw - P.yaw)); P.yaw += d * Math.min(1, dt * 1.6) * (C.v > 0 ? 1 : 0); }
  Object.assign(P, { x: C.x, z: C.z, y: C.y, vx: 0, vz: 0, vy: 0, on: true, sp: Math.abs(C.v) });
}
function step(dt) {
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - jv[1], r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + jv[0]; const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
  if (P.car) return P.seat || drive(dt, f, r), slideDoors(dt); if (P.sit) { if (l > .3 || keys.Space || hop) { keys.Space = 0; stand(); } else return slideDoors(dt); }
  const run = keys.ShiftLeft || keys.ShiftRight || running || push2, v = P.bike ? (run ? 11 : 7.5) : (run ? 5.4 : 2.4), k = 1 - Math.exp(-dt * (P.bike ? 2.2 : 11)), vx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * r) * v, vz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * r) * v; P.vx = (P.vx || 0) + (vx - (P.vx || 0)) * k; P.vz = (P.vz || 0) + (vz - (P.vz || 0)) * k;
  const n = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / .12)); for (let i = 0; i < n; i++) { const ox = P.x, oz = P.z; P.x = clamp(P.x + P.vx * dt / n, -8000, 8000); P.z = clamp(P.z + P.vz * dt / n, -8000, 8000); push(P); if (WD.inWater(P.x, P.z, P.y) && !WD.inWater(ox, oz, P.y)) { P.x = ox; P.z = oz; } const g = ground(P.x, P.z, P.y); if (P.vy <= 0 && P.y - g < (P.on ? .42 : .02) && P.y >= g - .5) { P.y = g; P.vy = 0; P.on = true; } else if (g > P.y) { P.y = g; P.vy = 0; P.on = true; } else P.on = false; P.d = Math.hypot(P.x - ox, P.z - oz) * n / dt; }
  if (P.on && (keys.Space || hop) && !P.bike) { P.vy = 4.9; P.on = false; } if (hop === 1) hop = 0; if (!P.on) { P.vy -= 10.5 * dt; const top = headroom(P.x, P.z, P.y); P.y += P.vy * dt; if (P.vy > 0 && P.y > top) { P.y = Math.max(P.y - P.vy * dt, top); P.vy = 0; } const g = ground(P.x, P.z, P.y); if (P.y < g) { P.y = g; P.vy = 0; P.on = true; } }
  P.sp += ((P.d || 0) - P.sp) * Math.min(1, dt * 9); P.walk += P.sp * dt * (run ? 2.3 : 3.1); slideDoors(dt);
}
function slideDoors(dt) {
  for (const d of doorList) if (Math.abs(d.k - d.t) > .001) { const o = d.k; d.k += clamp(d.t - d.k, -dt * 2.2, dt * 2.2); d.set(); if (Math.abs(d.k - d.t) < .001 || (o * 6 | 0) !== (d.k * 6 | 0)) renderer.shadowMap.needsUpdate = true; }
}
// ── 거울: 복도 전신거울과 욕실 거울. 가까이서 거울 쪽을 볼 때만 실제로 비춘다 ──
const MIR = [];
function addMirror(x, y, z, w, h, ry, area) {
  const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 512, textureHeight: 512, clipBias: .002, multisample: 4 }); m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrixWorld(); const o = m.onBeforeRender;
  m.onBeforeRender = function (...a) { const v = av.visible, s = renderer.shadowMap.needsUpdate; av.visible = true; renderer.shadowMap.needsUpdate = false; o.apply(this, a); av.visible = v; renderer.shadowMap.needsUpdate = s; }; m.visible = false; scene.add(m); MIR.push({ m, area, n: new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)) });
}
function mirrorSize() { const w = Math.round(innerWidth * pr * (touch ? .6 : 1)), h = Math.round(innerHeight * pr * (touch ? .6 : 1)); for (const { m } of MIR) m.getRenderTarget().setSize(w, h); }
let shift = ''; function yutView() { // 창에 가려지지 않는 쪽으로 화면 가운데를 옮긴다
  if (lobby()) return; const on = !!posed(), w = innerWidth, h = innerHeight, r = on && $(piano.open ? 'piano' : 'yut').getBoundingClientRect(), k = on ? [w, h, r.left | 0, r.top | 0].join() : ''; if (k === shift) return; shift = k; if (!on) return cam.clearViewOffset(); if (w > h && !piano.open) cam.setViewOffset(w, h, (w - r.left) / 2, 0, w, h); else cam.setViewOffset(w, h, 0, (h - r.top) / 2, w, h); }
function mirrors(inside) { for (const { m, area: [a, b, c, d], n } of MIR) { const p = cam.position; m.visible = inside && p.x > a && p.x < b && p.z > c && p.z < d && (p.x - m.position.x) * n.x + (p.z - m.position.z) * n.z > 0; } }
const cabQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2), lookQ = new THREE.Quaternion(), lookE = new THREE.Euler();
const nearHome = () => Math.hypot(P.x + 16, P.z) < 60;
// 시작 화면: 집을 등지고 선 내 모습을 비춘다
const LOB = { x: 8.5, y: 0, z: .4 }, lobby = () => !started && !Q.has('shot'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let spin = 0, spinD = null, zoom = null, tab = '눈코입';
function lobbyCam(now) { // 얼굴을 고를 때는 가까이, 옷을 고를 때는 온몸. 꾸미기 창이 가리지 않는 빈 곳을 재서 그 가운데에 꼭 맞춘다
  const w = innerWidth, H = innerHeight, r = document.querySelector('#intro .in').getBoundingClientRect(), wide = w > H, F = tab === '옷' ? 0 : tab === '머리' ? .82 : 1; zoom = zoom == null || calm ? F : zoom + (F - zoom) * .14; const Z = zoom, fw = Math.max(90, wide ? w - r.right : w), fh = Math.max(90, wide ? H : r.top), cx = wide ? w - fw / 2 : w / 2, cy = fh / 2;
  const h = Math.tan(cam.fov * PI / 360), at = .93 + .65 * Z, D = Math.max((2.1 - 1.62 * Z) / fh, (.95 - .55 * Z) / fw) * H / (2 * h) + .12, eyeY = at + .1; cam.setViewOffset(w, H, w / 2 - cx, H / 2 - cy, w, H); shift = 'lobby';
  av.visible = true; av.position.set(LOB.x, LOB.y, LOB.z); av.rotation.y = -PI / 2 - .35 * (1 - Z) - .1 * Z + (wide ? -.3 * Z : 0) + spin + (calm || spinD ? 0 : Math.sin(now / 2600) * (.3 - .12 * Z)); legs.forEach(l => { l.rotation.x = 0; }); arms.forEach(l => { l.rotation.x = 0; }); cam.position.set(LOB.x + D, eyeY, LOB.z); cam.rotation.set(Math.atan((at - eyeY) / D), PI / 2, 0); }
let camD = null, indoor = null; // 3인칭 거리, 집 안인가
function frame(dt) { yutView(); for (const i of [0, 1]) press[i] = Math.max(0, press[i] - dt * 5); if (!P.third) camD = null;
  const inside = P.y > .5 && P.y < 2.5 && P.x > -28.9 && P.x < -18.8 && P.z > -6.4 && P.z < 7.4 && !(P.x > -21.9 && P.z < -1.4) && !(P.x > -20.6 && P.z > 3.2); indoorK += ((inside ? 1 : 0) - indoorK) * Math.min(1, dt * 3); if (inside !== indoor) { indoor = inside; av.traverse(m => { m.castShadow = !inside && m.isMesh; }); renderer.shadowMap.needsUpdate = true; } // 집 안은 햇빛 그림자가 거의 없어 걸을 때마다 다시 그리지 않는다
  renderer.toneMappingExposure = T.ex * (1 + indoorK * .32); hemi.intensity = T.hi * (1 + indoorK * .2); win.intensity = 0; if (inside) { const w = where(), L = { 거실: [-22.75, .95], 온실: [-22.75, .95], 부엌: [-27, .9], 큰방: [-23.55, 5.2], '동쪽 방': [-23.7, -4.5], '북쪽 방': [-27.1, -4.5], 욕실: [-27.6, -1.8], 다용도실: [-27.9, 4.3], 현관: [-22.7, -2.1], 복도: [-25.2, -1.9] }[w] || [-22.75, .95]; room.position.set(L[0], 2.85, L[1]); const on = TH.lightOn(w, T.lamp), dark = !on && T.lamp > .5; room.intensity = on ? 2.2 + Math.max(T.lamp, .35) * 9 : dark ? .25 : 2.2; room.color.set(on ? 0xffdfb4 : 0xf6f7ff); scene.environmentIntensity = T.ei * (dark ? .1 : .45); if (dark) hemi.intensity *= .3; } else { scene.environmentIntensity = T.ei; win.intensity = TH.lightOn('거실', T.lamp) ? T.lamp * 14 : 0; if (PT.fireOn() && Math.hypot(P.x - PT.FIRE.x, P.z - PT.FIRE.z) < 16) { win.position.set(PT.FIRE.x, .95, PT.FIRE.z); win.color.set(0xff8a3c); win.intensity = (T.lamp > .5 ? 9 : 2.5) * (.86 + .1 * Math.sin(performance.now() / 90) + .07 * Math.sin(performance.now() / 37)); } else { win.position.set(-20.4, 2.3, .9); win.color.set(0xffc987); } room.position.set(P.x > -10 ? 0 : -14.6, 2.4, P.x > -10 ? 3 : 5); room.intensity = T.lamp * 8; }
  const bob = P.on && !P.third ? Math.sin(P.walk * 2) * .022 * Math.min(1, P.sp / 2.4) * (P.bike ? 0 : 1) : 0; eye += ((P.y + (P.car ? P.third ? 1.75 : 1.24 : P.bike ? 1.62 : P.sit ? .82 : 1.58)) - eye) * Math.min(1, dt * 12); if (Math.abs(eye - P.y - 1) > 1.8) eye = P.y + 1.58; const cy = eye + bob;
  NET.stepNet(dt); if (P.car && P.seat) ride(); carG.position.set(carAt.x, carAt.y, carAt.z); carG.rotation.set(carAt.rz, carAt.yaw - PI / 2, -carAt.rx); carG.userData.wheels.forEach((w, i) => w.rotation.set(0, i < 2 ? carAt.st : 0, carAt.roll)); carG.updateMatrix(); for (const q of NET.riders()) seatBody(q.b, q.seat); carG.userData.cab(P.car && !P.third, Math.hypot(carAt.x - P.x, carAt.z - P.z) < 45, !P.seat, carAt.st, carAt.v, dt); // 1인칭은 차와 함께 기운다
  cam.rotation.set(P.pitch, P.yaw, 0);
  if (P.third) { // 뒤에서 따라오는 화면. 집 안에서는 어깨 높이에서 가깝게, 위로는 눈높이 조금 위까지만 오른다
    const near3 = inside && !posed(), hy = P.y + (P.sit ? .72 : 1.32), dx = Math.sin(P.yaw) * Math.cos(P.pitch), dz = Math.cos(P.yaw) * Math.cos(P.pitch), dy = -Math.sin(P.pitch), by = near3 ? hy : cy + .15, up = near3 ? .34 : 9, at = s => by + clamp(dy * s, -.9, up), side = P.car || posed() ? 0 : near3 ? .34 : .42, sx = s => P.x + dx * s + Math.cos(P.yaw) * side * Math.min(1, s / 1.2), sz = s => P.z + dz * s - Math.sin(P.yaw) * side * Math.min(1, s / 1.2); let D = P.car ? 6.4 : P.bike ? 4.4 : posed() ? 2.15 : near3 ? 2.1 : 3.4;
    for (let s = P.car ? 2.6 : .3; s <= D; s += .12) { const x = sx(s), y = at(s), z = sz(s); let hit = y < WD.H(x, z) + .15; if (!hit) for (const o of near(x, z, .15)) if (inBox(o, x, z, .15) && y > o.y0 - .1 && y < o.y1 + .1) { hit = true; break; } if (hit) { D = Math.max(.35, s - .15); break; } }
    camD = camD == null || D < camD ? D : camD + (D - camD) * Math.min(1, dt * 5); D = camD; cam.position.set(sx(D), at(D), sz(D)); } else if (P.car) { cam.position.set(...SEATS[P.seat].eye).applyMatrix4(carG.matrix); cam.quaternion.copy(carG.quaternion).multiply(cabQ).multiply(lookQ.setFromEuler(lookE.set(P.pitch, P.yaw - carAt.yaw, 0, 'YXZ'))); } else cam.position.set(P.x, cy, P.z);
  av.visible = P.third && (P.car || !(camD < .75)); if (P.car) { LK.pose(av, 5, P.seat ? null : [0, 0]); seatBody(av, P.seat); } else { unseat(av); if (!P.third) av.rotation.y = P.yaw; av.position.set(P.x, P.y + (P.bike ? .12 : P.sit ? -.7 : 0), P.z); if (P.third && P.sp > .3) { const a = P.bike ? P.yaw : Math.atan2(-P.vx, -P.vz); av.rotation.y += Math.atan2(Math.sin(a - av.rotation.y), Math.cos(a - av.rotation.y)) * Math.min(1, dt * 14); } const s = Math.min(1, P.sp / 3) * .65; if (!LK.pose(av, P.sit ? P.sit.floor ? 4 : 3 : 0, P.sit?.i === 'piano' ? press : null)) { legs.forEach((l, i) => l.rotation.x = P.bike ? .75 + Math.sin(P.walk * .8 + i * PI) * .35 : Math.sin(P.walk + i * PI) * s); arms.forEach((l, i) => l.rotation.x = P.bike ? 1.15 : -Math.sin(P.walk + i * PI) * s * .8); } }
  bikeG.visible = true; if (P.bike) { bikeG.position.set(P.x, P.y, P.z); bikeG.rotation.y = P.yaw + PI / 2; } else { bikeG.position.set(bikeAt.x, NET.user(1) && bikeAt.y != null ? bikeAt.y : ground(bikeAt.x, bikeAt.z, WD.H(bikeAt.x, bikeAt.z)), bikeAt.z); bikeG.rotation.y = bikeAt.yaw; }
  const A = lobby() ? LOB : P; if (A !== P) lobbyCam(performance.now()); const q = Math.hypot(A.x - shadowAt.x, A.z - shadowAt.z); if (q > 4 || !inside && (P.third || P.bike || P.car) && P.sp > .1 && fc % 2 === 0) { if (q > 4) { shadowAt.set(A.x, A.y, A.z); sun.target.position.copy(shadowAt); sun.position.copy(shadowAt).addScaledVector(sunDir, 80); sun.target.updateMatrixWorld(); } renderer.shadowMap.needsUpdate = true; }
  TH.stepThings(dt);
  inG.visible = nearHome(); mirrors(inside); renderer.render(scene, cam);
}
function hud() { $('dot').hidden = PT.yutOpen() || !!piano.open || P.car && P.third; const pas = P.car && P.seat > 0; $('jump').hidden = P.bike || pas; $('run').hidden = pas; $('run').textContent = P.car || P.bike ? '빠르게' : '달리기'; tgt = target(); const bt = PT.yutOpen() || piano.open ? null : touch ? button() : tgt?.at ? null : tgt; $('act').hidden = !bt; if (bt) $('act').textContent = bt.label; $('dot').classList.toggle('hot', !!tgt?.at && !tgt.knock); $('act2').hidden = !P.car || pas; $('seat').hidden = !P.car || freeSeat(P.seat + 1) === P.seat || !pas && Math.abs(carAt.v) > .5; $('where').textContent = where(); $('spd').hidden = !P.car; if (P.car) $('spd').textContent = Math.round(Math.abs(carAt.v) * 3.6) + ' km/h' + (carAt.v < -.3 ? ' 후진' : ''); mini(); }
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - T0) / 1000 || .016); T0 = t; if (started) step(dt); fc++; ft += dt; if (started) flow(performance.now()); else flowAt = performance.now(); frame(dt); if (fc % 6 === 0) hud(); if (started) mark(); if (fc === 90 && !Q.has('shot')) { if (ft / 90 > .03 && pr > .8) { pr *= .75; size(); } fc = 0; ft = 0; } }

// ── 시작 ──
const bar = (p, m) => { $('bar').style.width = p + '%'; if (m) $('msg').textContent = m; }, wait = () => new Promise(r => setTimeout(r, 15));
// 긴 일을 잘게 나눠 한다. 핸드폰이 멈춘 화면으로 보고 꺼 버리지 않게 사이사이 쉰다
async function parts(it, a, b) { let n = 0, t = performance.now(); for (;;) { const r = WD.mapFrame(() => it.next()); if (r.done) return r.value; n++; if (performance.now() - t > 30) { bar(b - (b - a) * .93 ** n); await wait(); t = performance.now(); } } }
$('c').addEventListener('webglcontextlost', e => { e.preventDefault(); let n = 0; try { n = +sessionStorage.getItem('gibukLost') || 0; sessionStorage.setItem('gibukLost', n + 1); } catch { n = 9; } if (n < 2) location.reload(); }); // 그래픽이 끊기면 다시 연다 (자리는 저장돼 있다)
async function boot() {
  bar(5, '지형을 불러오는 중'); const res = await fetch('data/world.json'); if (!res.ok) throw new Error('지도 자료를 불러오지 못했습니다'); WD.initWorld(await res.json()); await wait();
  const wg = WD.worldGroup(scene); WD.buildTerrain(wg); WD.buildRoads(wg); bar(25, '집을 짓는 중'); await wait();
  homeG = new THREE.Group(); inG = new THREE.Group(); scene.add(homeG, inG); let B = new Builder('home', true); buildHome(B, doors); B.build(homeG); carG = WD.buildCar(scene); bar(45, '방을 꾸미는 중'); await wait(); B = new Builder('in', true); buildInterior(B, doors); doors.glass(); B.build(inG);
  TH.buildThings({ scene, inG, P, cam, near, push, dirty: () => { renderer.shadowMap.needsUpdate = true; } });
  GB.initBook({ modal, name: NET.nickname });
  PT.initParty({ inG, P, sit, yutSit, sitting: id => NET.peers.get(id)?.mode === 4, toast: NET.say, me: NET.me, name: NET.nickname, has: id => NET.peers.has(id), shadow: () => { renderer.shadowMap.needsUpdate = true; }, modal });
  addMirror(-25.92, F + 1.27, -.984, 1.24, 2.42, PI, [-26.6, -21.9, -6.4, -.98]); addMirror(-27.7, F + 1.603, -2.85, .48, .55, 0, [-28.8, -26.6, -2.85, -.9]);
  bar(60, '마을을 만드는 중'); await wait(); WD.buildNear(scene); await wait(); WD.mapFrame(() => WD.buildFacilities(wg)); await parts(buildAround(wg), 64, 72); houses = await parts(WD.buildVillage(wg), 72, 88); for (const [n, [x, z], yaw] of [['마을회관', WD.HALL, .54], ['경로당', WD.ELD, .54], ['관천교', WD.BRIDGE, PI / 2 + .54]]) SPOTS.push([n, x, z, yaw]); for (const [n, x, z, a, y] of PLACES) SPOTS.push([n, ...WD.toHome(x, z), a + 31 * PI / 180, y]); spotButtons(); bigMap = initBigMap({ P, peers: NET.peers, roads: WD.roads(), water: WD.water(), lots: WD.lots(LOTS), wood: (x, z) => WD.wood(...WD.toMap(x, z)), home: HOUSE, labels: [['우리 집', -24, 0], ...SPOTS.filter(([n]) => [...MENU.slice(3), '하나로마트', '기북분교장', '버스정류장', '경로당', '불원사', '모송정', '관천교', '수변공원'].includes(n)).sort((a, b) => MENU.includes(b[0]) - MENU.includes(a[0]))] }); bar(88, '나무를 심는 중'); await wait(); await parts(WD.buildNature(wg), 88, 95); B = new Builder('bike'); bike(B, 0, 0, 0, 'navy'); bikeG = B.build(scene); indexSolids(); carY0 = carAt.y = ground(carAt.x, carAt.z, .3); parkCar(); NET.initNet({ P, cam, scene, car: carAt, bike: () => bikeAt, doors: doorList, eject: () => act(), bump, unseat, clock: () => +(rush ? rush.to : hour).toFixed(3), setHour, setCar(x, y, z, yaw, st = 0, v = 0) { carAt.roll += v * .016 / .32; Object.assign(carAt, { x, y, z, yaw, st, v: 0 }); parkCar(); }, setBike(x, z, yaw, y) { bikeAt = { x, z, yaw, y }; } }); drawMap(); setTime(1); size(); go(0);
  try { const s = JSON.parse(localStorage.getItem('gibuk') || 'null'); if (s && !Q.has('shot') && Number.isFinite(s.x + s.y + s.z + s.yaw)) { Object.assign(P, { x: s.x, y: s.y, z: s.z, yaw: s.yaw }); setHour(s.hour ?? STOPS[s.ti | 0] ?? 13.83); if (s.car?.every(Number.isFinite)) { [carAt.x, carAt.z, carAt.yaw, carAt.y] = s.car; parkCar(); push(P); } } } catch { }
  if (loading.itemsLoaded < loading.itemsTotal) await new Promise(r => { loading.onProgress = (_, a, b) => bar(70 + 28 * a / b, '사진 재질을 입히는 중'); loading.onLoad = r; loading.onError = u => console.warn('재질 실패', u); setTimeout(r, 25000); });
  bar(100, '준비됐습니다'); T0 = performance.now(); requestAnimationFrame(loop); $('start').disabled = false; $('start').textContent = '집으로 들어가기'; $('intro').classList.add('ready'); $('track').hidden = $('msg').hidden = true; $('rand').onclick = LK.picker($('look'), () => LK.dress(av, LK.look), t => { tab = t; }); $('rand').hidden = false; $('look').hidden = false; const hot = window.claude?.hot; hot?.snapshot?.(() => ({ on: started, x: P.x, y: P.y, z: P.z, yaw: P.yaw, hour })); hot?.ready?.(d => { if (d?.on) { Object.assign(P, { x: d.x, y: d.y, z: d.z, yaw: d.yaw }); setHour(d.hour ?? 13.83); started = true; $('intro').hidden = true; $('hud').hidden = false; } });
  $('start').onclick = () => { wake(); started = true; shadowAt.set(1e9, 0, 0); $('intro').hidden = true; $('hud').hidden = false; if (!touch) { try { cv.requestPointerLock?.()?.catch?.(() => {}); } catch { } } setTimeout(() => $('help').classList.add('fade'), 9000); };
  setInterval(() => { if (started) try { localStorage.setItem('gibuk', JSON.stringify({ x: P.x, y: P.y, z: P.z, yaw: P.yaw, hour, car: [carAt.x, carAt.z, carAt.yaw, carAt.y] })); } catch { } }, 3000);
  window.G = { GB, swapSeat, freeSeat, LK, chat, PT, TH, NET, P, cam, scene, renderer, go, setTime, step, frame, keys, ground, doorList, SPOTS, act, LS, rayAt, tapAct, button, sit, stand, mark, target, setHour, nextTime, get hour() { return hour; }, where, view, car: carAt, hud, av, get bigMap() { return bigMap; }, tgt: target, act2, piano, get houses() { return houses; } };
}
boot().catch(e => { console.error(e); $('msg').textContent = '불러오지 못했습니다: ' + e.message + ' — 새로고침해 주세요.'; });
