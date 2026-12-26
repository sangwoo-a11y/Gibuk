// 만질 수 있는 물건: 켜고 끄기, 열고 닫기, 소리 내기, 들고 옮기기.
// 모든 물건은 번호(id)와 숫자 상태를 가진다. onChange 로 알리고 apply 로 받아들여 여럿이 함께 쓸 수 있다
import { THREE, Builder, mat, tex, solid, inBox } from './kit.js';
import { F, PLAN, SPAWN } from './home.js';
import { play, hum, listen } from './sound.js';
import * as WD from './world.js';
const PI = Math.PI, { W, X0, V, LW, HN, HS, LS, S, EE, EB, UE, US, N } = PLAN, y = F, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const FACE = { s: 0, e: PI / 2, n: PI, w: -PI / 2 };

export const things = [], items = [], byId = {};
export const hold = { it: null };
export let onChange = () => {}; export const setHook = f => { onChange = f; };
let X; // { scene, inG, P, cam, near, push, dirty }

export let extra = {}; export const setExtra = e => { extra = e; }; // 늦게 온 사람에게 함께 보낼 것
export function add(t) { t.s ??= 0; t.k = t.s; t.r ??= .15; byId[t.id] = t; things.push(t); return t; }
export function apply(id, s, quiet = false) { const t = byId[id]; if (!t) return; const o = t.s; t.s = s; t.set?.(s, o, quiet); if (!quiet) X.dirty(); }
export function use(t) { if (t.item) return take(t.item); if (t.open) return t.open(); if (t.hit) { t.hit(); return onChange('hit', t.id); } const n = (t.s + 1) % (t.n || 2); apply(t.id, n); onChange('set', t.id, n); }
export const label = t => t.item ? `${t.item.name} 들기` : t.verb ? t.verb(t.s) : `${t.label} ${t.s ? '끄기' : '켜기'}`;

export function grp(make, parent = X.inG, cast = true) { const B = new Builder('thing'); make(B); return B.build(parent, { cast }); }
// 앞면 가운데(cx,cy,cz)를 바라볼 때 왼쪽 a 에서 오른쪽 b 까지의 문짝. hinge: 'l'|'r'. pic: 사진 이름과 u 범위
function leaf({ cx, cy, cz, face, a, b, h, hinge, k, pic, t = .035, deco }) {
  const ry = FACE[face], g = new THREE.Group(), u = hinge === 'l' ? a : b, w = b - a, d = hinge === 'l' ? 1 : -1; g.position.set(cx + Math.cos(ry) * u, cy, cz - Math.sin(ry) * u); g.rotation.y = ry;
  const side = mat(k), geo = new THREE.BoxGeometry(w - .006, h, t); if (pic) { const uv = geo.attributes.uv; for (let i = 16; i < 20; i++) uv.setX(i, pic[1] + uv.getX(i) * (pic[2] - pic[1])); }
  const m = new THREE.Mesh(geo, [side, side, side, side, pic ? mat('@' + pic[0]) : side, mat('ivory')]); m.position.set(d * w / 2, 0, t / 2); m.castShadow = m.receiveShadow = true; g.add(m); if (deco) grp(B => deco(B, d, w, t), g); X.inG.add(g);
  return q => { g.rotation.y = ry - d * q * 1.75; };
}
function swing(o, leaves) { const t = add({ ...o, verb: s => `${o.label} ${s ? '닫기' : '열기'}`, set(s, was, quiet) { if (!quiet && s !== was) play(s ? 'door' : 'close', t); }, tick(dt) { if (Math.abs(t.k - t.s) < .001) return; t.k += clamp(t.s - t.k, -dt * 2.4, dt * 2.4); const e = t.k * t.k * (3 - 2 * t.k); leaves.forEach(f => f(e)); X.dirty(); } }); return t; }

// ── 불 ──
const LIT = {}; const roomOf = w => ({ 온실: '거실', 복도: '현관' })[w] || w;
export const lightOn = (w, lamp) => { const s = LIT[roomOf(w)]?.s; return s == null || s < 0 ? lamp > .5 : !!s; };
let lampNow = 0; export function lamps(lamp) { lampNow = lamp; for (const n in LIT) { const on = lightOn(n, lamp); for (const q of ['lamp', 'tube']) mat(q + '#' + n).emissiveIntensity = on ? (q === 'lamp' ? .5 + 1.6 * Math.max(lamp, .6) : 1.5) : .06; } }
function light(room, x, yy, z, name = room) { LIT[room] = add({ id: 'light:' + room, label: name + ' 불', x, y: yy, z, r: .1, s: -1, sync: true, set(s, o, quiet) { lamps(lampNow); if (!quiet) play('click', this); }, verb: () => `${name} 불 ${lightOn(room, lampNow) ? '끄기' : '켜기'}` }); LIT[room].open = () => { const n = lightOn(room, lampNow) ? 0 : 1; apply('light:' + room, n); onChange('set', 'light:' + room, n); }; }

export function buildThings(ctx) {
  X = ctx; const zN = HS + .11, zS = LS - .01, x0 = W + .01, yb = F - .012;
  light('거실', LW + .01, y + 1.18, 0); light('부엌', -27.66, y + 1.2, zS); light('큰방', -24.1, y + 1.2, LS + .13); light('동쪽 방', -24.27, y + 1.26, HN - .12); light('북쪽 방', -26.68, y + 1.26, HN - .12); light('욕실', X0 - .485, y + 1.43, HS - .04); light('현관', -23.92, y + 1.2, HN + .02, '현관과 복도'); light('다용도실', -27.8, y + 1.2, LS + .13);
  grp(B => B.box('ivory', -27.84, y + 1.13, LS + .12, -27.76, y + 1.27, LS + .135, false));

  tv(); fans(); water(zN, x0, yb); kitchenThings(zN, zS, x0, yb); sounders(); buildItems();
}

// ── 텔레비전: 작은 그림판에 채널 셋을 그린다 ──
function tv() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 144; const g = c.getContext('2d'), m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
  const e = new THREE.Mesh(new THREE.PlaneGeometry(1.42, .8), new THREE.MeshBasicMaterial({ map: m, toneMapped: false })); e.position.set(-22.025, y + 1.015, LS - .02 - .234); e.rotation.y = PI; e.visible = false; X.inG.add(e); let last = 0;
  const CH = ['', '날씨', '풍경', '만화'];
  const draw = (ch, t) => {
    if (ch === 1) { g.fillStyle = '#16407a'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#e9f1f8'; g.fillRect(0, 0, 256, 24); g.fillStyle = '#16407a'; g.font = 'bold 15px sans-serif'; g.fillText('오늘의 날씨', 10, 17); g.textAlign = 'center'; ['아침', '낮', '저녁', '밤'].forEach((n, i) => { const x = 34 + i * 62, b = Math.sin(t * 2 + i) * 3; g.fillStyle = '#ffffff22'; g.fillRect(x - 26, 34, 52, 82); g.fillStyle = i === 3 ? '#f4e7b0' : '#ffc93c'; g.beginPath(); g.arc(x, 62 + b, 12, 0, 7); g.fill(); if (i !== 1) { g.fillStyle = '#e8eef4'; for (const [a, r] of [[-8, 7], [2, 9], [11, 6]]) { g.beginPath(); g.arc(x + a, 71 + b, r, 0, 7); g.fill(); } } g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(n, x, 48); g.font = 'bold 15px sans-serif'; g.fillText(['-3°', '6°', '2°', '-4°'][i], x, 106); }); g.textAlign = 'left'; g.fillStyle = '#c8372d'; g.fillRect(0, 124, 256, 20); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText('기북면 맑음 · 밤에는 춥겠습니다', 256 - t * 34 % 460, 138); }
    else if (ch === 2) { const s = g.createLinearGradient(0, 0, 0, 100); s.addColorStop(0, '#4f95d6'); s.addColorStop(1, '#e8d9bd'); g.fillStyle = s; g.fillRect(0, 0, 256, 144); [['#7d93ab', 62, 20, 5], ['#54735c', 84, 15, 13], ['#36562f', 106, 11, 28]].forEach(([k, h, a, v]) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, 144); for (let x = 0; x <= 256; x += 6) g.lineTo(x, h + Math.sin((x + t * v) * .031) * a + Math.sin((x + t * v) * .083) * a * .4); g.lineTo(256, 144); g.fill(); }); g.fillStyle = '#ffffffc0'; for (let i = 0; i < 4; i++) { const x = (i * 83 + t * 7) % 320 - 32; g.beginPath(); g.ellipse(x, 22 + i * 7, 24, 6, 0, 0, 7); g.fill(); } }
    else { g.fillStyle = '#ffe7a3'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#79c267'; g.fillRect(0, 108, 256, 36); const x = 128 + Math.sin(t * .9) * 86, h = Math.abs(Math.sin(t * 4)) * 42; g.fillStyle = '#0002'; g.beginPath(); g.ellipse(x, 120, 20 - h * .2, 5, 0, 0, 7); g.fill(); g.fillStyle = '#d8402f'; g.beginPath(); g.arc(x, 98 - h, 20, 0, 7); g.fill(); g.fillStyle = '#3f7d2f'; g.fillRect(x - 1, 72 - h, 3, 9); g.fillStyle = '#fff'; for (const s of [-7, 7]) { g.beginPath(); g.arc(x + s, 95 - h, 5, 0, 7); g.fill(); } g.fillStyle = '#222'; for (const s of [-7, 7]) { g.beginPath(); g.arc(x + s + Math.cos(t * .9) * 2, 95 - h, 2.4, 0, 7); g.fill(); } g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.arc(x, 101 - h, 7, .3, 2.8); g.stroke(); }
    m.needsUpdate = true;
  };
  const t = add({ id: 'tv', label: '텔레비전', n: 4, x: -22.025, y: y + 1.0, z: LS - .28, r: .5, reach: 3.2, verb: s => s === 0 ? '텔레비전 켜기' : s === 3 ? '텔레비전 끄기' : `채널 돌리기 (${CH[s + 1]})`, set(s, o, quiet) { e.visible = !!s; last = -1; if (!quiet) play('click', t); }, tick(dt, now) { if (t.s && now - last > .1) { last = now; draw(t.s, now); } } });
}

// ── 선풍기와 에어컨 ──
function fans() {
  for (const [i, x, z, a] of [[1, -21.55, 6.35, -.7], [2, -21.95, 6.62, -.4]]) {
    const o = new THREE.Group(); o.position.set(x + Math.sin(a) * .05, y + .8, z + Math.cos(a) * .05); o.rotation.y = a; X.inG.add(o);
    const r = new THREE.Group(); o.add(r); const m = new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .35, transparent: true, opacity: .85, side: 2 }); for (let j = 0; j < 3; j++) { const s = new THREE.Shape(); s.moveTo(.02, -.02); s.quadraticCurveTo(.1, -.1, .175, -.05); s.quadraticCurveTo(.185, .05, .12, .07); s.quadraticCurveTo(.06, .05, .02, .02); const e = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), m); e.rotation.set(0, 0, j * PI * 2 / 3); r.add(e); }
    let v = 0; const h = hum('fan', { x, y: y + .8, z }), t = add({ id: 'fan' + i, label: '선풍기', x, y: y + .75, z, r: .22, set(s, o, quiet) { if (!quiet) play('click', t); }, tick(dt) { v += (t.s * 26 - v) * Math.min(1, dt * 1.4); if (v > .02) { r.rotation.z -= v * dt; m.opacity = .85 - v / 26 * .45; } h(t.s); } });
  }
  const p = { x: -20.62, y: y + 1.3, z: -.8 }, h = hum('air', p), led = grp(B => B.obox('led', -20.6, y + 1.7, -.773, .06, .03, .01, -.5)); led.visible = false;
  const t = add({ id: 'air', label: '에어컨', ...p, r: .25, set(s, o, quiet) { led.visible = !!s; if (!quiet) play('ding', { x: p.x, y: p.y, z: p.z + 3 }); }, tick() { h(t.s); } });
}

// ── 물 ──
function water(zN, x0, yb) {
  const m = new THREE.MeshStandardMaterial({ color: 0xcfe6ee, roughness: .05, transparent: true, opacity: .55, metalness: .1 }), bx = W + .02, z0 = HN + .02, tx = bx + .72, tz = -1.42;
  const tap = (id, name, p, x, y1, y0, z, r) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .8, y1 - y0, 10), m); e.position.set(x, (y0 + y1) / 2, z); e.visible = false; X.inG.add(e); const h = hum('water', p); const t = add({ id, label: name, ...p, r: .14, verb: s => `${name} ${s ? '잠그기' : '틀기'}`, set(s, o, quiet) { e.visible = !!s; if (!quiet) play('click', t); }, tick(dt, now) { if (t.s) e.scale.x = e.scale.z = 1 + Math.sin(now * 31) * .1; h(t.s); t.more?.(dt); } }); return t; };
  tap('tap:sink', '싱크대 물', { x: x0 + .16, y: y + 1.05, z: .76 }, x0 + .26, y + 1.075, y + .87, .76, .012);
  tap('tap:basin', '세면대 물', { x: -27.72, y: yb + .88, z: z0 + .14 }, -27.72, yb + .88, yb + .826, z0 + .225, .01);
  grp(B => B.tube('chrome', [tx - .12, yb + .72, z0 + .06], [tx - .12, yb + .69, z0 + .17], .014));
  const b = tap('tap:bath', '욕조 물', { x: tx - .12, y: yb + .72, z: z0 + .08 }, tx - .12, yb + .69, yb + .53, z0 + .175, .014);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(.54, tz - z0 - .24), new THREE.MeshStandardMaterial({ color: 0x9fd0dc, roughness: .04, transparent: true, opacity: 0 })); pool.rotation.x = -PI / 2; pool.position.set((bx + tx) / 2, yb + .531, (z0 + tz) / 2); pool.visible = false; X.inG.add(pool); let lv = 0;
  b.more = dt => { const o = lv; lv = clamp(lv + (b.s ? dt / 14 : -dt / 40), 0, 1); if (o !== lv) { pool.visible = lv > .01; pool.position.y = yb + .531 + lv * .016; pool.material.opacity = Math.min(.8, lv * 2.4); } };
  const f = add({ id: 'flush', label: '변기', x: -27.14, y: yb + .5, z: z0 + .42, r: .22, verb: () => '변기 물 내리기', hit() { play('flush', f); } });
}

// ── 부엌과 다용도실, 큰방, 북쪽 방 ──
function kitchenThings(zN, zS, x0, yb) {
  const fe = LW - .14, e = -26.42;
  // 은색 냉장고 위칸 양문
  { const a = e + .06, cx = (a + fe) / 2, w = fe - a, o = { cx, cy: y + 1.51, cz: zN + .682, face: 's', h: .575, k: 'ladder', t: .042 }, deco = (B, d, w, t) => B.box('grey', d * (w - .05) - .008, -.2, t, d * (w - .05) + .008, .2, t + .02, false);
    swing({ id: 'fridge1', label: '은색 냉장고', x: cx, y: y + 1.4, z: zN + .72, r: .35 }, [leaf({ ...o, a: -w / 2, b: 0, hinge: 'l', deco }), leaf({ ...o, a: 0, b: w / 2, hinge: 'r', deco })]); }
  // 검은 양문 냉장고: 사진의 가운데 틈은 왼쪽에서 0.39
  { const w = fe + 26.33, cx = (fe - 26.33) / 2, o = { cx, cy: y + .9, cz: zS - .625, face: 'n', h: 1.79, k: 'concDark', t: .042 }; const q = -w / 2 + w * .39;
    swing({ id: 'fridge2', label: '검은 냉장고', x: cx, y: y + 1.05, z: zS - .67, r: .42 }, [leaf({ ...o, a: -w / 2, b: q, hinge: 'l', pic: ['fridge', 0, .39] }), leaf({ ...o, a: q, b: w / 2, hinge: 'r', pic: ['fridge', .39, 1] })]); }
  // 북쪽 방 장롱: 앞에 상자가 놓인 쪽 두 짝은 열리지 않는다
  { const z0 = N + .06, z1 = z0 + 2.1, w = 2.08, o = { cx: W + .572, cy: y + .95, cz: (z0 + z1) / 2, face: 'e', h: 1.88, k: 'straw', t: .034 }, c = [0, .27, .53, .78, 1], L = [0, 1, 2, 3].map(i => leaf({ ...o, a: w * (c[i] - .5), b: w * (c[i + 1] - .5), hinge: i % 2 ? 'r' : 'l', pic: ['wardrobe', c[i], c[i + 1]] }));
    swing({ id: 'closet', label: '장롱', x: W + .62, y: y + 1.05, z: z1 - .56, r: .4 }, L.slice(0, 2)); }
  // 김치냉장고 뚜껑 두 짝
  { const z0 = LS + .11, L = [-23.8, -23.35].map(x => { const g = new THREE.Group(); g.position.set(x, y + .9, z0 + .06); grp(B => B.box('concDark', 0, 0, 0, .4, .035, .54, false).box('ivory', .02, -.004, .02, .38, .001, .52, false).box('ladder', .1, .01, .54, .3, .028, .552, false), g); X.inG.add(g); return q => { g.rotation.x = -q * 1.25; }; }); swing({ id: 'kimchi', label: '김치냉장고', x: -23.375, y: y + .85, z: z0 + .6, r: .35 }, L); }
  // 가스불
  { const g = -27.22, m = new THREE.MeshBasicMaterial({ color: 0x4f8dff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 }), o = new THREE.Group(); for (const s of [-.17, .17]) for (let i = 0; i < 20; i++) { const a = i * PI / 10, f = new THREE.Mesh(new THREE.ConeGeometry(.009, .045, 5), m); f.position.set(g + s + Math.cos(a) * .137, y + .91, zN + .26 + Math.sin(a) * .137); o.add(f); } o.visible = false; X.inG.add(o); const p = { x: g, y: y + .95, z: zN + .4 }, h = hum('gas', p), t = add({ id: 'gas', label: '가스불', ...p, r: .28, set(s, q, quiet) { o.visible = !!s; if (!quiet) play('click', t); }, tick(dt, now) { if (t.s) o.children.forEach((f, i) => { f.scale.y = 1 + Math.sin(now * 23 + i * 1.7) * .25; }); h(t.s); } }); }
  // 전자레인지: 8초 돌고 멈춘다
  { const zc = 1.32, zt = 1.94, m = new THREE.MeshBasicMaterial({ color: 0xffc56b, transparent: true, opacity: .75 }), e = new THREE.Mesh(new THREE.PlaneGeometry(zt - zc - .31, .21), m); e.rotation.y = PI / 2; e.position.set(x0 + .5535, y + 1.23, (zc + zt + .01) / 2); e.visible = false; X.inG.add(e); let left = 0; const p = { x: x0 + .55, y: y + 1.23, z: (zc + zt) / 2 }, h = hum('micro', p), t = add({ id: 'micro', label: '전자레인지', ...p, r: .2, set(s, o, quiet) { e.visible = !!s; left = 8; if (!quiet) play('click', t); }, tick(dt) { h(t.s); if (t.s && (left -= dt) < 0) { apply('micro', 0, true); play('ding', p); } } }); }
  // 세탁기: 통이 돈다
  { const x1 = W + .02, z1 = US - .02, d = new THREE.Group(); d.position.set(x1 + .405 + .012, yb + .51, z1 - .797); d.rotation.y = PI; const r = new THREE.Group(); d.add(r); r.add(new THREE.Mesh(new THREE.CircleGeometry(.185, 36), new THREE.MeshStandardMaterial({ color: 0x191c20, roughness: .4, metalness: .5 }))); [[.09, .3, 'white'], [.1, 1.5, 'sky'], [.08, 2.8, 'navy'], [.11, 4.1, 'pink'], [.06, 5.3, 'white']].forEach(([q, a, k], i) => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), mat(k)); e.scale.set(.06, .045, .012); e.position.set(Math.cos(a) * q, Math.sin(a) * q, .006); e.rotation.z = a; r.add(e); }); const gl = new THREE.Mesh(new THREE.CircleGeometry(.185, 36), new THREE.MeshStandardMaterial({ color: 0xa8c4d4, transparent: true, opacity: .25, roughness: .05 })); gl.position.z = .022; d.add(gl); d.visible = false; X.inG.add(d);
    const p = { x: x1 + .41, y: yb + .55, z: z1 - .8 }, h = hum('wash', p), t = add({ id: 'wash', label: '세탁기', ...p, r: .3, verb: s => `세탁기 ${s ? '멈추기' : '돌리기'}`, set(s, o, quiet) { d.visible = !!s; if (!quiet) play('click', t); }, tick(dt, now) { if (t.s) r.rotation.z += dt * 5.5 * Math.sin(now * .45); h(t.s); } }); }
}

// ── 소리 나는 것 ──
let pianoOpen = () => {}; export const setPiano = f => { pianoOpen = f; }; export const PIANO = { x: -24.56, y: F + .75, z: S - .5 };
function sounders() {
  add({ id: 'piano', ...PIANO, r: .5, verb: () => '피아노 치기', open: () => pianoOpen() });
  for (const [i, x, z] of [[1, -23.66, S - .45], [2, -21.32, S - .73]]) { const t = add({ id: 'guitar' + i, x, y: y + .55, z, r: .2, verb: () => '기타 튕기기', hit() { play('strum', t, i * 2); } }); }
  { const t = add({ id: 'clock', x: LW + .02, y: y + 1.77, z: -.42, r: .2, verb: () => '벽시계 울리기', hit() { play('chime', t, 3); } }); }
  { const t = add({ id: 'phone', x: -20.73, y: y + .08, z: LS - .59, r: .13, verb: () => '전화 울리기', hit() { play('ring', t); } }); }
}

// ── 들고 옮기는 물건 ──
const KIND = {
  apple: { name: '사과', r: .045, b: .35, at: [.2, -.2, -.5], make: B => B.geo('red', new THREE.LatheGeometry([[0, -.036], [.018, -.043], [.036, -.03], [.046, 0], [.044, .02], [.03, .037], [.012, .036], [0, .026]].map(p => new THREE.Vector2(...p)), 18)).tube('woodDark', [0, .026, 0], [.006, .056, 0], .0025, .002, 5) },
  cup: { name: '컵', r: .045, b: .15, at: [.2, -.2, -.5], make: B => B.lathe('white', [[.03, -.045], [.038, -.04], [.043, .045], [.038, .045], [.033, -.033], [0, -.033]], 0, 0, 0, 1, 24).geo('white', new THREE.TorusGeometry(.024, .006, 8, 18), .052, 0, 0) },
  seat: { name: '방석', r: .05, w: .2, b: .02, at: [.12, -.42, -.75], make: B => B.pad('quiltP', 0, 0, 0, .48, .09, .48, 0, 0, 0, .04) },
  seat2: { name: '남색 방석', r: .07, w: .2, b: .02, at: [.12, -.42, -.75], make: B => B.pad('navy', 0, 0, 0, .44, .13, .4, 0, 0, 0, .06) },
  pumpkin: { name: '호박', r: .125, b: .08, at: [.05, -.4, -.72], make: B => { for (let i = 0; i < 9; i++) { const a = i * 6.28 / 9; B.ball('pumpkin', Math.cos(a) * .094, 0, Math.sin(a) * .094, .085, .118, .085, 10); } B.tube('straw', [0, .09, 0], [.012, .15, .006], .014, .01, 6); } },
};
const proto = {};
function buildItems() {
  const put = (kind, x, yy, z, ry = 0) => { const K = KIND[kind]; proto[kind] ||= grp(K.make, new THREE.Group()); const g = proto[kind].clone(); g.position.set(x, yy, z); g.rotation.y = ry; X.scene.add(g); const it = { id: 'i' + items.length, kind, name: K.name, K, g, home: [x, yy, z, ry], p: { x, y: yy - K.r, z }, v: { x: 0, y: 0, z: 0 }, awake: false, by: null }; items.push(it); const t = { id: it.id, item: it, r: Math.max(K.r, K.w || 0) + .03, get x() { return g.position.x; }, get y() { return g.position.y; }, get z() { return g.position.z; } }; things.push(t); it.t = t; };
  for (const [a, b] of [[-23.2, -.36], [-23.1, -.3], [-23.19, -.24], [-23.11, -.41]]) put('apple', a, y + .763 + .044, b, a * 9);
  put('apple', -23.153, y + .885, -.33, 2);
  for (const [k, x, yy, z, r] of SPAWN) put(k, x, yy, z, r);
  put('cup', -22.18, y + .78, .15, 1); put('cup', -23.5, y + .69, -4.66, 2);
  put('seat', -21.5, y + .045, .12, .4); put('seat2', -21.95, y + .065, .06, .1);
  for (const [x, yy] of [[-27.41, .6], [-27.09, .6], [-27.25, .835]]) put('pumpkin', x, y + yy, N + .24, x);
}
export function take(it, who = 'me', tell = true) { if (!it || it.by) return; it.by = who; it.awake = it.mine = false; it.dy = it.g.rotation.y - X.P.yaw; if (who === 'me') { hold.it = it; play('take'); } if (tell) onChange('take', it.id); X.dirty(); }
export function drop(it, p, v, tell = true) { it.by = null; if (hold.it === it) hold.it = null; Object.assign(it.p, p); Object.assign(it.v, v); it.awake = true; it.mine = tell; it.n = 0; it.g.rotation.set(0, it.g.rotation.y, 0); if (tell) onChange('drop', it.id, [p.x, p.y, p.z, v.x, v.y, v.z].map(q => +q.toFixed(3))); }
const eye = new THREE.Vector3(), dir = new THREE.Vector3();
function aim(ray) { const { P, cam } = X; if (ray) { eye.copy(ray.o); dir.copy(ray.d); return; } eye.set(P.x, P.third ? P.y + (P.sit ? .8 : 1.5) : cam.position.y, P.z); const c = Math.cos(P.pitch); dir.set(-Math.sin(P.yaw) * c, Math.sin(P.pitch), -Math.cos(P.yaw) * c); }
const inside = (x, yy, z, m = .02) => { if (yy < WD.H(x, z)) return true; for (const s of X.near(x, z, m)) if (yy > s.y0 && yy < s.y1 && inBox(s, x, z, m)) return true; return false; };
export const reach = (x, yy, z) => Math.hypot(x - X.P.x, yy - X.P.y - 1.1, z - X.P.z) - (X.P.sit ? 1 : 0); // 몸에서 얼마나 먼가
export function put(ray) { // 바라보거나 누른 곳 바로 앞까지 옮겨 놓는다
  const it = hold.it; if (!it) return; aim(ray); const w = Math.max(it.K.r, it.K.w || 0), far = X.P.third && !ray ? .8 : 1.7; let d = .15; if (ray) while (d < 6 && reach(eye.x + dir.x * d, eye.y + dir.y * d, eye.z + dir.z * d) > 1.9) d += .05; if (d >= 6) d = X.P.third ? 3 : .8; const d0 = d;
  for (; d < 7; d += .04) { const x = eye.x + dir.x * d, yy = eye.y + dir.y * d, z = eye.z + dir.z * d; if (inside(x, yy, z) || (ray ? reach(x, yy, z) > 1.95 : d > far)) break; } d = Math.max(Math.min(d0, d), d - .05 - w * (dir.y < -.5 ? .4 : 1)); drop(it, { x: eye.x + dir.x * d, y: eye.y + dir.y * d - it.K.r * .6, z: eye.z + dir.z * d }, { x: 0, y: 0, z: 0 }); play('take');
}
export function toss() { const it = hold.it; if (!it) return; aim(); const k = it.kind === 'apple' ? 11 : it.kind === 'pumpkin' ? 5.5 : it.half ? clamp(9 - (it.K.r + it.K.w) * 7, 3, 9) : 7.5, P = X.P; let d = .45; while (d > 0 && inside(eye.x + dir.x * d, eye.y + dir.y * d, eye.z + dir.z * d, it.K.r)) d -= .05; drop(it, { x: eye.x + dir.x * d, y: eye.y + dir.y * d - it.K.r - .06, z: eye.z + dir.z * d }, { x: dir.x * k + (P.vx || 0), y: dir.y * k + 1.4, z: dir.z * k + (P.vz || 0) }); play('take'); }

function rest(it) { it.awake = false; if (it.mine) { it.mine = false; onChange('rest', it.id, [it.p.x, it.p.y, it.p.z].map(q => +q.toFixed(3))); } }
export function place(it, x, yy, z) { it.awake = it.mine = false; Object.assign(it.p, { x, y: yy, z }); it.g.position.set(x, yy + it.K.r, z); X.dirty(); }
function fly(it, dt) { // 떨어지고 튀고 구르기
  const { p, v, K } = it, r = K.r, rq = K.q || r, n = Math.min(24, Math.max(1, Math.ceil(Math.hypot(v.x, v.y, v.z) * dt / .06))), h = dt / n;
  for (let i = 0; i < n; i++) {
    v.y -= 9.8 * h; const ox = p.x, oy = p.y, oz = p.z; p.x += v.x * h; p.z += v.z * h; const q = { x: p.x, z: p.z, y: p.y + .03 }; X.push(q, rq, 0, Math.max(.01, r * 2 - .04)); const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz);
    if (l > 1e-4) { p.x = q.x; p.z = q.z; const a = dx / l, b = dz / l, s = v.x * a + v.z * b; if (s < 0) { v.x -= a * s * (1 + K.b); v.z -= b * s * (1 + K.b); if (s < -1) play('hit', p, -s); } }
    p.y += v.y * h; let g = WD.H(p.x, p.z), hard = false; for (const s of X.near(p.x, p.z, .02)) if (inBox(s, p.x, p.z, .005)) { if (s.y1 <= oy + .05 && s.y1 > g) { g = s.y1; hard = true; } else if (v.y > 0 && s.y0 >= oy + r * 2 - .02 && p.y + r * 2 > s.y0) { p.y = s.y0 - r * 2; v.y *= -.2; } }
    if (p.y <= g) { const s = -v.y; p.y = g; if (s > .7) { v.y = s * K.b * (hard ? 1 : .6); if (s > 1.2) play('hit', p, s); } else v.y = 0; const f = Math.exp(-h * (K.w ? 9 : hard ? 1.6 : 3.2)); v.x *= f; v.z *= f; if (v.y === 0 && Math.hypot(v.x, v.z) < .12) { v.x = v.z = 0; rest(it); break; } }
    if (!K.w) { const d = Math.hypot(p.x - ox, p.z - oz); if (d > 1e-5) it.g.rotateOnWorldAxis(eye.set((p.z - oz) / d, 0, -(p.x - ox) / d), d / r); }
  }
  if ((it.n += dt) > 12) rest(it); // 끝없이 구르지 않게
  if (WD.inWater(p.x, p.z, p.y)) { const [x, yy, z] = it.home; Object.assign(p, { x, y: yy - r, z }); rest(it); } // 물에 빠지면 제자리로
  it.g.position.set(p.x, p.y + r, p.z);
}
const off = new THREE.Vector3(); let clock = 0;
export function hand(it, x, yy, z, yaw) { it.g.position.set(x - Math.sin(yaw) * .4, yy + 1.02, z - Math.cos(yaw) * .4); it.g.rotation.set(0, yaw + (it.half ? it.dy : 0), 0); }
export function stepThings(dt) { // 카메라를 놓은 뒤 부른다
  clock += dt; const { P, cam } = X; listen({ x: P.x, y: P.y + 1.5, z: P.z }); const near = Math.hypot(P.x + 24, P.z) < 40; for (const t of things) if (t.tick && near) t.tick(dt, clock);
  let mv = false; for (const it of items) if (it.awake) { fly(it, Math.min(dt, .05)); mv = true; } if (mv) X.dirty();
  const it = hold.it; if (it) { if (P.third) hand(it, P.x, P.y, P.z, P.yaw); else { off.set(...it.K.at); it.g.position.copy(off.applyQuaternion(cam.quaternion)).add(cam.position); it.g.rotation.set(0, it.half ? P.yaw + it.dy : P.yaw + .3, 0); } }
}
// 바라보는 물건. tight: 정확히 겨눴는가
export function pick(wide, ray) {
  if (X.P.car || X.P.bike) return null; aim(ray); const flat = X.P.third && !ray, more = X.P.sit ? 1 : 0; let best = null, bs = wide; const fl = Math.hypot(dir.x, dir.z) || 1;
  for (const t of things) { if (t.loose || t.off?.() || t.item && (hold.it || t.item.by)) continue; if (ray && reach(t.x, t.y, t.z) > (t.reach || 2) + .3) continue; const dx = t.x - eye.x, dy = t.y - eye.y, dz = t.z - eye.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7 || Math.abs(dy) > 4) continue; const l = Math.hypot(dx, dy, dz); if (!ray && l > (t.reach || (t.item ? 2.2 : 2)) + more) continue; const h = Math.hypot(dx, dz) || 1e-3; const a = flat ? h < .3 ? 0 : Math.acos(clamp((dx * dir.x + dz * dir.z) / h / fl, -1, 1)) : Math.acos(clamp((dx * dir.x + dy * dir.y + dz * dir.z) / l, -1, 1)), s = a - Math.atan(t.r / l) + l * .02 + (t.r > .3 ? .04 : 0); if (s >= bs) continue; if (!seen(t, l)) continue; bs = s; best = t; }
  return best && { t: best, s: bs };
}
export function clear(o, d, l) { eye.copy(o); return seen({ x: o.x + d.x * l, y: o.y + d.y * l, z: o.z + d.z * l, r: .1 }, l); }
function seen(t, l) { const m = l - Math.max(.38, t.r); for (let d = .15; d < m; d += .1) { const f = d / l, x = eye.x + (t.x - eye.x) * f, yy = eye.y + (t.y - eye.y) * f, z = eye.z + (t.z - eye.z) * f; for (const s of X.near(x, z, .01)) if (yy > s.y0 && yy < s.y1 && inBox(s, x, z, 0)) return false; } return true; }
export const snapshot = () => ({ s: Object.fromEntries(things.filter(t => !t.item && t.s && !(t.id.startsWith('light') && t.s < 0)).map(t => [t.id, t.s]).concat(things.filter(t => t.id.startsWith('light') && t.s === 0).map(t => [t.id, 0]))), i: items.filter(it => !it.by && Math.hypot(it.g.position.x - it.home[0], it.g.position.y - it.home[1], it.g.position.z - it.home[2]) > .02).map(it => [it.id, +it.p.x.toFixed(3), +it.p.y.toFixed(3), +it.p.z.toFixed(3)]) });
