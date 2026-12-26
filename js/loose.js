// 집에 있는 거의 모든 물건: 지을 때 적어 둔 조각 목록(prims)에서 누른 자리의 조각을 찾아 한 물건으로 묶고, 들 수 있으면 실제로 떼어 낸다
import { THREE, prims, inBox } from './kit.js';
import { items, things, byId } from './things.js';
import * as WD from './world.js';
const BIG = 1.1, CELL = .6; let X, grid = null; const memo = new Map();
export function initLoose(ctx) { X = ctx; }
const span = b => Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
const key = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);
function index() { grid = new Map(); prims.forEach((p, i) => { p.i = i; p.big = p.fix || span(p.b) > BIG; const b = p.b; for (let x = Math.floor(b[0] / CELL); x <= Math.floor(b[3] / CELL); x++) for (let z = Math.floor(b[2] / CELL); z <= Math.floor(b[5] / CELL); z++) { const k = x * 100003 + z; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(p); } }); }
function around(b, m, out = new Set()) { for (let x = Math.floor((b[0] - m) / CELL); x <= Math.floor((b[3] + m) / CELL); x++) for (let z = Math.floor((b[2] - m) / CELL); z <= Math.floor((b[5] + m) / CELL); z++) for (const p of grid.get(x * 100003 + z) || []) out.add(p); return out; }
const lap = (a, b) => Math.min(Math.min(a[3], b[3]) - Math.max(a[0], b[0]), Math.min(a[4], b[4]) - Math.max(a[1], b[1]), Math.min(a[5], b[5]) - Math.max(a[2], b[2]));
const flatIn = (a, b, m) => { const x = (a[0] + a[3]) / 2, z = (a[2] + a[5]) / 2; return x > b[0] - m && x < b[3] + m && z > b[2] - m && z < b[5] + m; };
const slant = p => p.seg && [0, 1, 2].filter(i => Math.abs(p.seg[0][i] - p.seg[1][i]) > .05).length > 1;

// 조각 하나에서 물건 전체를 찾는다. 어느 기기에서나 같은 답이 나오도록 처음 놓인 자리만 본다
export function cluster(seed) { // 이웃까지 넓게 묶어 보고, 너무 커지면 더 가까운 조각끼리만 묶는다
  const o = memo.get(seed.i); if (o) return o; let r; for (const w of [14, 3, 1]) { r = bind(seed, w); if (!r.over) break; } memo.set(seed.i, r); return r;
}
function bind(seed, wide) {
  const no = { fix: true, set: [seed], b: seed.b }, end = v => v;
  if (seed.big) return end(no); const set = new Set([seed]), q = [seed], b = [...seed.b];
  while (q.length) { const m = q.pop(); for (const p of around(m.b, .01)) { if (p.big || set.has(p)) continue; const v = lap(m.b, p.b), d = Math.abs(p.i - m.i); if (!(v > .006 && d <= wide * 3 || v > -.004 && d <= wide || p.b[1] > m.b[4] - .02 && p.b[1] < m.b[4] + .012 && flatIn(p.b, m.b, .01))) continue; set.add(p); q.push(p); for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p.b[i]); b[i + 3] = Math.max(b[i + 3], p.b[i + 3]); } if (set.size > 220 || span(b) > BIG) return end({ ...no, over: true }); } }
  const th = things.find(t => !t.item && t.id !== 'yut' && t.x > b[0] - .03 && t.x < b[3] + .03 && t.y > b[1] - .03 && t.y < b[4] + .03 && t.z > b[2] - .03 && t.z < b[5] + .03); if (th) return end({ th, set: [...set], b });
  let held = false; for (const p of around(b, .02)) { if (set.has(p)) continue; const low = p.b[4] <= b[1] + .06; if (low && p.b[4] > b[1] - .03 && Math.min(p.b[3], b[3]) > Math.max(p.b[0], b[0]) && Math.min(p.b[5], b[5]) > Math.max(p.b[2], b[2])) held = true; if (p.big && !low && !slant(p) && lap(p.b, b) > .006) for (const m of set) if (lap(p.b, m.b) > .006) return end({ ...no, set: [...set], b }); }
  if (!held) { const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2; held = Math.abs(WD.H(x, z) - b[1]) < .07; if (!held) for (const s of X.near(x, z, .05)) if (s.y1 > b[1] - .03 && s.y1 < b[1] + .06 && inBox(s, x, z, .05)) { held = true; break; } }
  if (!held || span(b) < .012 || seed.k[0] === '@' && set.size === 1) return end({ ...no, set: [...set], b }); return end({ set: [...set].sort((p, q) => p.i - q.i), b });
}

// ── 광선: 화면에서 누른 자리의 첫 조각 ──
function slab(o, d, b, m) { let a = 0, z = m; for (let i = 0; i < 3; i++) { const v = i === 0 ? d.x : i === 1 ? d.y : d.z, q = i === 0 ? o.x : i === 1 ? o.y : o.z; if (Math.abs(v) < 1e-9) { if (q < b[i] || q > b[i + 3]) return null; continue; } let s = (b[i] - q) / v, e = (b[i + 3] - q) / v; if (s > e) [s, e] = [e, s]; if (s > a) a = s; if (e < z) z = e; if (a > z) return null; } return a; }
const U = new THREE.Vector3(), W0 = new THREE.Vector3(), C = new THREE.Vector3();
function rod(o, d, { seg: [a, b, r] }, m) { U.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); W0.set(o.x - a[0], o.y - a[1], o.z - a[2]); const B = d.dot(U), c = U.dot(U), D = d.dot(W0), e = U.dot(W0), den = c - B * B; let t = den < 1e-9 ? 0 : Math.max(0, Math.min(1, (e - B * D) / den)), s = Math.max(0, B * t - D); C.copy(o).addScaledVector(d, s).sub(U.multiplyScalar(t)); C.x -= a[0]; C.y -= a[1]; C.z -= a[2]; return s < m && C.length() < r + .012 ? s : null; }
const lo = new THREE.Vector3(), ld = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export function ray(o, d, max) {
  if (!grid) index(); let best = null, bd = max; const b = [0, 1, 2].map(i => { const q = [o.x, o.y, o.z][i], v = [d.x, d.y, d.z][i] * max; return [Math.min(q, q + v), Math.max(q, q + v)]; });
  for (const p of around([b[0][0], b[1][0], b[2][0], b[0][1], b[1][1], b[2][1]], 0)) { if (p.off) continue; let s = slab(o, d, p.b, bd); if (s == null) continue; if (slant(p)) { s = rod(o, d, p, bd); if (s == null) continue; } if (s < bd && s > .02) { bd = s; best = { d: s, p }; } }
  for (const it of items) { if (!it.half || it.by) continue; lo.copy(o).sub(it.g.position).applyAxisAngle(UP, -it.g.rotation.y); ld.copy(d).applyAxisAngle(UP, -it.g.rotation.y); const [a, h, c] = it.half, s = slab(lo, ld, [-a, -h, -c, a, h, c], bd); if (s != null && s < bd) { bd = s; best = { d: s, it }; } }
  return best;
}

// ── 떼어 내기: 그림 자료는 그대로 나눠 쓰고, 원래 자리에서는 그 구간만 건너뛴다 ──
function hide(mesh, i0, n) { const g = mesh.geometry, H = mesh.userData.holes ||= []; H.push([i0, i0 + n]); H.sort((a, b) => a[0] - b[0]); g.clearGroups(); let c = 0; for (const [a, b] of H) { if (a > c) g.addGroup(c, a - c, 0); c = Math.max(c, b); } if (c < g.index.count) g.addGroup(c, g.index.count - c, 0); if (!Array.isArray(mesh.material)) mesh.material = [mesh.material]; }
export function loosen(id) { // 'L번호' → 물건. 이미 있으면 그대로
  const old = items.find(i => i.id === id); if (old) return old; if (!grid) index(); const seed = prims[+id.slice(1)]; if (!seed || seed.off || items.length > 700) return null; const c = cluster(seed); if (c.fix || c.th) return null;
  const set = c.set.filter(p => !p.off), b = c.b, mid = [0, 1, 2].map(i => (b[i] + b[i + 3]) / 2), half = [0, 1, 2].map(i => Math.max(.004, (b[i + 3] - b[i]) / 2)), g = new THREE.Group(), runs = [];
  for (const p of set) { p.off = true; const l = runs.find(r => r.m === p.m && r.i0 + r.n === p.i0); if (l) l.n += p.n; else runs.push({ m: p.m, i0: p.i0, n: p.n }); }
  for (const r of runs) { const s = r.m.geometry, q = new THREE.BufferGeometry(); q.setIndex(s.index); for (const n in s.attributes) q.setAttribute(n, s.attributes[n]); q.setDrawRange(r.i0, r.n); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(...mid), Math.hypot(...half) + .02); const m = new THREE.Mesh(q, Array.isArray(r.m.material) ? r.m.material[0] : r.m.material); m.position.set(-mid[0], -mid[1], -mid[2]); m.castShadow = r.m.castShadow; m.receiveShadow = true; m.renderOrder = r.m.renderOrder; g.add(m); hide(r.m, r.i0, r.n); }
  for (const s of X.near(mid[0], mid[2], Math.max(half[0], half[2]) + .1)) if (s.x0 > b[0] - .03 && s.x1 < b[3] + .03 && s.z0 > b[2] - .03 && s.z1 < b[5] + .03 && s.y0 > b[1] - .05 && s.y1 < b[4] + .05) s.on = false;
  const w = Math.max(half[0], half[2]), K = { r: half[1], w, q: Math.min(.22, w), b: .1, at: [.06 + w * .5, -.2 - half[1] * .55, -.42 - w * 1.15 - half[1] * .35] }; g.position.set(...mid); X.scene.add(g);
  const it = { id, kind: 'loose', name: '물건', K, g, half, k: seed.k, home: [...mid, 0], p: { x: mid[0], y: b[1], z: mid[2] }, v: { x: 0, y: 0, z: 0 }, awake: false, by: null }; items.push(it); it.t = { id, item: it, loose: true, r: w, get x() { return g.position.x; }, get y() { return g.position.y; }, get z() { return g.position.z; } }; things.push(it.t);
  for (const o of items) if (o !== it && !o.by && !o.awake && o.p.x > b[0] && o.p.x < b[3] && o.p.z > b[2] && o.p.z < b[5] && o.p.y > b[1] && o.p.y < b[4] + .04) { o.awake = o.mine = true; o.n = 0; } // 위에 얹혀 있던 것은 떨어진다
  X.dirty(); return it;
}
const KIND = [['glass', /glass|frost|mirror|onggi/], ['metal', /steel|chrome|ladder|tin|roof|rust|grey|carpaint|black|led|tube|lamp/i], ['soft', /quilt|floral|navy|pink|magenta|purple|sack|leather|teal|sky|bale|net|shade|leaf|thuja|crop|mum|flower|herb|litter|stub|soil/i], ['wood', /wood|plank|bark|tableW|chairW|straw|carton|laminate|jangpan|soffit|@/]];
export const sound = k => (KIND.find(([, r]) => r.test(k)) || ['stone'])[0];
