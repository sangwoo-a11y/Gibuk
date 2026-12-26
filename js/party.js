// 함께 노는 것: 마당 모닥불에 고기 굽기, 큰방에서 윷놀이
import { THREE, mat, solid, rng } from './kit.js';
import { F } from './home.js';
import { add, grp, apply, byId, onChange, setExtra } from './things.js';
import { play, hum, wake } from './sound.js';
import * as Y from './yut.js';
import * as LK from './look.js';
const $ = id => document.getElementById(id), PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let X; // { inG, P, toast, me, name(), has(id), modal(bool) }
export const FIRE = { x: -10.0, y: .3, z: -2.2 };
export const SEATS = [[-11.3, -2.75, 1.35], [-11.35, -1.95, 1.62], [-10.95, -1.2, .75], [-10.15, -.86, .1], [-9.3, -.9, -.15]]; // 엎어 놓은 노란 상자 자리
export const fireOn = () => !!byId.fire?.s;

// ── 고기 굽기 ──
const MEAT = [['삼겹살', 0xdf8f8c, 0xa8622f], ['목살', 0xcf6f69, 0x8c5228], ['소시지', 0xc9604c, 0x7d2f1c]], MANY = [3, 3, 2], plates = [], slots = []; let ate = 0;
const SIDE = 11, name = d => d < .6 ? '덜 익음' : d < 1 ? '익는 중' : d < 2.1 ? '노릇노릇' : '탔음'; // 한 면 익는 데 걸리는 초
function grill() { // 사진처럼 바닥에 바로 피운 모닥불, 둘레에 엎어 놓은 노란 상자
  const { x, z } = FIRE, y = .27, gx = x + .78, R = rng(5);
  grp(B => {
    B.lump('concDark', x + .1, .004, z, .85, .03, .62, 3, 26, .16).lump('ladder', x, .02, z, .5, .04, .42, 8, 22, .2); for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = .2 + R() * .5; B.lump(i % 3 ? 'black' : 'ladder', x + Math.cos(a) * r, .03, z + Math.sin(a) * r * .8, .02 + R() * .035, .018, .02 + R() * .03, i, 6, .3); }
    for (let i = 0; i < 7; i++) { const a = i * .9 + .3; B.tube(i % 3 ? 'barkDark' : 'black', [x + Math.cos(a) * .42, .04, z + Math.sin(a) * .36], [x + Math.cos(a + 2.6) * .07, .36 + (i % 3) * .06, z + Math.sin(a + 2.6) * .07], .05, .038, 9); } B.tube('black', [x - .34, .07, z - .16], [x + .3, .09, z + .12], .06, .05, 9);
    // 시멘트 블록에 걸친 석쇠
    for (const s of [-1, 1]) B.box('block', gx + s * .5 - .05, 0, z - .24, gx + s * .5 + .05, y - .012, z + .24, false); for (const v of [-.28, .28]) B.tube('black', [gx - .54, y, z + v], [gx + .54, y, z + v], .009); for (const s of [-.54, .54]) B.tube('black', [gx + s, y, z - .28], [gx + s, y, z + .28], .009); for (let i = 1; i < 27; i++) B.tube('steel', [gx - .54 + i * .04, y + .006, z - .28], [gx - .54 + i * .04, y + .006, z + .28], .003, .003, 5); for (const v of [-.14, 0, .14]) B.tube('steel', [gx - .54, y, z + v], [gx + .54, y, z + v], .0035, .0035, 5); for (let i = 0; i < 46; i++) B.lump('black', gx + (R() - .5) * .84, .05 + R() * .03, z + (R() - .5) * .4, .05, .03, .04, i, 7, .3);
    // 앉는 상자
    for (const [a, b, r] of SEATS) { const c = Math.cos(r), q = Math.sin(r), P = (u, v) => [a + u * c + v * q, b - u * q + v * c]; const bx = (u, h, v, w, t, d, k = 'yellow') => { const [m, n] = P(u, v); B.obox(k, m, h, n, w, t, d, r); }; bx(0, .29, 0, .52, .02, .36); for (const v of [-.172, .172]) { for (let i = 0; i < 4; i++) bx(0, .03 + i * .072, v, .52, .044, .016); for (const u of [-.25, 0, .25]) bx(u, .145, v, .02, .29, .018); } for (const u of [-.252, .252]) for (let i = 0; i < 4; i++) bx(u, .03 + i * .072, 0, .016, .044, .34); const w = Math.abs(c) * .26 + Math.abs(q) * .18, d = Math.abs(q) * .26 + Math.abs(c) * .18; solid(a - w, 0, b - d, a + w, .3, b + d); }
    // 고기 접시, 쌈채소, 집게
    const tx = gx + .97, tz = z + .02, h = .32; B.box('tableW', tx - .31, h - .03, tz - .52, tx + .31, h, tz + .52, false).box('yellow', tx - .2, 0, tz - .4, tx + .2, h - .03, tz + .4, false);
    for (let k = 0; k < 3; k++) B.cyl('white', tx - .1, h, tz - .35 + k * .33, .11, .155, .018, 28); B.cyl('straw', tx + .19, h, tz + .3, .09, .125, .06, 20, true); for (let i = 0; i < 11; i++) B.ball('green', tx + .19 + Math.cos(i * 2.4) * .05, h + .035 + i * .006, tz + .3 + Math.sin(i * 2.4) * .05, .055, .008, .042, 8); B.cyl('white', tx + .19, h, tz + .06, .035, .045, .035, 16).ball('woodRed', tx + .19, h + .03, tz + .06, .036, .012, .036); for (const s of [-1, 1]) B.tube('chrome', [tx + .2, h + .012, tz - .42], [tx + .21 + s * .025, h + .012, tz - .16], .005); solid(tx - .31, 0, tz - .52, tx + .31, h, tz + .52);
  });
  solid(x - .48, 0, z - .42, x + .3, .5, z + .42); solid(gx - .55, 0, z - .29, gx + .55, .5, z + .29);
  // 숯불, 불꽃, 연기
  const ember = new THREE.MeshStandardMaterial({ color: 0x2a1410, roughness: 1, emissive: 0xff4a12, emissiveIntensity: 0 }), em = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.036), ember, 30), M = new THREE.Matrix4(); for (let i = 0; i < 30; i++) em.setMatrixAt(i, i < 14 ? M.makeTranslation(x + (R() - .5) * .6, .05 + R() * .04, z + (R() - .5) * .5) : M.makeTranslation(gx + (R() - .5) * .8, .075, z + (R() - .5) * .36)); em.frustumCulled = false; X.inG.add(em);
  const blob = (stops, w = 64) => { const c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), q = g.createRadialGradient(w / 2, w * .56, 0, w / 2, w / 2, w / 2); stops.forEach(([a, k]) => q.addColorStop(a, k)); g.fillStyle = q; g.fillRect(0, 0, w, w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const ft = blob([[0, 'rgba(255,240,170,1)'], [.35, 'rgba(255,150,40,.85)'], [.7, 'rgba(220,50,10,.35)'], [1, 'rgba(120,10,0,0)']]), st = blob([[0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]), fl = [], sm = [];
  for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.visible = false; X.inG.add(s); fl.push(s); }
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: 0xc4c2bd, depthWrite: false, transparent: true, opacity: 0 })); s.visible = false; X.inG.add(s); sm.push(s); }
  const crack = hum('fire', FIRE), sizz = hum('sizzle', FIRE); let burn = 0, shown = false;
  const t = add({ id: 'fire', x, y: .3, z, r: .3, reach: 2.4, verb: s => s ? '불 끄기' : '불 피우기', set(s, o, quiet) { if (!quiet) play(s ? 'light' : 'flush', FIRE); }, tick(dt, now) {
    burn += (t.s - burn) * Math.min(1, dt * .9); crack(t.s); sizz(t.s && slots.some(q => q.t.s)); const on = burn > .02; if (!on && !shown) return; shown = on; ember.emissiveIntensity = burn * (2 + Math.sin(now * 7) * .4 + Math.sin(now * 17) * .3);
    fl.forEach((s, i) => { s.visible = on; if (!on) return; const p = (now * (.9 + i % 4 * .2) + i * .37) % 1, a = i * 2.4, r = (.1 + (i % 5) * .06) * (1 - p * .6), c = i < 11; if (i > 15) { s.position.set(x + Math.sin(a + now) * .2, .4 + p * 1.5, z + Math.cos(a * 2 + now) * .15); s.scale.setScalar(.022); s.material.opacity = burn * (1 - p); return; } if (c) { const w = .42 * (1.1 - p * .7), h = burn * (.95 - (i % 5) * .12) * (1.1 - p * .45); s.position.set(x + Math.cos(a) * r + Math.sin(now * 5 + i) * .02, .1 + h * .42 + p * .3, z + Math.sin(a) * r); s.scale.set(w, h + .03, 1); s.material.opacity = burn * Math.sin(Math.min(1, p * 1.6 + .25) * PI * .5) * (1 - p) * .95; } else { s.position.set(gx - .36 + (i - 11) * .18, .12 + p * .08, z + ((i * 7) % 3 - 1) * .1); s.scale.set(.12, burn * .13 * (1.3 - p * .5) + .02, 1); s.material.opacity = burn * (1 - p) * .55; } });
    const k = slots.reduce((a, q) => Math.max(a, q.t.s ? Math.max(q.a, q.b) : 0), 0); sm.forEach((s, i) => { s.visible = on; if (!on) return; const p = (now * .19 + i / 9) % 1; s.position.set((k && i % 2 ? gx : x) + Math.sin(i * 2.3) * .2 + p * .5, .55 + p * 2.3, z + Math.cos(i * 1.7) * .1 - p * .2); s.scale.setScalar(.22 + p * .95); s.material.opacity = burn * Math.sin(p * PI) * (k > 2.1 ? .4 : k ? .24 : .13); s.material.color.set(k > 2.1 ? 0x6b6865 : 0xc4c2bd); });
  } });
  SEATS.forEach(([a, b], i) => add({ id: 'seat' + i, x: a, y: .3, z: b, r: .24, reach: 2.2, verb: () => '앉기', off: () => X.P.sit?.i === i, open: () => X.sit({ i, x: a, z: b, y: .31, yaw: Math.atan2(a - x - .25, b - z) }) }));
  // 접시의 고기를 누르면 그 고기가 석쇠의 빈자리로 간다. 석쇠에 올라간 만큼 접시에서 줄고, 먹으면 다시 채워진다
  MEAT.forEach(([n], k) => { const c = { x: gx + .87, y: .345, z: z - .33 + k * .33 }, g = []; for (let i = 0; i < MANY[k]; i++) { const p = piece(k); p.g.position.set(c.x + (i % 2 ? .01 : -.008), c.y + i * (k === 2 ? .03 : .021), c.z + (i % 2 ? .012 : -.012)); p.g.rotation.y = 1.2 + i * .5; p.g.scale.setScalar(.88); X.inG.add(p.g); g.push(p.g); } plates.push(g);
    add({ id: 'plate' + k, ...c, y: .38, r: .13, reach: 2.3, free: 1, verb: () => n + ' 올리기', open() { if (left(k) < 1) return X.toast(n + '은(는) 다 올렸어요'.replace('은(는)', k === 2 ? '는' : '은')); const q = slots.find(q => !q.t.s); if (!q) return X.toast('석쇠가 꽉 찼어요'); if (!fireOn()) X.toast('불을 피워야 익어요'); apply(q.t.id, 1 + k * 2); onChange('set', q.t.id, 1 + k * 2); } }); });
  const leaf = add({ id: 'leaf', x: gx + 1.16, y: .38, z: z + .32, r: .1, reach: 2.3, free: 1, verb: () => '상추 먹기', hit() { play('eat', leaf); } });
  for (let i = 0; i < 8; i++) meat(i, gx - .36 + (i % 4) * .24, y + .012, z + (i < 4 ? .13 : -.13));
}
const left = k => MANY[k] - slots.filter(q => q.t.s && (q.t.s - 1 >> 1) === k).length, fill = () => plates.forEach((g, k) => { const n = left(k); g.forEach((e, i) => { e.visible = i < n; }); });
function piece(k) { // 고기 한 점. ms 는 아랫면과 윗면
  const g = new THREE.Group(), ms = [0, 1].map(() => new THREE.MeshStandardMaterial({ roughness: .5, color: MEAT[k][1] })), fat = k === 2 ? null : new THREE.MeshStandardMaterial({ color: 0xf1dfcc, roughness: .5 }), part = (geo, m, px, py, pz) => { const e = new THREE.Mesh(geo, m); e.position.set(px, py, pz); e.castShadow = true; g.add(e); return e; };
  if (k === 0) { for (const [j, h] of [[0, .004], [1, .012]]) for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(.17, .008, .028), ms[j], 0, h, -.029 + i * .029); for (const s of [-.0145, .0145]) part(new THREE.BoxGeometry(.172, .0168, .006), fat, 0, .008, s); }
  else if (k === 1) { for (const j of [0, 1]) part(new THREE.CylinderGeometry(.062, .066, .011, 20), ms[j], 0, .006 + j * .011, 0).scale.set(1.3, 1, .82); for (const [x0, a] of [[-.035, .5], [.03, -.35]]) part(new THREE.BoxGeometry(.011, .0236, .085), fat, x0, .0118, 0).rotation.y = a; }
  else for (const s of [-.03, .03]) for (const j of [0, 1]) part(new THREE.CapsuleGeometry(.018, .11, 4, 14, 1).rotateZ(PI / 2), ms[j], 0, .017 + (j ? .0012 : -.0012), s);
  return { g, ms, fat };
}
function meat(i, x, y, z) { // 석쇠의 한 자리. 상태 0 비었음, 1 + 종류×2 앞면 굽기, 그다음 수가 뒷면 굽기
  const g = new THREE.Group(), kinds = MEAT.map((m, k) => piece(k)), burnt = new THREE.Color(0x17100c), C = MEAT.map(m => [new THREE.Color(m[1]), new THREE.Color(m[2])]); for (const p of kinds) g.add(p.g); g.position.set(x, y, z); g.visible = false; X.inG.add(g);
  const q = { a: 0, b: 0, at: 0, g }, col = (c, d, m) => d < 1 ? m.color.copy(c[0]).lerp(c[1], clamp(d, 0, 1)) : m.color.copy(c[1]).lerp(burnt, clamp((d - 1.5) / 1, 0, 1)); let flip = 0, fly = 0; const kind = s => s - 1 >> 1, back = s => s > 0 && !(s & 1);
  const t = q.t = add({ id: 'meat' + i, n: 7, sync: true, x, y: y + .01, z, r: .065, reach: 2.1, free: 1, off: () => !t.s,
    verb: s => !s ? '' : back(s) ? `${MEAT[kind(s)][0]} 먹기 (${name(q.a > 2.1 ? q.a : q.b)})` : `${MEAT[kind(s)][0]} 뒤집기 (${name(q.a)})`,
    set(s, o, quiet) { g.visible = s > 0; kinds.forEach((p, k) => { p.g.visible = k === kind(s); }); if (s && !back(s)) { q.a = q.b = 0; fly = quiet ? 0 : 1; if (!quiet) play('sear', t); } else if (s) { flip = quiet ? 0 : 1; if (!quiet) play('sear', t); } else if (o && !quiet) play('eat', t); q.at = performance.now(); fill(); },
    open() { let n; if (!t.s) return; if (!back(t.s)) { if (q.a < .6) return X.toast(fireOn() ? '아직 덜 익었어요' : '불이 꺼져 있어요'); n = t.s + 1; } else { if (q.b < .6) return X.toast(fireOn() ? '뒷면이 덜 익었어요' : '불이 꺼져 있어요'); const bad = q.a > 2.1 || q.b > 2.1; n = 0; ate++; X.toast(bad ? '탔어요. 써요!' : `맛있어요! ${ate}개째 먹었어요`); } apply(t.id, n); onChange('set', t.id, n); },
    tick(dt) { const now = performance.now(), e = Math.min(60, (now - q.at) / 1000); q.at = now; if (!t.s) return; const k = kind(t.s), b = back(t.s), p = kinds[k]; if (fireOn()) { if (!b) { q.a += e / SIDE; q.b += e / SIDE * .12; } else q.b += e / SIDE; } flip = Math.max(0, flip - dt * 2.6); fly = Math.max(0, fly - dt * 2.4); g.position.set(x + (FIRE.x + 1.65 - x) * fly, y + Math.sin(flip * PI) * .12 + Math.sin(fly * PI) * .22 + fly * .08 + (b ? .017 : 0), z + (FIRE.z - .33 + k * .33 - z) * fly); g.rotation.x = (b ? PI : 0) - flip * PI; col(C[k], q.a, p.ms[0]); col(C[k], q.b, p.ms[1]); if (p.fat) p.fat.color.setHex(0xf1dfcc).lerp(burnt, clamp((Math.max(q.a, q.b) - .7) / 2.6, 0, .8)); } });
  slots.push(q);
}

// ── 윷놀이 ──
const BD = { x: -23.75, y: F + .042, z: 4.95 }, TC = ['#c4372c', '#1f5fb0', '#e0a81c', '#2f8a5b'], TN = ['빨강', '파랑', '노랑', '초록']; let S = Y.fresh(), open = false, sel = 0, cv, tx3, sticks = [], fly = 0, cpuAt = 0, dirty = true;
const mine = () => S.ph === 'play' && S.seats[S.turn]?.id === X.me, seated = () => S.seats.some(q => q.w.some(v => v.id === X.me)), here = id => id === X.me || X.has(id), cpu = v => v.id.startsWith('cpu'), boss = () => S.seats.flatMap(q => q.w).filter(v => !cpu(v) && here(v.id)).map(v => v.id).sort()[0] === X.me; let want = null;
function yut() {
  grp(B => { const y = F, { x, z } = BD; // 사진처럼 이불을 펴고 과자를 가운데 모아 둔다
    B.pad('quiltP', x - 1.15, y + .011, z - .2, 1.3, .02, 1.7, .05, 0, 0, .008).pad('magenta', x + 1.55, y + .01, z + .45, 1.2, .018, 1.5, -.12, 0, 0, .008).pad('quiltW', x + .15, y + .023, z, 2.3, .026, 1.75, 0, 0, 0, .011);
    for (const [a, b, k, r] of [[-1.3, .85, 'floralQuilt', .3], [1.45, .75, 'quiltW', -.4], [.35, 1.12, 'quiltP', .1]]) B.pad(k, x + a, y + .075, z + b, .46, .1, .46, r, 0, 0, .045);
    for (const [a, b, k, q, r] of [[-.62, -.3, 'red', 'orange', .4], [-.66, .2, 'green', 'yellow', -.5], [.98, .3, 'blue', 'yellow', 1.1], [1.0, -.4, 'green', 'white', 2]]) B.pad(k, x + a, y + .066, z + b, .2, .055, .28, r, 0, 0, .027).pad(q, x + a, y + .09, z + b, .13, .012, .13, r, 0, 0, .006); B.obox('woodRed', x + .2, y + .06, z - .68, .24, .045, .16, .2).obox('straw', x + .2, y + .0835, z - .68, .14, .002, .08, .2);
    for (let i = 0; i < 3; i++) B.obox(['red', 'orange', 'white'][i], x + 2.02, y + .04 + i * .075, z + 1.75, .3 - i * .04, .072, .3 - i * .05, .1 + i * .25); });
  cv = document.createElement('canvas'); cv.width = cv.height = 512; tx3 = new THREE.CanvasTexture(cv); tx3.colorSpace = THREE.SRGBColorSpace; tx3.anisotropy = 4;
  const e = new THREE.Mesh(new THREE.BoxGeometry(.86, .012, .86), [0, 1, 2, 3, 4, 5].map(i => i === 2 ? new THREE.MeshStandardMaterial({ map: tx3, roughness: .8 }) : mat('straw'))); e.position.set(BD.x, BD.y, BD.z); e.rotation.y = PI; e.receiveShadow = true; X.inG.add(e);
  const bark = mat('barkDark'), flat = new THREE.MeshStandardMaterial({ color: 0xe2c18c, roughness: .7 }), mark = new THREE.MeshStandardMaterial({ color: 0xb0372a }); // 배에 표시가 있는 윷이 빽도
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .21, 14, 1, false, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2), bark), b = new THREE.Mesh(new THREE.PlaneGeometry(.21, .038).rotateX(PI / 2), flat); b.position.y = -.0004; a.castShadow = true; g.add(a, b); if (!i) for (const s of [-.05, .05]) { const k = new THREE.Mesh(new THREE.PlaneGeometry(.02, .02).rotateX(PI / 2), mark); k.position.set(s, -.001, 0); g.add(k); } X.inG.add(g); sticks.push(g); }
  add({ id: 'yut', x: BD.x, y: BD.y + .05, z: BD.z, r: .4, reach: 2.6, verb: () => S.ph === 'play' ? seated() ? '윷놀이 이어 하기' : '윷놀이 구경하기' : '윷놀이 하기', open: () => panel(true), tick });
  setExtra({ m: { get: () => slots.map(q => [+q.a.toFixed(2), +q.b.toFixed(2)]), set: v => { if (Array.isArray(v)) slots.forEach((q, i) => { const [a, b] = v[i] || []; if (Number.isFinite(a + b)) { q.a = clamp(a, 0, 9); q.b = clamp(b, 0, 9); } }); } }, y: { get: () => S.n ? S : null, set: v => { if (v) receive(v, true); else if (S.n) { S = Y.fresh(); lay(); refresh(); } } } }); lay(); paint();
}
function lay() { sticks.forEach((g, i) => { const f = S.s[i]; g.position.set(BD.x + .6 + Math.sin(i * 5 + S.n) * .03, BD.y + (f ? .02 : .002), BD.z - .15 + i * .1); g.rotation.set(f ? PI : 0, Math.sin(i * 3.1 + S.n * 1.7) * .5, 0); }); }
function tick(dt, now) {
  if (S.n) { const k = S.seats.flatMap(q => q.w).map(v => X.sitting(v.id) ? v.id : '').join(); if (k !== peerKey) { peerKey = k; around(); } }
  if (dirty) { dirty = false; paint(); }
  if (fly > 0) { fly -= dt; if (fly <= 0) { lay(); play('clack', BD); refresh(); } else sticks.forEach((g, i) => { const p = 1 - fly / .8; g.position.y = BD.y + .03 + Math.sin(p * PI) * (.55 + i * .06); g.rotation.x = p * (13 + i * 2.1); g.rotation.y = p * (3 + i); }); X.shadow(); return; }
  if (!boss()) return; if (now < cpuAt) return; cpuAt = now + 1;
  const lost = S.seats.flatMap(q => q.w).find(v => !cpu(v) && !here(v.id)); if (lost) { quit(lost.id); S.msg = lost.name + ' 자리를 비웠어요'; return push(); }
  if (S.ph === 'play' && cpu(S.seats[S.turn])) { if (S.left > 0) doThrow(); else { const m = Y.best(S); if (m) doMove(m); } cpuAt = now + 1.5; }
}
const freeCpu = (max = 8) => { const i = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => i <= max && !S.seats.some(q => q.w.some(v => v.id === 'cpu' + i))); return i && 'cpu' + i; }, bots1 = q => q.w.every(cpu), myTeam = () => S.seats.find(q => q.w.some(v => v.id === X.me));
function drop(id) { // 자리 비우기. 놀이 중에 편이 텅 비면 컴퓨터가 이어서 한다
  const t = S.seats.findIndex(q => q.w.some(v => v.id === id)), q = S.seats[t]; if (!q) return; q.w = q.w.filter(v => v.id !== id); if (q.w.length) Y.head(q); else if (S.ph === 'play') S.seats[t] = Y.seat(freeCpu(9), '컴퓨터', q.c); else { S.seats.splice(t, 1); if (S.ph === 'end') { S.ph = 'wait'; S.pc = []; } }
}
function quit(id) { drop(id); if (S.seats.every(bots1)) S = { ...Y.fresh(), n: S.n, size: S.size }; }
function join(c) { // c 색 편에 들어간다 (9 는 새 편). 이미 앉아 있으면 그 편으로 옮긴다
  const at = myTeam(), q = S.seats.find(q => q.c === c), v = { id: X.me, name: X.name() }; if (at && (at === q || S.ph === 'play')) return; if (q ? q.w.length > 5 && !(S.ph === 'play' && bots1(q)) : S.ph !== 'wait' || S.seats.length > (at?.w.length === 1 ? 4 : 3)) return;
  if (at) drop(X.me); if (!q) S.seats.push(Y.seat(v.id, v.name, Y.spare(S))); else { if (S.ph === 'play' && bots1(q)) q.w.shift(); q.w.push(v); Y.head(q); } S.msg = ''; want = q ? c : 9; push();
}
function split() { // 모두를 섞어 두 편으로 나눈다
  const L = S.seats.flatMap(q => q.w); for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } L.sort((a, b) => cpu(a) - cpu(b)); // 컴퓨터가 한쪽에 몰리지 않게
  S.seats = [0, 1].map(c => Y.head({ c, w: L.filter((v, i) => i % 2 === c) })); S.msg = '두 편으로 나눴어요'; push();
}
function push() { S.by = X.me; S.n++; onChange('yut', S); refresh(); }
function doThrow() { if (fly > 0) return; Y.throwIt(S, Y.toss()); fly = .8; play('toss', BD); push(); }
function doMove(m) { Y.move(S, m); sound(); push(); }
function sound() { play(S.ph === 'end' ? 'win' : S.hit ? 'ding' : 'step', BD); }
export function receive(v, quiet) { // 같은 때에 두 사람이 눌렀으면 이름표(by)가 큰 쪽을 따르고, 밀린 사람의 '앉기'는 다시 한다
  const N = Y.valid(v); if (!N || !quiet && (N.n < S.n || N.n === S.n && N.by <= S.by)) return; const again = !quiet && N.n === S.n && S.by === X.me ? want : null; want = null; const was = mine(), thr = N.s.join() !== S.s.join() || N.q.length > S.q.length; S = N; sel = 0; if (quiet) lay(); else if (thr) { fly = .8; play('toss', BD); } else sound(); refresh(); if (!quiet && !was && mine() && !open) X.toast('윷놀이: 내 차례예요'); if (again != null) join(again); }

// 말판 그림: 바닥의 판과 창에서 같이 쓴다
const px = k => { const [a, b] = Y.AT[k]; return [a * 512, b * 512]; };
function groups() { const G = []; S.pc.forEach((L, t) => { const D = {}; L.forEach((p, i) => { if (p[0] >= 0 && !Y.home(p)) (D[Y.node(p)] ||= []).push(i); }); for (const k in D) G.push({ t, k: +k, l: D[k] }); }); return G; }
const opts = () => { if (!mine() || S.left > 0 || fly > 0) return []; const O = Y.moves(S), q = [...new Set(O.map(m => m.n))]; if (!q.includes(sel)) sel = q[0]; return O.filter(m => m.n === sel); };
function paint() {
  const g = cv.getContext('2d'); g.fillStyle = '#ead7ae'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#7a5a34'; g.lineWidth = 5; g.strokeRect(9, 9, 494, 494); g.lineWidth = 3; g.beginPath(); for (const [a, b] of [[20, 5], [5, 10], [10, 15], [15, 20], [5, 15], [10, 20]]) { g.moveTo(...px(a)); g.lineTo(...px(b)); } g.stroke();
  for (const k in Y.AT) { const [x, y] = px(k), big = [5, 10, 15, 20, 23].includes(+k); g.beginPath(); g.arc(x, y, big ? 27 : 17, 0, 7); g.fillStyle = '#fbf3df'; g.fill(); g.lineWidth = 3; g.stroke(); if (big) { g.beginPath(); g.arc(x, y, 20, 0, 7); g.lineWidth = 1.5; g.stroke(); } } g.fillStyle = '#7a5a34'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 15px sans-serif'; g.fillText('출발', ...px(20));
  const O = opts(); for (const m of O) { const k = m.to[0] < 0 ? 20 : Y.node(m.to), [x, y] = px(k); g.beginPath(); g.arc(x, y, 31, 0, 7); g.strokeStyle = TC[S.seats[S.turn].c]; g.setLineDash([7, 6]); g.lineWidth = 4; g.stroke(); g.setLineDash([]); }
  for (const { t, k, l } of groups()) { const [x, y] = px(k), on = t === S.turn && O.some(m => l.includes(m.i)); g.beginPath(); g.arc(x, y, on ? 25 : 21, 0, 7); g.fillStyle = TC[S.seats[t].c]; g.fill(); g.lineWidth = on ? 6 : 3; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#2a2018'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 23px sans-serif'; g.fillText(l.length > 1 ? l.length : '', x, y + 1); }
  tx3.needsUpdate = true; if (open) { const c = $('yc'), q = c.getContext('2d'); q.drawImage(cv, 0, 0, c.width, c.height); }
}
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt) e.textContent = txt; if (cls) e.className = cls; return e; };
// 말판 둘레의 자리: 편마다 한 쪽, 한 편이 여럿이면 나란히. 컴퓨터도 앉은 모습이 보인다
const SIDES = [[-1.02, 0, 0, 1], [1.02, 0, 0, 1], [0, .92, 1, 0], [0, -.92, 1, 0]], bots = [], mats = [];
function spot(q, j) { const n = q.w.length, [a, b, u, v] = SIDES[q.c], row = n > 3 ? j / 3 | 0 : 0, m = row ? n - 3 : Math.min(3, n), o = ((j % 3) - (m - 1) / 2) * .56, k = 1 + row * .5, x = BD.x + a * k + u * o, z = BD.z + b * k + v * o; return { i: 'yut', floor: 1, x, z, y: F + .1, yaw: Math.atan2(x - BD.x - u * o * .6, z - BD.z - v * o * .6) }; }
function around() {
  let nb = 0, nm = 0, me = null; for (const q of S.seats) q.w.map(v => v.id).sort().forEach((id, j) => { const p = spot(q, j); if (id === X.me) { if (!open) return; me = p; } else if (!cpu({ id }) && !X.sitting?.(id)) return;
    const c = mats[nm] ||= grp(B => B.pad('navy', 0, .05, 0, .5, .1, .5, 0, 0, 0, .045)); nm++; c.visible = true; c.position.set(p.x, F + .02, p.z); c.rotation.y = p.yaw;
    if (cpu({ id })) { let b = bots[nb]; if (!b) { b = bots[nb] = LK.dress(LK.body(), LK.valid([[0, 4, 1, 3, 3, 1, 0, 0, 0, 0, 0, 1, 0, 4, 1], [1, 0, 0, 4, 1, 0, 0, 1, 3, 1, 0, 0, 1, 1, 0], [3, 2, 1, 1, 2, 0, 0, 0, 1, 1, 4, 1, 0, 2, 0], [0, 0, 2, 2, 0, 0, 1, 1, 0, 0, 1, 2, 5, 0, 1]][nb % 4])); LK.pose(b, 4); X.inG.add(b); } nb++; b.visible = true; b.position.set(p.x, p.y - .7, p.z); b.rotation.y = p.yaw; } });
  for (let i = nb; i < bots.length; i++) bots[i].visible = false; for (let i = nm; i < mats.length; i++) mats[i].visible = false; X.yutSit(me); X.shadow();
}
let peerKey = '';
function refresh() {
  dirty = true; around(); if (!open) return; const L = $('yseat'), A = $('yact'), had = document.activeElement?.parentNode === A; L.textContent = ''; A.textContent = ''; const btn = (t, fn, main) => { const b = el('button', t, 'chip' + (main ? ' go' : '')); b.type = 'button'; b.onclick = () => { wake(); fn(); }; A.append(b); return b; };
  const me = myTeam(), play = S.ph === 'play'; $('yut').classList.toggle('wait', S.ph === 'wait');
  S.seats.forEach((q, t) => { const e = el('li'), d = el('i'), T = TN[q.c]; d.style.background = TC[q.c]; e.append(d, el('b', T + ' 편 '), q.w.map(v => v.name + (v.id === X.me ? ' (나)' : '')).join(', ')); if (S.ph !== 'wait') { const P = S.pc[t], w = P.filter(Y.home).length, o = P.filter(p => p[0] < 0).length; e.append(el('small', `남은 말 ${w} · 난 말 ${o}`)); } if (play && t === S.turn) e.className = 'now';
    const R = el('span', '', 'rb'), rb = (txt, say, fn, main) => { const b = el('button', txt, main ? 'out in' : 'out'); b.type = 'button'; b.setAttribute('aria-label', `${T} 편 ${say}`); b.onclick = () => { wake(); if (fly > 0) return; fn(); }; R.append(b); }, bot = q.w.findLast(cpu), full = q.w.length > 5;
    if (q !== me && !(me && play) && (!full || play && bots1(q))) rb(me ? '옮기기' : play && bots1(q) ? '이어받기' : '들어가기', me ? '으로 옮기기' : '들어가기', () => join(q.c), !me);
    if (S.ph === 'wait' && me && !full && freeCpu()) rb('+ 컴퓨터', '에 컴퓨터 넣기', () => { q.w.push({ id: freeCpu(), name: '컴퓨터' }); S.msg = `${T} 편에 컴퓨터가 앉았어요`; push(); });
    if (bot && (me || S.ph === 'wait')) rb(bots1(q) && q.w.length < 2 ? '빼기' : '컴퓨터 빼기', '컴퓨터 빼기', () => { if (q.w.length < 2) Y.remove(S, t); else { q.w.splice(q.w.indexOf(bot), 1); Y.head(q); } S.msg = '컴퓨터를 뺐어요'; push(); });
    if (R.firstChild) e.append(R); L.append(e); });
  const flying = fly > 0, who = S.seats[S.turn]; $('ysticks').textContent = ''; if (S.ph !== 'wait') S.s.forEach((f, i) => { const e = el('i', '', flying ? 'fly' : f ? 'flat' : 'back'); if (!i) e.dataset.m = 1; $('ysticks').append(e); });
  const addCpu = main => { if (S.seats.length < 4 && freeCpu()) btn(S.ph === 'wait' ? '새 컴퓨터 편' : '컴퓨터 넣기', () => { if (fly > 0) return; Y.join(S, Y.seat(freeCpu(), '컴퓨터', Y.spare(S))); S.msg = '컴퓨터가 앉았어요'; push(); }, main); };
  if (S.ph === 'wait') { $('ymsg').textContent = S.msg || (S.seats.length ? me ? '같은 편을 하려면 친구가 내 편의 들어가기를 누르면 돼요. 한 편에 여섯 명까지예요.' : '들어가기를 누르면 그 사람과 같은 편이 돼요.' : '앉으면 시작할 수 있어요.'); if (me && S.seats.length >= 2) btn('시작', () => { Y.start(S); push(); }, true); if (S.seats.length < 4 && !(me && me.w.length < 2)) btn(me ? '새 편으로 옮기기' : S.seats.length ? '새 편 만들기' : '앉기', () => join(9), !S.seats.length); if (seated()) { addCpu(S.seats.length < 2); if (S.seats.flatMap(q => q.w).length > 2) btn('두 편으로 나누기', split); btn(`말 ${S.size}개`, () => { S.size = S.size === 4 ? 2 : 4; push(); }); btn('일어나기', () => { quit(X.me); S.msg = ''; push(); }); } }
  else if (S.ph === 'end') { $('ymsg').textContent = `${TN[S.seats[S.win].c]} 편이 이겼어요! (${S.seats[S.win].w.map(v => v.name).join(', ')})`; if (seated()) btn('한 판 더', () => { const q = S.seats.shift(); S.seats.push(q); Y.start(S); push(); }, true); if (seated()) addCpu(); btn('끝내기', () => { S = { ...Y.fresh(), n: S.n, size: S.size }; push(); }); }
  else if (flying) $('ymsg').textContent = `${who.name} 윷을 던졌어요…`;
  else { const O = opts(); $('ymsg').textContent = (S.msg ? S.msg + ' · ' : '') + (mine() ? S.left > 0 ? '내 차례예요' : '움직일 말을 고르세요' : `${who.name} 차례`); if (mine()) { if (S.left > 0) btn(`윷 던지기${S.left > 1 ? ` (${S.left}번)` : ''}`, doThrow, true); else { const N = [...new Set(Y.moves(S).map(m => m.n))]; if (N.length > 1) for (const n of N) btn(Y.NAME[n], () => { sel = n; refresh(); }).setAttribute('aria-pressed', n === sel); O.forEach((m, j) => { const p = S.pc[S.turn][m.i], k = Y.home(p) ? 0 : S.pc[S.turn].filter(q => q[0] >= 0 && Y.node(q) === Y.node(p)).length; btn(`${Y.NAME[m.n]}: ${k ? (O.filter(o => !Y.home(S.pc[S.turn][o.i])).length > 1 ? j + 1 + '번 ' : '') + (k > 1 ? `말 ${k}개` : '판 위의 말') : '새 말'}${m.to[0] < 0 ? ' 나기' : ''}`, () => doMove(m), true); }); } } if (seated()) addCpu(); if (seated()) btn('그만하기', () => { quit(X.me); S.msg = ''; push(); }); }
  if (had) A.firstChild?.focus({ preventScroll: true });
}
export function panel(on) { if (on === open) return; open = on; $('yut').hidden = !on; X.modal(on); refresh(); }
export const yutOpen = () => open, yutSeated = () => seated();
export function yutKey(c) { if (c === 'Escape') return panel(false); if (c === 'Space' || c === 'Enter') { if (document.activeElement?.closest('#yut')) return; $('yact').querySelector('.go')?.click(); } }
export function initParty(ctx) {
  X = ctx; grill(); yut(); $('yx').addEventListener('click', () => panel(false));
  $('yc').addEventListener('pointerdown', e => { const r = $('yc').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 512, y = (e.clientY - r.top) / r.height * 512; let b = null, bd = 44; for (const m of opts()) { const p = S.pc[S.turn][m.i]; for (const k of [Y.home(p) ? null : Y.node(p), m.to[0] < 0 ? 20 : Y.node(m.to)]) { if (!k) continue; const [a, c] = px(k), d = Math.hypot(a - x, c - y); if (d < bd) { bd = d; b = m; } } } if (b) { wake(); doMove(b); } });
}
export const debug = { get S() { return S; }, set S(v) { S = v; }, slots, refresh, get fly() { return fly; } };
