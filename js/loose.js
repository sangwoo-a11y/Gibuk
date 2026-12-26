// 누른 자리에 무엇이 있는지 찾는다: 지을 때 적어 둔 조각 목록(prims)에서 가장 앞의 조각을 찾고, 쓰는 물건(TV·수도 등)의 조각이면 그 물건으로 잇는다
import { THREE, prims } from './kit.js';
import { things } from './things.js';
const BIG = 1.1, CELL = .6; let grid = null; const memo = new Map();
const span = b => Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
const key = (x, z) => Math.floor(x / CELL) * 100003 + Math.floor(z / CELL);
function index() { grid = new Map(); prims.forEach((p, i) => { p.i = i; p.big = p.fix || span(p.b) > BIG; const b = p.b; for (let x = Math.floor(b[0] / CELL); x <= Math.floor(b[3] / CELL); x++) for (let z = Math.floor(b[2] / CELL); z <= Math.floor(b[5] / CELL); z++) { const k = x * 100003 + z; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(p); } }); }
function around(b, m, out = new Set()) { for (let x = Math.floor((b[0] - m) / CELL); x <= Math.floor((b[3] + m) / CELL); x++) for (let z = Math.floor((b[2] - m) / CELL); z <= Math.floor((b[5] + m) / CELL); z++) for (const p of grid.get(x * 100003 + z) || []) out.add(p); return out; }
const lap = (a, b) => Math.min(Math.min(a[3], b[3]) - Math.max(a[0], b[0]), Math.min(a[4], b[4]) - Math.max(a[1], b[1]), Math.min(a[5], b[5]) - Math.max(a[2], b[2]));
const slant = p => p.seg && [0, 1, 2].filter(i => Math.abs(p.seg[0][i] - p.seg[1][i]) > .05).length > 1;

// 조각이 속한 쓰는 물건. 이웃 조각까지 묶어 보고, 너무 커지면 더 가까운 조각끼리만 묶는다
export function owner(seed) {
  if (memo.has(seed.i)) return memo.get(seed.i); let r; for (const w of [14, 3, 1]) { r = bind(seed, w); if (r !== undefined) break; } memo.set(seed.i, r); return r;
}
function bind(seed, wide) { // 물건, 없으면 null, 너무 크면 undefined
  if (seed.big) return null; const set = new Set([seed]), q = [seed], b = [...seed.b];
  while (q.length) { const m = q.pop(); for (const p of around(m.b, .01)) { if (p.big || set.has(p)) continue; const v = lap(m.b, p.b), d = Math.abs(p.i - m.i); if (!(v > .006 && d <= wide * 3 || v > -.004 && d <= wide)) continue; set.add(p); q.push(p); for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p.b[i]); b[i + 3] = Math.max(b[i + 3], p.b[i + 3]); } if (set.size > 220 || span(b) > BIG) return; } }
  return things.find(t => t.id !== 'yut' && t.x > b[0] - .03 && t.x < b[3] + .03 && t.y > b[1] - .03 && t.y < b[4] + .03 && t.z > b[2] - .03 && t.z < b[5] + .03) || null;
}

// ── 광선: 화면에서 누른 자리의 첫 조각 ──
function slab(o, d, b, m) { let a = 0, z = m; for (let i = 0; i < 3; i++) { const v = i === 0 ? d.x : i === 1 ? d.y : d.z, q = i === 0 ? o.x : i === 1 ? o.y : o.z; if (Math.abs(v) < 1e-9) { if (q < b[i] || q > b[i + 3]) return null; continue; } let s = (b[i] - q) / v, e = (b[i + 3] - q) / v; if (s > e) [s, e] = [e, s]; if (s > a) a = s; if (e < z) z = e; if (a > z) return null; } return a; }
const U = new THREE.Vector3(), W0 = new THREE.Vector3(), C = new THREE.Vector3();
function rod(o, d, { seg: [a, b, r] }, m) { U.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); W0.set(o.x - a[0], o.y - a[1], o.z - a[2]); const B = d.dot(U), c = U.dot(U), D = d.dot(W0), e = U.dot(W0), den = c - B * B; let t = den < 1e-9 ? 0 : Math.max(0, Math.min(1, (e - B * D) / den)), s = Math.max(0, B * t - D); C.copy(o).addScaledVector(d, s).sub(U.multiplyScalar(t)); C.x -= a[0]; C.y -= a[1]; C.z -= a[2]; return s < m && C.length() < r + .012 ? s : null; }
export function ray(o, d, max) {
  if (!grid) index(); let best = null, bd = max; const b = [0, 1, 2].map(i => { const q = [o.x, o.y, o.z][i], v = [d.x, d.y, d.z][i] * max; return [Math.min(q, q + v), Math.max(q, q + v)]; });
  for (const p of around([b[0][0], b[1][0], b[2][0], b[0][1], b[1][1], b[2][1]], 0)) { let s = slab(o, d, p.b, bd); if (s == null) continue; if (slant(p)) { s = rod(o, d, p, bd); if (s == null) continue; } if (s < bd && s > .02) { bd = s; best = { d: s, p }; } }
  return best;
}

const KIND = [['glass', /glass|frost|mirror|onggi/], ['metal', /steel|chrome|ladder|tin|roof|rust|grey|carpaint|black|led|tube|lamp/i], ['soft', /quilt|floral|navy|pink|magenta|purple|sack|leather|teal|sky|bale|net|shade|leaf|thuja|crop|mum|flower|herb|litter|stub|soil/i], ['wood', /wood|plank|bark|tableW|chairW|straw|carton|laminate|jangpan|soffit|@/]];
export const sound = k => (KIND.find(([, r]) => r.test(k)) || ['stone'])[0];
