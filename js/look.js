// 사람의 모습. 시작 화면에서 고르고, 같이하기에서는 숫자 7개로 주고받는다
import { THREE } from './kit.js';
export const HAIR = ['짧은 머리', '단발', '긴 머리', '묶은 머리'];
export const COLORS = { hair: [0x17130f, 0x4a2d1c, 0x8a5a34, 0xc9a266, 0x8b8b8b, 0x8a3b52], skin: [0xf0c9ab, 0xe0b08d, 0xcf9f7e, 0xa87551, 0x70492f], coat: [0xcdc7bb, 0x2b3f68, 0xb8433a, 0x3f7a57, 0xd98fa6, 0x26282c], pants: [0x22252c, 0x3d5578, 0x8a7a62, 0x6a6d72, 0x7a2f3a, 0x5a6b45] };
const LIM = [4, 6, 5, 6, 6, 2, 2]; // 머리 모양, 머리 색, 피부, 윗옷, 바지, 안경, 모자
export const valid = L => Array.isArray(L) && L.length === 7 && L.every((v, i) => Number.isInteger(v) && v >= 0 && v < LIM[i]) ? L.slice() : null;
export const random = () => LIM.map(n => Math.random() * n | 0);
export const look = (() => { let L; try { L = valid(JSON.parse(localStorage.getItem('gibukLook'))); } catch { } return L || [0, 0, 2, 0, 0, 1, 0]; })();
export const save = () => { try { localStorage.setItem('gibukLook', JSON.stringify(look)); } catch { } };
const geo = {}, G = (k, f) => geo[k] ||= f(), V = a => a.map(p => new THREE.Vector2(...p));
export function body() { // children 0~3: 다리, 팔, 다리, 팔
  const g = new THREE.Group(), M = (r = .8, side = 0) => new THREE.MeshStandardMaterial({ roughness: r, side }), m = { hair: M(.55, 2), skin: M(), coat: M(), pants: M(), shoe: M(), eye: M(.4) }; g.rotation.order = 'YXZ'; m.shoe.color.set(0xf4f4f4); m.eye.color.set(0x17130f);
  const add = (q, k, x, y, z, p = g) => { const e = new THREE.Mesh(q, m[k]); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; p.add(e); return e; }, grp = () => { const q = new THREE.Group(); g.add(q); return q; };
  for (const s of [-1, 1]) { const l = grp(); l.position.set(s * .085, .82, 0); add(G('leg', () => new THREE.CapsuleGeometry(.074, .58, 4, 12)), 'pants', 0, -.38, 0, l); add(G('shoe', () => new THREE.BoxGeometry(.095, .08, .24)), 'shoe', 0, -.78, -.04, l); const a = grp(); a.position.set(s * .168, 1.36, 0); add(G('arm', () => new THREE.CapsuleGeometry(.05, .5, 4, 10)), 'coat', s * .03, -.27, 0, a); add(G('hand', () => new THREE.SphereGeometry(.042, 10, 8)), 'skin', s * .04, -.6, 0, a); }
  add(G('torso', () => new THREE.LatheGeometry(V([[0, .74], [.236, .74], [.25, .78], [.232, .88], [.242, .94], [.218, 1.06], [.228, 1.12], [.21, 1.24], [.215, 1.32], [.17, 1.43], [.09, 1.5], [0, 1.52]]), 24)), 'coat', 0, 0, 0).scale.set(.74, 1, .56); add(G('neck', () => new THREE.CylinderGeometry(.07, .08, .12, 14)), 'coat', 0, 1.5, 0); add(G('head', () => new THREE.SphereGeometry(.115, 20, 16)), 'skin', 0, 1.64, 0).scale.set(.93, 1.12, 1);
  for (const s of [-1, 1]) { add(G('eye', () => new THREE.SphereGeometry(.0105, 10, 8)), 'eye', s * .04, 1.648, -.104); add(G('ear', () => new THREE.SphereGeometry(.022, 8, 6)), 'skin', s * .107, 1.64, .004).scale.set(.5, 1.2, .8); } add(G('nose', () => new THREE.SphereGeometry(.013, 8, 6)), 'skin', 0, 1.622, -.114).scale.set(.8, 1.2, .9); { const e = add(G('mouth', () => new THREE.CapsuleGeometry(.004, .028, 3, 6).rotateZ(Math.PI / 2)), 'eye', 0, 1.588, -.1055); e.castShadow = false; }
  add(G('cap', () => new THREE.SphereGeometry(.13, 20, 14, 0, 6.29, 0, 1.75)), 'hair', 0, 1.665, .014).rotation.x = .28;
  // 얼굴 쪽(-z)을 비워 둔 뒷머리
  const back = (k, pts, half) => G(k, () => new THREE.LatheGeometry(V(pts), 24, -half, half * 2)), style = [grp(), grp(), grp(), grp()];
  add(back('bob', [[.131, 1.7], [.138, 1.64], [.142, 1.57], [.132, 1.535], [.118, 1.535]], 2.05), 'hair', 0, 0, .012, style[1]);
  add(back('long1', [[.131, 1.7], [.138, 1.62], [.142, 1.54]], 1.95), 'hair', 0, 0, .012, style[2]); add(back('long2', [[.142, 1.56], [.165, 1.45], [.17, 1.36], [.155, 1.27], [.14, 1.25]], 1.35), 'hair', 0, 0, -.005, style[2]);
  add(G('knot', () => new THREE.SphereGeometry(.045, 12, 10)), 'hair', 0, 1.7, .15, style[3]); add(G('tail', () => new THREE.CapsuleGeometry(.036, .2, 4, 10)), 'hair', 0, 1.57, .185, style[3]).rotation.x = -.16;
  const glasses = grp(), hat = grp(); for (const s of [-1, 1]) { add(G('ring', () => new THREE.TorusGeometry(.029, .0038, 6, 18)), 'eye', s * .04, 1.647, -.116, glasses); const t = add(G('temple', () => new THREE.CylinderGeometry(.003, .003, .11, 5).rotateX(Math.PI / 2)), 'eye', s * .089, 1.65, -.06, glasses); t.rotation.y = s * .38; } add(G('bridge', () => new THREE.CylinderGeometry(.003, .003, .024, 5).rotateZ(Math.PI / 2)), 'eye', 0, 1.652, -.117, glasses);
  add(G('hat', () => new THREE.SphereGeometry(.142, 22, 12, 0, 6.29, 0, 1.6)), 'coat', 0, 1.69, .01, hat).scale.set(1, .92, 1.02); add(G('brim', () => new THREE.CylinderGeometry(.1, .1, .012, 22)), 'coat', 0, 1.692, -.13, hat).scale.set(1.05, 1, .95);
  g.scale.setScalar(.95); g.userData = { m, style, glasses, hat }; return g;
}
export function dress(g, L) { const { m, style, glasses, hat } = g.userData; m.hair.color.set(COLORS.hair[L[1]]); m.skin.color.set(COLORS.skin[L[2]]); m.coat.color.set(COLORS.coat[L[3]]); m.pants.color.set(COLORS.pants[L[4]]); style.forEach((s, i) => { s.visible = i === L[0]; }); glasses.visible = !!L[5]; hat.visible = !!L[6]; return g; }
export const undress = g => { for (const k in g.userData.m) g.userData.m[k].dispose(); };
export function picker(box, onPick) { // 시작 화면의 고르기 판
  const rows = [['머리', 0], ['머리 색', 1, 'hair'], ['피부', 2, 'skin'], ['윗옷', 3, 'coat'], ['바지', 4, 'pants']], css = c => '#' + c.toString(16).padStart(6, '0'), N = { hair: ['검정', '짙은 갈색', '갈색', '금색', '회색', '자주'], skin: ['아주 밝게', '밝게', '보통', '어둡게', '아주 어둡게'], coat: ['베이지', '남색', '빨강', '초록', '분홍', '검정'], pants: ['검정', '청색', '베이지', '회색', '자주', '국방색'] };
  const all = [], sync = () => { for (const [b, i, v] of all) b.setAttribute('aria-pressed', look[i] === v); }, hit = (b, i, f) => b.addEventListener('click', () => { look[i] = f(); sync(); save(); onPick(); });
  const row = t => { const r = document.createElement('div'), l = document.createElement('span'), c = document.createElement('div'); r.className = 'lr'; r.setAttribute('role', 'group'); r.setAttribute('aria-label', t); l.textContent = t; r.append(l, c); box.append(r); return c; }, btn = (c, t, bg) => { const b = document.createElement('button'); b.type = 'button'; if (bg) { b.className = 'sw'; b.style.setProperty('--c', bg); b.setAttribute('aria-label', t); b.title = t; } else { b.className = 'tx'; b.textContent = t; } c.append(b); return b; };
  for (const [t, i, k] of rows) { const c = row(t); (k ? COLORS[k] : HAIR).forEach((v, j) => { const b = k ? btn(c, N[k][j], css(v)) : btn(c, v.replace(' 머리', '')); all.push([b, i, j]); hit(b, i, () => j); }); }
  { const c = row('소품'); for (const [t, i] of [['안경', 5], ['모자', 6]]) { const b = btn(c, t); all.push([b, i, 1]); hit(b, i, () => 1 - look[i]); } const r = btn(c, '아무렇게나'); r.addEventListener('click', () => { random().forEach((v, i) => { look[i] = v; }); sync(); save(); onPick(); }); } sync();
}
